"""Variable selection, Optuna search of 9 models, single June comparison, placebos and explainability
for the Sysforce-Argon data-science notebook. The notebook imports the functions and launches worker
processes:
    python busqueda_modelos.py buscar  --modelo lightgbm --datos . --almacen busqueda/lightgbm.log --minutos 10 --semilla 3 --sets seleccion/sets.json
    python busqueda_modelos.py evaluar --modelo cnn --params p.json --corte junio --semilla 0 --salida junio/cnn_0 --sets seleccion/sets.json
Development cuts: abril and mayo, with a 1 day gap before each validation. June is used once to compare
the candidates. Only the official competition files are used.
"""

import argparse
import glob
import json
import os
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
import torch

MODELS_DIR = Path(__file__).resolve().parents[2] / "models"
sys.path.insert(0, str(MODELS_DIR))
from sysforce_modelo import (  # noqa: E402
    ALL_OFFSETS, CHANNEL_SETS, FAMILY_OF, FEATURES, OFFICIAL_RMSE, ORIGINAL_FEATURES, T_POS, TORCH_TABULAR,
    VARIABLES, WINDOWS, CnnMember, Predictor, TabularMember, TabularModel, fit_lapse, fixed_channels, make_table,
    offset_index, physics_dict, sampling_grid, save_artifacts, statistics, terrain, train_one, utc_hours, windows,
)

CUTS = {"abril": ("2024-04-16", "2024-05-01"), "mayo": ("2024-05-16", "2024-06-01"),
        "junio": ("2024-06-16", "2024-07-01")}
DEV_CUTS = ("abril", "mayo")
GAP_DAYS = 1
FROST_K = 273.15
QUICK = os.environ.get("HACK_RAPIDO") == "1"          # smoke tests only
CELLS_PER_HOUR = int(os.environ.get("HACK_CELDAS_POR_HORA", 8 if QUICK else 128))
MODELS = ("ridge", "lightgbm", "mlp", "mlp_fisica", "mlp_kan", "kan_bspline", "kan_chebyshev", "kan_fisica", "kan_2capas",
          "cnn", "cnn_fisica")
UNET_MODELS = ("unet", "unet_fisica")
CNN_MODELS = ("cnn", "cnn_fisica") + UNET_MODELS
GPU_MODELS = TORCH_TABULAR + CNN_MODELS
ADDITIVE = ("kan_bspline", "kan_chebyshev", "kan_fisica")
VIF_ONLY = ("ridge", "kan_bspline", "kan_chebyshev", "kan_fisica", "kan_2capas")   # coefficients and curves read cleanly
SIMPLICITY = {"ridge": 0, "kan_bspline": 1, "kan_chebyshev": 1, "kan_fisica": 2, "kan_2capas": 3, "lightgbm": 4,
              "mlp_fisica": 5, "mlp": 6, "mlp_kan": 7, "cnn_fisica": 8, "cnn": 9, "unet_fisica": 10, "unet": 11}
BUDGET_SHARE = {"ridge": 0.03, "lightgbm": 0.13, "mlp": 0.08, "mlp_fisica": 0.09, "mlp_kan": 0.08, "kan_bspline": 0.08,
                "kan_chebyshev": 0.08, "kan_fisica": 0.09, "kan_2capas": 0.08, "cnn": 0.13, "cnn_fisica": 0.13,
                "unet": 0.5, "unet_fisica": 0.5}
NAMES = {"ridge": "Ridge", "lightgbm": "LightGBM", "mlp": "MLP", "mlp_fisica": "MLP con capa física",
         "mlp_kan": "MLP con cabeza KAN", "kan_bspline": "KAN aditiva B-spline", "kan_chebyshev": "KAN aditiva Chebyshev",
         "kan_fisica": "KAN con capa física", "kan_2capas": "KAN de 2 capas", "cnn": "CNN", "cnn_fisica": "CNN con capa física",
         "unet": "U-Net", "unet_fisica": "U-Net con capa física"}
MIN_IMPROVE = 2e-4                                   # what counts as a real improvement of the best score
STARTER_PARAMS = dict(canales="dem", hora=True, ventana="pasado3", ancho=64, lr=2e-3, weight_decay=1e-4,
                      epocas=25, lote=32, peso_viento=1.0)
R1_PARAMS = dict(STARTER_PARAMS, canales="dem_relieve")
LGB_DEFAULT = dict(n_estimators=200, learning_rate=0.08, num_leaves=63, min_child_samples=100, subsample=0.8,
                   colsample_bytree=0.8, reg_lambda=1.0)
if QUICK:
    LGB_DEFAULT = dict(LGB_DEFAULT, n_estimators=15, num_leaves=15)


# ----------------------------------------------------------------------------- data and cuts
def find(directory, name):
    hits = glob.glob(str(Path(directory) / "**" / name), recursive=True)
    if not hits:
        raise FileNotFoundError(f"No se encontró {name} dentro de {directory}")
    return hits[0]


def load(directory):
    with np.load(find(directory, "train.npz")) as tr:
        X, Y = tr["X"].astype(np.float32), tr["Y"].astype(np.float32)
        times = pd.to_datetime(tr["times"].astype(str), format="%Y%m%d%H")
    with np.load(find(directory, "static.npz")) as st:
        static = {k: st[k] for k in ("dem", "gfs_lats", "gfs_lons", "wrf_lats", "wrf_lons")}
    if not times.is_monotonic_increasing or not times.is_unique:
        raise ValueError("Las horas deben ser crecientes y únicas.")
    return X, Y, times, static


def cut_rows(name, times, gap_days=GAP_DAYS):
    if name == "final":
        return np.arange(len(times)), np.array([], dtype=int)
    start, end = (pd.Timestamp(v) for v in CUTS[name])
    hours = times.hour.to_numpy()
    train = np.flatnonzero(times < start - pd.Timedelta(days=gap_days))
    valid = np.flatnonzero((times >= start) & (times < end) & (hours % 3 == 0))
    if not len(valid) or not len(train):
        raise ValueError(f"El corte {name} necesita entrenamiento y validación.")
    return train, valid


class EvalCut:
    """Validation targets, climatology and case thresholds of one temporal cut."""

    def __init__(self, name, Y, times, static):
        self.name = name
        self.train, self.valid = cut_rows(name, times)
        hours = times.hour.to_numpy()
        tr_hours = hours[self.train]
        clim = np.stack([Y[self.train][tr_hours == h].mean(0) if (tr_hours == h).any() else Y[self.train].mean(0)
                         for h in range(24)]).astype(np.float32)
        cold = np.stack([np.quantile(Y[self.train][tr_hours == h][..., 1], 0.10, axis=0)
                         if (tr_hours == h).any() else np.quantile(Y[self.train][..., 1], 0.10, axis=0)
                         for h in range(24)])
        self.truth, self.hv = Y[self.valid], hours[self.valid]
        self.climate = clim[self.hv]
        self.cold_threshold = cold[self.hv]
        self.days = times[self.valid].strftime("%Y-%m-%d").to_numpy()
        self.dem = np.asarray(static["dem"], np.float32)


