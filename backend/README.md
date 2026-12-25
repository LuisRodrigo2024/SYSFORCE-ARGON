# ARGON · Backend API (FastAPI + SQLAlchemy + JWT)

API modular por capas que ejecuta el pipeline meteorológico GFS → modelo de downscaling ARGON (`mock` o `torch` con `models/argon_model.py`) y expone operaciones autenticadas con JWT y RBAC para el frontend.

## Arquitectura por capas

```text
backend/argon_api/
├── core/           # config (pydantic-settings), errores uniformes, seguridad JWT + bcrypt
├── db/             # sesión SQLAlchemy, modelos ORM (incl. usuarios) y seed idempotente
├── repositories/   # acceso a datos (UserRepository, CatalogRepository, ForecastRepository)
├── schemas/        # DTOs Pydantic v2 de entrada/salida y documentación OpenAPI
├── services/       # lógica de negocio (OP01–OP06, pipeline, motores, geometría, artefactos)
├── api/            # dependencias RBAC y routers por dominio (system, auth, itineraries, weather, admin)
└── main.py         # fábrica FastAPI, CORS, security headers y exception handlers globales
```

## Ejecución local

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
cp .env.example .env
uvicorn argon_api.main:app --reload
```

- Documentación interactiva Swagger UI: `http://localhost:8000/docs`
- Redoc: `http://localhost:8000/redoc`
- Colección Postman: `../docs/postman/ARGON_API.postman_collection.json`

## Seguridad y roles

- **Público:** `GET /api/salud`, `GET /api/disponibilidad`, `GET /api/modelo`, `GET /api/itinerarios`, `POST /api/clima-puntual`, `POST /api/auth/login`, `POST /api/auth/register`.
- **Operador / Admin (JWT Bearer):** `GET /api/auth/me`, `POST /api/evaluaciones`, `GET /api/grillas`.
- **Administrador (`role=admin` o `X-Admin-Token`):** `POST /api/admin/corridas`, `GET /api/admin/corridas`, `GET /api/admin/usuarios`, `POST /api/itinerarios`, `PATCH /api/itinerarios/{id}/verificacion`.

## Pruebas y lint

```bash
cd backend
ruff check .
python -m pytest -v
```

## Publicar una corrida manual

```bash
cd backend
python scripts/correr_pronostico.py --demo   # datos GFS sintéticos sin red
python scripts/correr_pronostico.py          # descarga real Open-Meteo GFS
```
