"""Sysforce-Argon model module: one code path for training, the Kaggle submission and the app.

Model members
- 'cnn': the starter CNN (encoder on the GFS grid, grid_sample to the WRF grid, decoder with fixed
  terrain channels and a learned static map). Optional physics layer: the T of the GFS interpolated
  to each cell plus a lapse rate learned per UTC hour times the height difference with the 27 km
  mean terrain, and the RH recomputed with the Magnus formula at constant vapour pressure. The
  network then learns only the residual.
- 'tabular': Ridge, LightGBM, MLP, MLP with physics layer, MLP with KAN head, additive KAN (B-spline,
  Chebyshev, and with physics layer) and 2-layer KAN on cell-hour features. They predict the residual over a fixed physical base
  (RH with Magnus, T with -6.5 K/km, U and V of the GFS), scaled by the official RMSE denominators.
A saved model is one member or the mean of several members (ensemble).

App contract: Predictor(directory, static).predict(X, times) with X (N, 17, 13, 4) consecutive hourly
GFS in physical units (RH %, T K, U and V m/s; row 0 = north) and times 'YYYYMMDDHH' UTC. It returns
(N, 70, 35, 4) in the same units with row 0 = south, as in Kaggle. predictor(Xw, times) keeps the
template's windows (t-2, t-1, t) when the model does not use future hours.
Artifacts are .pt, .json and .txt because the template's .gitignore excludes *.npz and *.csv.
"""

import json
import math
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.nn.functional as F
from scipy.ndimage import uniform_filter

VARIABLES = ("RH", "T", "U", "V")
OFFICIAL_RMSE = np.array([25.360, 2.0652, 2.6776, 2.0876], dtype=np.float32)
GAMMA0 = -0.0065                                     # K per m, standard lapse rate
RELIEF = ("relieve_21km", "relieve_9km", "curvatura", "rugosidad_9km")
SLOPES = ("pendiente_este", "pendiente_norte")
CHANNEL_SETS = {"dem": (), "dem_relieve": RELIEF, "dem_relieve_pendientes": RELIEF + SLOPES,
                "dem_relieve_dz": RELIEF + ("dz_27km",)}
ALL_OFFSETS = (-2, -1, 0, 1, 2)                      # hours around t; windows always carry all five
T_POS = ALL_OFFSETS.index(0)
WINDOWS = {"actual": (0,), "pasado3": (-2, -1, 0), "centrada3": (-1, 0, 1), "centrada5": (-2, -1, 0, 1, 2)}
VARIANTS = {
    "B0_starter": dict(relief=(), hour=True, frames=3),
    "R1_relieve": dict(relief=RELIEF, hour=True, frames=3),
    "R1_sin_hora": dict(relief=RELIEF, hour=False, frames=3),
    "R1_sin_ventana": dict(relief=RELIEF, hour=True, frames=1),
}
STARTER = dict(width=64, epochs=25, batch=32, lr=2e-3, weight_decay=1e-4, wind_weight=1.0)


# ----------------------------------------------------------------------------- terrain and time
def terrain(dem):
    """Relief channels on the 3 km grid (row 0 = south). dz_27km: height over the 27 km mean, the
    scale of a GFS cell, used by the lapse-rate correction."""
    dem = np.asarray(dem, dtype=np.float64)
    north, east = np.gradient(dem, 3000.0, 3000.0)
    mean_9 = uniform_filter(dem, size=3, mode="nearest")
    variance = uniform_filter(dem**2, size=3, mode="nearest") - mean_9**2
    curvature = np.gradient(north, 3000.0, axis=0) + np.gradient(east, 3000.0, axis=1)
    return {
        "relieve_9km": dem - mean_9,
        "relieve_21km": dem - uniform_filter(dem, size=7, mode="nearest"),
        "rugosidad_9km": np.sqrt(np.maximum(variance, 0)),
        "curvatura": curvature,
        "pendiente_este": east,
        "pendiente_norte": north,
        "dz_27km": dem - uniform_filter(dem, size=9, mode="nearest"),
    }


def to_times(times):
    if isinstance(times, pd.DatetimeIndex):
        return times
    return pd.to_datetime(np.asarray(times).astype(str), format="%Y%m%d%H")


def utc_hours(times):
    return to_times(times).hour.to_numpy()


def offset_index(times, offsets=ALL_OFFSETS):
    """Row of each hour t+k looked up by timestamp; a missing hour repeats t (starter rule)."""
    ts = to_times(times)
    pos = pd.Series(np.arange(len(ts), dtype=np.float64), index=ts)
    idx = np.empty((len(ts), len(offsets)), np.int64)
    own = np.arange(len(ts))
    for j, off in enumerate(offsets):
        found = pos.reindex(ts + pd.Timedelta(hours=off)).to_numpy()
        idx[:, j] = np.where(np.isnan(found), own, np.nan_to_num(found)).astype(np.int64)
    return idx


def windows(X, times, offsets=(-2, -1, 0)):
    """Frames t+k for each offset, in the given order: (N, len(offsets), 17, 13, 4)."""
    return np.asarray(X, np.float32)[offset_index(times, offsets)]


def sampling_grid(gfs_lats, gfs_lons, wrf_lats, wrf_lons):
    lat, lon = np.meshgrid(wrf_lats, wrf_lons, indexing="ij")
    gy = (lat - gfs_lats[0]) / (gfs_lats[-1] - gfs_lats[0]) * 2 - 1
    gx = (lon - gfs_lons[0]) / (gfs_lons[-1] - gfs_lons[0]) * 2 - 1
    return torch.tensor(np.stack([gx, gy], -1)[None], dtype=torch.float32)


def fixed_channels(dem, relief):
    dem = np.asarray(dem, dtype=np.float32)
    ter = terrain(dem)
    layers = [dem] + [ter[name] for name in relief]
    return torch.tensor(np.stack([(a - a.mean()) / (a.std() + 1e-9) for a in layers])[None], dtype=torch.float32)


# ----------------------------------------------------------------------------- physics
def saturation_vapor(T):
    """Magnus formula over water, hPa; T in K. Works with numpy arrays and torch tensors."""
    tc = T - 273.15
    exp = torch.exp if isinstance(T, torch.Tensor) else np.exp
    return 6.112 * exp(17.67 * tc / (tc + 243.5))


def rh_at(RH, T_from, T_to):
    """RH after moving air from T_from to T_to at constant vapour pressure (clipped to 0-100)."""
    ratio = saturation_vapor(T_from) / saturation_vapor(T_to)
    if isinstance(RH, torch.Tensor):
        return torch.clamp(RH * ratio, 0, 100)
    return np.clip(RH * ratio, 0, 100)


