# Encargo 03 — Estado vigente

Encargos anteriores aprobados por el responsable como prototipo simulado. [Registro de publicación y pruebas efectivas](docs/PUBLICACION.md) y [entrega interna](docs/ENTREGA_BACKEND.md). Los estados históricos de aprobación pendiente y prohibición de staging/commit/despliegue se refieren al alcance de 02.1; Encargo 03 los autoriza expresamente. No autoriza merge ni integración real.

Se repitieron TypeScript, ESLint, build, 9/9 motor y 72/72 Playwright (70.04 s). La suite sigue siendo interceptada; el bloqueo HTTP se registra por separado sin declarar hosting aprobado. Se conserva toda la evidencia anterior.

---

# Cierre definitivo del Encargo 02.1

4 de diciembre de 2026, Lima. Reanudación completada conservando el trabajo anterior: 72/72 Playwright en 114.07 s, 9/9 motor, TypeScript, ESLint, build (6.71 s), formato global y git diff --check aprobados. Se corrigieron los siete archivos heredados de formato por autorización expresa. Alineación comprobada en dos tarjetas × cuatro tamaños; capturas finales inspeccionadas y mosaicos generados.

Evidencia vigente: test-results/argon-audit/closure/verification, closure/probes y closure/alignment-check.json. Informe definitivo: docs/AUDITORIA_INTEGRAL_ARGON.md. Entrega: test-results/argon-audit/ARGON_AUDITORIA_02_1.zip, con visor, informe, mapeo, nueve JSON y evidencias. Los apartados siguientes se conservan como historial; sus limitaciones antiguas de formato quedaron resueltas en este cierre.

Dictamen: recomendado con observaciones menores como prototipo simulado. Sin críticos/altos pendientes; H12 requiere acuerdo y adaptación de tipos al iniciar integración futura. HTTP/hosting, lector de pantalla e integración real siguen sin acreditarse. Sin staging, commits, push o despliegues.

<!-- ENCARGO02-CURRENT -->

# Encargo 02.1 — Auditoría ejecutada

4 de diciembre de 2026, Lima. [Reporte y rúbrica](docs/AUDITORIA_INTEGRAL_ARGON.md). Dos iteraciones implementadas y una fase final de verificación; aprobación humana pendiente.

| Verificación        | Resultado real                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------ |
| Baseline            | 48/48 Playwright, 57.9 s, build recién generado                                                        |
| Iteración 1         | 12/12 regresiones nuevas, 18.2 s, después de corregir dos expectativas erróneas del test               |
| Final               | 72/72 Playwright, 82.74 s; 0 omitidas, 0 inesperadas, 0 flaky                                          |
| TypeScript / ESLint | npm run typecheck y npm run lint: aprobados                                                            |
| Motor simulado      | npm run test:unit: 9/9; 644.89 ms en verificación inicial de esta auditoría; registro final separado   |
| Build               | npm run build: aprobado; compilación tras refinamiento, 4.20 s                                         |
| JSON                | npm run examples: nueve archivos regenerados idénticos byte a byte al inicio de 02.1                   |
| Formato propio      | Prettier sobre todos los archivos creados/modificados por 02.1: aprobado                               |
| Formato global      | npm run format:check falla en siete archivos preexistentes e intactos                                  |
| Git                 | git diff --check aprobado; rama feature/frontend, HEAD 4aa19bf; sin staging, commit, push o despliegue |

**Modalidad:** HTTP intentado en 127.0.0.1:5181; Invoke-WebRequest devuelve «Intento de acceso a un socket no permitido por sus permisos de acceso». La espera de disponibilidad de Playwright se interrumpió tras comprobar el bloqueo. Por ello se usó ARGON_OFFLINE_TESTS=1, con dist actualizado e interceptación existente, sin cambiar playwright.config.ts. Chromium estaba instalado en la caché habitual del usuario, diferente de la resuelta por el proceso; se seleccionó mediante PLAYWRIGHT_BROWSERS_PATH. El primer intento sin esa variable falló al lanzar los 48 casos, antes de ejecutar la aplicación; no fue una regresión de producto.

