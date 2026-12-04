# ARGON — Frontend del prototipo funcional

## Encargo 03 — Publicación y entrega interna

Encargos 01, 02 y 02.1 **aprobados por el responsable como prototipo funcional simulado**. [Entrega para Evelyn y Brian](docs/ENTREGA_BACKEND.md) y [estado efectivo de publicación](docs/PUBLICACION.md). Se conserva `feature/frontend` y el punto de control `4aa19bf`; Encargo 03 autoriza commit, push y hosting, sin merge ni integración real.

Vercel: raíz `app/frontend`, Vite, `npm ci`, `npm run build`, salida `dist`. `vercel.json` prepara el fallback SPA. Consultar el estado de publicación antes de compartir una URL como verificada.

## Revisión 02.1 — 4 de diciembre de 2026

[Auditoría integral](docs/AUDITORIA_INTEGRAL_ARGON.md): dos iteraciones de corrección y refinamiento, seguidas de verificación final. Se conservó S01 sin cambios de píxeles en escritorio/móvil. Se distinguen consultas anteriores en S02, errores accesibles y resumen completo en S03, selección/cifras/series en S04, advertencias exportadas en S05 y escala/disponibilidad en S06.

Resultados actuales: TypeScript, ESLint, build y 9 pruebas del motor aprobados; **72/72 Playwright**, cuatro tamaños, mediante interceptación del build real. HTTP local bloqueado por permisos de socket; no se validó hosting. Formato global aprobado tras resolver los siete archivos heredados autorizados en el cierre.

Comparador visual local: `test-results/argon-audit/index.html`. Capturas iniciales/finales y observaciones conservadas por separado, fuera de Git. `tests/audit.spec.ts` añade seis casos de regresión en cuatro tamaños. `scripts/audit-probe.ts` reproduce cinco estados adicionales en escritorio/móvil y registra observaciones sin borrar evidencia anterior.

Para repetir el ciclo: capturar antes de cambiar, priorizar hallazgos, modificar, compilar, repetir los mismos escenarios e inspeccionar las imágenes. Emplear un directorio nuevo para cada corrida de Playwright, por ejemplo `npm test -- --output=test-results/argon-audit/review-20261205`. Las sondas usan siempre interceptación: `node scripts/audit-probe.ts final-20261205T090000`; requieren un build actualizado y un navegador instalado. Si Playwright busca en una caché vacía, establecer `PLAYWRIGHT_BROWSERS_PATH` a la instalación existente autorizada o seguir `npx playwright install chromium`. No modificar la configuración normal para resolver esa diferencia del entorno.

Recomendado con observaciones menores como **prototipo simulado**. Aprobado por el responsable como prototipo simulado. Quedan pendientes contrato y adaptación de tipos para datos reales, y validación conjunta con backend/modelo.

Encargo 02 construido sobre la base aprobada del Encargo 01 (`4aa19bf`). Se conservan stack, identidad y arquitectura. Fuente del producto: [especificación funcional](../../docs/ESPECIFICACION_FUNCIONAL.md).

**Modo demostración — Datos simulados.** Este prototipo permite recorrer el flujo sin backend, pero no sustituye la aceptación final con itinerarios verificados, GFS actual y el modelo de Kaggle.

## Ejecución reproducible

Desde `app/frontend/`, con Node 22.12+ y npm. Entorno utilizado: Node 24.19.0, npm 11.17.0, Vite 7.3.8.

```powershell
npm ci
npm run dev
```

Abrir la URL que informe Vite, normalmente `http://127.0.0.1:5173`. El lockfile se conserva sin cambios; no se añadieron dependencias. Usar npm install solo al modificar dependencias deliberadamente.

```powershell
npm run typecheck
npm run lint
npm run test:unit
npm run build
npx playwright install chromium
npm test
npm run examples
```

Playwright inicia su propio servidor en 5173. Para evitar un puerto ocupado sin intervenir procesos ajenos:

```powershell
$env:ARGON_TEST_PORT='5175'
npm test
Remove-Item Env:ARGON_TEST_PORT
```

