# ARGON — Auditoría integral 02.1

**Fecha:** 4 de diciembre de 2026, America/Lima. **Rama:** feature/frontend. **Base:** 4aa19bf0695d7c7e24a06fab945c2b69bf0474cc.

## 1. Dictamen ejecutivo

**Recomendado con observaciones menores como prototipo simulado para revisión y coordinación con backend.** Se ejecutaron dos iteraciones de mejora y una fase final de comprobación. Se detectaron 12 hallazgos: 11 corregidos y uno medio pendiente para la integración real. No quedan críticos ni altos conocidos que bloqueen el flujo P0 simulado. No equivale a aprobación de producción ni a aceptación del producto real.

La identidad se ajusta a la dirección aprobada: naturaleza editorial en S01, exploración y detalle en S02, configuración operativa en S03, comparación y tablas en S04, ficha legible en S05 y matrices científicas en S06. Se conservan paleta, Manrope/Inter, Lucide, ilustraciones y sidebar. Las capturas S01 iniciales/finales tienen píxeles idénticos en escritorio y móvil. El pie del SVG es legible; no se añadió geografía ficticia ni indicadores empresariales.

La calificación interna pasa de **7.80 a 8.38/10**. El objetivo orientativo de 8.5 no se fuerza: quedan límites en accesibilidad, HTTP e integración de datos reales. Esta nota mide el prototipo observado, no predice el resultado del jurado.

## 2. Alcance y fuentes

Se leyeron la especificación funcional, CONTRIBUTING, README raíz, AGENTS/README/VALIDACION frontend, mapeo de backend, tipos, servicios, estado, pantallas, componentes, estilos, motor simulado, pruebas y generador de nueve ejemplos. Se inspeccionó el estado Git inicial y se conservó su diff y hashes en evidencia local. Los cambios están limitados a app/frontend; no se alteraron reglas de negocio, backend, modelo, scripts oficiales ni dependencias.

RF01–RF10 P0 están representados con simulaciones: catálogo, consulta puntual, configuración, preferencias/restricciones, evaluación por etapa, comparación, identificación de criterios incumplidos, procedencia, grillas y errores. RF13 P1 reutiliza la evaluación en la ficha. Mapas georreferenciados RF11, ordenamiento RF12, información/avisos verificados RF14–RF15 siguen pendientes de datos y coordinación. RF16–RF18 P2 no se incorporaron.

## 3. Herramientas

Node 24.19.0, npm 11.17.0, TypeScript, ESLint, Vite 7.3.8, Prettier, Playwright/Chromium, pruebas node:test, Python/Pillow para componer miniaturas de capturas y herramientas de inspección visual. No se usaron imágenes generadas como sustituto de evidencia. No se instalaron paquetes.

## 4. Modalidad de ejecución

Se intentó el servidor HTTP habitual en el puerto libre 5181. La petición a http://127.0.0.1:5181 devolvió un error de permisos de socket; la comprobación de disponibilidad de Playwright no avanzó y se interrumpió tras confirmar esa causa. **HTTP local no validado.**

El navegador de Playwright estaba instalado en la caché habitual del usuario, pero el proceso resolvía otra ubicación. La primera corrida sin PLAYWRIGHT_BROWSERS_PATH falló al lanzar los 48 casos, antes de abrir la aplicación. Se seleccionó la instalación existente mediante esa variable. No se alteraron permisos ni se modificó permanentemente la configuración. El cierre reanudado mantiene esta modalidad y no repite el intento HTTP bloqueado.

Las ejecuciones satisfactorias usaron ARGON_OFFLINE_TESTS=1 y el mecanismo existente tests/offline-site.ts: interceptación de archivos del dist recién compilado en el origen virtual http://argon.test. Es el código real, con navegación, canvas y eventos ejecutados en Chromium; no valida TCP, hosting, fallback de un servidor real ni una API externa.

## 5. Estado inicial observado

Build recién generado: aprobado, 5.44 s. Suite existente: **48/48, 57.9 s**. Se capturaron S01–S06 en 1440×900, 1280×800, 768×1024 y 390×844, con estados configurados/evaluados, además de parciales. Se inspeccionaron las seis pantallas completas de escritorio y móvil y muestras de las otras resoluciones.