**Formato heredado:** index.html, src/app/main.tsx, src/components/feedback/Feedback.tsx, src/components/tourism/ItineraryCard.tsx, src/components/weather/ResolutionStory.tsx, src/hooks/use-operation-center.ts y src/pages/NotFound.tsx. Sus hashes coinciden con initial-hashes.json. Se conservan para evitar cambios ajenos al refinamiento; no se presenta el chequeo global como aprobado.

**Evidencia:** test-results/argon-audit/baseline y final contienen seis pantallas en los cuatro tamaños, y parciales. baseline-probes, iteration-01-probes, iteration-02-probes y final-probes conservan consultas cambiadas, duplicados, selección B, ficha anterior y matrices sin datos. Los observations.json registran foco, avisos, tamaño de cifras, orden de leyenda, ausencia de overflow y errores de ejecución. index.html enlaza las imágenes completas. La comparación de píxeles de S01 en escritorio y móvil es idéntica antes/después.

**Límites:** inspección visual y navegación por teclado realizadas; sin lector de pantalla ni auditoría exhaustiva WCAG. Tampoco se validaron HTTP, hosting, dispositivos físicos, pronósticos reales, métricas del modelo ni integración externa. La captura final no constituye aprobación de producción.

# Encargo 02 — Validación y entrega del prototipo

Fecha: 4 de diciembre de 2026, Lima. Continuación del punto de control `4aa19bf` en `feature/frontend`. Este registro distingue la ejecución del agente, la inspección visual y las validaciones históricas confirmadas por el responsable.

## Estado funcional

S01 conserva composición e identidad con refinamientos menores; S02, S03, S04, S06 y la ficha S05 P1 están implementadas con servicios simulados. No quedan vistas provisionales. La aceptación de este prototipo requiere revisión del responsable; no aprueba la integración final con datos meteorológicos reales.

| Pantalla | Resultado implementado                                                               |
| -------- | ------------------------------------------------------------------------------------ |
| S01      | Navegación, catálogo/procedencia y corrección del pie decorativo                     |
| S02      | Búsqueda/tipo, detalle/etapas, OP02 puntual y selección conservada en S03            |
| S03      | Alternativas, preferencias, restricciones, validación, OP03 y recuperación           |
| S04      | Comparación, muestras por etapa/hora, gráficos, edición y reevaluación               |
| S05      | Resumen de alternativa evaluada, notas, copia y estilos de impresión                 |
| S06      | Matrices completas relacionadas, variables/horas, escala común y celdas interactivas |

## Verificaciones ejecutadas por el agente

| Control               | Resultado efectivo                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------ |
| TypeScript            | `npm run typecheck`: aprobado tras las correcciones y reconexión                                                   |
| ESLint                | `npm run lint`: aprobado, sin desactivar reglas                                                                    |
| Motor simulado        | `npm run test:unit`: 9/9, aproximadamente 529 ms en la última ejecución                                            |
| Producción            | `npm run build`: aprobado, Vite 7.3.8, 4.96 s en la última compilación                                             |
| Playwright final      | 48/48 aprobadas en 43.9 s; 12 por viewport; cero fallos en la corrida final                                        |
| Ejemplos              | Nueve JSON generados desde el proveedor; validación y comparación de hashes al regenerar                           |
| Lockfile              | Conservado; SHA-256 `ad0be274dae7fa33395d8100fe8485680ceeb565aacdffb0db10fe82f8e0bece`                             |
| Revisión visual final | Inspección manual de las seis pantallas en escritorio y muestras móviles, tablet y laptop; sin bloqueos observados |
| Formato y Git         | Formato de archivos cambiados y git diff --check aprobados; alcance frontend, staging vacío y artefactos ignorados |

Las pruebas unitarias verifican determinismo, coherencia OP02/OP03/OP04, horas de paso/muestreo, preferencias y factibilidad independientes, rutas distintas, duración/ventana, parcialidad/ausencia, errores/duplicados/horizonte, variables y cancelación. La suite Playwright amplía las cinco regresiones anteriores a doce casos por tamaño: 48 pruebas configuradas, sin retirar cobertura del Encargo 01.

### Entorno y alcance de la ejecución

Node 24.19.0, npm 11.17.0 y dependencias locales existentes. Sin nueva instalación ni dependencias adicionales. Se agregó `test:unit` y `examples`; se conservó package-lock.json.