# ----------------------------------------------------------------------------- CNN
class ResBlock(nn.Module):
    def __init__(self, c):
        super().__init__()
        self.c1, self.c2 = nn.Conv2d(c, c, 3, padding=1), nn.Conv2d(c, c, 3, padding=1)

    def forward(self, x):
        return x + self.c2(F.gelu(self.c1(F.gelu(x))))


class UNetDecoder(nn.Module):
    """U-Net on the 3 km grid: 70x35 -> 35x18 -> 18x9 and back, with skip connections."""

    def __init__(self, c_in, w):
        super().__init__()
        self.inp = nn.Conv2d(c_in, w, 3, padding=1)
        self.e0, self.e1 = ResBlock(w), ResBlock(2 * w)
        self.d1, self.d2 = nn.Conv2d(w, 2 * w, 3, stride=2, padding=1), nn.Conv2d(2 * w, 4 * w, 3, stride=2, padding=1)
        self.mid = nn.Sequential(ResBlock(4 * w), ResBlock(4 * w))
        self.u1, self.r1 = nn.Conv2d(6 * w, 2 * w, 3, padding=1), ResBlock(2 * w)
        self.u0, self.r0 = nn.Conv2d(3 * w, w, 3, padding=1), ResBlock(w)
        self.out = nn.Conv2d(w, 4, 1)

    def forward(self, x):
        x0 = self.e0(F.gelu(self.inp(x)))
        x1 = self.e1(F.gelu(self.d1(x0)))
        x2 = self.mid(F.gelu(self.d2(x1)))
        y1 = self.r1(F.gelu(self.u1(torch.cat([F.interpolate(x2, size=x1.shape[-2:], mode="bilinear",
                                                             align_corners=False), x1], 1))))
        y0 = self.r0(F.gelu(self.u0(torch.cat([F.interpolate(y1, size=x0.shape[-2:], mode="bilinear",
                                                             align_corners=False), x0], 1))))
        return self.out(y0)


class Net(nn.Module):
    """Starter CNN. With relief=(), hour=True, three past frames and width=64 it is the starter.
    frame_idx selects frames of a 5-frame window (offsets -2..2); None keeps the last `frames`.
    physics: dict with mu, sd (4,), clim (24,70,35,4), asd (4,), dz (70,35) -> physics layer.
    arch='unet': U-Net decoder on the 3 km grid that also sees the GFS of hour t interpolated to each cell;
    static_ch: channels of the learned static map; cell_linear: per-cell linear map of that GFS
    (how each cell turns and scales the wind and shifts T and RH, learned from the terrain)."""

    def __init__(self, grid, fixed, frames, hour, width, frame_idx=None, physics=None, arch="starter",
                 static_ch=8, cell_linear=False, kan_head=False):
        super().__init__()
        self.frames, self.hour, self.arch = frames, hour, arch
        self.frame_idx = None if frame_idx is None else [int(i) for i in frame_idx]
        self.register_buffer("grid", grid)
        self.register_buffer("fixed", fixed)
        channels = 4 * frames + (2 if hour else 0)
        self.enc = nn.Sequential(nn.Conv2d(channels, width, 3, padding=1), nn.GELU(),
                                 nn.Conv2d(width, width, 3, padding=1), nn.GELU())
        self.static = nn.Parameter(torch.zeros(1, static_ch, *fixed.shape[-2:]))
        if arch == "unet":
            self.dec = UNetDecoder(width + fixed.shape[1] + static_ch + 4, width)
        else:
            self.dec = nn.Sequential(
                nn.Conv2d(width + fixed.shape[1] + static_ch, width, 3, padding=1), nn.GELU(),
                nn.Conv2d(width, width, 3, padding=1), nn.GELU(),
                nn.Conv2d(width, 4, 1))
        self.cell_linear = bool(cell_linear)
        if self.cell_linear:
            self.lin = nn.Parameter(torch.zeros(4, 5, *fixed.shape[-2:]))
        # KAN head: one Chebyshev curve per (cell input, output) on interpretable inputs of each cell:
        # the GFS of hour t interpolated to the cell, the terrain channels and the hour of the day.
        self.kan_head = bool(kan_head)
        if self.kan_head:
            self.kan_inputs = ["GFS_RH", "GFS_T", "GFS_U", "GFS_V", "DEM"] + [f"terreno_{i}" for i in range(1, fixed.shape[1])] + \
                              (["hora_seno", "hora_coseno"] if hour else [])
            self.kan = CapaKANChebyshev(len(self.kan_inputs), 4, grado=4)
        self.physics = physics is not None
        if self.physics:
            for k in ("mu", "sd", "clim", "asd", "dz"):
                self.register_buffer(f"ph_{k}", torch.as_tensor(np.asarray(physics[k]), dtype=torch.float32))
            self.gamma = nn.Parameter(torch.full((24,), float(physics.get("gamma0", GAMMA0))))

    def kan_inputs_map(self, g, h):
        """(B, C, 70, 35): interpolated GFS (normalized), terrain channels (standardized) and the hour."""
        B, _, H, W = g.shape
        parts = [g, self.fixed.expand(B, -1, -1, -1)]
        if self.hour:
            angle = 2 * np.pi * h / 24
            parts.append(torch.stack([torch.sin(angle), torch.cos(angle)], 1)[..., None, None].expand(B, 2, H, W))
        return torch.cat(parts, 1)

    def kan_term(self, g, h):
        z = self.kan_inputs_map(g, h)
        B, C, H, W = z.shape
        y = self.kan(z.permute(0, 2, 3, 1).reshape(-1, C))
        return y.reshape(B, H, W, 4).permute(0, 3, 1, 2)

    def physical_base(self, x, h):
        """Physical base on the WRF grid, in physical units: (B, 70, 35, 4)."""
        B = x.shape[0]
        t = x[:, T_POS] if x.shape[1] == len(ALL_OFFSETS) else x[:, -1]
        raw = t * self.ph_sd + self.ph_mu
        g = F.grid_sample(raw.permute(0, 3, 1, 2), self.grid.expand(B, -1, -1, -1),
                          align_corners=True).permute(0, 2, 3, 1)
        T_b = g[..., 1] + self.gamma[h.long()][:, None, None] * self.ph_dz
        RH_b = rh_at(g[..., 0], g[..., 1], T_b)
        return torch.stack([RH_b, T_b, g[..., 2], g[..., 3]], -1)

    def forward(self, x, h):
        B, rows, cols = x.shape[0], x.shape[2], x.shape[3]
        xs = x[:, self.frame_idx] if self.frame_idx is not None else x[:, -self.frames:]
        xs = xs.permute(0, 1, 4, 2, 3).reshape(B, 4 * self.frames, rows, cols)
        if self.hour:
            angle = 2 * np.pi * h / 24
            clock = torch.stack([torch.sin(angle), torch.cos(angle)], 1)[..., None, None]
            xs = torch.cat([xs, clock.expand(B, 2, rows, cols)], 1)
        f = F.grid_sample(self.enc(xs), self.grid.expand(B, -1, -1, -1), align_corners=True)
        f = torch.cat([f, self.fixed.expand(B, -1, -1, -1), self.static.expand(B, -1, -1, -1)], 1)
        if self.arch == "unet" or self.cell_linear or self.kan_head:
            t = x[:, T_POS] if x.shape[1] == len(ALL_OFFSETS) else x[:, -1]
            g = F.grid_sample(t.permute(0, 3, 1, 2), self.grid.expand(B, -1, -1, -1), align_corners=True)
        if self.arch == "unet":
            f = torch.cat([f, g], 1)
        out = self.dec(f)
        if self.cell_linear:
            g1 = torch.cat([g, torch.ones_like(g[:, :1])], 1)
            out = out + torch.einsum("bihw,oihw->bohw", g1, self.lin)
        if self.kan_head:
            out = out + self.kan_term(g, h)
        out = out.permute(0, 2, 3, 1)
        if self.physics:
            base = self.physical_base(x, h)
            out = out + (base - self.ph_clim[h.long()]) / self.ph_asd
        return out