La base ya era consistente y funcional. Los problemas principales estaban en comunicar qué consulta se estaba mostrando, conservar advertencias al copiar, asociar errores a controles, dar acceso al resumen móvil y facilitar el reconocimiento de selección, cifras y leyendas. Las sondas iniciales demostraron: aviso de consulta cambiada ausente, cero controles aria-invalid tras duplicados, advertencia de ficha anterior ausente del texto copiable, cifras S04 de 18 px en escritorio/21 px móvil y leyenda S06 posterior a las matrices. No se observó overflow de documento en esos escenarios.

## 6. Rúbrica inicial y final

Se aplicaron las mismas dimensiones y pesos. Nota ponderada = suma(peso × nota)/100. Las notas son juicio interno sustentado en observaciones, no métricas objetivas de calidad o de precisión meteorológica.

| Dimensión                               |     Peso |  Inicial |    Final | Variación | Evidencia y límites                                                                                          |
| --------------------------------------- | -------: | -------: | -------: | --------: | ------------------------------------------------------------------------------------------------------------ |
| Identidad visual y diferenciación       |      15% |      8.5 |      8.5 |         0 | S01 idéntica; composición distinta por función; no se eleva por cambios ajenos a identidad                   |
| Composición, jerarquía y legibilidad    |      15% |      7.5 |      8.5 |        +1 | Cifras 18→26 px escritorio, 21→24 móvil; tabla 11→12 y detalles 9→11; selección textual                      |
| Experiencia de usuario y navegación     |      15% |      7.5 |      8.5 |        +1 | Aviso de consulta anterior, foco en error, acceso al resumen y restricciones completas                       |
| Cumplimiento funcional del negocio      |      20% |      8.0 |      8.5 |      +0.5 | Advertencia en ficha copiable; recorrido de 20 pasos; sin datos y restricciones diferenciados                |
| Visualización meteorológica y analítica |      15% |      8.0 |      8.5 |      +0.5 | Escala previa y compartida, conteos de celdas, letras estables en series; sin métricas inventadas            |
| Responsive y accesibilidad              |      10% |      7.0 |      8.0 |        +1 | Cuatro tamaños, teclado, descripciones y foco; no se certifica WCAG ni lector de pantalla                    |
| Preparación para backend                |       5% |      7.5 |      7.5 |         0 | OP01–OP06 y JSON coherentes; adaptación de tipos/transporte/datos reales pendiente                           |
| Calidad técnica y mantenibilidad        |       5% |      8.0 |      8.0 |         0 | Frontera de servicios conservada; regresiones y formato global aprobados; HTTP e integración real pendientes |
| **Total ponderado**                     | **100%** | **7.80** | **8.38** | **+0.58** | 8.375 final antes de redondear                                                                               |

## 7. Evaluación individual de pantallas

| Pantalla         | Estado inicial                                                                                                                                | Mejoras efectuadas                                                                                                                                 | Estado final observado                                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| S01 Centro       | Identidad editorial clara; acceso directo a explorar, planificar y modelo; fuente y demo visibles                                             | Conservada                                                                                                                                         | Píxeles idénticos escritorio/móvil; pie conceptual legible; sin KPI operativos ficticios                                                          |
| S02 Explorador   | Catálogo, filtros, etapas y consulta funcionales; al editar parámetros seguía el resultado previo sin aviso                                   | Advertencia de consulta anterior si cambia etapa/fecha/hora                                                                                        | Actualizar consulta retira aviso; resultado conserva etapa/hora realmente consultadas; filtros y selección siguen funcionando                     |
| S03 Planificador | Campos y validación presentes; errores sin asociación/foco; resumen omite parte de restricciones y acción queda lejos en móvil                | aria-invalid/describedby, foco al primer campo, borde visible, salto al resumen, fechas legibles, recursos/acceso/duración/ventana en resumen      | Corregir y evaluar funciona; entradas se conservan ante fallo; preferencias separadas de restricciones; acción accesible en tamaños estrechos     |
| S04 Comparador   | Comparación por tarjetas y etapas correcta; selección dependía del borde, cifras pequeñas, series sin letra estable                           | Detalle abierto/Ver etapas, cifras y tabla mayores, descripciones accesibles de tarjetas, alternativas A/B estables y tiempos accesibles de puntos | Cambiar selección actualiza detalle; modo «solo seleccionada» conserva B; escalas comunes y huecos sin unir; no se declara ganador                |
| S05 Ficha        | Reutiliza OP03; copia e impresión disponibles; advertencia de configuración cambiada solo en pantalla                                         | Advertencia EVALUACIÓN ANTERIOR incluida en texto exportable                                                                                       | Cambiar borrador no fabrica nueva evaluación; reevaluar retira advertencia; ficha B usa sus valores/horas; demo visible                           |
| S06 Laboratorio  | Matrices reales completas del mock; leyenda lejos de la primera matriz móvil; ausencia identificada principalmente por gris/consulta de celda | Escala antes de matrices, nombres accesibles de outputs, conteos de celdas presentes/ausentes                                                      | Cinco variables, cambio de hora, flechas e índices operan; 2450/2450 sin datos explícito; fuera de horizonte muestra error y permite recuperación |