Vite arrancó en `http://127.0.0.1:5174`, pero Chromium no pudo conectarse por `ERR_NETWORK_ACCESS_DENIED`. Ese servidor propio se detuvo. Las pruebas renderizadas utilizan el build real con interceptación de archivos en `http://argon.test`, mediante `ARGON_OFFLINE_TESTS=1`; no es un sitio publicado ni una comprobación de conectividad TCP/hosting. Las rutas, assets, fuentes, JavaScript y CSS son los compilados reales, no una interfaz sustituta. La conexión a la máquina local se interrumpió durante el trabajo; se recuperó el mismo repositorio y se continuó desde los archivos guardados, sin reconstrucción.

## Fallos encontrados y correcciones

- Primera corrida Playwright: 40/48 aprobadas, ocho fallos en dos casos repetidos en cuatro tamaños.
- Agregar alternativa dependía de `crypto.randomUUID`, ausente en el origen HTTP de prueba. Se reemplazó por IDs únicos dentro de la sesión, también útiles en contextos HTTP sin esa API.
- Recarga inmediata cancelaba fuentes y disparaba la auditoría de recursos. La prueba ahora espera `document.fonts.ready` antes/después de recargar; no se desactivó la auditoría ni se ignoraron errores de red.
- La fixture Playwright usaba el nombre `use` y activaba una regla de React Hooks; se renombró a `provide`, sin desactivar reglas.
- Se corrigió una referencia a un estado de consulta fuera del estrechamiento de tipos en S02.
- Las capturas completas tomadas después de desplazar la página situaban elementos fijos a la altura del scroll. Se vuelve a scroll 0 y se retira foco antes de capturar; no se cambió la navegación aprobada para ocultar el problema.
- Tras revisar S03/S04, se diferenciaron preferencias sin configurar de muestras sin datos, se adoptó hora de 24 h, se aumentaron etiquetas de gráficos móviles y se ajustó el tamaño de unidades en indicadores. Se eliminó el texto SVG recortado y se conserva su rótulo en el contenedor HTML.

## Evidencia visual

Rutas relativas a `app/frontend/`, locales y excluidas de Git:

| Evidencia                             | Ubicación                                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Primera composición funcional S03/S04 | `test-results/encargo-02-review/phase-c-S03-desktop.png` y `phase-c-S04-desktop.png`                            |
| Seis pantallas por tamaño             | `test-results/encargo-02/navigation-visual-review-artifacts-{desktop,laptop,tablet,mobile}/S01.png` a `S06.png` |
| Caso parcial                          | Subcarpeta de la prueba de muestras ausentes, `S04-parcial.png`                                                 |
| Informe                               | `playwright-report/encargo-02/index.html`                                                                       |

Viewports: 1440×900, 1280×800, 768×1024 y 390×844. Las capturas son completas, con alturas variables por scroll. Las del Encargo 01 permanecen en sus carpetas anteriores. La inspección del agente no sustituye la aprobación posterior del responsable ni una auditoría integral de accesibilidad. Se revisaron las seis capturas finales de escritorio, S03/S04/S06 móviles, S03 tablet y S06 laptop, además de las revisiones previas. Tras la iteración de legibilidad y captura descrita arriba no se observaron bloqueos visuales en esa muestra. Las 24 capturas base y cuatro del caso parcial fueron generadas por Playwright; generación automática e inspección manual son evidencias diferentes.

## Entrega para backend y reproducibilidad

[MAPEO_FUNCIONAL_BACKEND.md](docs/MAPEO_FUNCIONAL_BACKEND.md) documenta pantalla/acción/RF/OP/entrada/salida/estados, acciones locales frente a necesidades de backend y decisiones pendientes. Incluye los nueve ejemplos JSON de `docs/examples/`; todos simulados/provisionales. El ejemplo de matrices identifica las seis celdas de muestra por grilla y las dimensiones completas, evitando presentar un fragmento como matriz completa.

