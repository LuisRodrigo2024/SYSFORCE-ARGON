# ARGON — Mapeo funcional para backend

## Aclaraciones tras auditoría 02.1

Los cambios de esta revisión son locales: advertir que el formulario OP02 cambió conserva la solicitud anterior hasta volver a consultar; validar enfoca/describre campos sin añadir operaciones; el resumen S03 refleja recursos/acceso/duración/ventana; seleccionar detalle y series S04 reutiliza OP03; copiar S05 conserva la advertencia de evaluación anterior; escala y conteos S06 derivan de OP04. No se añadieron endpoints, inferencias ni campos a los nueve ejemplos JSON; se regeneraron idénticos al inicio.

**Preparación con límites:** la interfaz ProductService permite sustituir el proveedor, pero los modelos TypeScript siguen restringidos al prototipo en algunos puntos: WeatherGrid.coordinates es null, ServiceStatus.geographicCoverage es unverified, samplingPolicy permite previous-full-hour y Stage.syntheticCell es requerida. Estos tipos deben adaptarse a un contrato acordado; un backend real con coordenadas o políticas distintas no puede conectarse sin ese mapeo. No constituyen decisiones impuestas a Evelyn/Brian. La adaptación, transporte y datos reales quedan para la integración aprobada.

Encargo 02, 4 de diciembre de 2026. Fuente del producto: [especificación funcional](../../../docs/ESPECIFICACION_FUNCIONAL.md). Este documento describe necesidades del frontend implementado, **sin fijar endpoints, métodos HTTP ni un contrato API definitivo**.

Todo dato meteorológico de este prototipo es simulado. Los itinerarios son ficticios; las celdas son referencias sintéticas, no coordenadas oficiales. El frontend real conserva el límite `pantalla → hook/contexto → ProductService → proveedor`. La sustitución del mock se realiza en `src/services/product-service.ts` y en el adaptador que acuerde el equipo.

## 1. Flujo demostrable

1. S02 consulta OP01, filtra el catálogo localmente y muestra etapas. OP02 consulta una etapa/fecha/hora.
2. Planificar conserva el itinerario seleccionado en S03. Se configuran alternativas, preferencias opcionales y restricciones declaradas; OP05 informa el horizonte.
3. Evaluar valida entradas y llama OP03. Cada etapa se consulta a salida + tiempo acumulado; S04 presenta indicadores, muestras y restricciones diferenciadas.
4. S04 cambia la alternativa o variable del gráfico localmente. Editar recupera el formulario; reevaluar realiza otra OP03.
5. S06 llama OP04 por variable/fecha/hora, con OP05 para disponibilidad y OP06 para información complementaria. Ambas grillas comparten variable, unidades, hora y escala.
6. S05 reutiliza la alternativa seleccionada de OP03, sin nueva inferencia. Copiar e imprimir son acciones locales y no envían mensajes.

## 2. Matriz de trazabilidad