def statistics(X, Y, hours, rows, clim_rows=None):
    """Normalization and climatology from the given training rows only. clim_rows (a subset of the
    training rows, e.g. its last 30 days) sets a recent climatology as the baseline of the anomalies."""
    cr = rows if clim_rows is None or not len(clim_rows) else np.asarray(clim_rows)
    clim = np.stack([Y[cr][hours[cr] == h].mean(0) if (hours[cr] == h).any() else
                     (Y[rows][hours[rows] == h].mean(0) if (hours[rows] == h).any() else Y[rows].mean(0))
                     for h in range(24)]).astype(np.float32)
    return {
        "mu": X[rows].mean((0, 1, 2)).astype(np.float32),
        "sd": X[rows].std((0, 1, 2)).astype(np.float32),
        "clim": clim,
        "anom_sd": (Y[rows] - clim[hours[rows]]).std((0, 1, 2)).astype(np.float32),
    }


def physics_dict(stats, dem, gamma0=GAMMA0):
    return {"mu": stats["mu"], "sd": stats["sd"], "clim": stats["clim"], "asd": stats["anom_sd"],
            "dz": terrain(dem)["dz_27km"].astype(np.float32), "gamma0": float(gamma0)}


def train_one(W, Yt, H, CLIM, ASD, rows, cfg, seed, grid, fixed, device, width=64, epochs=25,
              batch=32, lr=2e-3, weight_decay=1e-4, wind_weight=1.0, physics=None, loss="anomalia", sample_p=None):
    """W: normalized windows on device (3 past frames, or the 5 frames -2..2 when cfg has 'offsets');
    Yt, H, CLIM, ASD on device; rows: training indices. Defaults are the starter's;
    wind_weight > 1 weights U and V more in the loss."""
    torch.manual_seed(seed)
    rng = np.random.default_rng(seed)
    offsets = cfg.get("offsets")
    frame_idx = [ALL_OFFSETS.index(o) for o in offsets] if offsets is not None else None
    model = Net(grid, fixed, cfg["frames"], cfg["hour"], width, frame_idx, physics, cfg.get("arch", "starter"),
                cfg.get("static_ch", 8), cfg.get("cell_linear", False), cfg.get("kan_head", False)).to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=weight_decay)
    steps = epochs * int(np.ceil(len(rows) / batch))
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=lr, total_steps=steps)
    weights = torch.tensor([1.0, 1.0, wind_weight, wind_weight], device=device)
    if loss == "score":          # each variable weighs as in the official score: (anomaly sd / denominator)^2
        weights = weights * (ASD / torch.tensor(OFFICIAL_RMSE, device=device)) ** 2
    weights = weights / weights.mean()
    for _ in range(epochs):
        model.train()
        # sample_p: probability of each training row (recency weighting); None = every row once per epoch
        order = rng.permutation(rows) if sample_p is None else rng.choice(rows, size=len(rows), replace=True, p=sample_p)
        for s in range(0, len(order), batch):
            b = torch.tensor(order[s:s + batch], device=device)
            target = (Yt[b] - CLIM[H[b]]) / ASD
            loss = (((model(W[b], H[b].float()) - target) ** 2) * weights).mean()
            opt.zero_grad()
            loss.backward()
            opt.step()
            sched.step()
    return model.eval()


def save_artifacts(directory, models, name, cfg, stats, meta):
    """CNN member. cfg: relief, hour, frames (and offsets, physics); meta must include 'ancho'."""
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    names = []
    for seed, model in models:
        file = f"modelo_semilla{seed}.pt"
        torch.save(model.state_dict(), directory / file)
        names.append(file)
    torch.save({k: torch.tensor(v) for k, v in stats.items()}, directory / "preprocesamiento.pt")
    config = {"tipo": "cnn", "variante": name, "relief": list(cfg["relief"]), "hour": bool(cfg["hour"]),
              "frames": int(cfg["frames"]), "pesos": names, **meta}
    if cfg.get("offsets") is not None:
        config["offsets"] = list(cfg["offsets"])
    config["fisica"] = bool(cfg.get("physics", False))
    config["arquitectura"] = cfg.get("arch", "starter")
    config["estatico"] = int(cfg.get("static_ch", 8))
    config["lineal_celda"] = bool(cfg.get("cell_linear", False))
    config["cabeza_kan"] = bool(cfg.get("kan_head", False))
    (directory / "config.json").write_text(json.dumps(config, indent=2, ensure_ascii=False, default=float))
    return config


