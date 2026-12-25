# Arquitectura del Sistema ARGON

> Documento técnico de arquitectura tras la refactorización a monorepo productivo (`v2.0.0`).

---

## 1. Visión General y Flujo de Datos

ARGON transforma pronósticos meteorológicos globales **GFS** (~27 km de resolución, grilla `17×13`, variables `RH`, `T`, `U`, `V`) en campos de alta resolución espacial (**~3 km**, grilla `70×35` sobre el relieve de la Cordillera Blanca, Áncash, Perú) y los traduce en decisiones operacionales para itinerarios turísticos y de montaña.

```mermaid
flowchart LR
    GFS["NOAA GFS / Open-Meteo API<br/>Grilla 0.25 deg (17x13)"] -->|"Scheduler / POST admin/corridas"| Pipe["Pipeline de Pronóstico<br/>(pipeline_service.py)"]
    Pipe -->|"Ventana [t-2, t-1, t]"| Eng{"Motor de Inferencia"}
    Eng -->|"ARGON_ENGINE=mock"| Mock["MockEngine<br/>Reglas físicas + DEM"]
    Eng -->|"ARGON_ENGINE=torch"| ML["ExternalEngine<br/>Ensamble CNN + U-Net (models/)"]
    Mock --> NPZ["Artefactos Horarios .npz<br/>(70x35x4 + SHA-256)"]
    ML --> NPZ
    NPZ --> API["FastAPI Backend<br/>Capas Limpias + JWT + RBAC"]
    DB[("PostgreSQL 16<br/>Catálogo + Corridas + Usuarios")] <--> API
    API <-->|"REST JSON + Bearer JWT (/api/*)"| Nginx["Nginx Reverse Proxy<br/>SPA Estática + Compresión + Headers"]
    Nginx <--> Web["React 19 + TypeScript + Vite<br/>Rutas protegidas por rol"]
```

---

## 2. Arquitectura por Capas del Backend (`backend/argon_api/`)

Se migró desde módulos planos acoplados hacia una arquitectura por capas estrictas con separación de responsabilidades:

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| **Configuración y Seguridad** | `core/config.py`, `core/security.py`, `core/errors.py` | Validación tipada de variables `ARGON_*` (`pydantic-settings`), hashing `bcrypt`, tokens JWT (`HS256`), comparación en tiempo constante de `X-Admin-Token` y errores JSON uniformes (`ArgonError`). |
| **Persistencia y ORM** | `db/session.py`, `db/models.py`, `db/seed.py` | Motor SQLAlchemy 2.0 (PostgreSQL 16 en Docker/producción o SQLite en tests), tablas `usuarios`, `rutas_catalogo`, `puntos_ruta_catalogo`, `corridas_pronostico` y `pronosticos_horarios`, con semilla idempotente. |
| **Repositorios** | `repositories/` (`user`, `catalog`, `forecast`) | Consultas SQL/ORM encapsuladas y aisladas de la lógica HTTP. |
| **Esquemas / DTOs** | `schemas/` (`auth`, `catalog`, `weather`, `admin`, `common`) | Validación de entrada, serialización explícita de salida y documentación automática OpenAPI 3.1. |
| **Servicios de Dominio** | `services/` (`auth`, `catalog`, `forecast`, `pipeline`, `engines`, `geometry`, `artifacts`) | Lógica de autenticación, muestreo espacial exacto a celda nativa de 3 km (`nearest_cell`), comparación GFS vs ARGON y ejecución atómica del pipeline con verificación SHA-256. |
| **Routers e Inyección** | `api/deps.py`, `api/routers/` (`system`, `auth`, `itineraries`, `weather`, `admin`) | Endpoints RESTful, guardas `get_current_user`, `require_roles(...)` y `require_admin_or_token`. |

---

## 3. Modelo de Datos e Inicialización Idempotente (`database/`)

```mermaid
erDiagram
    usuarios {
        bigint id PK
        varchar email UK
        varchar full_name
        varchar password_hash
        varchar role "admin | operator"
        boolean is_active
        timestamptz created_at
    }
    rutas_catalogo {
        bigint id PK
        varchar codigo UK
        varchar nombre
        varchar tipo
        integer duracion_minutos
        boolean verificada
    }
    puntos_ruta_catalogo {
        bigint ruta_id PK,FK
        integer orden PK
        varchar codigo
        varchar nombre
        integer minutos_desde_salida
        numeric latitud
        numeric longitud
        numeric elevacion_metros
    }
    corridas_pronostico {
        bigint id PK
        varchar version_modelo
        char huella_pesos_sha256
        timestamptz gfs_emitido_en_utc
        timestamptz generado_en_utc
        varchar fuente_emision
        varchar motor
    }
    pronosticos_horarios {
        bigint corrida_id PK,FK
        timestamptz hora_valida_utc PK
        varchar estado "completo | parcial"
        text archivo_resultado
    }
    rutas_catalogo ||--|{ puntos_ruta_catalogo : contiene
    corridas_pronostico ||--|{ pronosticos_horarios : genera
```

- En Docker Compose, PostgreSQL monta `./database/init/` (`01_schema.sql` y `02_seed.sql` con `CREATE TABLE IF NOT EXISTS` y `ON CONFLICT DO NOTHING`) para inicializar estructura y rutas de referencia de forma repetible.
- Al iniciar FastAPI, `init_db()` asegura de forma idempotente las cuentas demo protegidas con `bcrypt` (cuando `ARGON_SEED_DEMO_USERS=true`).