### Alternativa para un navegador sin acceso a red

En el entorno del agente, Vite inició en `http://127.0.0.1:5174`, pero Chromium rechazó la conexión con `ERR_NETWORK_ACCESS_DENIED`. Se utilizó una alternativa de pruebas sobre el build real:

```powershell
npm run build
$env:ARGON_OFFLINE_TESTS='1'
npm test
Remove-Item Env:ARGON_OFFLINE_TESTS
```

Este modo sirve los archivos reales de `dist/` mediante interceptación Playwright en `http://argon.test`. Es un origen virtual exclusivo de las pruebas, no una URL publicada ni accesible desde una pestaña normal. Incluye fallback SPA y 404 de recursos ausentes. Valida la aplicación compilada, no la conectividad TCP ni la configuración de un hosting real. Chromium debe estar instalado; puede indicarse una instalación existente mediante `PLAYWRIGHT_BROWSERS_PATH`.

## Pantallas implementadas

| Pantalla           | Acciones disponibles                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| S01 · Inicio       | Composición aprobada, accesos funcionales, catálogo, procedencia y pie del SVG corregido                                           |
| S02 · Explorador   | Búsqueda/tipo, selección, etapas, consulta meteorológica puntual y planificación con selección conservada                          |
| S03 · Planificador | Agregar/modificar/eliminar alternativas; fecha/hora, preferencias opcionales, declaraciones, restricciones, validación y reintento |
| S04 · Evaluación   | Comparación, indicadores y restricciones separados, tabla/tarjetas de etapas, gráficos, edición y reevaluación                     |
| S05 · Ficha        | Reutiliza la alternativa evaluada; indicaciones, resumen copiable e impresión sencilla, sin nueva inferencia                       |
| S06 · Laboratorio  | Variables/horas, matrices completas 17×13 y 70×35, escala común y consulta de celda por puntero, flechas o índices                 |

La sesión React conserva borrador, resultados y selección durante navegación. No hay persistencia empresarial. Recargar S04/S05 sin evaluación permite recuperarse desde el planificador. Un borrador modificado se distingue de los resultados de la evaluación anterior.

## Flujo de demostración

1. En S02 seleccionar un itinerario y consultar una etapa del 5 de diciembre de 2026.
2. Pulsar Planificar este itinerario. S03 conserva la selección; se pueden comparar diferentes rutas, fechas u horas.
3. Para dos horarios, usar Cumbres, 5 dic, 05:00 y 09:00; configurar mínima deseada 5 °C y dejar viento sin preferencia. Recursos y acceso comienzan desconocidos.
4. Evaluar: la primera alternativa queda fuera de esa preferencia y la segunda cumple en el escenario. Ambas conservan restricciones por confirmar; no hay ganador ni afirmación de seguridad.
5. Revisar paso previsto frente a hora válida, cambiar variable/series del gráfico y seleccionar otra alternativa.
6. Preparar la ficha, copiar o imprimir; volver y abrir el laboratorio. Cambiar variable, hora y celda de las matrices.
7. Editar configuración, comprobar entradas conservadas y reevaluar.

Escenarios: 6 dic en Cumbres produce una muestra ausente; 7 dic falla una vez por solicitud y permite reintento; 8 dic no tiene muestras. Cumbres el 12 dic a las 20:00 se rechaza porque termina fuera del horizonte. Duración máxima 3 h o recursos no disponibles demuestra restricciones incompatibles.

El horizonte sintético es fijo: 4 dic 00:00 a 12 dic 23:00 de 2026, hora de Perú. No expresa disponibilidad del modelo real. Los escenarios se activan mediante los campos ordinarios, sin controles técnicos adicionales.

## Arquitectura

React/TypeScript/Vite/Tailwind, Router y Lucide se conservan con sus versiones del lockfile. Inter y Manrope locales, paleta andina y SVG originales. Los gráficos SVG y matrices Canvas permiten interacción sin incorporar dependencias nuevas.