def pair_accuracy(true, pred, clim, hours, days, h1, h2, threshold, mask=None):
    """Same cell and day, hour h1 vs h2: does the model order them like WRF?"""
    hits, atypical = [], []
    for day in np.unique(days):
        a = np.flatnonzero((days == day) & (hours == h1))
        b = np.flatnonzero((days == day) & (hours == h2))
        if not len(a) or not len(b):
            continue
        dt, dp, dc = true[b[0]] - true[a[0]], pred[b[0]] - pred[a[0]], clim[b[0]] - clim[a[0]]
        m = np.abs(dt) >= threshold
        if mask is not None:
            m &= mask
        hit = np.sign(dp) == np.sign(dt)
        hits.append(hit[m])
        atypical.append(hit[m & (np.sign(dc) != np.sign(dt))])
    hits, atypical = np.concatenate(hits or [[]]), np.concatenate(atypical or [[]])
    return (float(hits.mean()) if hits.size else np.nan, float(atypical.mean()) if atypical.size else np.nan,
            int(atypical.size))


def metrics(cut, pred):
    truth, clim = cut.truth, cut.climate
    error = pred.astype(np.float64) - truth
    rmse = np.sqrt(np.mean(error**2, axis=(0, 1, 2)))
    clim_rmse = np.sqrt(np.mean((clim.astype(np.float64) - truth) ** 2, axis=(0, 1, 2)))
    e_t = error[..., 1]
    cold = truth[..., 1] <= cut.cold_threshold
    frost, frost_pred = truth[..., 1] <= FROST_K, pred[..., 1] <= FROST_K
    high = cut.dem >= 3000
    speed_t, speed_p, speed_c = (np.hypot(a[..., 2], a[..., 3]) for a in (truth, pred, clim))
    midday = np.isin(cut.hv, (15, 18))
    speed_err = (speed_p - speed_t)[midday][:, high] if midday.any() and high.any() else np.array([np.nan])
    t_acc, t_atyp, t_n = pair_accuracy(truth[..., 1], pred[..., 1], clim[..., 1], cut.hv, cut.days, 9, 12, 1.0)
    w_acc, w_atyp, w_n = pair_accuracy(speed_t, speed_p, speed_c, cut.hv, cut.days, 15, 18, 1.5, high)
    return {
        "score": float(1 - np.mean(rmse / OFFICIAL_RMSE)),
        "skill_vs_clim_corte": float(1 - np.mean(rmse / clim_rmse)),
        **{f"rmse_{v}": float(r) for v, r in zip(VARIABLES, rmse)},
        "rmse_T_frio_anomalo": float(np.sqrt(np.mean(e_t[cold] ** 2))) if cold.any() else np.nan,
        "sesgo_T_frio_anomalo": float(np.mean(e_t[cold])) if cold.any() else np.nan,
        "pod_helada": float((frost & frost_pred).sum() / frost.sum()) if frost.any() else np.nan,
        "far_helada": float((frost_pred & ~frost).sum() / frost_pred.sum()) if frost_pred.any() else np.nan,
        "rmse_velocidad_altura_mediodia": float(np.sqrt(np.nanmean(speed_err ** 2))),
        "acierto_T_09_vs_12": t_acc, "acierto_T_atipicos": t_atyp, "n_T_atipicos": t_n,
        "acierto_viento_15_vs_18": w_acc, "acierto_viento_atipicos": w_atyp, "n_viento_atipicos": w_n,
    }


def table_score(R_true, R_pred):
    """Official score formula on rows of residuals already divided by the denominators (all cells)."""
    return float(1 - np.mean(np.sqrt(np.mean((R_pred - R_true) ** 2, axis=0))))


# ----------------------------------------------------------------------------- CNN data
def recent_rows(times, rows, days):
    """Training rows within the last `days` days of the training period."""
    rows = np.asarray(rows)
    t = times[rows]
    return rows[t >= t.max() - pd.Timedelta(days=float(days))]


def sample_probs(times, rows, half_life_days):
    """Recency weighting: a row loses half its weight every `half_life_days` before the last training hour."""
    t = times[np.asarray(rows)]
    age = (t.max() - t) / pd.Timedelta(days=1)
    w = 0.5 ** (np.asarray(age, dtype=float) / float(half_life_days))
    return w / w.sum()


class CnnData:
    """Normalized 5-frame windows (offsets -2..2) and targets of one cut, kept on device.
    recent_days: baseline climatology from the last days of the training rows."""

    def __init__(self, ev, X, Y, times, static, device, Yt=None, placebo=None, seed=0, recent_days=None):
        hours = times.hour.to_numpy()
        self.ev, self.device, self.static, self.times = ev, device, static, times
        self.stats = statistics(X, Y, hours, ev.train,
                                clim_rows=recent_rows(times, ev.train, recent_days) if recent_days else None)
        idx = offset_index(times)
        rng = np.random.default_rng(seed)
        if placebo == "dinamica":
            random_rows = rng.integers(0, len(times), size=idx.shape)
            random_rows[:, T_POS] = idx[:, T_POS]
            idx = random_rows
        self.perm = rng.permutation(np.asarray(static["dem"]).size) if placebo == "relieve" else None
        self.W = torch.tensor((X[idx] - self.stats["mu"]) / self.stats["sd"], device=device)
        self.Yt = Yt if Yt is not None else torch.tensor(Y, device=device)
        self.H = torch.tensor(hours, device=device)
        self.CLIM = torch.tensor(self.stats["clim"], device=device)
        self.ASD = torch.tensor(self.stats["anom_sd"], device=device)
        self.grid = sampling_grid(static["gfs_lats"], static["gfs_lons"], static["wrf_lats"], static["wrf_lons"])
        self.dem = np.asarray(static["dem"], np.float32)
        self.gamma0 = fit_lapse(X, Y, static, ev.train)

    def fixed(self, relief):
        ch = fixed_channels(self.dem, relief)
        if self.perm is not None and ch.shape[1] > 1:
            flat = ch.reshape(1, ch.shape[1], -1).clone()
            flat[:, 1:] = flat[:, 1:, torch.as_tensor(self.perm)]
            ch = flat.reshape(ch.shape)
        return ch

    def physics(self):
        ph = physics_dict(self.stats, self.dem, self.gamma0)
        if self.perm is not None:
            ph["dz"] = ph["dz"].reshape(-1)[self.perm].reshape(self.dem.shape)
        return ph

    def fit(self, cfg, kw, seed, rows=None):
        rows = self.ev.train if rows is None else rows
        p = sample_probs(self.times, rows, cfg["half_life"]) if cfg.get("half_life") else None
        return train_one(self.W, self.Yt, self.H, self.CLIM, self.ASD, rows, cfg, seed, self.grid,
                         self.fixed(cfg["relief"]), self.device, physics=self.physics() if cfg["physics"] else None,
                         sample_p=p, **kw)

    def predict(self, model, rows=None, W=None, H=None):
        rows = self.ev.valid if rows is None else rows
        W = self.W if W is None else W
        H = self.H if H is None else H
        parts = []
        with torch.no_grad():
            for s in range(0, len(rows), 128):
                b = torch.tensor(rows[s:s + 128], device=self.device)
                parts.append((self.CLIM[H[b]] + model(W[b], H[b].float()) * self.ASD).cpu().numpy())
        pred = np.concatenate(parts)
        pred[..., 0] = np.clip(pred[..., 0], 0, 100)
        return pred


def cnn_config(p, physics):
    ventana = p["ventana"]
    offsets = WINDOWS[ventana] if isinstance(ventana, str) else (WINDOWS["pasado3"] if int(ventana) == 3 else WINDOWS["actual"])
    cfg = {"relief": CHANNEL_SETS[p["canales"]], "hour": bool(p["hora"]), "frames": len(offsets),
           "offsets": offsets, "physics": bool(physics), "arch": p.get("arquitectura", "starter"),
           "static_ch": int(p.get("estatico", 8)), "cell_linear": bool(p.get("lineal_celda", False)),
           "kan_head": bool(p.get("cabeza_kan", False)),
           "half_life": p.get("vida_media_dias"), "recent_days": p.get("clim_reciente_dias")}
    train = dict(width=int(p["ancho"]), epochs=int(p["epocas"]), batch=int(p["lote"]), lr=float(p["lr"]),
                 weight_decay=float(p["weight_decay"]), wind_weight=float(p["peso_viento"]),
                 loss=p.get("perdida", "anomalia"))
    return cfg, train