Flujo rápido: S02 consultar etapa → S03 planificar Cumbres el 5 dic a 05:00 y 09:00 con mínima deseada 5 °C → S04 comparar/revisar etapas → S05 ficha → S06 matrices. Fechas 6/7/8 dic muestran parcialidad, reintento y ausencia; 12 dic a las 20:00 demuestra rechazo por horizonte. Políticas y escenarios completos en el mapeo.

Desde `app/frontend/`:

```powershell
npm run typecheck
npm run lint
npm run test:unit
npm run build
npm test
```

En un entorno con bloqueo de red del navegador, después de build:

```powershell
$env:ARGON_OFFLINE_TESTS='1'
npm test
Remove-Item Env:ARGON_OFFLINE_TESTS
```

Para instalaciones limpias usar `npm ci` y `npx playwright install chromium`; no se ejecutó otra instalación limpia en este cierre. La versión normal de Playwright inicia servidor propio; ARGON_TEST_PORT permite evitar 5173 ocupado. No se intervinieron procesos ajenos.

## Git y alcance

Trabajo limitado al frontend. Base `4aa19bf`, rama `feature/frontend`. No se ejecutaron staging, commits, merges, push o despliegue. Se reemplazó la página provisional por pantallas funcionales, manteniendo rutas y regresiones. Nuevos módulos: sesión, validación, consultas/evaluación, motor/proveedor, controles operativos, gráficos/grillas/tablas, pruebas, script y documentación de integración.

Excluir dependencias, dist, reportes, capturas, logs, archivos locales y tsbuildinfo. Versionar código, tests, configuración, lockfile, documentación y ejemplos; el lockfile no cambió. No se modificaron backend, datos, modelo, entrenamiento, scripts oficiales o especificación.

## Criterios de revisión y siguiente encargo

La evidencia del prototipo cubre CA02-01 a CA02-20 mediante conservación de base, seis pantallas, evaluación espacio-temporal, comparación, coherencia, estados, proveedor sustituible, documentación y pruebas. El estado automatizado/visual efectivo se detalla arriba; la aprobación del responsable sigue pendiente.

No implementado: mapas georreferenciados, ordenamiento P1, métricas reales, fuentes/avisos oficiales conectados y todo P2. No se certifican seguridad, acceso ni precisión. Recursos/acceso desconocidos no se asumen disponibles; datos ausentes no se convierten en cero. Sin precipitación ni ráfagas inferidas.

Antes de publicar: aprobación, hosting SPA/fallback/404, base path y validación del entorno de destino. Antes de integrar: catálogo y static.npz verificados, contrato mínimo y muestras con Evelyn/Brian; acordar ejes, unidades, muestreo, indicadores, disponibilidad, errores, caché y trazabilidad. Sustituir el proveedor y probar GFS actual con los mismos pesos de Kaggle. El prototipo no equivale a esa aceptación final.

---

<!-- ENCARGO01-HISTORY -->

> Archivo histórico del Encargo 01: se conserva como evidencia de su cierre; no describe el estado vigente del Encargo 02.

# Encargo 01 — Cierre y validación

Fecha: 4 de diciembre de 2026, Lima. **Base técnica y dirección visual consolidadas conforme a la confirmación del responsable.** Este punto de control corresponde al Encargo 01; S02–S06 siguen siendo provisionales y la aceptación P0 integrada con datos reales continúa pendiente.

## Procedencia de los resultados

Separar tres fuentes: ejecuciones del responsable desde PowerShell local, aprobación visual manual del responsable en escritorio e inspección de archivos/capturas existentes por el agente durante este cierre. El agente no volvió a ejecutar instalación, auditoría npm, servidor, tipado, lint, build, fetch ni pruebas Playwright. No atribuirle las duraciones o resultados reportados.

## Ejecuciones confirmadas por el responsable