## 8. Registro de hallazgos

Rutas de evidencia relativas a test-results/argon-audit. Los archivos Sxx normales están en baseline/final, dentro de navigation-visual-review-artifacts-{viewport}. Las sondas comparables están en baseline-probes y final-probes.

| ID  | Pantalla    | Hallazgo                                                                | Evidencia                                                           | Impacto                                                        | Severidad | Mejora                                                         | Esfuerzo | Estado                     |
| --- | ----------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------- | --------- | -------------------------------------------------------------- | -------- | -------------------------- |
| H01 | S02         | Cambiar campos no distingue resultado anterior                          | desktop-S02-query-changed.png, observations.json                    | Confusión de hora/etapa al interpretar datos                   | Alto      | Aviso explícito hasta nueva consulta                           | Bajo     | Corregido                  |
| H02 | S05         | Al copiar se pierde aviso de evaluación anterior                        | mobile-S05-stale.png y texto probado                                | Advertencia no acompaña ficha compartida manualmente           | Alto      | Incorporar aviso al resumen exportable                         | Bajo     | Corregido                  |
| H03 | S03         | Error sin asociación semántica ni foco                                  | desktop-S03-invalid.png; invalid 0→2; foco vacío→date-alternative-2 | Dificulta corregir con teclado/asistencia                      | Medio     | Asociar errores/descripciones y foco; estilo de campo inválido | Medio    | Corregido                  |
| H04 | S04         | Selección visible solo por borde                                        | desktop-S04-selected-B.png                                          | Identificación de detalle dependiente del color                | Medio     | Texto e icono de selección, aria-pressed conservado            | Bajo     | Corregido                  |
| H05 | S04/S05     | Cifras/etiquetas y detalles de tabla demasiado pequeños                 | Capturas normales y font en observations.json                       | Lectura comparativa lenta                                      | Medio     | Cifras S04 y tipografía analítica mayores                      | Bajo     | Corregido                  |
| H06 | S03         | Acción al final de formulario móvil extenso                             | S03 móvil normal antes/después                                      | Desplazamiento largo para revisar/enviar                       | Medio     | Enlace al resumen de 44 px de altura mínima                    | Bajo     | Corregido                  |
| H07 | S03         | Resumen no muestra restricciones completas                              | S03; pruebas de recursos no disponibles y duración                  | Revisión incompleta antes de enviar                            | Medio     | Recursos, acceso, duración y ventana explícitos                | Bajo     | Corregido                  |
| H08 | S06         | Escala aparece después de dos matrices en móvil                         | mobile-S06-missing.png; legendBeforeMatrices false→true             | Lectura inicial sin referencia cromática cercana               | Medio     | Leyenda común previa a matrices                                | Bajo     | Corregido                  |
| H09 | S06         | Falta resumen textual de disponibilidad espacial                        | mobile-S06-missing.png                                              | Ausencia distribuida difícil de cuantificar                    | Medio     | Contar celdas ausentes sin modificar valores                   | Bajo     | Corregido                  |
| H10 | S04         | Series sin letra de alternativa; nombre accesible del punto omite horas | chartLabel y pruebas de solo seleccionada                           | Asociación y consulta por teclado mejorables                   | Medio     | Letras estables y paso/muestra en nombre accesible             | Bajo     | Corregido                  |
| H11 | Técnico     | Prettier global señala siete archivos heredados                         | closure/format-check.log y closure/format-fixes.log                 | Deuda de formato eliminada; JS/CSS compilados conservan hashes | Bajo      | Prettier sobre los siete archivos autorizados                  | Bajo     | Corregido                  |
| H12 | Integración | Tipos acotados a demo impiden conexión directa de algunos datos reales  | domain.ts y mapeo actualizado                                       | Adaptación necesaria al conectar backend                       | Medio     | Acordar contrato y ampliar/mapear tipos                        | Medio    | Pendiente para integración |

