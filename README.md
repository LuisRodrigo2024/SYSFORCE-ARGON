# ARGON · Plataforma de Downscaling Meteorológico (3 km) y Planificación de Rutas

[![CI ARGON](https://github.com/LuisRodrigo2024/SYSFORCE-ARGON/actions/workflows/ci.yml/badge.svg)](https://github.com/LuisRodrigo2024/SYSFORCE-ARGON/actions/workflows/ci.yml)
![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

> **De grilla meteorológica global (~27 km GFS) a escala local de montaña (~3 km) en la Cordillera Blanca, Perú.**
> Plataforma full-stack para explorar itinerarios turísticos de altura, evaluar ventanas horarias etapa por etapa y comparar campos atmosféricos con trazabilidad criptográfica y control de acceso basado en roles.

---

## Resumen Ejecutivo

**ARGON** nació en la **Hackathon IA PUCP 2026** y fue refactorizado íntegramente a una arquitectura profesional de monorepo (`v2.0.0`) manteniendo intactos los pesos del ensamble neuronal entrenado en Kaggle (`models/`).

- **Problema que resuelve:** Los modelos meteorológicos globales gratuitos como **NOAA GFS** (~27 km por celda) promedian valles profundos y cumbres por encima de los 4,600 m s. n. m. en una misma celda, ocultando heladas nocturnas, vientos locales y cambios bruscos de humedad en rutas como **Laguna 69** o **Portachuelo de Llanganuco**.
- **Solución:** Un pipeline automático ingesta el pronóstico GFS desde Open-Meteo, aplica downscaling neuronal o reglas físicas de relieve a **~3 km (`70×35` celdas)**, persiste artefactos horarios verificados por SHA-256 e históricos en PostgreSQL, y expone una aplicación web protegida con **JWT + bcrypt + RBAC** para operadores de campo y administradores.

---

## Stack Tecnológico

| Capa | Tecnologías |
|---|---|
| **Backend API** | Python 3.12, FastAPI, Pydantic v2 (`pydantic-settings`), Uvicorn, SQLAlchemy 2.0, `psycopg` v3, PyJWT (`HS256`), `bcrypt`, Ruff, Pytest + HTTPX |
| **Motor ML & Ciencia de Datos** | NumPy, PyTorch (`ExternalEngine` / `TorchEngine` con `weights_only=True`), `MockEngine` determinista de desarrollo/CI, ensamble CNN + U-Net de 7 miembros (`models/`) |
| **Frontend Web** | React 19, TypeScript 5.9, Vite 7, Tailwind CSS v4, React Router v7, Framer Motion / Motion, Lucide React, Node test runner + ESLint + Prettier |
| **Base de Datos & Infra** | PostgreSQL 16 (SQLite en tests unitarios aislados), Docker Compose, Nginx 1.27 (proxy inverso `/api/`, `/docs`, compresión gzip y headers de seguridad) |
| **CI/CD & Nube** | GitHub Actions (`ci.yml` + `pronostico.yml`), Render Blueprint (`render.yaml`), Vercel (`frontend/vercel.json`) |

---

## Arquitectura del Sistema

```mermaid
flowchart LR
    GFS["NOAA GFS via Open-Meteo<br/>17x13 (~27 km)"] --> Pipeline["Pipeline ARGON<br/>(Ingesta + Ventanas t-2..t)"]
    Pipeline --> Engine["Engine<br/>mock-rules | ensamble PyTorch 3 km"]
    Engine --> Storage["Artefactos .npz + SHA-256"]
    Storage --> Backend["FastAPI en capas<br/>routers · services · repositories"]
    PG[("PostgreSQL 16")] <--> Backend
    Backend <--> Nginx["Nginx Reverse Proxy (:80)"]
    Nginx <--> SPA["React 19 SPA<br/>AuthContext + RouteGuard"]
```

Consulta el detalle de capas, diagrama Entidad–Relación y matriz completa de permisos en **[`docs/architecture.md`](docs/architecture.md)**.

### Estructura del Monorepo

```text
SYSFORCE-ARGON/
├── .github/workflows/       # CI multi-job (ci.yml) + scheduler Render (pronostico.yml)
├── backend/                 # API FastAPI en capas limpias, Dockerfile y suite Pytest
│   ├── argon_api/           #   core/, db/, repositories/, schemas/, services/, api/
│   ├── scripts/             #   correr_pronostico.py (--demo / real) y paridad
│   └── tests/               #   20+ pruebas unitarias y de integración sin red externa
├── database/                # Esquema SQL, DBML y scripts idempotentes Docker init/
├── docs/                    # Arquitectura, Postman v2.1, reporte técnico y capturas
├── frontend/                # Aplicación React + Vite + Nginx + tests unitarios/E2E
├── ml/                      # Notebooks de entrenamiento (train/) y app Gradio (motor_hf/)
├── models/                  # Ensamble final Kaggle (7 modelos CNN/U-Net + config + sesgo)
├── docker-compose.yml       # Orquestación completa PostgreSQL + Backend + Frontend
├── render.yaml              # Blueprint de despliegue para Render
├── .env.example             # Plantilla de variables de entorno sin credenciales reales
└── CHANGELOG.md             # Historial de versiones (v1.0.0-academic -> v2.0.0)
```

---

## Credenciales Demo y Seguridad (RBAC)

En entornos locales y de demostración (`ARGON_SEED_DEMO_USERS=true`), el arranque siembra automáticamente dos cuentas con hash `bcrypt` para probar los flujos protegidos por JWT:

| Rol | Correo | Contraseña | Acceso habilitado |
|---|---|---|---|
| **Operador** (`operator`) | `operador@argon.pe` | `ArgonOperador#2026` | Planificador (`/planificar`), Comparador (`/comparar`), Ficha (`/ficha`), Laboratorio 3 km (`/laboratorio`), Evaluaciones y Grillas API |
| **Administrador** (`admin`) | `admin@argon.pe` | `ArgonAdmin#2026` | Todo lo anterior + Panel `/admin`, publicación manual de corridas GFS, auditoría de usuarios y verificación de rutas |

> Las vistas públicas (`/`, `/explorar`) y los endpoints de consulta (`/api/salud`, `/api/disponibilidad`, `/api/modelo`, `/api/itinerarios`, `/api/clima-puntual`) permanecen accesibles sin sesión; el token de máquina `X-Admin-Token` para CI/scheduler opera fail-closed en comparación en tiempo constante.

---

## Guía Rápida con Docker (Recomendado)

Requiere **Docker** y **Docker Compose**.

```bash
# 1. Clonar el repositorio y preparar variables de entorno
git clone https://github.com/LuisRodrigo2024/SYSFORCE-ARGON.git
cd SYSFORCE-ARGON
cp .env.example .env

# 2. Construir y levantar PostgreSQL + Backend + Frontend (Nginx)
docker compose up -d --build
```

Al iniciar:
1. PostgreSQL ejecuta `database/init/01_schema.sql` y `02_seed.sql` de forma idempotente.
2. FastAPI valida el catálogo, siembra los usuarios demo con `bcrypt` y descarga automáticamente el ciclo GFS vigente desde Open-Meteo (resolución mock de desarrollo por defecto para arrancar rápido sin requerir el dataset privado `data/static.npz` de Kaggle).
3. En redes sin acceso a internet, puedes generar un escenario meteorológico sintético al instante ejecutando:
   ```bash
   docker compose exec backend python scripts/correr_pronostico.py --demo
   ```

**Accesos en vivo:**
- Aplicación Web (Nginx): `http://localhost`
- Documentación interactiva Swagger UI: `http://localhost/docs` (o `http://localhost:8000/docs`)
- Esquema OpenAPI 3.1 JSON: `http://localhost/openapi.json`

Para detener y limpiar contenedores:
```bash
docker compose down -v
```

---

## Guía Rápida sin Docker (Desarrollo Local)

### 1. Backend (Python 3.12 + FastAPI)

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements-dev.txt

# Opcional: sembrar pronóstico sintético rápido para pruebas offline
python backend/scripts/correr_pronostico.py --demo

# Ejecutar servidor de desarrollo (http://127.0.0.1:8000/docs)
uvicorn argon_api.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

Para ejecutar las validaciones del backend:
```bash
ruff check backend
pytest backend/tests -v
```

### 2. Frontend (Node.js 22+ & Vite)

```bash
cd frontend
cp .env.example .env
# Asegúrate de tener VITE_API_BASE_URL=http://127.0.0.1:8000 si no usas proxy Nginx
npm ci
npm run dev
```

Validaciones de calidad en frontend:
```bash
cd frontend
npm run format:check
npm run typecheck
npm run lint
npm run test:unit
npm run build
```

### 3. Habilitar el Ensamble PyTorch Real (Opcional)

El directorio `models/` contiene los **7 modelos CNN y U-Net entrenados** (`argon-ensamble-fisico-v2-ancho`). Debido a las reglas de distribución de datos de Kaggle, el archivo privado `data/static.npz` no se versiona en Git. Si cuentas con `data/static.npz`:

- En local, instala PyTorch (`pip install torch pandas scipy`) y define `ARGON_ENGINE=torch` y `ARGON_STATIC_NPZ=/ruta/a/static.npz`.
- En Docker, construye con `--build-arg ARGON_INSTALL_TORCH=true`, monta `data/` y cambia `ARGON_ENGINE=torch` en `.env`.

---

## API REST & Colección Postman

- **Swagger UI / OpenAPI 3.1:** Disponible en `/docs` y `/redoc`.
- **Colección Postman v2.1:** Importa [`docs/postman/ARGON_API.postman_collection.json`](docs/postman/ARGON_API.postman_collection.json), que incluye variables de entorno, scripts automáticos para guardar el JWT al iniciar sesión y pruebas para endpoints públicos, operador y admin.

---

## Capturas Reales de la Aplicación (Verificada sobre Docker Compose)

| Centro de Operaciones (`/` · Público) | Explorador de Itinerarios (`/explorar`) |
|---|---|
| ![Inicio ARGON](docs/screenshots/01-home.png) | ![Explorador ARGON](docs/screenshots/02-explorer.png) |

| Inicio de Sesión JWT & RBAC (`/login`) | Planificador de 4 Pasos (`/planificar` · Operador) |
|---|---|
| ![Login RBAC](docs/screenshots/03-login-rbac.png) | ![Planificador](docs/screenshots/04-planner.png) |

| Evaluación Comparativa (`/comparar` · Operador) | Laboratorio GFS 27 km vs ARGON 3 km (`/laboratorio`) |
|---|---|
| ![Comparador](docs/screenshots/05-comparison.png) | ![Laboratorio de Grillas](docs/screenshots/06-laboratory-grids.png) |

| Panel Administrativo (`/admin` · Rol Admin) | Documentación Interactiva OpenAPI 3.1 (`/docs`) |
|---|---|
| ![Panel Admin](docs/screenshots/07-admin-panel.png) | ![Swagger UI](docs/screenshots/08-swagger-api.png) |

---

## Despliegue y Automatización

- **Render (`render.yaml`):** Configura automáticamente el servicio web `argon-api` con Python `3.12.8`, health check en `/api/salud` y generación automática de `ARGON_JWT_SECRET` y `ARGON_ADMIN_TOKEN`.
- **GitHub Actions (`pronostico.yml`):** Mantiene activo el backend gratuito en Render cada 10 minutos y dispara corridas cada 6 horas tras cada ciclo GFS, incluyendo espera inteligente de cold-start en `/api/salud`, reintentos ante errores `502/503/504` y tolerancia a `409 REFRESH_IN_PROGRESS`.
- **Vercel (`frontend/vercel.json`):** Configura *Root Directory* en `frontend` y define `VITE_API_BASE_URL` apuntando al servicio en Render.

---

## Versiones y Respaldo Histórico

- **`main`:** Código productivo v2.0.0 verificado por CI.
- **[`backup/v1-original`](https://github.com/LuisRodrigo2024/SYSFORCE-ARGON/tree/backup/v1-original) / tag `v1.0.0-academic`:** Snapshot exacto e inalterado del repositorio original académico previo a la refactorización.
- **Historial detallado:** Ver [`CHANGELOG.md`](CHANGELOG.md).