| Pantalla  | Acción del usuario                       | RF                     | Operación lógica              | Entrada                                        | Salida                                                                                      | Estados y errores                                                                                               |
| --------- | ---------------------------------------- | ---------------------- | ----------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| S01       | Abrir centro de operaciones              | RF01, RF08, RF10       | OP01 + OP05                   | Sin parámetros en el mock                      | Resumen de catálogo, disponibilidad/procedencia                                             | Carga, vacío, error y reintento                                                                                 |
| S02       | Listar y seleccionar itinerario          | RF01                   | OP01; selección local         | ID de itinerario                               | Nombre, descripción, duración, etapas y cobertura                                           | Catálogo vacío, ID inexistente, cobertura pendiente                                                             |
| S02       | Buscar y filtrar tipo                    | RF01                   | Local sobre catálogo          | Texto/tipo                                     | Lista filtrada                                                                              | Sin coincidencias; no necesita una petición por pulsación                                                       |
| S02       | Consultar detalle y seleccionar etapa    | RF01                   | Local sobre respuesta OP01    | ID de itinerario/etapa                         | Tiempos, fuente, coordenadas/elevación si existen                                           | Etapas ausentes, datos incompletos; no inventar ubicación                                                       |
| S02       | Consultar condiciones                    | RF02, RF08, RF10       | OP02                          | Itinerario, etapa, fecha/hora Lima             | Condición, hora solicitada/válida, celda, metadatos y disponibilidad                        | Carga, fecha inválida, fuera de horizonte, etapa inexistente, muestra ausente, fallo                            |
| S02 → S03 | Planificar itinerario                    | RF03                   | Local                         | ID seleccionado                                | Primera alternativa conserva el itinerario                                                  | Estado de sesión; sin nueva inferencia                                                                          |
| S03       | Consultar horizonte                      | RF08, RF10             | OP05                          | Sin parámetros en el mock                      | Inicio/fin, horas válidas, zona, procedencia y cobertura                                    | Carga, servicio no disponible, cobertura desconocida                                                            |
| S03       | Agregar/modificar/quitar alternativas    | RF03                   | Local                         | Ruta, fecha y hora                             | Configuración temporal                                                                      | Campos requeridos, fecha/hora inválida, duplicados; mínimo una                                                  |
| S03       | Configurar preferencias                  | RF04                   | Local; viajan en OP03         | Mínima °C / máxima km/h, ambas opcionales      | Criterios explícitos o null                                                                 | Valores inválidos; sin valor no se emite cumplimiento                                                           |
| S03       | Declarar restricciones                   | RF04                   | Local; viajan en OP03         | Duración, ventana, recursos y acceso           | Confirmado/no disponible/desconocido                                                        | No convertir desconocido en disponible                                                                          |
| S03       | Evaluar                                  | RF05, RF07, RF08, RF10 | OP03                          | EvaluationRequest                              | Evaluaciones por alternativa, indicadores y metadatos                                       | Validación, horizonte del recorrido completo, cobertura, error recuperable, resultados parciales/no disponibles |
| S04       | Comparar salidas/rutas                   | RF06, RF08             | Local sobre OP03              | Dos o más resultados                           | Diferencias de mínima térmica, máximo de viento muestreado, humedad media y datos faltantes | Sin evaluación; no se emite ganador con restricciones/datos insuficientes                                       |
| S04       | Seleccionar alternativa y revisar etapas | RF05, RF07, RF08       | Local sobre OP03              | ID de alternativa                              | Tabla/tarjetas con paso previsto y muestra válida                                           | Muestra ausente explícita, cumplimiento no aplicable o insuficiente                                             |
| S04       | Cambiar variable/series del gráfico      | RF05, RF06             | Local sobre OP03              | Temperatura/humedad/viento; todas/seleccionada | Series por tiempo transcurrido                                                              | Huecos sin interpolación; no equiparar etapas de rutas diferentes                                               |
| S04 → S03 | Editar configuración                     | RF03, RF04             | Local                         | Borrador conservado                            | Formulario anterior                                                                         | Resultados previos se identifican como anteriores si cambia el borrador                                         |
| S04       | Reevaluar                                | RF05, RF10             | OP03                          | Configuración actual válida                    | Nueva respuesta sustituye a la anterior                                                     | Error/reintento; cancelación protege contra respuesta obsoleta                                                  |
| S06       | Cambiar variable y hora válida           | RF09, RF08, RF10       | OP04; OP05 para opciones      | Variable, fecha/hora Lima                      | Dos grillas, escala/unidad/hora comunes y metadatos                                         | Carga, fuera de horizonte, datos nulos, error/reintento                                                         |
| S06       | Consultar valor de celda                 | RF09                   | Local sobre OP04              | Fila/columna por puntero, flechas o controles  | Valor exacto/unidad o ausencia                                                              | Índices limitados a dimensiones; orientación explícita                                                          |
| S06       | Revisar versión y métricas               | RF08, RF09             | OP06, parcialmente disponible | Sin parámetros en el mock                      | Información complementaria; métricas/versiones reales null                                  | No inventar score, precisión ni versión                                                                         |
| S05       | Preparar ficha                           | RF13 (P1)              | Local sobre OP03              | Alternativa seleccionada y notas evaluadas     | Resumen, etapas, preferencias, restricciones y procedencia                                  | Sin evaluación: recuperar desde planificador; datos parciales siguen visibles                                   |
| S05       | Copiar/imprimir                          | RF13 (P1)              | Local                         | Resumen ya evaluado                            | Portapapeles o impresión del navegador                                                      | Si copiar no está permitido, seleccionar texto y copiar manualmente                                             |
| S05       | Consultar estado de avisos               | RF15 (P1)              | Sin fuente oficial conectada  | Ninguno                                        | Avisos no consultados                                                                       | No se fabrican avisos ni se infieren cierres                                                                    |

RF11 (mapas georreferenciados), RF12 (ordenamiento explicable) y RF14/15 ampliados quedan pendientes de datos y coordinación; no se bloquearon los P0 por ellos. RF16–RF18 son P2 y no se implementaron.

## 3. Operaciones, modelos y ejemplos ejecutables

