# ARGON · Integración del backend con el frontend y el modelo

Estado al 7 dic 2026: backend completo y probado (16 pruebas) con motor simulado. Falta conectar el modelo real y la web.

## Para Rodrigo · conectar la web (≈ 10 min)

1. Copiar `app/backend/integracion/http-provider.ts` a `app/frontend/src/services/http-provider.ts` (ya pasa `npm run typecheck` y `npm run lint`).
2. En `src/services/product-service.ts`:
   ```ts
   import { createHttpProvider } from './http-provider.ts';
   const apiUrl = import.meta.env.VITE_ARGON_API_URL;
   export const productService: ProductService = apiUrl ? createHttpProvider(apiUrl) : createMockProvider();
   ```
3. Local: `VITE_ARGON_API_URL=http://localhost:8000 npm run dev`. Vercel: variable `VITE_ARGON_API_URL` con la URL de Render.

**Qué cambia respecto del mock (H12):**

| Campo | Antes (mock) | Ahora (backend) |
|---|---|---|
| `Itinerary.id`, `Stage.id` | `demo-ridge`, `r1` | `"1"`, `"1-3"` (ruta-orden) |
| `Stage.coordinates`, `elevationMeters` | `null` | latitud/longitud y metros |
| `Stage.syntheticCell` | celda inventada | celda REAL de 3 km más cercana (mismo formato `{row, column}`); `cell` trae además centro y distancia |
| `WeatherGrid.coordinates` | `null` | `{latitudes, longitudes, crs}` |
| `metadata.spatialReference` | `synthetic-grid` | `geographic-grid` cuando hay `static.npz` |
| `ServiceStatus.geographicCoverage` | `unverified` | `verified` con `static.npz` |
| Horizonte | fijo 4–12 dic | real: ~5 días desde la última emisión GFS |
| Escenarios demo (6, 7, 8 dic) | simulados | no existen: los parciales/ausencias son reales |

**Campos nuevos opcionales** (se pueden mostrar): `alerts[]` y `windChillIndexC` por etapa, `summary.alertCount`, `metadata.warnings[]` (emisión antigua, resultado parcial), `metadata.issuedAgeHours`, `ModelInformation.weightsSha256`, `Itinerary.routeVerified`.

Los errores ya llegan como `ServiceError`; `fieldErrors` usa las mismas claves que `validation.ts`.

## Para Brian · conectar el modelo (≈ 15 min)

**Si usaste la CNN del starter sin cambios:**
1. Al final del notebook: `exportar(model, mu_x, sd_x, clim_all, anom_sd, carpeta="../models", version="argon-cnn-v1")` (de `app/backend/scripts/exportar_artefacto_modelo.py`).
2. Subir a `models/`: `modelo.pt`, `modelo_stats.npz`, `VERSION` y una copia de `static.npz`.

**Si cambiaste algo (variables derivadas, otra cabeza, otra normalización):**
1. Copiar `app/backend/integracion/argon_model_plantilla.py` a `models/argon_model.py` y pegar tu clase y tu preprocesamiento en `cargar()` y `predecir()`.
2. El backend lo usa automáticamente en lugar de su copia del starter.

**En ambos casos, comprobar paridad** (prueba de que el producto usa el modelo de Kaggle):
```bash
cd app/backend
ARGON_ENGINE=torch python scripts/verificar_paridad.py --submission ruta/a/submission.csv
# debe terminar en "PARIDAD OK"
```

## Para Evelyn · desplegar

1. Render → New → Blueprint → este repo (`render.yaml`). Cuando estén los pesos: `ARGON_ENGINE=torch`.
2. Copiar `ARGON_ADMIN_TOKEN` de Render a los secretos de GitHub junto con `ARGON_API_URL`.
3. Pasar la URL a Rodrigo y agregar su dominio a `ARGON_CORS_ORIGINS` si cambia.
4. Si Render no da (memoria de PyTorch en el plan gratuito), se entrega en local siguiendo el README: las bases lo permiten.

## Lista final antes del 8 dic, 23:59

- [ ] Pesos + estadísticas + `static.npz` en `models/` (Brian)
- [ ] `verificar_paridad.py` → PARIDAD OK
- [ ] Descarga real de Open-Meteo probada (`python scripts/correr_pronostico.py`)
- [ ] Coordenadas y tiempos de las rutas revisados; `verificada = true` en las que estén bien
- [ ] Backend desplegado o README local probado por alguien externo
- [ ] Web conectada (`VITE_ARGON_API_URL`) y flujo completo probado: catálogo → planificar → evaluar → laboratorio
- [ ] `isDemo` en `false` en todas las respuestas (señal de que corre el modelo real con geometría oficial)