class CnnMember:
    """CNN member loaded from its folder. predict_windows takes raw 5-frame windows (offsets -2..2)."""

    def __init__(self, directory, static, device="cpu"):
        directory = Path(directory)
        self.config = json.loads((directory / "config.json").read_text())
        stats = torch.load(directory / "preprocesamiento.pt", weights_only=True, map_location=device)
        self.stats = {k: v.cpu().numpy() for k, v in stats.items()}
        self.mu, self.sd = self.stats["mu"], self.stats["sd"]
        self.clim = torch.tensor(self.stats["clim"], device=device)
        self.asd = torch.tensor(self.stats["anom_sd"], device=device)
        self.scale = torch.tensor(self.config.get("escala_anomalia") or [1.0, 1.0, 1.0, 1.0], dtype=torch.float32,
                                  device=device)
        self.device = device
        if "offsets" in self.config:
            self.offsets = tuple(self.config["offsets"])
        else:
            self.offsets = WINDOWS["pasado3"] if self.config["frames"] == 3 else WINDOWS["actual"]
        self.uses_future = max(self.offsets) > 0
        frame_idx = [ALL_OFFSETS.index(o) for o in self.offsets]
        grid = sampling_grid(static["gfs_lats"], static["gfs_lons"], static["wrf_lats"], static["wrf_lons"])
        fixed = fixed_channels(static["dem"], self.config["relief"])
        physics = physics_dict(self.stats, static["dem"]) if self.config.get("fisica") else None
        self.models = []
        for file in self.config["pesos"]:
            model = Net(grid, fixed, len(self.offsets), self.config["hour"], self.config["ancho"], frame_idx, physics,
                        self.config.get("arquitectura", "starter"), self.config.get("estatico", 8),
                        self.config.get("lineal_celda", False), self.config.get("cabeza_kan", False))
            model.load_state_dict(torch.load(directory / file, weights_only=True, map_location=device))
            self.models.append(model.to(device).eval())

    def predict_windows(self, W5, hours, batch=128):
        out = []
        with torch.no_grad():
            for s in range(0, len(W5), batch):
                x = torch.tensor((W5[s:s + batch] - self.mu) / self.sd, dtype=torch.float32, device=self.device)
                h = torch.tensor(hours[s:s + batch], device=self.device)
                anomaly = torch.stack([m(x, h.float()) for m in self.models]).mean(0)
                out.append((self.clim[h] + anomaly * self.asd * self.scale).cpu().numpy())
        return np.concatenate(out)


# ----------------------------------------------------------------------------- cell-hour features
FEATURE_FAMILIES = {
    "originales": ["gfs_RH", "gfs_T", "gfs_U", "gfs_V", "elevacion"],
    "relieve": ["relieve_9km", "relieve_21km", "curvatura", "rugosidad_9km", "pendiente_este", "pendiente_norte",
                "dz_27km"],
    "posicion": ["latitud", "longitud"],
    "fisica": ["T_gradiente", "RH_magnus", "punto_rocio", "deficit_vapor", "velocidad", "dir_seno", "dir_coseno",
               "viento_en_pendiente"],
    "hora": ["hora_seno", "hora_coseno"],
    "dinamica_pasada": [f"d{v}_{k}h" for k in (1, 2) for v in VARIABLES],
    "dinamica_futura": [f"d{v}_f{k}h" for k in (1, 2) for v in VARIABLES],
    "regional": [f"dom_{v}" for v in VARIABLES],
    "climatologia": [f"clim_{v}" for v in VARIABLES],
    "interacciones": ["dz_x_hora_seno", "dz_x_hora_coseno", "relieve9_x_hora_seno", "relieve9_x_hora_coseno"],
}
FEATURES = [f for fam in FEATURE_FAMILIES.values() for f in fam]
FAMILY_OF = {f: fam for fam, names in FEATURE_FAMILIES.items() for f in names}
ORIGINAL_FEATURES = FEATURE_FAMILIES["originales"]
FUTURE_FEATURES = set(FEATURE_FAMILIES["dinamica_futura"])
STATIC_PLACEBO = ("relieve_9km", "relieve_21km", "curvatura", "rugosidad_9km", "pendiente_este", "pendiente_norte",
                  "dz_27km")


def cell_weights(static):
    """Bilinear weights of each WRF cell inside the regular 0.25 degree GFS grid (any row order)."""
    gl, go = np.asarray(static["gfs_lats"], float), np.asarray(static["gfs_lons"], float)
    lat, lon = np.meshgrid(static["wrf_lats"], static["wrf_lons"], indexing="ij")
    fy, fx = (lat - gl[0]) / (gl[1] - gl[0]), (lon - go[0]) / (go[1] - go[0])
    y0 = np.clip(np.floor(fy).astype(int), 0, len(gl) - 2)
    x0 = np.clip(np.floor(fx).astype(int), 0, len(go) - 2)
    return y0.ravel(), x0.ravel(), (fy - y0).ravel().astype(np.float32), (fx - x0).ravel().astype(np.float32)


def gfs_to_cells(X, weights):
    """(N, 17, 13, 4) -> (N, 2450, 4): GFS interpolated to each WRF cell (row-major, row 0 = south)."""
    y0, x0, wy, wx = weights
    X = np.asarray(X, np.float32)
    wy, wx = wy[None, :, None], wx[None, :, None]
    top = (1 - wx) * X[:, y0, x0] + wx * X[:, y0, x0 + 1]
    bottom = (1 - wx) * X[:, y0 + 1, x0] + wx * X[:, y0 + 1, x0 + 1]
    return ((1 - wy) * top + wy * bottom).astype(np.float32)


def domain_mask(static):
    gl, go = np.asarray(static["gfs_lats"]), np.asarray(static["gfs_lons"])
    wl, wo = np.asarray(static["wrf_lats"]), np.asarray(static["wrf_lons"])
    la, lo = np.meshgrid(gl, go, indexing="ij")
    return (la >= wl.min() - 0.25) & (la <= wl.max() + 0.25) & (lo >= wo.min() - 0.25) & (lo <= wo.max() + 0.25)


def cell_static(static, permutation=None):
    """Static features per cell (flat, row-major). permutation: placebo that gives each cell the
    relief of another cell (elevation and position are kept)."""
    dem = np.asarray(static["dem"], np.float64)
    ter = terrain(dem)
    lat, lon = np.meshgrid(static["wrf_lats"], static["wrf_lons"], indexing="ij")
    out = {"elevacion": dem, **{k: ter[k] for k in STATIC_PLACEBO}, "latitud": lat, "longitud": lon}
    out = {k: np.asarray(v, np.float32).ravel() for k, v in out.items()}
    if permutation is not None:
        for k in STATIC_PLACEBO:
            out[k] = out[k][permutation]
    return out