| Verificación        | Resultado confirmado                                 | Alcance                                                              |
| ------------------- | ---------------------------------------------------- | -------------------------------------------------------------------- |
| `feature/frontend`  | Creada correctamente                                 | Rama de trabajo                                                      |
| `git fetch origin`  | Satisfactorio                                        | Consulta remota realizada por el responsable                         |
| Node / npm          | 24.19.0 / 11.17.0                                    | Entorno local de la ejecución                                        |
| `npm install`       | 205 paquetes añadidos; 0 vulnerabilidades reportadas | Resultado de npm en esa ejecución, no una nueva auditoría del agente |
| Vite                | 7.3.8                                                | Coincide con lockfile y paquete local inspeccionados                 |
| `npm run dev`       | Satisfactorio                                        | Servidor ejecutado por el responsable                                |
| `npm run typecheck` | Satisfactorio                                        | Verificación de TypeScript                                           |
| `npm run lint`      | Satisfactorio                                        | Análisis estático                                                    |
| `npm run build`     | Satisfactorio, 2.67 s                                | Compilación de producción                                            |
| `npm test`          | 20/20 aprobadas, 36.7 s                              | Cinco casos en cuatro configuraciones                                |

| Configuración automatizada | Viewport | Resultado reportado |
| -------------------------- | -------- | ------------------- |
| Escritorio                 | 1440×900 | 5/5                 |
| Laptop                     | 1280×800 | 5/5                 |
| Tablet                     | 768×1024 | 5/5                 |
| Móvil                      | 390×844  | 5/5                 |

Los cinco casos cubren acciones/procedencia/selección, seis rutas directas con recarga y 404 y comprobación de desbordamiento, navegación por teclado y sección activa, referencia desconocida, y generación de capturas. Generar una captura satisfactoriamente no constituye por sí solo una aprobación de su diseño.

## Revisión visual manual

**Responsable:** aprobó la dirección visual de S01 y el layout general mediante capturas de escritorio. Se conservan identidad gráfica, paleta, tipografías, navegación lateral, arquitectura modular, servicios/mocks separados, componentes reutilizables y stack.

**Agente de cierre:** inspeccionó las ocho capturas existentes de S01 y S03 provisional en los cuatro tamaños. Observó consistencia de identidad, distribución adaptable, llamadas a la acción visibles y marcas de demostración/provisionalidad. Esta inspección estática no equivale a repetir las pruebas interactivas ni a una auditoría exhaustiva de contraste o accesibilidad. No se modificó código de interfaz.

Detalle menor observado para la siguiente revisión de legibilidad: en algunas capturas S01, el rótulo decorativo al pie del SVG queda recortado y cercano al texto que identifica la ilustración. No impide las acciones principales; queda anotado para el siguiente encargo, sin reconstruir el diseño aprobado.

## Evidencia inspeccionada

Rutas relativas a `app/frontend/`; todas son salidas locales excluidas de Git:

| Configuración | Captura S01 completa                                              | Captura S03 provisional completa                                              |
| ------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Escritorio    | `test-results/navigation-visual-review-artifacts-desktop/S01.png` | `test-results/navigation-visual-review-artifacts-desktop/S03-provisional.png` |
| Laptop        | `test-results/navigation-visual-review-artifacts-laptop/S01.png`  | `test-results/navigation-visual-review-artifacts-laptop/S03-provisional.png`  |
| Tablet        | `test-results/navigation-visual-review-artifacts-tablet/S01.png`  | `test-results/navigation-visual-review-artifacts-tablet/S03-provisional.png`  |
| Móvil         | `test-results/navigation-visual-review-artifacts-mobile/S01.png`  | `test-results/navigation-visual-review-artifacts-mobile/S03-provisional.png`  |

Las alturas de las capturas completas superan el viewport cuando hay desplazamiento vertical; las anchuras comprobadas son 1440, 1280, 768 y 390 px respectivamente. También se encontraron `playwright-report/index.html` y `test-results/.last-run.json` con `status: passed` y `failedTests: []`. Este último archivo corrobora el estado de la corrida, sin aportar por sí solo cantidad de pruebas ni duración; esos datos proceden de la confirmación del responsable.

## Comprobaciones del agente durante el cierre