def n_inputs(model, p, sets):
    if model in CNN_MODELS:
        return 4 * len(cnn_config(p, False)[0]["offsets"]) + 2 * int(bool(p["hora"])) + 1 + len(CHANNEL_SETS[p["canales"]])
    return len(sets[p["conjunto"]])


def tabular_data(ev, X, Y, times, static, placebo=None, cells=None):
    return make_table(X, Y, times, static, ev.train, ev.valid, cells or CELLS_PER_HOUR, seed=2026, placebo=placebo)


def fit_predict(model, p, seed, ev, data, sets, device, threads=1):
    """Train on the cut's training rows, predict its validation hours: (n_valid, 70, 35, 4)."""
    if model in CNN_MODELS:
        cfg, kw = cnn_config(p, model in ("cnn_fisica", "unet_fisica"))
        net = data.fit(cfg, kw, seed)
        return data.predict(net), net
    cols = [FEATURES.index(f) for f in sets[p["conjunto"]]]
    tm = TabularModel(model, p, seed, threads, device).fit(data["Xtr"][:, cols], data["Rtr"], data["Atr"], data["gamma"])
    R = tm.predict(data["Xva"][:, cols], data["Ava"])
    pred = (data["Bva"] + R * OFFICIAL_RMSE).reshape(len(ev.valid), *ev.dem.shape, 4)
    pred[..., 0] = np.clip(pred[..., 0], 0, 100)
    return pred, tm


# ----------------------------------------------------------------------------- variable selection
def _lgb_fit(X, r, threads, seed=0, params=None):
    import lightgbm as lgb
    p = dict(LGB_DEFAULT, **(params or {}))
    m = lgb.LGBMRegressor(**p, subsample_freq=1, random_state=seed, n_jobs=threads, verbose=-1)
    return m.fit(X, r).booster_


def describe(table, n=40000, seed=0, mi=True):
    """8.1 Spearman correlation and mutual information of each variable with each residual."""
    from sklearn.feature_selection import mutual_info_regression
    rng = np.random.default_rng(seed)
    idx = rng.choice(len(table["Xtr"]), size=min(n, len(table["Xtr"])), replace=False)
    Xs = pd.DataFrame(table["Xtr"][idx], columns=FEATURES)
    R = pd.DataFrame(table["Rtr"][idx], columns=VARIABLES)
    ranks = Xs.rank()
    out = pd.DataFrame({"variable": FEATURES, "familia": [FAMILY_OF[f] for f in FEATURES]})
    for v in VARIABLES:
        rv = R[v].rank()
        out[f"rho_{v}"] = [ranks[f].corr(rv) if Xs[f].std() > 0 else 0.0 for f in FEATURES]
    if mi:
        sub = idx[: min(15000, len(idx))]
        for k, v in enumerate(VARIABLES):
            out[f"mi_{v}"] = mutual_info_regression(table["Xtr"][sub], table["Rtr"][sub, k], n_neighbors=3,
                                                    random_state=seed)
    return out


def boruta(table, threads, n_iter=None, n=60000, seed=0):
    """8.2 Boruta with LightGBM: does each variable beat the best shuffled copy?"""
    n_iter = n_iter or (3 if QUICK else 12)
    rng = np.random.default_rng(seed)
    idx = rng.choice(len(table["Xtr"]), size=min(n, len(table["Xtr"])), replace=False)
    X, R = table["Xtr"][idx], table["Rtr"][idx]
    hits = np.zeros((len(FEATURES), 4))
    small = dict(n_estimators=15 if QUICK else 150, num_leaves=15 if QUICK else 31, learning_rate=0.1)
    for it in range(n_iter):
        shadow = np.column_stack([rng.permutation(X[:, j]) for j in range(X.shape[1])])
        Xb = np.hstack([X, shadow])
        for v in range(4):
            imp = _lgb_fit(Xb, R[:, v], threads, seed + it, small).feature_importance("gain")
            hits[:, v] += imp[: len(FEATURES)] > imp[len(FEATURES):].max()
    rate = hits / n_iter
    out = pd.DataFrame(rate, columns=[f"tasa_{v}" for v in VARIABLES])
    out.insert(0, "variable", FEATURES)
    out["tasa_max"] = rate.max(1)
    out["pasa_boruta"] = out.tasa_max >= 0.5
    return out


def importance(tables, threads, seed=0, n_shap=20000):
    """8.3 Permutation (drop of the official score on the validation hours) and TreeSHAP per cut."""
    rng = np.random.default_rng(seed)
    rows = []
    for name, t in tables.items():
        Rva = t["Rva"]
        boosters = [_lgb_fit(t["Xtr"], t["Rtr"][:, v], threads, seed + v) for v in range(4)]
        Xva = t["Xva"]
        pred = np.column_stack([b.predict(Xva, num_threads=threads) for b in boosters])
        base = table_score(Rva, pred)
        drop = []
        for j in range(len(FEATURES)):
            Xp = Xva.copy()
            Xp[:, j] = rng.permutation(Xp[:, j])
            pp = np.column_stack([b.predict(Xp, num_threads=threads) for b in boosters])
            drop.append(base - table_score(Rva, pp))
        sub = rng.choice(len(Xva), size=min(n_shap, len(Xva)), replace=False)
        shap = np.column_stack([np.abs(b.predict(Xva[sub], pred_contrib=True, num_threads=threads)[:, :-1]).mean(0)
                                for b in boosters])
        for j, f in enumerate(FEATURES):
            rows.append({"corte": name, "variable": f, "caida_score": drop[j],
                         **{f"shap_{v}": shap[j, k] for k, v in enumerate(VARIABLES)}})
    df = pd.DataFrame(rows)
    wide = df.pivot_table(index="variable", columns="corte", values="caida_score")
    wide.columns = [f"caida_score_{c}" for c in wide.columns]
    shap_mean = df.groupby("variable")[[f"shap_{v}" for v in VARIABLES]].mean()
    out = wide.join(shap_mean)
    out["caida_media"] = wide.mean(1)
    out["shap_total"] = shap_mean.sum(1) / 4
    out["familia"] = [FAMILY_OF[f] for f in out.index]
    return out.sort_values(["caida_media", "shap_total"], ascending=False).reset_index()


def vif_entry(table, order, rho_max=0.8, vif_max=5.0, n=30000, seed=0):
    """8.4 Variables enter by importance; one enters only if |rho| < rho_max with every chosen
    variable and its VIF against them stays below vif_max."""
    rng = np.random.default_rng(seed)
    idx = rng.choice(len(table["Xtr"]), size=min(n, len(table["Xtr"])), replace=False)
    Z = table["Xtr"][idx].astype(np.float64)
    std = Z.std(0)
    Z = (Z - Z.mean(0)) / np.where(std > 0, std, 1)
    C = np.corrcoef(Z, rowvar=False)
    chosen, log = [], []
    for f in order:
        j = FEATURES.index(f)
        if std[j] <= 1e-9:
            log.append({"variable": f, "resultado": "fuera", "motivo": "constante"})
            continue
        if chosen:
            cj = [FEATURES.index(c) for c in chosen]
            rho = np.abs(C[j, cj])
            k = int(np.argmax(rho))
            if rho[k] >= rho_max:
                log.append({"variable": f, "resultado": "fuera", "motivo": f"|ρ| = {rho[k]:.2f} con {chosen[k]}"})
                continue
            Css = C[np.ix_(cj, cj)]
            c = C[cj, j]
            r2 = float(c @ np.linalg.pinv(Css) @ c)
            vif = 1 / max(1e-9, 1 - r2)
            if vif >= vif_max:
                log.append({"variable": f, "resultado": "fuera", "motivo": f"VIF = {vif:.1f}"})
                continue
        chosen.append(f)
        log.append({"variable": f, "resultado": "entra", "motivo": ""})
    return chosen, pd.DataFrame(log)