def cell_climatology(Y, hours, rows):
    """Mean WRF value per UTC hour and cell over the training rows: (24, 2450, 4)."""
    Yc = Y.reshape(len(Y), -1, 4)
    overall = Yc[rows].mean(0)
    return np.stack([Yc[rows][hours[rows] == h].mean(0) if (hours[rows] == h).any() else overall
                     for h in range(24)]).astype(np.float32)


def features_from_frames(G5, dom, hours, cells, st, clim, gamma=GAMMA0):
    """G5 (n, 5, 4): GFS at the cell for offsets -2..2; dom (n, 4): regional GFS mean at t;
    hours (n,): UTC hour; cells (n,): flat cell index; st: cell_static; clim: (24, 2450, 4).
    gamma: lapse rate (K/m) estimated on the training rows (fit_lapse).
    Returns features (n, F), the fixed base (n, 4) = RH of the GFS, T of the GFS + gamma x dz, U and V of
    the GFS, and aux (n, 4) = RH, T of the GFS, dz, hour."""
    g = G5[:, T_POS]
    RH, T, U, V = g[:, 0], g[:, 1], g[:, 2], g[:, 3]
    s = {k: v[cells] for k, v in st.items()}
    dz = s["dz_27km"]
    Tg = T + gamma * dz
    es_T = saturation_vapor(T)
    RHm = rh_at(RH, T, Tg)
    rh = np.clip(RH, 1, 100)
    tc = T - 273.15
    a = np.log(rh / 100) + 17.67 * tc / (tc + 243.5)
    speed = np.hypot(U, V)
    angle = 2 * np.pi * hours / 24
    hs, hc = np.sin(angle), np.cos(angle)
    cols = {"gfs_RH": RH, "gfs_T": T, "gfs_U": U, "gfs_V": V, **s,
            "T_gradiente": Tg, "RH_magnus": RHm, "punto_rocio": 243.5 * a / (17.67 - a) + 273.15,
            "deficit_vapor": es_T * (1 - np.clip(RH, 0, 100) / 100), "velocidad": speed,
            "dir_seno": V / (speed + 1e-3), "dir_coseno": U / (speed + 1e-3),
            "viento_en_pendiente": U * s["pendiente_este"] + V * s["pendiente_norte"],
            "hora_seno": hs, "hora_coseno": hc,
            "dz_x_hora_seno": dz * hs, "dz_x_hora_coseno": dz * hc,
            "relieve9_x_hora_seno": s["relieve_9km"] * hs, "relieve9_x_hora_coseno": s["relieve_9km"] * hc}
    for vi, v in enumerate(VARIABLES):
        cols[f"d{v}_1h"] = g[:, vi] - G5[:, T_POS - 1, vi]
        cols[f"d{v}_2h"] = g[:, vi] - G5[:, T_POS - 2, vi]
        cols[f"d{v}_f1h"] = G5[:, T_POS + 1, vi] - g[:, vi]
        cols[f"d{v}_f2h"] = G5[:, T_POS + 2, vi] - g[:, vi]
        cols[f"dom_{v}"] = dom[:, vi]
        cols[f"clim_{v}"] = clim[hours, cells, vi]
    feats = np.stack([cols[f] for f in FEATURES], 1).astype(np.float32)
    base = np.stack([RH, Tg, U, V], 1).astype(np.float32)
    aux = np.stack([RH, T, dz, hours], 1).astype(np.float32)
    return feats, base, aux


def table_rows(GI, dom, idx_off, hours, rows_t, cells, st, clim, gamma=GAMMA0):
    """Features for the samples (rows_t[i], cells[i]) from GI (N, 2450, 4) and the offset index."""
    G5 = np.stack([GI[idx_off[rows_t, j], cells] for j in range(len(ALL_OFFSETS))], 1)
    return features_from_frames(G5, dom[rows_t], hours[rows_t], cells, st, clim, gamma)


def fit_lapse(X, Y, static, rows, max_hours=600):
    """Lapse rate (K/m) from training rows only: slope of the mean WRF - GFS temperature bias of each
    cell against its height over the 27 km mean, clipped between dry adiabatic and isothermal."""
    rows = np.asarray(rows)
    if len(rows) > max_hours:
        rows = rows[np.linspace(0, len(rows) - 1, max_hours).astype(int)]
    GT = gfs_to_cells(np.asarray(X)[rows][..., 1:2], cell_weights(static))[..., 0]
    bias = (np.asarray(Y)[rows][..., 1].reshape(len(rows), -1) - GT).mean(0)
    dz = terrain(static["dem"])["dz_27km"].ravel()
    return float(np.clip(np.polyfit(dz, bias, 1)[0], -0.0098, 0.0))


def make_table(X, Y, times, static, train_rows, valid_rows=None, cells_per_hour=128, seed=2026,
               placebo=None):
    """Cell-hour training table (cells sampled per hour) and, optionally, every cell of the validation
    hours. Climatology features come from the training rows only. placebo: None, 'relieve' (relief
    of another cell) or 'dinamica' (t-2..t+2 frames taken from random hours)."""
    times = to_times(times)
    hours = times.hour.to_numpy()
    rng = np.random.default_rng(seed)
    n_cells = int(np.prod(np.asarray(static["dem"]).shape))
    perm = rng.permutation(n_cells) if placebo == "relieve" else None
    st = cell_static(static, perm)
    GI = gfs_to_cells(X, cell_weights(static))
    dom = np.asarray(X, np.float32)[:, domain_mask(static)].mean(1)
    idx_off = offset_index(times)
    if placebo == "dinamica":
        random_rows = rng.integers(0, len(times), size=idx_off.shape)
        random_rows[:, T_POS] = idx_off[:, T_POS]
        idx_off = random_rows
    clim = cell_climatology(Y, hours, train_rows)
    gamma = fit_lapse(X, Y, static, train_rows)
    Yc = Y.reshape(len(Y), -1, 4)
    rows_t = np.repeat(np.asarray(train_rows), cells_per_hour)
    cells = rng.integers(0, n_cells, size=len(rows_t))
    Xtr, Btr, Atr = table_rows(GI, dom, idx_off, hours, rows_t, cells, st, clim, gamma)
    out = {"Xtr": Xtr, "Btr": Btr, "Atr": Atr, "Rtr": (Yc[rows_t, cells] - Btr) / OFFICIAL_RMSE, "clim": clim,
           "st": st, "perm": perm, "gamma": gamma}
    if valid_rows is not None and len(valid_rows):
        rows_v = np.repeat(np.asarray(valid_rows), n_cells)
        cells_v = np.tile(np.arange(n_cells), len(valid_rows))
        out["Xva"], out["Bva"], out["Ava"] = table_rows(GI, dom, idx_off, hours, rows_v, cells_v, st, clim, gamma)
        out["Rva"] = (Yc[rows_v, cells_v] - out["Bva"]) / OFFICIAL_RMSE
    return out


