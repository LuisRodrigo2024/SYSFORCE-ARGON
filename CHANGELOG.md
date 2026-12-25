# Changelog · ARGON

Todos los cambios notables del proyecto se documentan siguiendo [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y [Semantic Versioning](https://semver.org/).

## [v2.0.0] - 2026-12-25 · Refactorización Productiva y Portafolio

### Añadido
- **Estructura de monorepo estándar:** Reorganización completa en `backend/`, `frontend/`, `database/`, `models/`, `ml/`, `docs/` y `.github/`.
- **Seguridad JWT + RBAC + bcrypt:**
  - Modelo `Usuario` en PostgreSQL/SQLAlchemy con roles `operator` y `admin` y contraseñas cifradas con `bcrypt`.
  - Endpoints `/api/auth/login`, `/api/auth/register` y `/api/auth/me`.
  - Protección de `/api/evaluaciones`, `/api/grillas` (`operator|admin`) y rutas administrativas `/api/admin/*` e `/api/itinerarios` mutantes (`admin` o `X-Admin-Token` en tiempo constante fail-closed).
- **Frontend modular y autenticado:**
  - Cliente HTTP centralizado (`frontend/src/services/api-client.ts`) y configuración de URL (`src/config/env.ts`) con inyección automática de Bearer JWT y manejo uniforme de errores.
  - Guardas de ruta por rol (`RouteGuard`), vista `/login` con acceso rápido de demostración y panel `/admin` para auditoría de corridas, usuarios e itinerarios.
  - Modularización del planificador de 4 pasos en `src/features/planning/`.
- **Reproducibilidad con Docker y Nginx:**
  - `backend/Dockerfile` multi-propósito (con build arg opcional `INSTALL_TORCH`), `frontend/Dockerfile` multietapa + `frontend/nginx.conf` (proxy inverso `/api/`, `/docs`, `/redoc`, gzip y cabeceras de seguridad) y `docker-compose.yml` con PostgreSQL 16 e inicialización SQL idempotente (`database/init/`).
- **Integración Continua y Documentación:**
  - Workflow `.github/workflows/ci.yml` (`push`, `pull_request`, `workflow_dispatch`) para Ruff, Pytest, Prettier, TypeScript, ESLint, unit tests de Node, build de Vite y build Docker.
  - Colección Postman (`docs/postman/ARGON_API.postman_collection.json`), `docs/architecture.md`, `CHANGELOG.md` y capturas verificadas en vivo (`docs/screenshots/`).

### Cambiado
- **Backend en capas limpias:** Refactorización desde módulos planos hacia `core/`, `db/`, `repositories/`, `schemas/`, `services/` y `api/routers/`, externalizando credenciales y CORS a variables de entorno (`ARGON_*`).
- **Carga segura de pesos PyTorch:** Uso explícito de `weights_only=True` en `TorchEngine`.
- **Pipeline Render (`.github/workflows/pronostico.yml` + `render.yaml`):** Se añadieron polling de calentamiento a `/api/salud`, reintentos progresivos ante cold-starts `502/503/504`, manejo exitoso de `409 REFRESH_IN_PROGRESS` cuando el auto-refresh ya está en curso y alineación a Python `3.12.8`.
- **Codificación UTF-8:** Conversión de documentación y archivos SQL a UTF-8 limpio con saltos de línea LF.

### Eliminado
- SDK residual sin uso (`buildsol`) y función serverless `/api/demo-alert-audio` en el frontend (reemplazada por `window.speechSynthesis` nativo).
- Archivos duplicados, borradores de pitch, notebooks redundantes, binarios corruptos y logs residuales de desarrollo.

---

## [v1.0.0-academic] - 2026-07 · Versión Original Académica (Hackathon IA PUCP 2026)

Preservada íntegramente en la rama histórica [`backup/v1-original`](../../tree/backup/v1-original) y la etiqueta `v1.0.0-academic`.

### Incluido en la entrega original
- Ensamble neuronal físico CNN + U-Net de 7 modelos (`models/`) para downscaling GFS (27 km → 3 km) sobre la Cordillera Blanca.
- Prototipo inicial en `app/backend/` (FastAPI monolítico) y `app/frontend/` (React + Vite).
- Notebooks de entrenamiento e ingeniería meteorológica (`train/`) y demo Gradio (`app/motor_hf/`).
