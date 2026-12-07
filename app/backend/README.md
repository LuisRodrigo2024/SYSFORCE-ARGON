# ARGON · Backend

API que lleva el pronóstico GFS actual (Open-Meteo) por el **mismo modelo de Kaggle** y responde lo que necesita el frontend: catálogo de itinerarios, condición por etapa y hora, evaluación de alternativas, grillas 27 km vs 3 km, disponibilidad y datos del modelo.

**Stack:** Python 3.11 · FastAPI · SQLAlchemy (SQLite en local, PostgreSQL en producción) · NumPy · PyTorch (modelo real).

```
cada 6 h:  Open-Meteo (app/gfs_forecast.py) → ventanas t-2,t-1,t → modelo → 1 archivo .npz por hora → BD
consulta:  ruta + hora (Lima) → hora completa anterior (UTC) → corrida vigente → celda de 3 km más cercana
           → °C, %, km/h → avisos → preferencias y restricciones → JSON con los campos de domain.ts
```

## Ejecutar en local (5 minutos)

```bash
cd app/backend
python -m venv .venv && source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn argon_api.main:app --reload
```

- Abre **http://localhost:8000/docs** para probar todos los endpoints.
- Al iniciar crea la base (`data/argon.db`), carga las rutas y descarga el primer pronóstico de Open-Meteo (tarda ~1 min). Después se actualiza solo cada 6 h.
- Sin internet: `python scripts/correr_pronostico.py --demo` publica un pronóstico sintético.
- Pruebas: `pip install pytest httpx && python -m pytest -q tests`.

### Usar el modelo real (obligatorio para la entrega)

1. Brian corre `scripts/exportar_artefacto_modelo.py` al final de su notebook. Deja en `models/`: `modelo.pt`, `modelo_stats.npz` y `VERSION`.
2. Copiar `static.npz` de Kaggle a `data/` (local) o a `models/` (despliegue).
3. `pip install torch` y arrancar con `ARGON_ENGINE=torch ARGON_MODEL_VERSION=$(cat ../../models/VERSION) uvicorn argon_api.main:app`.

Mientras `ARGON_ENGINE=mock`, todas las respuestas llevan `isDemo: true` y el texto "MOTOR SIMULADO". Ese modo sirve para desarrollar, **no para la entrega**: las bases exigen el mismo modelo de Kaggle.

## Endpoints

| Operación | Método y ruta | Entrada | Salida (tipos de `app/frontend/src/types/domain.ts`) |
|---|---|---|---|
| OP01 | `GET /api/itinerarios` | — | `Itinerary[]` + `stages[].cell` |
| OP01 | `GET /api/itinerarios/{id}` | — | `Itinerary` |
| OP02 | `POST /api/clima-puntual` | `LocalWeatherRequest` | `LocalWeatherResponse` + `alerts`, `windChillIndexC` |
| OP03 | `POST /api/evaluaciones` | `EvaluationRequest` | `EvaluationResponse` |
| OP04 | `GET /api/grillas?variable=&date=&time=` | variable `temperature \| humidity \| u \| v \| wind` | `GridResponse` con matrices completas y coordenadas |
| OP05 | `GET /api/disponibilidad` | — | `ServiceStatus` |
| OP06 | `GET /api/modelo` | — | `ModelInformation` + `weightsSha256` |
| — | `GET /api/salud` | — | estado breve |
| — | `POST /api/admin/corridas` | cabecera `X-Admin-Token` | publica una corrida nueva |

Las fechas y horas de entrada son de Perú (`YYYY-MM-DD`, `HH:mm`); todas las salidas son ISO UTC con `Z`. El frontend se conecta copiando `integracion/http-provider.ts` (ver ese archivo).

**Errores:** siempre `{category, code, message, retryable, fieldErrors?}` con status 4xx/5xx. `category` es la del frontend; `code` usa los códigos del diseño: `VALIDATION`, `ROUTE_NOT_FOUND`, `ROUTE_INCOMPLETE`, `NO_CURRENT_FORECAST`, `FORECAST_HOUR_MISSING`, `POINT_OUTSIDE_COVERAGE`, `ARTIFACT_UNREADABLE`, `ARTIFACT_INVALID`, `MODEL_VERSION_MISMATCH`, `PROVIDER_FAILURE`, `UNAUTHORIZED`, `REFRESH_IN_PROGRESS`.