# ----------------------------------------------------------------------------- KAN layers
class CapaKANBSpline(nn.Module):
    """KAN layer: each input -> output edge is a B-spline curve plus a SiLU base branch."""

    def __init__(self, n_in, n_out, grilla=5, orden=3):
        super().__init__()
        h = 2.0 / grilla
        self.register_buffer("nodos", torch.arange(-orden, grilla + orden + 1, dtype=torch.float32) * h - 1.0)
        self.register_buffer("mascara", torch.ones(n_out, n_in))        # pruning: 0 switches the edge off
        self.orden = orden
        self.base = nn.Linear(n_in, n_out)
        self.coef = nn.Parameter(torch.randn(n_out, n_in, grilla + orden) * 0.1)

    @staticmethod
    def _mapear(z):
        return torch.clamp(z / 3.0, -1.0, 1.0)

    def bases(self, x):
        g, x = self.nodos, x.unsqueeze(-1)
        B = ((x >= g[:-1]) & (x < g[1:])).to(x.dtype)
        for p in range(1, self.orden + 1):
            B = ((x - g[:-(p + 1)]) / (g[p:-1] - g[:-(p + 1)]) * B[..., :-1]
                 + (g[p + 1:] - x) / (g[p + 1:] - g[1:-p]) * B[..., 1:])
        return B

    def forward(self, z):
        x = self._mapear(z)
        base = F.linear(F.silu(x), self.base.weight * self.mascara, self.base.bias)
        return base + torch.einsum("bik,oik->bo", self.bases(x), self.coef * self.mascara.unsqueeze(-1))

    def phi(self, z_i, i, o=0):
        x = self._mapear(z_i)
        B = self.bases(x.view(-1, 1))[:, 0, :]
        return self.mascara[o, i] * (self.base.weight[o, i] * F.silu(x) + B @ self.coef[o, i])

    def sesgo_salida(self):
        return self.base.bias

    def suavidad(self):
        d2 = self.coef[..., 2:] - 2 * self.coef[..., 1:-1] + self.coef[..., :-2]
        return (d2 ** 2).mean()

    def l1(self):
        return self.coef.abs().mean() + self.base.weight.abs().mean()


class CapaKANChebyshev(nn.Module):
    """KAN layer: each edge is a sum of Chebyshev polynomials of tanh(z)."""

    def __init__(self, n_in, n_out, grado=4):
        super().__init__()
        self.grado = grado
        self.coef = nn.Parameter(torch.randn(n_in, n_out, grado + 1) / math.sqrt(n_in * (grado + 1)))
        self.sesgo = nn.Parameter(torch.zeros(n_out))
        self.register_buffer("mascara", torch.ones(n_out, n_in))

    def bases(self, z):
        x = torch.tanh(z)
        T = [torch.ones_like(x), x]
        for _ in range(2, self.grado + 1):
            T.append(2 * x * T[-1] - T[-2])
        return torch.stack(T[: self.grado + 1], dim=-1)

    def forward(self, z):
        return torch.einsum("bid,iod->bo", self.bases(z), self.coef * self.mascara.t().unsqueeze(-1)) + self.sesgo

    def phi(self, z_i, i, o=0):
        return self.mascara[o, i] * (self.bases(z_i.view(-1, 1))[:, 0, :] @ self.coef[i, o])

    def sesgo_salida(self):
        return self.sesgo

    def suavidad(self):
        k = torch.arange(self.grado + 1, dtype=torch.float32, device=self.coef.device)
        return ((k ** 2) * self.coef ** 2).mean()

    def l1(self):
        return self.coef.abs().mean()


def capa_kan(base, n_in, n_out, grilla=5, orden=3, grado=4):
    if base == "bspline":
        return CapaKANBSpline(n_in, n_out, grilla=grilla, orden=orden)
    return CapaKANChebyshev(n_in, n_out, grado=grado)


# ----------------------------------------------------------------------------- tabular models
TORCH_TABULAR = ("mlp", "mlp_fisica", "mlp_kan", "kan_bspline", "kan_chebyshev", "kan_fisica", "kan_2capas")
ADDITIVE_KAN = ("kan_aditiva", "kan_bspline", "kan_chebyshev", "kan_fisica")   # one curve per variable and target
PHYSICS_TABULAR = ("mlp_fisica", "kan_fisica")
TABULAR_MODELS = ("ridge", "lightgbm") + TORCH_TABULAR


