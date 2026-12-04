# ARGON — Entrega interna para Evelyn y Brian

4 de diciembre de 2026, Perú. Encargos 01, 02 y 02.1 aprobados por el responsable como **prototipo funcional simulado**. Sin integración real ni contrato API definitivo.

## Versión y acceso

- URL pública: pendiente de despliegue y comprobación HTTP; no usar `argon.test` como URL navegable.
- Repositorio: https://github.com/LuisRodrigo2024/SYSFORCE-ARGON
- Rama de entrega: `feature/frontend`, conservando el punto de control `4aa19bf0695d7c7e24a06fab945c2b69bf0474cc`.
- Identificar el commit exacto con `git rev-parse HEAD`. El estado de publicación y las evidencias de Encargo 03 se registran en [PUBLICACION.md](PUBLICACION.md).
- [Especificación funcional](../../../docs/ESPECIFICACION_FUNCIONAL.md), [mapeo completo](MAPEO_FUNCIONAL_BACKEND.md) y [auditoría aprobada del prototipo](AUDITORIA_INTEGRAL_ARGON.md).

## Ejecución

Node 22.12 o superior. Desde `app/frontend/`: `npm ci`, `npm run dev`. Para producción: `npm run build` y `npm run preview`. La URL local la informa Vite. No se requieren claves ni backend.

Validar con `npm run typecheck`, `npm run lint`, `npm run test:unit`, `npm run build`, `npm test` y `npm run format:check`. Instalar Chromium mediante `npx playwright install chromium` si falta. El modo interceptado `ARGON_OFFLINE_TESTS=1` solo comprueba el build y no acredita hosting.

Vercel: raíz **app/frontend**, framework Vite, instalación `npm ci`, build `npm run build`, salida `dist`. `vercel.json` contiene el fallback SPA. Publicar esta rama sin integrar a main. Ninguna variable de entorno del backend es necesaria para esta demo.

## Frontera funcional

Pantalla → hook/contexto → `ProductService` → proveedor. Reutilizar esta frontera y acordar un adaptador antes de sustituir el mock.

| Operación | Necesidad del frontend                          | Pantallas   | Ejemplos en `docs/examples/`                                                     |
| --------- | ----------------------------------------------- | ----------- | -------------------------------------------------------------------------------- |
| OP01      | Catálogo, etapas y tiempos acumulados           | S01/S02/S03 | `catalog.json`                                                                   |
| OP02      | Condición puntual por etapa y fecha/hora        | S02         | `localized-weather.json`                                                         |
| OP03      | Evaluación de alternativas por cada paso        | S03/S04/S05 | `evaluation-request.json`, `evaluation-response.json`, `evaluation-partial.json` |
| OP04      | Par de grillas con variable/hora/escala comunes | S06         | `grids.json`                                                                     |
| OP05      | Horizonte y disponibilidad                      | S01/S03/S06 | `service-status.json`                                                            |
| OP06      | Información/versiones/métricas con procedencia  | S06         | `model-information.json`                                                         |
| Errores   | Categoría, código y recuperación                | Transversal | `service-error.json`                                                             |

Son **nueve JSON** regenerables con `npm run examples`, todos marcados como demo/provisionales. `grids.json` contiene extractos de seis celdas por matriz, no matrices completas. La aplicación sí utiliza matrices completas simuladas. S05 reutiliza OP03; cambiar selección o gráfico no solicita otra inferencia.

## Demostración reproducible

1. Explorar Cumbres; consultar una etapa el **5 de diciembre de 2026** y pasar a Planificar.
2. Comparar salidas **05:00 y 09:00, hora Perú**; mínima deseada 5 °C. Evaluar, seleccionar alternativa, revisar etapas/gráfico y abrir Ficha. Recursos y acceso desconocidos siguen por confirmar; no hay ganador ni garantía de seguridad.
3. Abrir Laboratorio; cambiar variable/hora y consultar celdas. Las dos matrices comparten escala, unidad y hora válida.
4. Cumbres el **6 dic**: muestra parcial; **7 dic**: primer intento falla y Reintentar recupera en la sesión; **8 dic**: sin información; **12 dic, 20:00**: recorrido fuera de horizonte.

El horizonte fijo 4–12 dic 2026 es sintético. No promete disponibilidad real ni se actualiza automáticamente con la fecha del equipo.

## Acuerdos pendientes y H12

Con Evelyn y Brian: transporte/endpoints y agrupación de operaciones; catálogo verificado; `static.npz`, dominio/CRS/cobertura; ejes y orientación de matrices; asociación coordenada/celda y paso/hora válida; unidades y responsable de conversiones/indicadores; emisión/horizonte; errores/parciales/cancelación; caché; procedencia GFS y mismos pesos/versiones del modelo de Kaggle.

**H12 sigue abierto para integración:** los tipos internos contienen restricciones de demo: `WeatherGrid.coordinates: null`, `ServiceStatus.geographicCoverage: 'unverified'`, `samplingPolicy: 'previous-full-hour'` y `Stage.syntheticCell` requerida. Ampliar o separar modelos y adaptar datos después del acuerdo; validar coordenadas reales, política temporal y ausencia de celda sintética. No conectar datos reales mediante casts ni presentar estos literales como contrato definitivo.

Fechas internas ISO UTC; entrada/presentación Perú UTC−5, `America/Lima`. `null` significa desconocido/ausente y no cero. Sin inferir precipitación, ráfagas, seguridad, cierres ni precisión del modelo. La aprobación del prototipo no acredita producción ni integración.