**Balance:** 12 detectados; 11 corregidos; críticos pendientes 0; altos pendientes 0; medios pendientes 1; bajos pendientes 0. La restricción HTTP se registra como límite ambiental, no como defecto de producto corregido.

## 9. Propuestas y criterio de selección

Se eligieron cambios que reducen ambigüedad, mejoran revisión y lectura y respetan las funciones existentes. No se reconstruyó S01 ni se añadió decoración, un mapa ficticio, nuevas puntuaciones meteorológicas o funcionalidades P2. El riesgo principal era alterar selectores, flujo o valores al refinar la presentación; por eso se conservaron servicios/cálculos y se ejecutaron las 48 regresiones junto con seis casos nuevos en cuatro tamaños.

La adaptación de tipos reales se documenta y aplaza hasta acordar datos, no se resuelve inventando un contrato. El cierre incorpora la autorización expresa del responsable para resolver los siete archivos de formato heredado, sin introducir cambios funcionales.

## 10. Cambios implementados

En el cierre se corrigió exclusivamente formato en index.html, src/app/main.tsx, src/components/feedback/Feedback.tsx, src/components/tourism/ItineraryCard.tsx, src/components/weather/ResolutionStory.tsx, src/hooks/use-operation-center.ts y src/pages/NotFound.tsx. El ajuste de alineación conserva min-height:36px para etiquetas métricas. Los nombres con hash de los bundles JS/CSS coinciden con el último build anterior a la reconexión.

Nueve archivos de producto: pages/Explorer, Planner, Evaluation, DepartureSheet y Laboratory; components/ui/Operational; components/weather/EvolutionChart y GridPanel; styles/operations.css. Field asocia hint/error con controles nativos directos sin introducir any. Los errores por alternativa conservan un único texto y son referenciados desde sus controles. Las correcciones no cambian fórmulas ni escenarios del proveedor.

Documentación: README, AGENTS, VALIDACION, MAPEO_FUNCIONAL_BACKEND y este informe. Nuevas herramientas de evidencia: scripts/audit-probe.ts y scripts/audit-journey.ts. Nuevas regresiones: tests/audit.spec.ts. Package, lockfile, configuración normal Playwright, JSON y archivos ajenos a frontend se conservan respecto del inicio de esta auditoría.

## 11. Iteraciones y flujo completo

**Cierre reanudado:** formato global resuelto; 114.07 s para 72/72 pruebas tras el último ajuste y limpieza; 9/9 motor. Las evidencias nuevas están separadas en closure/. Medición adicional: alignment-check.json comprueba ambas tarjetas en los cuatro tamaños, con diferencia vertical inferior a 1 px entre sus cifras. No se introdujeron nuevas mejoras estéticas ni integración real.

| Iteración      | Problemas abordados                           | Resultado                                                                                | Regresiones/observaciones                                                                                                                                                                                  |
| -------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Corrección   | H01, H02, asociaciones/foco H03               | Sondas muestran avisos y foco correctos; 12/12 pruebas nuevas tras corregir expectativas | Primera corrida de pruebas nuevas: 8 fallos por dos expectativas del test mal alineadas con ID de etapa y etiqueta existente; se corrigieron los tests, sin modificar catálogo o reglas para satisfacerlos |
| 2 Refinamiento | Estilo H03, H04–H10                           | Sondas: cifra 26/24 px, selección B textual, escala previa y conteos claros              | Build aprobado; imágenes anteriores/posteriores inspeccionadas                                                                                                                                             |
| 3 Verificación | Responsive, errores, parciales, documentación | 72/72, 9/9 y recorrido de 20 pasos completados                                           | Inspección final: se corrigió la alineación de cifras bajo etiquetas de dos líneas y se repitieron build/capturas/suite; HTTP pendiente; formato global resuelto en el cierre autorizado                   |