def score_curve(tables, evs, entered, threads, ks=None):
    """8.5 Validated score (LightGBM with fixed parameters) as a function of the number of variables."""
    if ks is None:
        ks = [2, 4, 6, 8, 10, 12, 16, 20, 24, 32] if not QUICK else [2, 4]
    ks = sorted({k for k in ks if k < len(entered)} | {len(entered)})
    rows = []
    for k in ks:
        cols = [FEATURES.index(f) for f in entered[:k]]
        row = {"k": k}
        for name, t in tables.items():
            boosters = [_lgb_fit(t["Xtr"][:, cols], t["Rtr"][:, v], threads, v) for v in range(4)]
            R = np.column_stack([b.predict(t["Xva"][:, cols], num_threads=threads) for b in boosters])
            ev = evs[name]
            pred = (t["Bva"] + R * OFFICIAL_RMSE).reshape(len(ev.valid), *ev.dem.shape, 4)
            pred[..., 0] = np.clip(pred[..., 0], 0, 100)
            row[f"score_{name}"] = metrics(ev, pred)["score"]
        rows.append(row)
    df = pd.DataFrame(rows)
    df["media"] = df[[c for c in df.columns if c.startswith("score_")]].mean(1)
    return df


def originals_vs_derived(tables, evs, sets, threads):
    """8.7 Ridge and LightGBM with only the original variables, only derived ones and the final set."""
    groups = {"originales": ORIGINAL_FEATURES, "derivadas": [f for f in FEATURES if f not in ORIGINAL_FEATURES],
              "set final (mixto_vif)": sets["mixto_vif"]}
    rows = []
    for gname, feats in groups.items():
        for model, p in (("ridge", {"alpha": 10.0}), ("lightgbm", LGB_DEFAULT)):
            row = {"variables": gname, "n": len(feats), "modelo": NAMES[model]}
            for name, t in tables.items():
                pred, _ = fit_predict(model, dict(p, conjunto="_g"), 0, evs[name], t, {"_g": feats}, "cpu", threads)
                row[f"score_{name}"] = metrics(evs[name], pred)["score"]
            rows.append(row)
    df = pd.DataFrame(rows)
    df["media"] = df[[c for c in df.columns if c.startswith("score_")]].mean(1)
    return df


def decision_table(desc, bor, imp, vif_log, sets):
    d = imp[["variable", "familia", "caida_media", "shap_total"]].merge(bor[["variable", "tasa_max", "pasa_boruta"]],
                                                                       on="variable")
    d = d.merge(vif_log.rename(columns={"resultado": "vif", "motivo": "motivo_vif"}), on="variable", how="left")
    d["en_set_final"] = d.variable.isin(sets["mixto_vif"])

    def reason(r):
        if r.en_set_final:
            return "entra: aporta en la validación temporal y no repite a otra más importante"
        if not r.pasa_boruta:
            return "fuera: no supera a sus copias barajadas (Boruta)"
        if r.vif == "fuera":
            return f"fuera por redundancia: {r.motivo_vif}"
        return "fuera: entra con VIF pero queda después del punto en que la curva deja de mejorar"
    d["decision"] = d.apply(reason, axis=1)
    return d


# ----------------------------------------------------------------------------- Optuna
def suggest(trial, model, sets):
    q = QUICK
    if model in UNET_MODELS:
        return dict(
            arquitectura="unet",
            canales=trial.suggest_categorical("canales", list(CHANNEL_SETS)),
            hora=trial.suggest_categorical("hora", [True, False]),
            ventana=trial.suggest_categorical("ventana", list(WINDOWS)),
            ancho=trial.suggest_categorical("ancho", [8, 16] if q else [32, 48, 64]),
            estatico=trial.suggest_categorical("estatico", [8, 16, 32]),
            lineal_celda=trial.suggest_categorical("lineal_celda", [True, False]),
            perdida=trial.suggest_categorical("perdida", ["anomalia", "score"]),
            lr=trial.suggest_float("lr", 3e-4, 3e-3, log=True),
            weight_decay=trial.suggest_float("weight_decay", 1e-5, 1e-3, log=True),
            epocas=trial.suggest_categorical("epocas", [1, 2] if q else [30, 50, 80]),
            lote=trial.suggest_categorical("lote", [32] if q else [16, 32]),
            peso_viento=trial.suggest_categorical("peso_viento", [1.0, 1.5]),
        )
    if model in CNN_MODELS:
        return dict(
            canales=trial.suggest_categorical("canales", list(CHANNEL_SETS)),
            hora=trial.suggest_categorical("hora", [True, False]),
            ventana=trial.suggest_categorical("ventana", list(WINDOWS)),
            ancho=trial.suggest_categorical("ancho", [8, 16] if q else [32, 64, 96, 128]),
            lr=trial.suggest_float("lr", 5e-4, 5e-3, log=True),
            weight_decay=trial.suggest_float("weight_decay", 1e-5, 1e-3, log=True),
            epocas=trial.suggest_categorical("epocas", [1, 2] if q else [15, 25, 40, 60]),
            lote=trial.suggest_categorical("lote", [32, 64] if q else [16, 32, 64]),
            peso_viento=trial.suggest_categorical("peso_viento", [1.0, 1.5, 2.0]),
        )
    allowed = [s for s in sets if model not in VIF_ONLY or s.startswith("mixto_vif")]
    p = {"conjunto": trial.suggest_categorical("conjunto", allowed)}
    if model == "ridge":
        p["alpha"] = trial.suggest_float("alpha", 1e-2, 1e3, log=True)
        return p
    if model == "lightgbm":
        p.update(n_estimators=trial.suggest_categorical("n_estimators", [10, 20] if q else [200, 400, 600]),
                 learning_rate=trial.suggest_float("learning_rate", 0.02, 0.15, log=True),
                 num_leaves=trial.suggest_categorical("num_leaves", [7, 15] if q else [31, 63, 127]),
                 min_child_samples=trial.suggest_categorical("min_child_samples", [20, 100, 400]),
                 subsample=trial.suggest_float("subsample", 0.6, 1.0),
                 colsample_bytree=trial.suggest_float("colsample_bytree", 0.5, 1.0),
                 reg_lambda=trial.suggest_float("reg_lambda", 1e-3, 10.0, log=True))
        return p
    p.update(lr=trial.suggest_float("lr", 3e-4, 3e-3, log=True),
             weight_decay=trial.suggest_float("weight_decay", 1e-6, 1e-3, log=True),
             epocas=trial.suggest_categorical("epocas", [1] if q else [8, 15, 25, 40]),
             lote=trial.suggest_categorical("lote", [256, 1024] if q else [1024, 4096]))
    if model in ("mlp", "mlp_fisica", "mlp_kan"):
        p.update(capas=trial.suggest_categorical("capas", [1, 2, 3]),
                 ancho=trial.suggest_categorical("ancho", [16, 32] if q else [64, 128, 256, 512]),
                 activacion=trial.suggest_categorical("activacion", ["silu", "relu"]),
                 dropout=trial.suggest_categorical("dropout", [0.0, 0.1, 0.2]))
    if model in ("mlp_kan", "kan_fisica", "kan_2capas"):
        p.update(base_kan=trial.suggest_categorical("base_kan", ["bspline", "chebyshev"]),
                 grilla=trial.suggest_categorical("grilla", [3, 5, 8]),
                 grado=trial.suggest_categorical("grado", [3, 4, 6]))
    elif model == "kan_bspline":
        p.update(base_kan="bspline", grilla=trial.suggest_categorical("grilla", [3, 5, 8, 12]))
    elif model == "kan_chebyshev":
        p.update(base_kan="chebyshev", grado=trial.suggest_categorical("grado", [3, 4, 6, 8]))
    if model in ("mlp_kan", "kan_bspline", "kan_chebyshev", "kan_fisica", "kan_2capas"):
        p.update(lam_suave=trial.suggest_float("lam_suave", 1e-4, 1e-1, log=True))
    if model == "kan_2capas":
        p.update(ocultas=trial.suggest_categorical("ocultas", [4, 8, 16]),
                 lam_l1=trial.suggest_float("lam_l1", 1e-5, 1e-2, log=True))
    return p