| Operación    | Método de ProductService             | Modelos internos                                                   | Ejemplo                                                                                                                    |
| ------------ | ------------------------------------ | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| OP01         | `getItineraries(signal)`             | Itinerary, Stage                                                   | [catalog.json](examples/catalog.json)                                                                                      |
| OP02         | `getLocalWeather(request, signal)`   | LocalWeatherRequest/Response, WeatherCondition, ForecastMetadata   | [localized-weather.json](examples/localized-weather.json)                                                                  |
| OP03         | `evaluate(request, signal)`          | EvaluationRequest/Response, StageEvaluation, AlternativeEvaluation | [evaluation-request.json](examples/evaluation-request.json), [evaluation-response.json](examples/evaluation-response.json) |
| OP03 parcial | Mismo método                         | condition null, conteo/indicadores sobre muestras disponibles      | [evaluation-partial.json](examples/evaluation-partial.json)                                                                |
| OP04         | `getGrids(request, signal)`          | GridRequest/Response, WeatherGrid                                  | [grids.json](examples/grids.json)                                                                                          |
| OP05         | `getAvailability(signal)`            | ServiceStatus                                                      | [service-status.json](examples/service-status.json)                                                                        |
| OP06         | `getModelInformation(signal)`        | ModelInformation                                                   | [model-information.json](examples/model-information.json)                                                                  |
| Error        | ProductServiceFailure / ServiceError | Categoría, código, mensaje, retryable, fieldErrors opcionales      | [service-error.json](examples/service-error.json)                                                                          |

Cada archivo contiene `isDemo: true` y `provisional: true`. La envoltura es documentación del ejemplo, no una decisión sobre el formato HTTP. Los nueve ejemplos se generan con `npm run examples` desde el mismo proveedor, no son fixtures independientes escritos a mano. Repetir esa orden produce el mismo contenido.

Las grillas del ejemplo conservan dimensiones completas, orientación y metadatos; **solo incluyen seis celdas de muestra por matriz**, bajo `cellsExcerpt`, con `sampleOnly: true`, `fullMatrixIncluded: false` y número omitido. No deben tratarse como matrices completas. OP04 en la aplicación sí retorna las matrices completas 17×13 y 70×35.

## 4. Convenciones provisionales del prototipo

### Tiempo y disponibilidad

- Entrada de formulario: fecha y hora local de Perú. Se convierten con desplazamiento UTC−5 a ISO 8601 UTC para estimar cada paso.
- Hora de paso = salida + `elapsedMinutes`. Se muestra separada de `metadata.validAt`.
- Muestreo del mock: hora completa anterior, sin interpolación temporal. OP02 y OP03 comparten exactamente esta política. Es provisional y requiere acuerdo del backend.
- Horizonte sintético fijo: 4 de diciembre de 2026, 00:00 a 12 de diciembre, 23:00 (Perú), incluidas las horas disponibles. Se valida el final de todo el recorrido. No expresa la disponibilidad del modelo real ni promete 16 días efectivos.
- `issuedAt`, `generatedAt` y `modelVersion` reales siguen en null. El mock no asigna una fecha de emisión meteorológica ficticia.
- El estado y resultados viven en React durante la navegación, sin cuentas ni persistencia. Al recargar S04/S05 sin sesión válida se ofrece volver al planificador.

### Unidades y campos

- Intercambio interno de WeatherCondition: temperatura °C, humedad %, viento km/h, componentes U/V en m/s, dirección meteorológica de procedencia en grados.
- El campo matemático parte de temperatura Kelvin; se convierte una sola vez en el motor simulado. Viento = hypot(U,V) × 3.6; dirección = atan2(−U,−V), normalizada a [0,360).
- OP04 usa °C, %, m/s para U/V o km/h para magnitud según variable. No convertir nuevamente en componentes visuales.
- Null significa desconocido/no disponible según el contexto, nunca cero. Sin preferencias: `not_configured`; no es un resultado meteorológico faltante. Las fechas inválidas, duplicados y criterios no finitos se rechazan antes de evaluar.
- Recursos/acceso: confirmed / unavailable / unknown, siempre declarados por el operador. La ventana horaria opcional se interpreta dentro del mismo día; una operación que no cabe es incompatible. No se interpreta como permiso oficial.

### Espacio y coherencia de grillas

- Sin static.npz verificado no hay latitudes/longitudes/elevaciones reales. Cada etapa conserva coordenadas/elevación null y una `syntheticCell` de la grilla fina.
- El campo sintético se define sobre x oeste→este e y sur→norte, ambos [0,1]. Para la salida, x = columna/34 e y = fila/69. OP02/03 muestrean esas mismas celdas.
- Datos OP04: `values[row][column]`; GFS 17×13, fila 0 norte; salida 70×35, fila 0 sur; columna 0 oeste. Canvas invierte únicamente la presentación de filas de salida para mostrar norte arriba; los índices y arrays no se alteran.
- La entrada gruesa promedia 3×3 muestras del mismo campo, alrededor de cada centro sintético. La salida usa el campo en sus celdas finas. No se presentan ambas como inferencia real ni se afirma mejora de precisión.
- Cada comparación usa una misma variable, hora, unidad y escala fija compartida. Los rangos visuales están en `src/config/weather.ts`; saturación cromática no modifica valores exactos.
- Los gráficos de itinerarios usan series separadas con un eje común de tiempo transcurrido y la misma escala vertical. Los huecos no se conectan.

