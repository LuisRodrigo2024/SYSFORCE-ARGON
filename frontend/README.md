# ARGON · Frontend (React 19 + TypeScript + Vite)

Interfaz web modular para explorar itinerarios de la Cordillera Blanca, planificar salidas por etapas, comparar pronósticos meteorológicos y auditar grillas `17×13` vs `70×35` en el Laboratorio del modelo.

## Arquitectura del cliente

```text
frontend/src/
├── app/              # Router, AuthProvider (JWT + roles), PlanningProvider, ErrorBoundary
├── components/
│   ├── auth/         # RouteGuard (RequireAuth por sesión y rol)
│   ├── feedback/     # Estados de carga, error y vacío
│   ├── layout/       # AppLayout, sidebar con sesión, guía interactiva
│   ├── tourism/      # Tarjetas de itinerario, relieve y panoramas
│   ├── ui/           # Primitivas accesibles y metadatos de procedencia
│   └── weather/      # Tabla por etapa, EvolutionChart SVG, GridPanel Canvas
├── config/           # env.ts (API_BASE_URL centralizado), navigation.ts, weather.ts
├── features/         # Subcomponentes modulares de planificación y acompañante
├── hooks/            # Consultas cancelables y flujo de evaluación
├── pages/            # S01–S06 + Login + AdminPanel
├── services/         # api-client.ts (Bearer + errores), auth-service.ts, argon-http-provider.ts
└── styles/           # Hojas de estilo desacopladas por vista y dominio
```

## Variables de entorno

Copia `.env.example` a `.env`:

- `VITE_API_BASE_URL`: URL del backend FastAPI (`http://localhost:8000` en desarrollo local, `/api` detrás de Nginx en Docker). Si queda vacío, activa el proveedor offline de demostración.

## Comandos

```bash
cd frontend
npm ci
npm run dev
npm run typecheck
npm run lint
npm run test:unit
npm run build
```