## Reglas implementadas

| Regla | Valor |
|---|---|
| Hora de paso | salida + minutos acumulados de la etapa |
| Hora válida usada | hora completa anterior, sin interpolar (igual que el frontend) |
| Vigencia | se mide desde la emisión GFS: ≤ 6 h normal; 6–12 h con aviso `OLD_CYCLE`; > 12 h no se usa |
| Selección | completo más reciente; si no hay, parcial más reciente con aviso `RESULT_PARTIAL` |
| Lugar | celda nativa de 3 km más cercana por distancia real; se devuelve el centro y la distancia; fuera de la celda (≈ 2,1 km) = sin pronóstico |
| Ventana del modelo | solo se publican horas con t−2 y t−1 reales |
| Avisos | T < 0 °C "temperatura del aire bajo cero"; viento ≥ 11 m/s "fuerte"; ≥ 14 m/s "muy fuerte" (etiquetas informativas, no de seguridad) |
| Índice por viento | fórmula NWS, solo si T ≤ 10 °C y viento > 1,34 m/s |
| Preferencias y restricciones | exactamente las del prototipo (§6 de la guía del frontend); sin ganador automático |

## Configuración (variables de entorno)

| Variable | Por defecto | Uso |
|---|---|---|
| `ARGON_ENGINE` | `mock` | `torch` para los pesos reales |
| `ARGON_DATABASE_URL` | `sqlite:///app/backend/data/argon.db` | `postgresql+psycopg://…` para Supabase/Render (instalar `psycopg[binary]`) |
| `ARGON_STORAGE_DIR` | `app/backend/data/pronosticos` | carpeta de los archivos horarios |
| `ARGON_STATIC_NPZ` | `data/static.npz` (o `models/static.npz`) | coordenadas y DEM oficiales |
| `ARGON_MODEL_WEIGHTS` / `ARGON_MODEL_STATS` | `models/modelo.pt` / `models/modelo_stats.npz` | artefactos del modelo |
| `ARGON_MODEL_VERSION` | huella de los pesos | nombre de versión inmutable |
| `ARGON_FORECAST_HOURS` | `120` | horizonte que se descarga y predice |
| `ARGON_AUTO_REFRESH` | `1` | hilo interno que actualiza cada 6 h |
| `ARGON_ADMIN_TOKEN` | vacío | protege `POST /api/admin/corridas` |
| `ARGON_CORS_ORIGINS` | Vercel + localhost | orígenes permitidos |

## Despliegue

- **Render:** Dashboard → New → Blueprint → este repositorio (usa `render.yaml` de la raíz). Copiar la URL y ponerla en Vercel como `VITE_ARGON_API_URL`.
- **GitHub Actions** (`.github/workflows/pronostico.yml`) mantiene despierto el servicio y publica una corrida cada 6 h. Necesita los secretos `ARGON_API_URL` y `ARGON_ADMIN_TOKEN`.
- El plan gratuito de Render no guarda archivos entre reinicios: al despertar, el backend vuelve a descargar y predecir solo. Para persistir, usar PostgreSQL y un disco o almacenamiento externo.

## Estructura

```
app/backend/
├── argon_api/
│   ├── main.py          endpoints, CORS, errores
│   ├── service.py       OP01–OP06
│   ├── forecast.py      vigencia, selección, celda, conversiones, avisos
│   ├── pipeline.py      job: Open-Meteo → modelo → archivos → BD
│   ├── engines.py       MockEngine y TorchEngine (red del starter)
│   ├── artifacts.py     archivo horario: escritura atómica y validación
│   ├── geometry.py      grillas, static.npz, celda más cercana
│   ├── db.py            tablas del DBML
│   ├── catalog_seed.py  rutas de Huaraz (coordenadas aproximadas)
│   └── errors.py        códigos y categorías
├── scripts/             correr_pronostico.py · exportar_artefacto_modelo.py
├── integracion/         http-provider.ts para el frontend
├── tests/               pytest
└── schema.sql           DDL PostgreSQL
```

## Pendiente

- Pesos reales y `static.npz` (Brian).
- Verificar coordenadas, tiempos y altitudes de las rutas (`catalog_seed.py`).
- Rutas personales GPX e imagen para compartir: fuera del alcance P0 (RF17 es P2); la imagen puede generarse en el frontend con los datos de la evaluación.