### Indicadores y resultados

- Mínima térmica y máximo de viento entre muestras válidas; el máximo no es una ráfaga.
- Humedad: media aritmética de las muestras válidas, sin ponderación por duración.
- Conteos explícitos de etapas totales/evaluadas/faltantes. Preferencias: cumplen/fuera/no aplican/insuficientes; se muestran conteos, no probabilidades de seguridad.
- Factibilidad: incompatible si hay una restricción declarada incumplida; desconocida si no hay incompatibilidad pero recursos/acceso son desconocidos; compatible solo respecto de lo declarado. No certifica seguridad ni autorización.
- Sin ganador automático ni ordenamiento opaco. Ante muestras insuficientes, se conserva la limitación de interpretación.

## 5. Escenarios reproducibles

| Escenario                      | Configuración o mecanismo                      | Resultado esperado                                                                        |
| ------------------------------ | ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Dos horarios completos         | Cumbres, 5 dic, 05:00 y 09:00                  | Dos evaluaciones de cinco etapas; valores diferentes por hora                             |
| Itinerarios diferentes         | Cambiar alternativa B a Travesía del valle     | Duraciones y etapas distintas; series por tiempo transcurrido                             |
| Cumple / fuera de preferencias | 5 dic, 05:00 y 09:00, mínima deseada 5 °C      | Primera alternativa fuera y segunda cumple en este escenario; no es estándar oficial      |
| Restricciones desconocidas     | Recursos y acceso sin declarar                 | Estado por confirmar aunque cumplan preferencias                                          |
| Incompatibilidad               | Duración máxima 3 h, o recursos no disponibles | Restricciones incompatibles, separadas de meteorología                                    |
| Datos parciales                | Cumbres, 6 dic                                 | Falta la muestra del Paso de altura; grilla fina también ausente en esa región sintética  |
| Sin información                | 8 dic                                          | Muestras meteorológicas ausentes; indicadores null                                        |
| Fuera de horizonte             | Salida 12 dic 20:00 en Cumbres                 | Se rechaza porque el recorrido termina fuera del horizonte                                |
| Error recuperable              | Salidas del 7 dic                              | Primera OP03 de esa solicitud falla; Reintentar la misma solicitud funciona en esa sesión |

No hay controles técnicos ocultos en el producto: fechas y campos ordinarios seleccionan escenarios documentados. El fallo del 7 dic es una máquina de recuperación por solicitud, no aleatoriedad meteorológica. Instancias de proveedor separadas aíslan pruebas. AbortSignal y comparación de solicitud activa impiden que respuestas abandonadas sustituyan consultas nuevas.

## 6. Pendientes de acuerdo con Evelyn y Brian

| Tema           | Decisión que necesita el equipo                                                               |
| -------------- | --------------------------------------------------------------------------------------------- |
| Transporte     | Endpoints y métodos; agrupación de operaciones; formato definitivo de solicitudes/respuestas  |
| Catálogo       | IDs, etapas, tiempos acumulados, fuente y validación de los itinerarios compartidos           |
| Dominio        | static.npz, límites, CRS/coordenadas y política fuera de cobertura                            |
| Grillas        | Dimensiones/variables, orientación de filas, columnas y coordenadas; raster/JSON/otro formato |
| Muestreo       | Asociación coordenada→celda y hora de paso→hora válida, sin interpolaciones implícitas        |
| Unidades       | Dónde convertir Kelvin/Celsius, U/V, magnitud y dirección; evitar duplicación                 |
| Indicadores    | Responsable de resumir muestras y evaluar criterios/restricciones                             |
| Disponibilidad | Emisión, horizonte efectivo, ventanas temporales t−2/t−1/t, antigüedad y actualización        |
| Errores        | Categorías/códigos, campos afectados, parciales, reintentos y cancelación                     |
| Rendimiento    | Caché y reutilización de predicciones, concurrencia e identificación de solicitudes           |
| Trazabilidad   | Fuente GFS, pesos/versiones del mismo modelo de Kaggle y métricas con origen verificable      |

El mock no resuelve estas decisiones por los otros componentes. La aceptación final necesita itinerarios verificados, GFS actual, el modelo real del equipo y pruebas conjuntas de datos, cobertura, unidades, zona horaria y errores. El prototipo simulado no aprueba esa integración final.