---

## 4. Seguridad, Autenticación y Control de Acceso (RBAC)

- **Contraseñas:** Almacenamiento exclusivo con `bcrypt` (nunca en texto plano).
- **Tokens JWT:** Firmados con `HS256` (`ARGON_JWT_SECRET`), expiración configurable (`ARGON_ACCESS_TOKEN_EXPIRE_MINUTES`) y validación de usuario activo en base de datos en cada solicitud.
- **Matriz de permisos:**

| Recurso / Endpoint | Público | `operator` | `admin` | `X-Admin-Token` (CI) |
|---|---|---|---|---|
| `GET /api/salud`, `/api/disponibilidad`, `/api/modelo` | Sí | Sí | Sí | — |
| `GET /api/itinerarios`, `POST /api/clima-puntual` | Sí | Sí | Sí | — |
| `POST /api/evaluaciones`, `GET /api/grillas` | `401` | Sí | Sí | — |
| `POST /api/itinerarios`, `PATCH /api/itinerarios/{id}/verificacion` | `401` | `403` | Sí | — |
| `GET /api/admin/corridas`, `GET /api/admin/usuarios` | `401` | `403` | Sí | — |
| `POST /api/admin/corridas` | `401` | `403` | Sí | Sí (tiempo constante) |

- **Fail-closed:** Si `ARGON_ADMIN_TOKEN` está vacío, la cabecera `X-Admin-Token` es rechazada sistemáticamente con `403`.
- **Headers HTTP:** Tanto FastAPI como Nginx aplican `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy: strict-origin-when-cross-origin`.

---

## 5. Arquitectura Modular del Frontend (`frontend/src/`)

- **Configuración y Cliente HTTP (`config/env.ts`, `services/api-client.ts`):** Resuelve `API_BASE_URL` (`VITE_API_BASE_URL`), inyecta automáticamente `Authorization: Bearer <token>`, normaliza errores a `ProductServiceFailure` y escucha sesiones expiradas (`401`).
- **Contexto de Sesión y Guardas (`app/AuthProvider.tsx`, `components/auth/RouteGuard.tsx`):** Persiste sesión verificando `/api/auth/me` al cargar, redirige usuarios anónimos a `/login` guardando la ruta de origen, y bloquea rutas administrativas (`/admin`) para usuarios sin rol `admin`.
- **Planificador Modular (`features/planning/`):** Divide la interfaz de planificación en componentes especializados (`AlternativeEditor`, `WeatherPreferencesStep`, `OperationalRestrictionsStep`, `PlanningSummaryStep`).
- **Eliminación de dependencias residuales:** Se removió el SDK externo heredado (`buildsol`), utilizando la Web Speech API nativa (`window.speechSynthesis`) en el modo acompañante demo.

---

## 6. Motores de Inferencia y Artefactos ML (`models/`, `ml/`)

- **`models/` (Ensamble final de Kaggle):** Mantiene los 7 miembros entrenados (`miembro_1_cnn_fisica_ancho` .. `miembro_4_cnn_fisica_ancho` y `miembro_5_unet_fisica_ancho` .. `miembro_7_unet_fisica_ancho`), el contrato `argon_model.py` (`cargar` / `predecir`), arquitectura en `sysforce_modelo.py`, corrección de sesgo `sesgo.npy` y `config.json`.
- **Modos intercambiables:**
  - `ARGON_ENGINE=mock`: corre en entornos livianos/CI con DEM sintético de fallback y reglas físicas deterministas, garantizando contratos de forma, tiempos y trazabilidad SHA-256.
  - `ARGON_ENGINE=torch`: carga de forma segura (`weights_only=True`) el ensamble PyTorch oficial cuando se provee `data/static.npz` y dependencias CPU/GPU de PyTorch.
- **`ml/`:** Conserva el historial reproducible de ingeniería de datos, experimentos de entrenamiento (`ml/train/`) y el demostrador Gradio (`ml/motor_hf/`).

---

## 7. Despliegue, Docker e Integración Continua

- **Contenedores (`docker-compose.yml`):**
  - `db`: `postgres:16-alpine` con volumen persistente `argon_pgdata` e inicialización idempotente desde `database/init/`.
  - `backend`: imagen `python:3.12-slim` ejecutando bajo usuario sin privilegios (`argon`), montaje de `models/` en solo lectura y volumen `argon_storage` para artefactos `.npz`.
  - `frontend`: build multietapa Node 22 → `nginx:1.27-alpine` con compresión gzip, caché inmutable de assets y proxy inverso para `/api/`, `/docs`, `/redoc` y `/openapi.json`.
- **CI (`.github/workflows/ci.yml`):** Valida automáticamente en cada `push`/`pull_request` a `main`:
  1. `ruff check .` y `pytest -v` (Backend Python 3.12).
  2. `format:check`, `typecheck`, `lint`, `test:unit` y `build` (Frontend Node 22).
  3. `docker compose config -q` y construcción de imágenes `backend` y `frontend`.
- **Automatización Render (`.github/workflows/pronostico.yml` + `render.yaml`):** Despierta el servicio con polling a `/api/salud`, tolera cold-starts (`502/503/504`) con backoff progresivo y trata `409 REFRESH_IN_PROGRESS` como ejecución válida cuando el auto-refresh de arranque ya está publicando una corrida.