def search_seeds(model, seeds):
    return [0] if model in ("ridge", "lightgbm") else list(seeds)


def make_objective(model, evs, datas, sets, seeds, device, threads=1, deadline=None, stop_file=None, temporada=False):
    """deadline (cap) or stop_file (plateau detected by the notebook): the study stops and a trial in
    progress is pruned before its next fit, so a phase ends within one training."""
    import optuna

    def objective(trial):
        p = suggest(trial, model, sets)
        cut_data = datas
        if temporada:
            # seasonal options of notebook 04: half-life of the recency weights and recent baseline (0 = off)
            p["vida_media_dias"] = trial.suggest_categorical("vida_media_dias", [0, 60, 30, 15]) or None
            p["clim_reciente_dias"] = trial.suggest_categorical("clim_reciente_dias", [0, 30]) or None
            cut_data = datas[p["clim_reciente_dias"] or 0]
        trial.set_user_attr("parametros", p)
        rows = []
        for ev, d in zip(evs, cut_data):
            for seed in search_seeds(model, seeds):
                if (deadline is not None and time.time() > deadline) or (stop_file and Path(stop_file).exists()):
                    trial.study.stop()
                    raise optuna.TrialPruned("fase terminada")
                pred, _ = fit_predict(model, p, seed, ev, d, sets, device, threads)
                rows.append({"corte": ev.name, "semilla": seed, **metrics(ev, pred)})
        df = pd.DataFrame(rows)
        if not np.isfinite(df.score).all():
            raise RuntimeError("predicción no finita")
        for c, v in df.groupby("corte").score.mean().items():
            trial.set_user_attr(f"score_{c}", float(v))
        trial.set_user_attr("rango_semillas", float(df.groupby("corte").score.agg(lambda v: v.max() - v.min()).max()))
        trial.set_user_attr("entradas", n_inputs(model, p, sets))
        for col in df.columns.drop(["corte", "semilla", "score"]):
            trial.set_user_attr(col, float(df[col].mean()))
        return float(df.score.mean())
    return objective


def storage(path):
    import optuna
    try:
        from optuna.storages.journal import JournalFileBackend
        backend = JournalFileBackend(str(path))
    except ImportError:
        from optuna.storages import JournalFileStorage
        backend = JournalFileStorage(str(path))
    return optuna.storages.JournalStorage(backend)


UNET_ANCHOR = dict(arquitectura="unet", canales="dem_relieve", hora=True, ventana="centrada3", ancho=48, estatico=16,
                   lineal_celda=True, perdida="score", lr=1e-3, weight_decay=1e-4, epocas=50, lote=32, peso_viento=1.0)


def anchors(model, sets):
    """Trials queued first: the starter and the starter with relief for the CNNs; a default U-Net."""
    shrink = (lambda p: dict(p, ancho=8, epocas=1, lote=32)) if QUICK else dict
    if model in UNET_MODELS:
        return [shrink(UNET_ANCHOR), shrink(dict(UNET_ANCHOR, lineal_celda=False))]
    if model not in CNN_MODELS:
        return []
    return [shrink(STARTER_PARAMS), shrink(R1_PARAMS)]