scripts/audit-journey.ts ejecutó, en una misma sesión de escritorio, los **20 pasos** pedidos: S01 → explorar → buscar → revisar etapas → consulta localizada → seleccionar → verificar S03 → dos horarios → preferencias → restricciones → evaluar → S04 → comparar → revisar paso/muestra → seleccionar B → editar → cambiar entrada → reevaluar → ficha B → laboratorio, cambiando a humedad y 14:00. Completó 20/20, sin errores de consola/página/solicitudes fallidas; resultado en complete-journey/result.json. Las pruebas por viewport complementan esa ejecución continua.

## 12. Evidencia antes y después

El cierre inspeccionó los cuatro mosaicos y capturas completas de S04 en escritorio/móvil y S06, sin regresiones visuales relevantes. El visor local fue abierto en Chromium: 62 referencias de imagen cargadas, cero imágenes rotas y cero errores de ejecución (closure/viewer-check.json). La comparación de píxeles de S01 coincide en los cuatro tamaños (closure/identity-check.json).

Base de rutas: `app/frontend/test-results/argon-audit/`. El cierre reanudado conserva sus pruebas/capturas en `closure/verification/` y sus sondas en `closure/probes/`, sin sobrescribir los originales. **Capturas completas**, no solo mosaicos. Los nombres escritorio/móvil son desktop/mobile; también existen laptop/tablet.

| Pantalla | Captura inicial                                             | Captura final                                                           | Escenario y resolución                                  | Diferencia observable                                                            |
| -------- | ----------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| S01      | baseline/navigation-visual-review-artifacts-desktop/S01.png | closure/verification/navigation-visual-review-artifacts-desktop/S01.png | Inicio con catálogo, 1440×900                           | Ninguna; identidad conservada                                                    |
| S02      | baseline/navigation-visual-review-artifacts-desktop/S02.png | closure/verification/navigation-visual-review-artifacts-desktop/S02.png | Consulta puntual completa, 1440×900                     | Tipografía métrica; consultar también sondas de campos cambiados para el aviso   |
| S03      | baseline/navigation-visual-review-artifacts-desktop/S03.png | closure/verification/navigation-visual-review-artifacts-desktop/S03.png | Dos horarios 05:00/09:00, mínima deseada 5 °C, 1440×900 | Resumen completo y fecha legible; errores en sondas                              |
| S04      | baseline/navigation-visual-review-artifacts-desktop/S04.png | closure/verification/navigation-visual-review-artifacts-desktop/S04.png | Dos resultados y gráficos, 1440×900                     | Selección textual, cifras/tablas mayores y letras en series                      |
| S05      | baseline/navigation-visual-review-artifacts-desktop/S05.png | closure/verification/navigation-visual-review-artifacts-desktop/S05.png | Ficha de alternativa evaluada, 1440×900                 | Tabla/etiquetas más legibles; aviso copiable visible en sondas de ficha anterior |
| S06      | baseline/navigation-visual-review-artifacts-desktop/S06.png | closure/verification/navigation-visual-review-artifacts-desktop/S06.png | Temperatura a las 05:00, matrices completas, 1440×900   | Leyenda previa y conteos explícitos                                              |

Para cada fila existe el par móvil cambiando desktop por mobile: **390×844**, mismo escenario. También se conservan pares **1280×800** laptop y **768×1024** tablet. La altura PNG puede exceder el viewport por ser captura completa.

Sondas adicionales, cada una en 1440×900 y 390×844: `{desktop,mobile}-S02-query-changed.png`, `-S03-invalid.png`, `-S04-selected-B.png`, `-S05-stale.png`, `-S06-missing.png` en baseline-probes / iteration-01-probes / iteration-02-probes / closure/probes. Los JSON de observaciones permiten contrastar valores medidos y no solo apariencia. Hay capturas de datos parciales y sin datos en las salidas de tests, y tres capturas del recorrido continuo.

El visor local index.html presenta pares completos y mosaicos; el paquete ARGON_AUDITORIA_02_1.zip incluye informe, visor, capturas, resultados y manifiesto con hashes. Se inspeccionaron imágenes iniciales, intermedias y finales; el cierre añade cuatro mosaicos MOSAICO_desktop/laptop/tablet/mobile.jpg y COMPARACION_S04.png en closure/; un archivo existente no se tomó como aprobación automática.

## 13. Rúbrica final e interpretación