| Ubicación                               | Responsabilidad                                               |
| --------------------------------------- | ------------------------------------------------------------- |
| `src/app/`                              | Router, contexto y proveedor de sesión                        |
| `src/pages/`                            | Seis pantallas funcionales y 404                              |
| `src/components/`                       | Layout, controles, feedback, tabla, gráficos y grillas        |
| `src/features/planning/validation.ts`   | Validación compartida de configuración y solicitud            |
| `src/hooks/`                            | Consultas cancelables y acción de evaluación                  |
| `src/services/`                         | ProductService OP01–OP06 y errores tipados                    |
| `src/mocks/`                            | Catálogo, campo meteorológico común y proveedor determinista  |
| `src/types/`, `src/lib/`, `src/config/` | Modelos provisionales, tiempo/formato, variables y navegación |
| `src/styles/`                           | Base aprobada y estilos de pantallas operativas               |
| `tests/`, `scripts/`, `docs/`           | Pruebas, exportación de ejemplos y entrega para backend       |

Pantalla → hook/contexto → ProductService → proveedor. Las pantallas no importan fixtures. OP02/03 y celdas de salida OP04 usan la misma fuente sintética y muestreo de hora completa anterior. Indicadores y restricciones se calculan en el proveedor, sin duplicarlos en pantallas. AbortSignal y comprobaciones de solicitud activa descartan respuestas abandonadas.

## Entrega para backend

[MAPEO_FUNCIONAL_BACKEND.md](docs/MAPEO_FUNCIONAL_BACKEND.md) contiene la matriz pantalla/acción/RF/operación/entrada/salida/estados, la distinción entre acciones locales y remotas, convenciones provisionales y acuerdos pendientes con Evelyn/Brian.

Los nueve [ejemplos JSON](docs/examples/) se generan desde ProductService con `npm run examples`: catálogo, consulta puntual, solicitud/respuesta de evaluación, parcial, grillas, disponibilidad, información complementaria y error. Todos llevan marca simulada/provisional y no constituyen contrato HTTP definitivo. El ejemplo de grillas solo incluye celdas representativas identificadas; OP04 de la aplicación sí retorna matrices completas.

Unidades: °C, %, km/h; U/V en m/s, dirección meteorológica de procedencia en grados. Intercambio UTC ISO 8601, UI America/Lima. Emisión/generación/versión reales y métricas siguen desconocidas. GFS fila 0 norte; salida fila 0 sur; columna 0 oeste. Canvas presenta norte arriba sin cambiar los índices del array.

## Validación y evidencia

Resultados efectivos en [VALIDACION.md](VALIDACION.md). Se conservan los cuatro viewports: 1440×900, 1280×800, 768×1024 y 390×844. Las pruebas anteriores se actualizaron para pantallas funcionales, conservando navegación, teclado, selección, recarga y 404.

Capturas: `test-results/encargo-02/navigation-visual-review-artifacts-{desktop,laptop,tablet,mobile}/S01.png` a `S06.png`, además de parciales. Evidencia inicial S03/S04: `test-results/encargo-02-review/`. Informe: `playwright-report/encargo-02/index.html`. Las salidas de Encargo 01 se mantienen separadas. Generar capturas no equivale a aprobar visualmente su diseño.

Git excluye dependencias, dist, reportes, capturas, logs, archivos locales y tsbuildinfo. Lockfile y ejemplos sí se versionan; se excluyen de Prettier para conservar su salida determinista. No se realizaron commits, merges, push ni despliegue durante este encargo.

## Límites y siguiente integración

Sin georreferenciación, métricas reales, avisos oficiales conectados, ordenamiento automático, autenticación, pagos, reservas o P2. Preferencias no son estándares de seguridad. Viento máximo muestreado no es ráfaga; datos ausentes no son cero ni se unen en los gráficos.

Publicación posterior: hosting SPA con fallback/404 correctos, base path acordado, build reproducible y aprobación. Integración posterior: catálogo/static.npz verificados, muestras reales, contrato mínimo con Evelyn/Brian, adaptador de ProductService y políticas acordadas de unidades, muestreo, caché, errores y trazabilidad. Probar conjuntamente GFS y los mismos pesos de Kaggle antes de aceptar el producto final.