def run_search(model, minutes, processes, gpus, data_dir, sets_path, seeds, folder="busqueda", prefix="",
               poll=None, patience_min=None, patience_frac=0.4, temporada=False):
    """Launch `processes` workers for one model and follow the study. The phase ends when the best score
    has not improved by MIN_IMPROVE during max(patience_min, patience_frac x elapsed time) (plateau), or
    at the safety cap `minutes`. Workers stop cleanly through a flag file."""
    import optuna
    Path(folder).mkdir(exist_ok=True)
    journal, name = f"{folder}/{prefix}{model}.log", f"{prefix}{model}"
    stop_file = Path(f"{folder}/{prefix}{model}.parar")
    stop_file.unlink(missing_ok=True)
    study = optuna.create_study(direction="maximize", study_name=name, storage=storage(journal), load_if_exists=True)
    sets = json.loads(Path(sets_path).read_text())
    if not study.trials:
        for p in anchors(model, sets):
            study.enqueue_trial(p)
    procs, end = [], time.time() + minutes * 60
    for i in range(processes):
        env = dict(os.environ, OMP_NUM_THREADS="1", MKL_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1")
        env["CUDA_VISIBLE_DEVICES"] = str(i % gpus) if (gpus and model in GPU_MODELS) else ""
        log = open(f"{folder}/{prefix}{model}_trabajador_{i}.log", "w")
        procs.append((subprocess.Popen(
            [sys.executable, str(Path(__file__).resolve()), "buscar", "--modelo", model, "--datos", data_dir,
             "--almacen", journal, "--estudio", name, "--minutos", str(minutes), "--fin", str(end),
             "--parar", str(stop_file), "--semilla", str(i), "--sets", sets_path, "--semillas", *map(str, seeds),
             *(["--temporada"] if temporada else [])],
            stdout=log, stderr=subprocess.STDOUT, env=env), log))
    began = time.time()
    poll = poll or (5 if QUICK else 30)
    patience_min = patience_min if patience_min is not None else (0.2 if QUICK else 15.0)
    reference, last_gain, reason = -np.inf, began, "tope de seguridad"
    while any(p.poll() is None for p, _ in procs):
        time.sleep(poll)
        done = [t for t in optuna.load_study(study_name=name, storage=storage(journal)).trials if t.state.name == "COMPLETE"]
        best = max((t.value for t in done), default=float("nan"))
        now = time.time()
        if done and best > reference + MIN_IMPROVE:
            reference, last_gain = best, now
        elapsed = (now - began) / 60
        quiet = (now - last_gain) / 60
        if not stop_file.exists() and done and elapsed >= patience_min and quiet >= max(patience_min, patience_frac * elapsed):
            stop_file.write_text(f"sin mejora de {MIN_IMPROVE} en {quiet:.1f} min")
            reason = f"estancamiento ({quiet:.1f} min sin mejorar {MIN_IMPROVE})"
        print(f"{NAMES[model]:>22} · {elapsed:5.1f} min · {len(done)} pruebas · mejor {best:.4f} · "
              f"{quiet:4.1f} min sin mejora{' · deteniendo' if stop_file.exists() else ''}", flush=True)
    for _, log in procs:
        log.close()
    codes = [p.returncode for p, _ in procs]
    study = optuna.load_study(study_name=name, storage=storage(journal))
    print(f"{NAMES[model]}: fin por {reason} a los {(time.time() - began) / 60:.1f} min", flush=True)
    return study, codes


# ----------------------------------------------------------------------------- jobs (June, placebos)
def run_jobs(jobs, processes, gpus, folder, poll=None):
    """jobs: dicts with nombre, args (for 'evaluar') and gpu. At most `processes` run at once."""
    Path(folder).mkdir(parents=True, exist_ok=True)
    pending, running, codes, k = list(jobs), [], {}, 0
    poll = poll or (2 if QUICK else 10)
    while pending or running:
        while pending and len(running) < processes:
            job = pending.pop(0)
            threads = str(job.get("hilos", 1))
            env = dict(os.environ, OMP_NUM_THREADS=threads, MKL_NUM_THREADS=threads, OPENBLAS_NUM_THREADS=threads)
            env["CUDA_VISIBLE_DEVICES"] = str(k % gpus) if (gpus and job["gpu"]) else ""
            k += int(bool(job["gpu"]))
            log = open(Path(folder) / f"{job['nombre']}.log", "w")
            proc = subprocess.Popen([sys.executable, str(Path(__file__).resolve()), "evaluar", *job["args"]],
                                    stdout=log, stderr=subprocess.STDOUT, env=env)
            running.append((job, proc, log))
        time.sleep(poll)
        for item in running[:]:
            job, proc, log = item
            if proc.poll() is not None:
                running.remove(item)
                log.close()
                codes[job["nombre"]] = proc.returncode
    return codes


def job(model, params, cut, seed, folder, data_dir, sets_path, placebo="ninguno", threads=1, tag=""):
    name = f"{cut}_{model}{tag}_{placebo}_s{seed}"
    pfile = Path(folder) / f"{name}_params.json"
    Path(folder).mkdir(parents=True, exist_ok=True)
    pfile.write_text(json.dumps(params, default=float))
    return {"nombre": name, "gpu": model in GPU_MODELS, "hilos": threads, "salida": str(Path(folder) / name),
            "args": ["--modelo", model, "--params", str(pfile), "--corte", cut, "--semilla", str(seed),
                     "--salida", str(Path(folder) / name), "--datos", data_dir, "--sets", sets_path,
                     "--placebo", placebo, "--hilos", str(threads)]}


def read_job(job_):
    meta = json.loads(Path(job_["salida"] + ".json").read_text())
    return meta, np.load(job_["salida"] + ".npy")


def candidates_table(results, cut, preds):
    """results: rows (candidate, seed, metrics); preds: candidate -> seed-mean prediction."""
    rows = []
    for name, pred in preds.items():
        rows.append({"candidato": name, **metrics(cut, pred)})
    return pd.DataFrame(rows)


def choose(table):
    """Score first: the best mean June score wins; an exact tie goes to the simpler candidate."""
    t = table.assign(simple=[SIMPLICITY.get(c, 9 + c.count("+")) for c in table.candidato])
    return t.sort_values(["score", "simple"], ascending=[False, True]).candidato.iloc[0]


# ----------------------------------------------------------------------------- explainability helpers
def kan_curves(tm, features, table, top=6, target=1, n=200):
    """Additive KAN: curve of each variable for one target, in physical units of x and of the target."""
    layer = tm.net.kan
    cols = [FEATURES.index(f) for f in features]
    X = table["Xtr"][:, cols]
    lo, hi = np.percentile(X, 1, axis=0), np.percentile(X, 99, axis=0)
    curves = []
    dev = next(tm.net.parameters()).device
    with torch.no_grad():
        for i, f in enumerate(features):
            x = np.linspace(lo[i], hi[i], n).astype(np.float32)
            z = torch.tensor(np.clip((x - tm.mean[i]) / tm.std[i], -5, 5), device=dev)
            phi = layer.phi(z, i, target).cpu().numpy() * OFFICIAL_RMSE[target]
            curves.append({"variable": f, "x": x, "phi": phi, "amplitud": float(phi.max() - phi.min())})
    curves.sort(key=lambda c: -c["amplitud"])
    return curves[:top], curves


def fit_formula(x, y):
    """Best of linear, quadratic, logarithmic and smooth step for one curve (R²)."""
    from scipy.optimize import curve_fit
    forms = {
        "lineal": (lambda x, a, b: a * x + b, [1, 0]),
        "cuadratica": (lambda x, a, b, c: a * x**2 + b * x + c, [0, 1, 0]),
        "logaritmica": (lambda x, a, b: a * np.log(x - x.min() + 1) + b, [1, 0]),
        "escalon_suave": (lambda x, a, b, c, s: a * np.tanh((x - c) / s) + b, [np.ptp(y) / 2, np.mean(y),
                                                                               np.median(x), np.std(x) + 1e-6]),
    }
    best = None
    for name, (fun, p0) in forms.items():
        try:
            par, _ = curve_fit(fun, x, y, p0=p0, maxfev=4000)
            r2 = 1 - np.sum((fun(x, *par) - y) ** 2) / max(np.sum((y - y.mean()) ** 2), 1e-12)
            if best is None or r2 > best[2]:
                best = (name, par, r2, fun)
        except Exception:
            continue
    return best


def kan_formula_score(tm, features, table, ev, curves_all):
    """Score on the validation hours when every curve of the additive KAN is replaced by its formula."""
    cols = [FEATURES.index(f) for f in features]
    Xva = table["Xva"][:, cols]
    layer = tm.net.kan
    bias = layer.sesgo_salida().detach().cpu().numpy()
    R = np.tile(bias, (len(Xva), 1)).astype(np.float64)
    dev = next(tm.net.parameters()).device
    rows = []
    with torch.no_grad():
        for o in range(4):
            for i, f in enumerate(features):
                lo, hi = np.percentile(table["Xtr"][:, cols[i]], [1, 99])
                x = np.linspace(lo, hi, 200).astype(np.float32)
                z = torch.tensor(np.clip((x - tm.mean[i]) / tm.std[i], -5, 5), device=dev)
                phi = layer.phi(z, i, o).cpu().numpy()
                fit = fit_formula(x.astype(np.float64), phi.astype(np.float64))
                if fit is None:
                    continue
                name, par, r2, fun = fit
                R[:, o] += fun(np.clip(Xva[:, i], lo, hi).astype(np.float64), *par)
                rows.append({"objetivo": VARIABLES[o], "variable": f, "formula": name, "r2": r2,
                             "amplitud": float((phi.max() - phi.min()) * OFFICIAL_RMSE[o])})
    pred = (table["Bva"] + R * OFFICIAL_RMSE).reshape(len(ev.valid), *ev.dem.shape, 4)
    pred[..., 0] = np.clip(pred[..., 0], 0, 100)
    return metrics(ev, pred)["score"], pd.DataFrame(rows)


def kan_prune(tm, features, table, ev, threshold=0.05):
    """2-layer KAN: switch off first-layer edges whose curve varies less than threshold x the largest (5 %)."""
    cols = [FEATURES.index(f) for f in features]
    c1 = tm.net.c1
    dev = next(tm.net.parameters()).device
    rng = np.random.default_rng(0)
    sub = table["Xtr"][rng.choice(len(table["Xtr"]), size=min(5000, len(table["Xtr"])), replace=False)][:, cols]
    Z = torch.tensor(np.clip((sub - tm.mean) / tm.std, -5, 5), device=dev, dtype=torch.float32)
    n_out = c1.mascara.shape[0]
    imp = np.zeros((n_out, len(features)))
    with torch.no_grad():
        for o in range(n_out):
            for i in range(len(features)):
                imp[o, i] = float(c1.phi(Z[:, i], i, o).std())

    def score_now():
        R = tm.predict(table["Xva"][:, cols], table["Ava"])
        pred = (table["Bva"] + R * OFFICIAL_RMSE).reshape(len(ev.valid), *ev.dem.shape, 4)
        pred[..., 0] = np.clip(pred[..., 0], 0, 100)
        return metrics(ev, pred)["score"]
    before = score_now()
    mask = imp >= threshold * imp.max()
    with torch.no_grad():
        c1.mascara.copy_(torch.tensor(mask, dtype=torch.float32, device=dev))
    after = score_now()
    neurons = []
    for o in range(n_out):
        alive = np.argsort(-imp[o])[: min(5, int(mask[o].sum()))]
        neurons.append({"neurona": o, "aristas_vivas": int(mask[o].sum()),
                        "principales": ", ".join(features[i] for i in alive if mask[o, i])})
    survivors = [features[i] for i in range(len(features)) if mask[:, i].any()]
    return before, after, survivors, pd.DataFrame(neurons)


def cnn_permutation(data, model, cfg, seed=0):
    """CNN: score drop when each input is broken on the validation hours."""
    import copy
    ev = data.ev
    rng = np.random.default_rng(seed)
    v = torch.tensor(ev.valid, device=data.device)
    W, H = data.W[v], data.H[v]
    rows_local = np.arange(len(ev.valid))

    def score(Wm, Hm, net):
        return metrics(ev, data.predict(net, rows_local, Wm, Hm))["score"]
    base = score(W, H, model)
    out = [{"entrada": "ninguna (modelo completo)", "score": base}]
    for k, var in enumerate(VARIABLES):
        Wp = W.clone()
        Wp[..., k] = W[torch.tensor(rng.permutation(len(W)), device=data.device)][..., k]
        out.append({"entrada": f"GFS {var} (horas barajadas)", "score": score(Wp, H, model)})
    used = [o for o in cfg["offsets"] if o != 0]
    if used:
        Wp = W.clone()
        for o in used:
            Wp[:, ALL_OFFSETS.index(o)] = W[:, T_POS]
        out.append({"entrada": "horas vecinas de t (reemplazadas por t)", "score": score(Wp, H, model)})
    if cfg["hour"]:
        Hp = H[torch.tensor(rng.permutation(len(H)), device=data.device)]
        out.append({"entrada": "hora del día (barajada)", "score": score(W, Hp, model)})
    cells = torch.tensor(rng.permutation(ev.dem.size), device=data.device)
    for j, name in enumerate(["DEM"] + list(cfg["relief"])):
        net = copy.deepcopy(model)
        flat = net.fixed[0, j].reshape(-1).clone()
        net.fixed[0, j] = flat[cells].reshape(net.fixed.shape[-2:])
        out.append({"entrada": f"{name} (celdas barajadas)", "score": score(W, H, net)})
    df = pd.DataFrame(out)
    df["caida_score"] = base - df.score
    return df.sort_values("caida_score", ascending=False).reset_index(drop=True)


# ----------------------------------------------------------------------------- final training
def train_member(model, p, seeds, data, sets, folder, device, threads, label):
    """All labeled hours, several seeds. Returns the in-memory predictor function and the config."""
    X, Y, times, static = data
    hours = times.hour.to_numpy()
    rows = np.arange(len(times))
    if model in CNN_MODELS:
        cfg, kw = cnn_config(p, model in ("cnn_fisica", "unet_fisica"))
        stats = statistics(X, Y, hours, rows,
                           clim_rows=recent_rows(times, rows, cfg["recent_days"]) if cfg.get("recent_days") else None)
        sample_p = sample_probs(times, rows, cfg["half_life"]) if cfg.get("half_life") else None
        scale = np.asarray(p.get("escala_anomalia") or [1.0, 1.0, 1.0, 1.0], np.float32)
        W = torch.tensor((X[offset_index(times)] - stats["mu"]) / stats["sd"], device=device)
        Yt, H = torch.tensor(Y, device=device), torch.tensor(hours, device=device)
        CLIM, ASD = torch.tensor(stats["clim"], device=device), torch.tensor(stats["anom_sd"], device=device)
        grid = sampling_grid(static["gfs_lats"], static["gfs_lons"], static["wrf_lats"], static["wrf_lons"])
        fixed = fixed_channels(static["dem"], cfg["relief"])
        physics = physics_dict(stats, static["dem"], fit_lapse(X, Y, static, rows)) if cfg["physics"] else None
        nets = []
        for seed in seeds:
            began = time.time()
            nets.append((seed, train_one(W, Yt, H, CLIM, ASD, rows, cfg, seed, grid, fixed, device, physics=physics,
                                         sample_p=sample_p, **kw)))
            print(f"final · {NAMES[model]} · semilla {seed} · {time.time() - began:.0f} s", flush=True)
        meta = {"ancho": kw["width"], "parametros": p, "semillas": list(seeds), "modelo": model, "perdida": kw["loss"],
                "escala_anomalia": [float(v) for v in scale],
                "entrenamiento": f"{times[0]:%Y-%m-%d %H} a {times[-1]:%Y-%m-%d %H} UTC ({len(times)} horas)"}
        config = save_artifacts(folder, nets, label, cfg, stats, meta)

        SCALE = torch.tensor(scale, device=device)

        def predict_mem(W5raw, hrs):
            x = torch.tensor((W5raw - stats["mu"]) / stats["sd"], dtype=torch.float32, device=device)
            h = torch.tensor(hrs, device=device)
            with torch.no_grad():
                out = [(CLIM[h[s:s + 128]] + torch.stack([m(x[s:s + 128], h[s:s + 128].float()) for _, m in nets]).mean(0)
                        * ASD * SCALE).cpu().numpy() for s in range(0, len(x), 128)]
            return np.concatenate(out)
        return predict_mem, config
    feats = sets[p["conjunto"]]
    table = make_table(X, Y, times, static, rows, None, CELLS_PER_HOUR, seed=2026)
    cols = [FEATURES.index(f) for f in feats]
    models = []
    for seed in seeds:
        began = time.time()
        models.append(TabularModel(model, p, seed, threads, device).fit(table["Xtr"][:, cols], table["Rtr"], table["Atr"],
                                                                        table["gamma"]))
        print(f"final · {NAMES[model]} · semilla {seed} · {time.time() - began:.0f} s", flush=True)
    member = TabularMember(model, p, feats, static, table["clim"], models, device, table["gamma"])
    config = member.save(folder, {"etiqueta": label, "entrenamiento":
                                  f"{times[0]:%Y-%m-%d %H} a {times[-1]:%Y-%m-%d %H} UTC ({len(times)} horas)"})
    return member.predict_windows, config


def final_training(members, best_params, seeds, data, data_dir, models_dir, submission_path, sets, device,
                   threads, label):
    """members: model names (one, or several for an ensemble). Writes models/ and the submission by
    reloading the artifacts with Predictor; parity compares with the in-memory models."""
    import shutil
    models_dir = Path(models_dir)
    if models_dir.exists():
        shutil.rmtree(models_dir)
    models_dir.mkdir(parents=True)
    _, _, _, static = data
    mems, folders = [], []
    for k, m in enumerate(members, 1):
        model, params = m if isinstance(m, (tuple, list)) else (m, best_params[m])
        folder = f"miembro_{k}_{model}"
        fn, _ = train_member(model, params, seeds, data, sets, models_dir / folder, device, threads, model)
        mems.append(fn)
        folders.append(folder)
    (models_dir / "config.json").write_text(json.dumps(
        {"elegido": label, "miembros": folders, "pesos_miembros": [1.0] * len(folders),
         "contrato": "Predictor(models, static).predict(X, times): X (N,17,13,4) GFS horario consecutivo; "
                     "times 'YYYYMMDDHH' UTC -> (N,70,35,4), fila 0 = sur"}, indent=2, ensure_ascii=False))

    with np.load(find(data_dir, "test.npz")) as te:
        Xte, tte = te["X"].astype(np.float32), te["times"].astype(str)
    predictor = Predictor(models_dir, static, device=device)
    P = predictor.predict(Xte, tte)
    W5, hrs = windows(Xte, tte, ALL_OFFSETS), utc_hours(tte)
    mem = np.mean([fn(W5, hrs) for fn in mems], axis=0)
    mem[..., 0] = np.clip(mem[..., 0], 0, 100)
    parity = float(np.abs(mem - P).max())

    sample = pd.read_csv(find(data_dir, "sample_submission.csv"))
    pos = {k: i for i, k in enumerate(tte)}
    parts = sample["id"].str.split("_", expand=True)
    ti = parts[0].map(pos)
    if ti.isna().any():
        raise ValueError("Hay ids de la plantilla sin hora en test.npz.")
    ti, r, c = ti.astype(int).to_numpy(), parts[1].astype(int).to_numpy(), parts[2].astype(int).to_numpy()
    sub = pd.DataFrame({"id": sample["id"]})
    for k, v in enumerate(VARIABLES):
        sub[v] = P[ti, r, c, k].round(3)
    if len(sub) != len(sample) or not np.isfinite(sub[list(VARIABLES)].to_numpy()).all():
        raise ValueError("La submission no tiene las filas de la plantilla o tiene valores no finitos.")
    Path(submission_path).parent.mkdir(parents=True, exist_ok=True)
    sub.to_csv(submission_path, index=False)
    return sub, parity, predictor


def model_card(models_dir, static, data_dir, device):
    predictor = Predictor(models_dir, static, device=device)
    files = [p for p in Path(models_dir).rglob("*") if p.is_file() and p.suffix in (".pt", ".txt")]
    with np.load(find(data_dir, "test.npz")) as te:
        Xte, tte = te["X"][:24].astype(np.float32), te["times"][:24].astype(str)
    predictor.predict(Xte, tte)
    began = time.time()
    predictor.predict(Xte, tte)
    return {"miembros": len(predictor.members), "archivos_de_pesos": len(files),
            "pesos_mb": round(sum(p.stat().st_size for p in files) / 1e6, 2),
            "inferencia_24h_segundos": round(time.time() - began, 3), "usa_horas_futuras": predictor.uses_future}


# ----------------------------------------------------------------------------- workers
def _common(args):
    torch.set_num_threads(max(1, int(getattr(args, "hilos", 1))))
    device = "cuda" if (torch.cuda.is_available() and args.modelo in GPU_MODELS) else "cpu"
    X, Y, times, static = load(args.datos)
    sets = json.loads(Path(args.sets).read_text())
    return device, X, Y, times, static, sets


def worker_search(args):
    import optuna
    device, X, Y, times, static, sets = _common(args)
    evs = [EvalCut(c, Y, times, static) for c in DEV_CUTS]
    if args.modelo in CNN_MODELS:
        Yt = torch.tensor(Y, device=device)
        datas = [CnnData(ev, X, Y, times, static, device, Yt=Yt) for ev in evs]
        if args.temporada:
            datas = {0: datas, 30: [CnnData(ev, X, Y, times, static, device, Yt=Yt, recent_days=30) for ev in evs]}
    else:
        datas = [tabular_data(ev, X, Y, times, static) for ev in evs]
    sampler = optuna.samplers.TPESampler(multivariate=True, constant_liar=True, n_startup_trials=8, seed=args.semilla)
    study = optuna.load_study(study_name=args.estudio, storage=storage(args.almacen), sampler=sampler)
    optuna.logging.set_verbosity(optuna.logging.WARNING)
    remaining = max(0.0, args.fin - time.time()) if args.fin else args.minutos * 60
    deadline = (args.fin or time.time() + remaining) + max(60.0, 0.15 * args.minutos * 60)
    study.optimize(make_objective(args.modelo, evs, datas, sets, args.semillas, device, deadline=deadline,
                                  stop_file=args.parar or None, temporada=args.temporada),
                   timeout=remaining, catch=(RuntimeError,))


def worker_evaluate(args):
    device, X, Y, times, static, sets = _common(args)
    p = json.loads(Path(args.params).read_text())
    ev = EvalCut(args.corte, Y, times, static)
    placebo = None if args.placebo == "ninguno" else args.placebo
    if args.modelo in CNN_MODELS:
        data = CnnData(ev, X, Y, times, static, device, placebo=placebo, seed=args.semilla,
                       recent_days=p.get("clim_reciente_dias"))
        np.save(args.salida + "_clim.npy", data.stats["clim"][ev.hv].astype(np.float32))
    else:
        data = tabular_data(ev, X, Y, times, static, placebo=placebo)
    began = time.time()
    pred, _ = fit_predict(args.modelo, p, args.semilla, ev, data, sets, device, args.hilos)
    meta = {"modelo": args.modelo, "corte": args.corte, "semilla": args.semilla, "placebo": args.placebo,
            "segundos": round(time.time() - began, 1), **metrics(ev, pred)}
    np.save(args.salida + ".npy", pred.astype(np.float32))
    Path(args.salida + ".json").write_text(json.dumps(meta, default=float))


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="cmd", required=True)
    for cmd in ("buscar", "evaluar"):
        s = sub.add_parser(cmd)
        s.add_argument("--modelo", required=True, choices=MODELS + UNET_MODELS)
        s.add_argument("--datos", required=True)
        s.add_argument("--sets", required=True)
        s.add_argument("--hilos", type=int, default=1)
        if cmd == "buscar":
            s.add_argument("--almacen", required=True)
            s.add_argument("--estudio", required=True)
            s.add_argument("--minutos", type=float, required=True)
            s.add_argument("--fin", type=float, default=0.0, help="Hora UNIX en que termina la fase.")
            s.add_argument("--parar", default="", help="Archivo que el notebook crea cuando la búsqueda se estanca.")
            s.add_argument("--semilla", type=int, default=0)
            s.add_argument("--semillas", nargs="+", type=int, default=[0, 1])
            s.add_argument("--temporada", action="store_true", help="Busca también el peso a lo reciente y la línea base reciente.")
        else:
            s.add_argument("--params", required=True)
            s.add_argument("--corte", required=True)
            s.add_argument("--semilla", type=int, default=0)
            s.add_argument("--salida", required=True)
            s.add_argument("--placebo", default="ninguno", choices=["ninguno", "relieve", "dinamica"])
    args = parser.parse_args()
    try:
        os.nice(10)          # lower priority: the notebook kernel keeps CPU to stay responsive
    except (AttributeError, OSError):
        pass
    worker_search(args) if args.cmd == "buscar" else worker_evaluate(args)


if __name__ == "__main__":
    main()