- Rama actual observada: `feature/frontend`. HEAD previo al primer commit frontend: `371c857`.
- `package-lock.json` existente, formato v3. Dependencias y engines raíz coinciden con `package.json`. Las versiones principales resueltas coinciden con sus paquetes instalados; tabla en README.
- `node_modules`, `dist`, informe HTML y capturas presentes. No se realizó una nueva instalación con `npm ci`.
- Carpetas generadas excluidas de Git y sin archivos ya rastreados dentro de ellas. Se añadió `*.tsbuildinfo` a `.gitignore` y `.prettierignore` para excluir el artefacto de compilación detectado.
- README, VALIDACION y AGENTS actualizados sin alterar fuente, estilos, dependencias, pruebas ni lockfile.
- Sin cambios rastreados fuera de `app/frontend/`. `docs/ESPECIFICACION_FUNCIONAL.md` sigue sin rastrear como archivo preexistente; se conserva intacto y queda fuera del primer commit de frontend.
- Comprobacion final de exclusiones: aprobada. Ningun artefacto rastreado; lockfile incluido entre los 34 archivos candidatos del frontend. `git diff --check` aprobado (solo aviso de normalizacion LF/CRLF). Prettier sobre README, VALIDACION y AGENTS aprobado. No se repitieron las pruebas funcionales por cambios exclusivamente documentales y de exclusion.

## Punto de control reproducible

SHA-256 del lockfile inspeccionado: `ad0be274dae7fa33395d8100fe8485680ceeb565aacdffb0db10fe82f8e0bece`.

Desde `app/frontend/`:

```powershell
npm ci
npx playwright install chromium
npm run typecheck
npm run lint
npm run build
npm test
```

Node 24.19.0 y npm 11.17.0 son las versiones confirmadas del entorno. Versionar `package-lock.json` junto con `package.json`. Playwright configura su servidor en `http://127.0.0.1:5173`; no mantener otro proceso ocupando ese puerto durante la suite. El agente no inició ni detuvo servidores en este cierre. Los bloqueos del entorno del primer intento se conservan solo como antecedente histórico, superados por los resultados reportados arriba.

## Primer commit de frontend propuesto

Título preparado, **sin ejecutar**:

`feat(frontend): establecer base navegable y sistema visual de ARGON`

Descripción propuesta:

Implementa el centro de operaciones S01, layout adaptable, navegación S01–S06 y vistas provisionales para las siguientes funcionalidades. Incorpora componentes reutilizables, identidad ARGON, servicios sustituibles y mocks tipados con procedencia explícita.

Incluye configuración React/TypeScript/Vite/Tailwind, lockfile, pruebas Playwright y documentación de continuidad. Verificaciones locales confirmadas por el responsable: tipado, lint y build satisfactorios; 20/20 pruebas en cuatro tamaños. Dirección visual aprobada manualmente en escritorio; capturas existentes inspeccionadas durante la consolidación.

| Incluir                                                | Contenido                                                                                             |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `app/frontend/src/`                                    | Inicio, layout, navegación, pantallas, componentes, hooks, tipos, servicios, mocks, formato y estilos |
| `app/frontend/public/favicon.svg` e `index.html`       | Entrada e identidad de la SPA                                                                         |
| `app/frontend/package.json` y `package-lock.json`      | Dependencias y versiones reproducibles                                                                |
| Configuración frontend                                 | Vite, TypeScript, ESLint, Prettier, Playwright, `.gitignore` y `.prettierignore`                      |
| `app/frontend/tests/navigation.spec.ts`                | Cinco casos en cuatro configuraciones                                                                 |
| `app/frontend/README.md`, `AGENTS.md`, `VALIDACION.md` | Ejecución, restricciones, evidencia, aprobación y continuidad                                         |

Excluir: `node_modules/`, `dist/`, `test-results/`, `playwright-report/`, `*.tsbuildinfo`, archivos locales y la especificación sin rastrear fuera del frontend. No incluir backend, entrenamiento, modelos, datos o scripts oficiales. No se ejecutaron staging, commit o push.

## Mejoras reservadas al siguiente encargo

- Aumentar ligeramente la legibilidad de textos secundarios.
- Reducir espacios innecesarios en pantallas operativas.
- Mejorar breadcrumbs según pantalla activa.
- Integrar las vistas provisionales cuando adquieran funcionalidad.
- Priorizar productividad y densidad informativa en S03, S04 y S06 conservando la identidad aprobada.

No se inició Encargo 02. Las operaciones reales OP02/03/04/06 y la disponibilidad completa OP05, catálogo validado, cobertura, conversiones, ejes, muestreo e integración con el modelo siguen pendientes de coordinación con backend/modelo.