La tabla de sección 6 conserva exactamente los pesos iniciales; total **8.375, redondeado 8.38**. No se aumenta identidad ni preparación de backend por cambios de tipografía o documentación. H11 quedó corregido en el cierre autorizado. Se conserva la nota técnica de 8.0: un cambio mecánico de formato no eleva automáticamente la evaluación y siguen sin verificarse HTTP, integración real y rendimiento exhaustivo. Se conserva una recomendación con observaciones porque el hallazgo pendiente H12 no bloquea el prototipo simulado; sí deben considerarse al integrar.

## 14. Verificaciones ejecutadas

| Verificación/comando              | Resultado                                                            | Modalidad                | Registro relativo a la evidencia                    |
| --------------------------------- | -------------------------------------------------------------------- | ------------------------ | --------------------------------------------------- |
| npm run typecheck                 | Aprobado en cierre reanudado                                         | Estático local           | closure/typecheck.log                               |
| npm run lint                      | Aprobado en cierre reanudado                                         | Estático local           | closure/lint.log                                    |
| npm run build                     | Aprobado, 6.71 s; JS/CSS con los mismos hashes                       | Producción local         | closure/build.log                                   |
| npm run test:unit                 | 9/9; 927.37 ms en cierre                                             | Node, proveedor          | closure/test-unit.log                               |
| npm test, output separado         | 72/72; 114.07 s; 0 omitidas/inesperadas/flaky                        | Chromium, interceptación | closure/playwright.json y closure/playwright.log    |
| node scripts/audit-probe.ts final | Cinco escenarios × dos tamaños, alineación correcta, sin errores     | Chromium, interceptación | closure/probes/observations.json                    |
| node scripts/audit-journey.ts     | 20/20 pasos previos conservados; no se repitió la auditoría completa | Chromium, interceptación | complete-journey/result.json                        |
| npm run examples                  | Nueve JSON regenerados byte a byte idénticos al inicio               | Node, proveedor          | final-examples.log; hashes iniciales/finales        |
| npm run format:check              | Aprobado globalmente; siete archivos heredados corregidos            | Prettier global          | closure/format-check.log y closure/format-fixes.log |
| git diff --check                  | Aprobado en cierre reanudado                                         | Git                      | closure/git-check.log                               |
| HTTP local                        | Bloqueado por permisos de socket                                     | 127.0.0.1:5181           | Sección 4; no se considera aprobado                 |

Las nueve pruebas del motor cubren determinismo, OP02/03/04 para punto/hora, acumulación y muestreo, unidades, preferencias frente a restricciones, parciales/null, horizonte/validación, reintento y cancelación. La suite de navegador conserva navegación, cuatro tamaños, recarga/404, copia/impresión, catálogo, duplicados, errores recuperables, huecos de gráficos y consultas de celdas. Añade cambios de consulta, campos accesibles, ficha anterior, selección/series, cinco variables/horizonte y ausencia total con restricciones.

## 15. Limitaciones

- No hubo verificación satisfactoria por HTTP ni integración/hosting; interceptación no sustituye esas pruebas.
- Hubo inspección de foco, etiquetas, teclado, legibilidad y señalización sin depender solo del color. No se ejecutaron lector de pantalla, auditoría exhaustiva de contraste/WCAG, zoom extremo ni dispositivos físicos. No se certifica accesibilidad completa.
- No hay pronósticos reales, georreferenciación, itinerarios validados, emisor/versiones reales, métricas de precisión ni avisos oficiales conectados. Mayor resolución no implica exactitud mayor.
- La sesión es temporal: recargar S04/S05 permite recuperarse desde planificación, pero no conserva una evaluación empresarial. Es el alcance previsto.
- La adaptación de tipos sigue pendiente; el formato global quedó aprobado. El catálogo y horizonte sintéticos no deben presentarse como cobertura real.

## 16. Entrega para Evelyn y Brian