class TabNet(nn.Module):
    """Tabular networks; outputs the 4 residuals scaled by the official denominators."""

    def __init__(self, arch, n_in, p):
        super().__init__()
        self.arch = arch
        base, grilla, grado = p.get("base_kan", "bspline"), int(p.get("grilla", 5)), int(p.get("grado", 4))
        if arch in ("mlp", "mlp_fisica", "mlp_kan"):
            act = nn.SiLU if p.get("activacion", "silu") == "silu" else nn.ReLU
            widths = [max(8, int(p["ancho"]) // (2 ** k)) for k in range(int(p["capas"]))]
            layers, d = [], n_in
            for w in widths:
                layers += [nn.Linear(d, w), act(), nn.Dropout(float(p.get("dropout", 0.0)))]
                d = w
            if arch == "mlp_kan":
                self.body = nn.Sequential(*layers, nn.LayerNorm(d))
                self.head = capa_kan(base, d, 4, grilla, 3, grado)
            else:
                self.body = nn.Sequential(*layers)
                self.head = nn.Linear(d, 4)
        elif arch in ADDITIVE_KAN:
            base = {"kan_bspline": "bspline", "kan_chebyshev": "chebyshev"}.get(arch, base)
            self.kan = capa_kan(base, n_in, 4, grilla, 3, grado)
        elif arch == "kan_2capas":
            self.c1 = capa_kan(base, n_in, int(p["ocultas"]), grilla, 3, grado)
            self.norm = nn.BatchNorm1d(int(p["ocultas"]), affine=False)
            self.c2 = capa_kan(base, int(p["ocultas"]), 4, grilla, 3, grado)
        else:
            raise ValueError(arch)
        if arch in PHYSICS_TABULAR:
            self.gamma = nn.Parameter(torch.full((24,), GAMMA0))
            self.register_buffer("den", torch.tensor(OFFICIAL_RMSE))
            self.register_buffer("gamma_fijo", torch.tensor(GAMMA0))
        self.register_buffer("r_mean", torch.zeros(4))      # output scale set from the training residuals
        self.register_buffer("r_std", torch.ones(4))

    def kan_layers(self):
        if self.arch == "mlp_kan":
            return [self.head]
        if self.arch in ADDITIVE_KAN:
            return [self.kan]
        if self.arch == "kan_2capas":
            return [self.c1, self.c2]
        return []

    def forward(self, z, aux):
        if self.arch in ("mlp", "mlp_fisica", "mlp_kan"):
            out = self.head(self.body(z))
        elif self.arch in ADDITIVE_KAN:
            out = self.kan(z)
        else:
            out = self.c2(self.norm(self.c1(z)))
        out = out * self.r_std + self.r_mean
        if self.arch in PHYSICS_TABULAR:
            RH, T, dz, h = aux[:, 0], aux[:, 1], aux[:, 2], aux[:, 3].long()
            T_l, T_f = T + self.gamma[h] * dz, T + self.gamma_fijo * dz
            dRH = (rh_at(RH, T, T_l) - rh_at(RH, T, T_f)) / self.den[0]
            dT = (T_l - T_f) / self.den[1]
            out = out + torch.stack([dRH, dT, torch.zeros_like(dT), torch.zeros_like(dT)], 1)
        return out

    def penal(self):
        layers = self.kan_layers()
        zero = torch.zeros((), device=next(self.parameters()).device)
        return (sum((l.suavidad() for l in layers), zero), sum((l.l1() for l in layers), zero))


class TabularModel:
    """fit(X, R, aux) / predict(X, aux) on residuals scaled by the official denominators."""

    def __init__(self, name, params, seed=0, threads=1, device="cpu"):
        self.name, self.params, self.seed, self.threads, self.device = name, dict(params), seed, threads, device

    def _z(self, X):
        return np.clip((X - self.mean) / self.std, -5, 5).astype(np.float32)

    def fit(self, X, R, aux, gamma=GAMMA0):
        p = self.params
        self.gamma_fijo = float(gamma)
        self.mean, self.std = X.mean(0), X.std(0) + 1e-6
        if self.name == "ridge":
            from sklearn.linear_model import Ridge
            m = Ridge(alpha=float(p["alpha"])).fit(self._z(X), R)
            self.coef, self.intercept = m.coef_.astype(np.float32), np.asarray(m.intercept_, np.float32)
        elif self.name == "lightgbm":
            import lightgbm as lgb
            self.boosters = []
            for v in range(4):
                m = lgb.LGBMRegressor(n_estimators=int(p["n_estimators"]), learning_rate=float(p["learning_rate"]),
                                      num_leaves=int(p["num_leaves"]), min_child_samples=int(p["min_child_samples"]),
                                      subsample=float(p["subsample"]), subsample_freq=1,
                                      colsample_bytree=float(p["colsample_bytree"]), reg_lambda=float(p["reg_lambda"]),
                                      random_state=self.seed + v, n_jobs=self.threads, verbose=-1)
                m.fit(X, R[:, v])
                self.boosters.append(m.booster_)
        else:
            self._fit_net(X, R, aux)
        return self

    def _fit_net(self, X, R, aux):
        p, dev = self.params, self.device
        torch.manual_seed(self.seed)
        Z = torch.tensor(self._z(X), device=dev)
        Rt = torch.tensor(R, dtype=torch.float32, device=dev)
        A = torch.tensor(aux, dtype=torch.float32, device=dev)
        self.net = TabNet(self.name, X.shape[1], p).to(dev)
        with torch.no_grad():
            self.net.r_mean.copy_(Rt.mean(0))
            self.net.r_std.copy_(Rt.std(0) + 1e-6)
            if hasattr(self.net, "gamma"):                 # the physics layer starts at the training lapse rate
                self.net.gamma_fijo.fill_(self.gamma_fijo)
                self.net.gamma.data.fill_(self.gamma_fijo)
        epochs, batch = int(p["epocas"]), int(p["lote"])
        opt = torch.optim.AdamW(self.net.parameters(), lr=float(p["lr"]), weight_decay=float(p["weight_decay"]))
        steps = max(1, epochs * int(np.ceil(len(Z) / batch)))
        sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=float(p["lr"]), total_steps=steps)
        lam_s, lam_l1 = float(p.get("lam_suave", 0.0)), float(p.get("lam_l1", 0.0))
        gen = torch.Generator(device=dev).manual_seed(self.seed)
        for _ in range(epochs):
            self.net.train()
            order = torch.randperm(len(Z), device=dev, generator=gen)
            for s in range(0, len(Z), batch):
                b = order[s:s + batch]
                if len(b) < 2:
                    continue
                smooth, l1 = self.net.penal()
                loss = ((self.net(Z[b], A[b]) - Rt[b]) ** 2).mean() + lam_s * smooth + lam_l1 * l1
                opt.zero_grad()
                loss.backward()
                opt.step()
                sched.step()
        self.net.eval()

    def predict(self, X, aux, batch=65536):
        if self.name == "ridge":
            return self._z(X) @ self.coef.T + self.intercept
        if self.name == "lightgbm":
            return np.stack([b.predict(X, num_threads=self.threads) for b in self.boosters], 1).astype(np.float32)
        out = []
        with torch.no_grad():
            for s in range(0, len(X), batch):
                z = torch.tensor(self._z(X[s:s + batch]), device=self.device)
                a = torch.tensor(aux[s:s + batch], dtype=torch.float32, device=self.device)
                out.append(self.net(z, a).cpu().numpy())
        return np.concatenate(out)

    def save(self, directory, tag):
        directory = Path(directory)
        state = {"mean": torch.tensor(self.mean), "std": torch.tensor(self.std)}
        files = [f"{tag}.pt"]
        if self.name == "ridge":
            state.update(coef=torch.tensor(self.coef), intercept=torch.tensor(self.intercept))
        elif self.name == "lightgbm":
            for v, b in enumerate(self.boosters):
                b.save_model(str(directory / f"{tag}_{VARIABLES[v]}.txt"))
                files.append(f"{tag}_{VARIABLES[v]}.txt")
        else:
            state["red"] = self.net.state_dict()
        torch.save(state, directory / f"{tag}.pt")
        return files

    @classmethod
    def load(cls, directory, tag, name, params, n_in, threads=1, device="cpu"):
        directory = Path(directory)
        m = cls(name, params, threads=threads, device=device)
        state = torch.load(directory / f"{tag}.pt", weights_only=True, map_location=device)
        m.mean, m.std = state["mean"].cpu().numpy(), state["std"].cpu().numpy()
        if name == "ridge":
            m.coef, m.intercept = state["coef"].cpu().numpy(), state["intercept"].cpu().numpy()
        elif name == "lightgbm":
            import lightgbm as lgb
            m.boosters = [lgb.Booster(model_file=str(directory / f"{tag}_{v}.txt")) for v in VARIABLES]
        else:
            m.net = TabNet(name, n_in, params).to(device)
            m.net.load_state_dict(state["red"])
            m.net.eval()
        return m


class TabularMember:
    """Tabular member: feature list, training climatology and one model per seed (averaged)."""

    def __init__(self, name, params, features, static, clim, models, device="cpu", gamma=GAMMA0):
        self.name, self.params, self.features = name, dict(params), list(features)
        self.gamma = float(gamma)
        self.cols = [FEATURES.index(f) for f in self.features]
        self.clim, self.models, self.device = clim, models, device
        self.st = cell_static(static)
        self.weights = cell_weights(static)
        self.mask = domain_mask(static)
        self.n_cells = int(np.prod(np.asarray(static["dem"]).shape))
        self.shape = np.asarray(static["dem"]).shape
        self.uses_future = bool(set(self.features) & FUTURE_FEATURES)

    def predict_windows(self, W5, hours, hours_per_chunk=48):
        out = []
        for s in range(0, len(W5), hours_per_chunk):
            w, h = W5[s:s + hours_per_chunk], np.asarray(hours[s:s + hours_per_chunk])
            n = len(w)
            GI5 = gfs_to_cells(w.reshape(-1, *w.shape[2:]), self.weights).reshape(n, len(ALL_OFFSETS), -1, 4)
            dom = w[:, T_POS][:, self.mask].mean(1)
            rows = np.repeat(np.arange(n), self.n_cells)
            cells = np.tile(np.arange(self.n_cells), n)
            feats, base, aux = features_from_frames(GI5[rows, :, cells], dom[rows], h[rows], cells, self.st, self.clim,
                                                    self.gamma)
            X = feats[:, self.cols]
            R = np.mean([m.predict(X, aux) for m in self.models], axis=0)
            out.append((base + R * OFFICIAL_RMSE).reshape(n, *self.shape, 4))
        return np.concatenate(out)

    def save(self, directory, meta=None):
        directory = Path(directory)
        directory.mkdir(parents=True, exist_ok=True)
        files = []
        for k, m in enumerate(self.models):
            files += m.save(directory, f"modelo_semilla{m.seed}")
        torch.save({"clim": torch.tensor(self.clim), "gamma": torch.tensor(self.gamma)}, directory / "preprocesamiento.pt")
        config = {"tipo": "tabular", "modelo": self.name, "parametros": self.params, "variables": self.features,
                  "semillas": [m.seed for m in self.models], "archivos": files, **(meta or {})}
        (directory / "config.json").write_text(json.dumps(config, indent=2, ensure_ascii=False, default=float))
        return config

    @classmethod
    def load(cls, directory, static, device="cpu", threads=1):
        directory = Path(directory)
        config = json.loads((directory / "config.json").read_text())
        pre = torch.load(directory / "preprocesamiento.pt", weights_only=True)
        clim, gamma = pre["clim"].numpy(), float(pre.get("gamma", torch.tensor(GAMMA0)))
        models = [TabularModel.load(directory, f"modelo_semilla{s}", config["modelo"], config["parametros"],
                                    len(config["variables"]), threads, device) for s in config["semillas"]]
        for s, m in zip(config["semillas"], models):
            m.seed = s
        member = cls(config["modelo"], config["parametros"], config["variables"], static, clim, models, device, gamma)
        member.config = config
        return member


def load_member(directory, static, device="cpu", threads=1):
    config = json.loads((Path(directory) / "config.json").read_text())
    if config.get("tipo") == "tabular":
        return TabularMember.load(directory, static, device, threads)
    return CnnMember(directory, static, device)


class Predictor:
    """Loads models/config.json: one member, or 'miembros' (subfolders) averaged with 'pesos_miembros'
    (one weight per member, or a list of 4 weights per member: RH, T, U, V)."""

    def __init__(self, directory, static, device="cpu", threads=None):
        import os
        threads = threads or os.cpu_count() or 1
        directory = Path(directory)
        self.config = json.loads((directory / "config.json").read_text())
        if "miembros" in self.config:
            self.members = [load_member(directory / m, static, device, threads) for m in self.config["miembros"]]
            w = self.config.get("pesos_miembros") or [1.0] * len(self.members)
        else:
            self.members = [load_member(directory, static, device, threads)]
            w = [1.0]
        # one weight per member, or one per member and variable (K, 4): each variable's weights are normalized
        w = np.asarray(w, np.float64)
        self.member_weights = w / w.sum(axis=0)
        self.uses_future = any(m.uses_future for m in self.members)
        # corrección de sesgo opcional: error medio (24 horas UTC, 70, 35, 4) que se resta a la predicción
        corr = self.config.get("correccion_sesgo")
        self.bias = np.load(directory / corr["archivo"]).astype(np.float32) if corr else None
        self.models = self.members[0].models if hasattr(self.members[0], "models") else []

    def predict_windows(self, W5, hours):
        Y = sum(w * m.predict_windows(W5, hours) for w, m in zip(self.member_weights, self.members))
        Y = np.asarray(Y, np.float32)
        Y[..., 0] = np.clip(Y[..., 0], 0, 100)
        if self.bias is not None:      # mismo orden que la submission: recorte de RH, resta del sesgo y nuevo recorte
            Y = Y - self.bias[np.asarray(hours, dtype=np.int64) % 24]
            Y[..., 0] = np.clip(Y[..., 0], 0, 100)
        return Y

    def predict(self, X, times):
        """X: consecutive hourly GFS (N, 17, 13, 4) and their UTC times; frames t-2..t+2 by timestamp."""
        return self.predict_windows(windows(X, times, ALL_OFFSETS), utc_hours(times))

    def __call__(self, Xw, times, batch=None):
        """Template windows (N, 3, 17, 13, 4) = t-2, t-1, t. Only for models without future hours."""
        if self.uses_future:
            raise ValueError("Este modelo usa horas t+1 y t+2: llamar predict(X, times) con la serie horaria completa.")
        Xw = np.asarray(Xw, np.float32)
        W5 = np.concatenate([Xw, Xw[:, -1:], Xw[:, -1:]], axis=1)
        return self.predict_windows(W5, utc_hours(times))