| Operación           | Entrada                                                      | Salida/uso frontend                                                         | Estado                                                       |
| ------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------ |
| OP01 Catálogo       | Sin parámetros remotos; filtros locales                      | Itinerarios, etapas, tiempos, fuente, cobertura                             | Simulado; catálogo real por verificar                        |
| OP02 Puntual        | ID itinerario/etapa, fecha/hora Lima                         | Condición, hora de paso/consulta, hora muestreada, celda y metadatos        | Simulado, coherente con OP03/04                              |
| OP03 Evaluación     | Alternativas, preferencias opcionales, restricciones y notas | Resultados por etapa, indicadores, conteos, cumplimiento y estado operativo | Simulado; ficha y comparación reutilizan respuesta           |
| OP04 Grillas        | Variable, fecha/hora válida                                  | Dos matrices 17×13 y 70×35, escala/unidad/hora comunes, orientación, null   | Simulado; JSON de ejemplo contiene solo extractos declarados |
| OP05 Disponibilidad | Sin parámetros en mock                                       | Horizonte, horas, fuente y cobertura                                        | Simulado, horizonte fijo explícito                           |
| OP06 Información    | Sin parámetros en mock                                       | Versión/métricas cuando existan; estado de avisos                           | Parcial: versión/métricas null, avisos no consultados        |

Los nueve JSON concuerdan con el proveedor y se regeneraron sin cambios: catálogo, consulta puntual, solicitud/respuesta de evaluación, parcial, grillas, estado de servicio, información de modelo y error. Envoltorio isDemo/provisional documental; no es un contrato HTTP. Grids incluye seis celdas por matriz y fullMatrixIncluded:false; la aplicación sí recibe matrices completas.

**Evelyn, responsabilidad confirmada en especificación:** revisar necesidades y proponer contrato API mínimo/ejemplos. Necesita esta matriz, modelos internos, casos de error y estados de ausencia. **Propuesta técnica pendiente de acuerdo:** backend orquesta inferencia, muestreo, caché y validación; la ubicación definitiva de agregaciones/restricciones debe acordarse para evitar duplicación.

**Brian, responsabilidad confirmada:** proporcionar acceso autorizado a static.npz, muestras de matrices, horizonte/disponibilidad y métricas si existen. Debe confirmar orden de variables, dimensiones, orientación, dominio, ventanas t-2/t-1/t, unidades, versión de pesos y procedencia de métricas del mismo modelo de Kaggle. No se inventan coordenadas o scores para desbloquearlo.

**Frontend necesita:** catálogo y tiempos verificados, ubicación→celda y hora→muestra acordadas, valores/ausencias, escala/unidades, emisión/hora válida/versión, disponibilidad y errores. UI puede integrar independientemente catálogo/OP05 y luego OP02/04 antes de OP03; es una propuesta de secuencia, no una asignación nueva al equipo.

**Bloqueos reales de integración:** datos/modelo reales no conectados, catálogo/dominio sin verificar, transporte no acordado y H12. Los tipos actuales contienen coordinates:null, geographicCoverage:unverified, samplingPolicy:previous-full-hour y syntheticCell requerida: reemplazar una instancia de servicio no basta para conectar cualquier backend. Ampliar/mapear tipos al acordar el contrato. Sin endpoints definitivos impuestos ni trabajo realizado dentro del backend/modelo.

## 17. Estado Git y recomendación final

Rama feature/frontend; HEAD conserva 4aa19bf. Staging vacío. Se preserva todo el Encargo 02 anterior. Su eliminación de ProvisionalPage.tsx ya existía al iniciar: esta auditoría no eliminó archivos. Package/package-lock y dependencias no cambiaron durante 02.1.

Respecto del checkpoint de inicio de 02.1 se editaron **20 archivos existentes**: nueve de producto citados en sección 10, siete archivos de formato heredado y cuatro documentos (AGENTS, README, VALIDACION y mapeo). Se añadieron **cuatro archivos**: este informe, audit.spec.ts, audit-probe.ts y audit-journey.ts. Varios archivos de producto siguen figurando como nuevos en Git porque pertenecen al Encargo 02 aún sin commit; no se atribuyen indebidamente a esta auditoría. Logs, tsbuildinfo y artefactos permanecen ignorados. No hay cambios fuera de frontend realizados por esta revisión, ni commits, staging, push, merge o despliegues.

Se puede compartir el prototipo y este mapeo para revisión de backend. Antes de publicar un producto final deben integrarse y validarse datos reales, catálogo/dominio, unidades, tiempos, errores y modelo; verificarse HTTP/SPA/hosting y obtenerse la aprobación del responsable. La deuda de formato heredado quedó resuelta; mapas, métricas y funciones P1 adicionales pueden esperar a fuentes verificadas. Requieren acuerdo humano el contrato, reparto de cálculos, datos/itinerarios y aceptación final. No se solicita aprobación para completar esta auditoría ni se inicia publicación o integración real.
