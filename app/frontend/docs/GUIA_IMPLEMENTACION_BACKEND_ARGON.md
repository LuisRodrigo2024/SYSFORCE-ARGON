# ARGON — Guía funcional y técnica para implementar el backend

**Destinatarios:** Evelyn, Brian y responsables de integración/pruebas. **Versión:** 1.0, consolidada sobre el cierre del Encargo 03. **Estado del producto:** frontend funcional con datos simulados; integración real pendiente.

Esta guía reúne lo que consume y hace el frontend actual para que el equipo pueda desarrollar el backend completo del alcance implementado. Incluye funcionalidades, operaciones, campos, reglas, errores, ejemplos y pruebas. **Describe una frontera funcional; no establece unilateralmente endpoints, métodos HTTP, stack, base de datos ni contrato API.**

## 1. Qué tenemos y cómo usar esta entrega

- **Prototipo:** [https://argon-sysforce-demo.vercel.app/](https://argon-sysforce-demo.vercel.app/).
- **Repositorio:** [LuisRodrigo2024/SYSFORCE-ARGON](https://github.com/LuisRodrigo2024/SYSFORCE-ARGON), rama `feature/frontend`.
- **Código del prototipo:** `365c1b091a42e0c7bbeef892b4f19b015e6d21d4`.
- **Cierre documental publicado:** `56aa1762636e41dad2996b2cc74ecf8406b2e6d2`. Conserva la ascendencia del punto de control `4aa19bf`.
- **Alcance vigente:** seis pantallas, RF01–RF10 representados con simulaciones y ficha RF13. No existe todavía conexión con el backend ni con el modelo real.

**Orden de lectura sugerido:** pantallas y responsabilidades (§2–3), operaciones (§4), reglas (§5–8), adaptación H12 (§10) y aceptación (§12). Los tipos exactos y los nueve JSON se incluyen al final para que este Markdown también pueda compartirse por separado.

La fuente de producto es la [especificación funcional](../../../docs/ESPECIFICACION_FUNCIONAL.md). Complementan esta guía el [mapeo pantalla–operación](MAPEO_FUNCIONAL_BACKEND.md), la [entrega breve](ENTREGA_BACKEND.md) y el [registro de publicación/pruebas](PUBLICACION.md). El código prevalece para describir el comportamiento implementado; las diferencias con el producto real deben acordarse, no ocultarse.

## 2. Producto y funcionalidades por pantalla

ARGON apoya al responsable de operaciones de una agencia turística a explorar un itinerario, configurar salidas, evaluar el clima por etapa y comparar alternativas. Guías y visitantes consultan la ficha informativa. La decisión operativa final sigue a cargo del operador.

| Pantalla / ruta                | Funcionalidad implementada                                                                                                    | Datos o servicio necesarios | Qué debe preservar la integración                                                                                                            |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| S01 Inicio `/`                 | Accesos a explorar, planificar y laboratorio; catálogo de referencia y procedencia                                            | OP01 + OP05                 | Catálogo, carga/error/vacío, fuente y disponibilidad conocidas; no inventar indicadores empresariales                                        |
| S02 Explorador `/explorar`     | Búsqueda y filtro por tipo; selección; detalle, duración y etapas; consulta puntual; pasar a planificar                       | OP01 + OP02                 | Identidad de itinerario/etapa; hora solicitada y muestra usada; cobertura y datos ausentes; selección conservada                             |
| S03 Planificador `/planificar` | Agregar, editar y eliminar alternativas; fecha/hora; preferencias; recursos/acceso; duración/ventana/notas; validar y evaluar | OP01 + OP05; envía OP03     | Una o más alternativas; criterios opcionales; todo el recorrido dentro de horizonte; errores por campo; reintento sin perder entradas        |
| S04 Comparador `/comparar`     | Tarjetas de alternativas; indicadores; restricciones; detalle por etapa; gráficos; selección; editar/reevaluar                | Respuesta OP03              | Separar datos, preferencias y restricciones; no ganador automático; etapas y horas propias de cada ruta; resultados anteriores identificados |
| S05 Ficha `/ficha`             | Resumen de alternativa seleccionada; etapas; notas; copiar e imprimir                                                         | Reutiliza OP03              | Misma alternativa y solicitud evaluada; procedencia, ausencias y advertencia de evaluación anterior también en texto copiable                |
| S06 Laboratorio `/laboratorio` | Variable/fecha/hora; dos matrices; escala común; consultar celda por puntero, teclado o índices; información del modelo       | OP04 + OP05 + OP06          | Misma variable/hora/unidad/escala; dimensiones y orientación explícitas; huecos y trazabilidad; métricas reales solo si existen              |

Parámetros de navegación actuales: `/explorar?itinerario=<id>` selecciona una referencia de catálogo; `/laboratorio?fecha=YYYY-MM-DD&hora=HH:mm` abre una consulta local de Perú. **Son parámetros de rutas del frontend, no endpoints API.**

### 2.1. Acciones que ya resuelve el frontend

| Acción                                               | Comportamiento actual                             | Consecuencia para backend                                                     |
| ---------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------- |
| Buscar y filtrar itinerarios                         | Opera sobre OP01                                  | No se necesita una consulta por pulsación en el alcance actual                |
| Seleccionar itinerario/etapa                         | Estado local                                      | No equivale a crear o reservar una operación                                  |
| Configurar alternativas y notas                      | Borrador React                                    | No requiere persistencia empresarial P0                                       |
| Seleccionar A/B, cambiar variable/series del gráfico | Lee la respuesta guardada de OP03                 | No debe disparar otra inferencia                                              |
| Preparar/cambiar alternativa en ficha                | Reutiliza OP03                                    | No existe una operación separada de generación de ficha en el servicio actual |
| Copiar/imprimir                                      | Portapapeles o impresión local                    | No envía correo, WhatsApp ni otros mensajes                                   |
| Cambiar fila/columna de matriz                       | Consulta los valores ya recibidos de OP04         | No requiere petición por celda                                                |
| Editar y reevaluar                                   | Conserva borrador; realiza otra OP03 al confirmar | Debe asociarse la respuesta con la solicitud que realmente se evaluó          |

### 2.2. Alcance que no debe confundirse con lo implementado

RF11 mapas georreferenciados, RF12 ordenamiento explicable y RF14–RF15 información turística/avisos oficiales ampliados siguen pendientes de datos y coordinación. Las matrices actuales son canvas de referencia sintética, no mapas geográficos. RF16–RF18 —optimización de grupos/vehículos/guías, importaciones/reservas, asistentes y alertas automáticas— son P2. El alcance actual no exige cuentas, pagos ni gestión de reservas.

## 3. Arquitectura y reparto de responsabilidades

```mermaid
flowchart TD
    UI["Pantallas y sesión React"] --> PS["ProductService: OP01–OP06"]
    PS --> MOCK["Proveedor simulado actual"]
    PS -. "Sustitución futura acordada" .-> AD["Adaptador de integración"]
    AD --> API["Backend del equipo"]
    API --> DATA["Catálogo, dominio y disponibilidad"]
    API --> MOTOR["GFS actual y modelo del equipo"]
```

El frontend usa React, TypeScript estricto, Vite, Router y estilos compartidos. La conexión se concentra en [ProductService](../src/services/product-service.ts): actualmente exporta `createMockProvider()`. Pantallas, hooks y contexto no deben depender directamente del transporte o de fixtures externos.

**Descomposición funcional propuesta para organizar el trabajo, sin imponer arquitectura o asignaciones personales:**

| Componente funcional       | Responsabilidad necesaria para completar el producto real                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Catálogo y dominio         | Itinerarios/etapas verificados, tiempos acumulados, coordenadas y cobertura real                                 |
| Disponibilidad             | Fuente/emisión, horas utilizables, horizonte efectivo y estado del servicio                                      |
| Acceso al motor            | Usar GFS actual y los mismos pesos/modelo del equipo de Kaggle; considerar t−2/t−1/t y caché                     |
| Consulta localizada        | Resolver ubicación y hora de paso contra la grilla correcta; manejar ausencia y fuera de dominio                 |
| Evaluación de alternativas | Devolver o permitir derivar muestras, indicadores, preferencias y restricciones con las reglas documentadas      |
| Grillas e información      | Comparación GFS/salida compatible y metadatos/versiones/métricas verificables                                    |
| Adaptación y errores       | Traducir el contrato acordado a modelos de presentación, preservar nulabilidad/cancelación y no filtrar secretos |

La elección de si los resúmenes/preferencias se calculan en backend o en una capa compartida se acuerda con el equipo. La interfaz actual recibe esos resultados ya construidos por el proveedor; no basta con devolver únicamente una lista de temperaturas.

## 4. Operaciones lógicas OP01–OP06

Estas firmas son métodos TypeScript internos. `AbortSignal` es un mecanismo local de cancelación, no un campo JSON. **No hay una correspondencia obligatoria de seis operaciones con seis endpoints.**

| ID   | Firma funcional actual              | Entrada                              | Salida                          |
| ---- | ----------------------------------- | ------------------------------------ | ------------------------------- |
| OP01 | `getItineraries(signal?)`           | Sin parámetros de negocio            | `Promise<Itinerary[]>`          |
| OP02 | `getLocalWeather(request, signal?)` | `LocalWeatherRequest`                | `Promise<LocalWeatherResponse>` |
| OP03 | `evaluate(request, signal?)`        | `EvaluationRequest`                  | `Promise<EvaluationResponse>`   |
| OP04 | `getGrids(request, signal?)`        | `GridRequest`                        | `Promise<GridResponse>`         |
| OP05 | `getAvailability(signal?)`          | Sin parámetros de negocio en el mock | `Promise<ServiceStatus>`        |
| OP06 | `getModelInformation(signal?)`      | Sin parámetros de negocio en el mock | `Promise<ModelInformation>`     |

### 4.1. OP01 — Catálogo de itinerarios y etapas

**Cuándo:** al cargar la sesión de planificación y el centro de operaciones. **Necesidad:** listado reutilizable con detalle suficiente para explorar y calcular horas de paso.

| Modelo/campo                                  | Significado y uso                                                                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `Itinerary.id`, `name`, `description`, `kind` | Identidad estable, presentación y filtro por tipo                                                                               |
| `durationMinutes`                             | Duración total estimada en minutos; se usa para fin de recorrido, restricciones y horizonte                                     |
| `coverage`                                    | `pending`, `verified` u `outside`; pendiente no equivale a verificado                                                           |
| `source`, `isDemo`                            | Origen del catálogo y condición real/simulada                                                                                   |
| `stages[]`                                    | Secuencia de etapas con identidad, nombre, tiempo acumulado y referencia espacial                                               |
| `Stage.elapsedMinutes`                        | Minutos desde la salida, no duración individual del tramo                                                                       |
| `Stage.coordinates`, `elevationMeters`        | Latitud/longitud y elevación, o `null` si se desconocen; no inventarlas                                                         |
| `Stage.syntheticCell`                         | Celda de demostración; requiere adaptación H12 para datos reales                                                                |
| `illustration`                                | Variante visual interna `ridge`/`valley`; el backend no necesita reproducir decisiones de ilustración; resolver en el adaptador |

Catálogo vacío: mostrar ausencia, sin fabricar itinerarios. ID inexistente: informar referencia inválida. `outside`: rechazar consultas fuera de cobertura. El mock permite `pending` con celdas sintéticas para demostrar; esa excepción no acredita cobertura del producto real.

Los dos itinerarios actuales son **ficticios**: `demo-ridge` (Sendero de las cumbres, 360 min) y `demo-valley` (Travesía del valle, 270 min), cinco etapas cada uno. Sus IDs y celdas no constituyen un catálogo turístico aprobado. El JSON completo está en el anexo.

### 4.2. OP02 — Consulta meteorológica puntual

**Entrada:** `itineraryId`, `stageId`, `date` (`YYYY-MM-DD`) y `time` (`HH:mm`), estos dos últimos en Perú. Se consulta **esa etapa a esa hora indicada**: OP02 no añade otra vez su `elapsedMinutes` a la hora recibida.

**Salida:** identidad de itinerario/etapa; `estimatedAt` solicitado en UTC; `dataState: available | missing`; `reason`; `condition` o `null`; referencia de celda actual; `metadata` con hora meteorológica realmente usada.

**Ejemplo real del mock:** etapa `r-ascent`, 5 dic 2026 a las 06:15 Perú → `estimatedAt = 2026-12-05T11:15:00.000Z`; se usa `metadata.validAt = 2026-12-05T11:00:00.000Z`. No confundir 06:15 de paso con 06:00 de muestra.

Entradas inválidas, IDs desconocidos, fuera de horizonte y fuera de cobertura son errores; una muestra ausente dentro de una consulta válida es una respuesta con `condition: null`, no temperatura cero. Al cambiar etapa/fecha/hora en el formulario, la UI conserva la consulta anterior identificada hasta pulsar Consultar de nuevo.

### 4.3. OP03 — Evaluación de alternativas

**Entrada:** una o más alternativas y criterios comunes a la evaluación.

| Campo de solicitud                | Contenido                                                       | Conversión desde formulario                                |
| --------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------- |
| `alternatives[].id`               | Identificador propio de la alternativa, distinto entre opciones | Se conserva en respuesta/selección                         |
| `itineraryId`                     | Referencia OP01                                                 | No utilizar nombre visible como clave                      |
| `date`, `time`                    | Salida local de Perú                                            | El proveedor interpreta UTC−5                              |
| `resources`, `access`             | Declaraciones `confirmed`, `unavailable`, `unknown`             | No las confirma el modelo meteorológico                    |
| `preferences.minTemperatureC`     | Temperatura mínima deseada o `null`                             | Campo vacío → `null`                                       |
| `preferences.maxWindKmh`          | Viento máximo deseado o `null`                                  | Campo vacío → `null`                                       |
| `restrictions.maxDurationMinutes` | Duración máxima o `null`                                        | La UI recibe horas y multiplica por 60 **una sola vez**    |
| `restrictions.allowedHours`       | `{start,end}` local, mismo día, o `null`                        | Si ambos están vacíos → `null`; ventana incompleta → error |
| `operatorNotes`                   | Indicaciones comunes evaluadas                                  | Se conservan para ficha; no disparan mensajes              |

**Proceso que reproduce el comportamiento actual:**

1. Capturar la solicitud; validar alternativas, preferencias, restricciones, cobertura y horizonte.
2. Por alternativa, resolver itinerario, salida UTC y fin de recorrido.
3. Por etapa, calcular `salida + elapsedMinutes` y obtener su muestra con política explícita.
4. Evaluar preferencias por muestra; conservar las ausentes y sus motivos.
5. Calcular resúmenes y conteos sobre las muestras disponibles, con las prioridades de §6.
6. Evaluar restricciones operativas por separado.
7. Devolver `EvaluationResponse` con la solicitud realmente evaluada, todas las alternativas y sus etapas/metadatos.

**Salida requerida por la UI:** `isDemo`, `id`, `request`, `alternatives[]`, `metadata`. Cada alternativa conserva ID, itinerario/nombre, salida/fin, duración, `dataState`, `stages`, `summary` y `operational`. Cada etapa extiende la respuesta de OP02 con `name`, `elapsedMinutes`, `preference` y `preferenceReasons`.

`response.request` debe corresponder a lo que originó la respuesta, no a un borrador editado después. La ficha usa esas notas/criterios evaluados. `response.metadata.validAt` del mock usa la hora de salida de la primera alternativa; **la hora válida de cada etapa se encuentra en `stage.metadata.validAt`**. No aplicar una única hora del encabezado a todas las etapas/alternativas.

La selección inicial es la primera alternativa. Cambiar selección no reordena resultados ni elige un ganador. Una evaluación parcial puede mostrarse; no se rellena con valores inventados para aparentar completitud.

### 4.4. OP04 — Comparación de grillas

**Entrada:** `variable: temperature | humidity | u | v | wind`, `date`, `time` local Perú. **Salida:** variable, unidad, metadatos, escala y dos matrices completas `[gfs, argon]` con las dimensiones declaradas.

| Matriz actual | Filas × columnas | Fila 0 | Columna 0 | Resolución nominal |
| ------------- | ---------------- | ------ | --------- | ------------------ |
| `gfs`         | 17 × 13          | Norte  | Oeste     | ≈27 km             |
| `argon`       | 70 × 35          | Sur    | Oeste     | ≈3 km              |

Almacenamiento `values[row][column]`, índices desde cero. La UI invierte únicamente la presentación de las filas de salida para mostrar norte arriba; **no invertir el array otra vez en un adaptador sin declarar el cambio**. La celda (fila, columna) consultada sigue siendo el índice de datos.

Se preservan números completos y `null` por celda. La comparación exige misma variable, hora, unidad y escala. El color saturado por un rango visual no debe recortar el número devuelto.

La demo genera ambas matrices desde un campo sintético común y la gruesa promedia muestras de él. **Ese procedimiento no sustituye al GFS original ni al modelo real**. En la integración se necesitan las dos salidas correctas para la misma referencia temporal y espacial.

`grids.json` del anexo tiene solo **seis celdas por matriz**, con `cellsExcerpt`, `sampleOnly` y `fullMatrixIncluded: false`; **no es una respuesta completa intercambiable con `GridResponse`**. En ejecución OP04 sí retorna las 221 y 2450 celdas. Acordar transporte de matrices completas (JSON/raster/otro) y su adaptación.

### 4.5. OP05 — Disponibilidad y horizonte

| Campo                                          | Necesidad del frontend                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------ |
| `state`                                        | `not_queried`, `available`, `unavailable`                                |
| `source`, `issuedAt`, `modelVersion`, `isDemo` | Procedencia y vigencia conocidas; campos reales desconocidos en `null`   |
| `validFrom`, `validTo`                         | Límites UTC del horizonte efectivamente utilizable                       |
| `timeZone`                                     | Presentación/entrada `America/Lima`                                      |
| `suggestedDate`                                | Fecha local inicial sugerida; no es fecha de emisión                     |
| `availableTimes[]`                             | Instantes **ISO UTC** disponibles; no cadenas locales HH:mm              |
| `samplingPolicy`                               | Actualmente `previous-full-hour`, pendiente de acuerdo para datos reales |
| `geographicCoverage`                           | Actualmente `unverified`, requiere H12                                   |

La UI utiliza esta información para inicializar fechas, validar el recorrido completo y ofrecer horas de laboratorio. El mock usa 4 dic 2026 00:00 a 12 dic 23:00 Perú (`2026-12-04T05:00:00.000Z` → `2026-12-13T04:00:00.000Z`). **Es un horizonte fijo de demostración; no expresa el horizonte real ni se actualiza solo.**

El límite del producto real debe considerar todas las ventanas del modelo (t−2, t−1, t), no solo la existencia de una hora GFS o la capacidad máxima del script oficial. Si el servicio no puede atender una hora, no publicarla como utilizable sin explicar su estado.

### 4.6. OP06 — Información del modelo

La UI recibe `isDemo`, `modelVersion`, `metrics`, `officialNotices` y `explanation`. Cada métrica, si existe, incluye `name`, `value`, `dataset`, `source`. Actualmente `modelVersion` y `metrics` son `null`; `officialNotices` es `not_consulted`.

No fabricar métricas, versión ni fecha de generación para completar la interfaz. No confundir un indicador operativo de una ruta con una métrica de evaluación del modelo. Ampliar los estados de avisos oficiales solo cuando exista una fuente y un acuerdo funcional; hoy no hay una operación de consulta oficial conectada.

## 5. Tiempo, unidades y referencia espacial

### 5.1. Tiempo

| Concepto                         | Regla actual                                       |
| -------------------------------- | -------------------------------------------------- |
| Entrada de formulario            | Fecha de calendario y HH:mm, Perú UTC−5            |
| Intercambio interno de instantes | ISO 8601 UTC con `Z`                               |
| Hora de paso                     | `departureAt + Stage.elapsedMinutes`               |
| Fin de recorrido                 | `departureAt + Itinerary.durationMinutes`          |
| Muestreo del mock                | Hora completa anterior; sin interpolación          |
| Presentación                     | `es-PE`, `America/Lima`, ciclo de 24 h             |
| Emisión y generación             | `issuedAt` y `generatedAt`; distintas de `validAt` |

Ejemplo de cambio de día: 5 dic a las 23:30 Perú = 6 dic 04:30 UTC. No aplicar la zona del servidor ni sumar/restar cinco horas dos veces. El frontend distingue el paso estimado de la hora válida usada. Política temporal distinta, lagunas en `availableTimes` y fuentes desactualizadas deben acordarse y reflejarse en el adaptador.

### 5.2. Unidades

| Dato                    | Origen del modelo según especificación | Modelo interno de UI                 | Regla                                               |
| ----------------------- | -------------------------------------- | ------------------------------------ | --------------------------------------------------- |
| Temperatura a 2 m       | Kelvin                                 | `temperatureC`, °C                   | K − 273.15                                          |
| Humedad relativa a 2 m  | %                                      | `humidityPct`, %                     | No convertir a fracción 0–1 sin mapear              |
| U/V de viento a 10 m    | m/s                                    | `uMps`, `vMps`, m/s                  | Conservar signos y componentes                      |
| Velocidad               | Derivada de U/V                        | `windKmh`, km/h                      | `hypot(U,V) × 3.6`                                  |
| Dirección               | Derivada de U/V                        | Grados meteorológicos de procedencia | `((atan2(-U,-V) × 180 / π) + 360) % 360` en el mock |
| Duración                | Minutos                                | Minutos en solicitudes/respuestas    | Solo el formulario de duración máxima usa horas     |
| Coordenadas / elevación | Referencia oficial por verificar       | Latitud/longitud / metros o `null`   | Confirmar CRS y mapeo con `static.npz`              |

Para viento nulo debe acordarse cómo representar una dirección no significativa; la fórmula del mock no constituye una convención científica aprobada para ese caso. Acordar dónde convertir y derivar; no hacerlo tanto en backend como en frontend.

Escalas visuales actuales: temperatura −8 a 22 °C, humedad 20 a 100 %, U/V −5 a 8 m/s, velocidad 0 a 35 km/h. **Son rangos de color, no validadores de datos, límites físicos ni umbrales de seguridad.**

### 5.3. Correspondencia espacial y coherencia

Se requiere confirmar límites, CRS, latitudes/longitudes, ejes y asignación coordenada→celda con `static.npz`. En demo, cada etapa apunta a una `syntheticCell`; no es una coordenada turística. OP02, OP03 y la celda fina correspondiente de OP04 usan la misma fuente/hora y deben permanecer coherentes.

No extrapolar fuera del dominio. No convertir coordenadas desconocidas en (0,0). Si falta información para localizar una etapa real, comunicar la limitación en lugar de reutilizar silenciosamente su celda sintética.

## 6. Reglas de evaluación exactas del prototipo

### 6.1. Datos e indicadores

Sea N = etapas totales, V = etapas con `condition` disponible y F = N−V:

- `totalStages = N`, `evaluatedStages = V`, `missingStages = F`.
- `dataState = complete` si F=0; `partial` si V>0 y F>0; `unavailable` si V=0.
- `minTemperatureC`: mínimo de temperaturas disponibles; `null` si V=0.
- `maxWindKmh`: máximo de velocidades disponibles; `null` si V=0. No representa ráfagas.
- `meanHumidityPct`: media aritmética de humedades disponibles, **sin ponderar por duración**; `null` si V=0.
- No convertir un `null` en cero ni imputar muestras faltantes para calcular cumplimiento.

### 6.2. Preferencias por etapa y alternativa

| Nivel                 | Prioridad de evaluación                                                                                                                                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Etapa                 | Sin ningún criterio configurado → `not_configured`; con criterios y sin muestra → `unavailable`; con muestra que incumple algún criterio → `outside`; de otro modo → `meets`                       |
| Alternativa / resumen | Sin criterios → `not_configured`; V=0 → `unavailable`; alguna etapa `outside` → `outside`; sin incumplimientos conocidos pero con faltantes → `unavailable`; todas disponibles y cumplen → `meets` |

Incumplir temperatura significa `temperatureC < minTemperatureC`; incumplir viento, `windKmh > maxWindKmh`. La igualdad cumple. Si ambos criterios existen, deben cumplirse ambos. `meetingStages` cuenta etapas `meets`; sin criterios, queda cero, no «todas cumplen». Los conteos no representan probabilidad de seguridad ni proporción de duración recorrida.

### 6.3. Restricciones operativas

| Condición                                              | Resultado                                                                     |
| ------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Duración del itinerario supera la máxima declarada     | Incompatibilidad                                                              |
| Recursos o acceso declarados `unavailable`             | Incompatibilidad; acceso no disponible declarado no equivale a cierre oficial |
| Recorrido no cabe en la ventana habilitada             | Incompatibilidad                                                              |
| Sin incompatibilidad, pero recursos o acceso `unknown` | `unknown`                                                                     |
| Sin incompatibilidad y declaraciones confirmadas       | `compatible` respecto de lo declarado                                         |

`incompatible` prevalece sobre `unknown`. Las razones pueden incluir tanto incumplimientos como aspectos desconocidos. La ventana es dentro del mismo día: inicio < fin; con ventana declarada, un recorrido que cruza de día no cabe. Sin ventana, cruzar medianoche no es por sí solo una infracción, pero debe respetar horizonte y demás restricciones.

Preferencias meteorológicas, factibilidad operativa y disponibilidad de datos son **tres dimensiones independientes**. Cumplir temperatura/viento no confirma recursos, acceso o seguridad. No hay ordenamiento ni ganador automático actual.

## 7. Validaciones, errores y estados de interfaz

### 7.1. Validación que ya realiza el frontend/proveedor

| Entrada                    | Regla implementada                                                             |
| -------------------------- | ------------------------------------------------------------------------------ |
| Alternativas               | Al menos una; IDs distintos                                                    |
| Itinerario                 | Debe existir en catálogo; `outside` se rechaza                                 |
| Fecha y hora               | Formatos válidos y fecha de calendario existente; HH:mm 00:00–23:59            |
| Duplicados                 | Misma combinación itinerario + instante de salida, aunque tengan IDs distintos |
| Declaraciones              | Solo `confirmed`, `unavailable`, `unknown`                                     |
| Horizonte                  | Salida y fin del recorrido dentro de los límites disponibles                   |
| Etapas                     | En el mock no pueden faltar etapas, tiempos finitos o celda sintética          |
| Temperatura mínima deseada | `null` o número finito entre −100 y 60 °C                                      |
| Viento máximo deseado      | `null` o número finito entre 0 y 500 km/h                                      |
| Duración máxima            | `null` o número finito mayor que cero                                          |
| Ventana                    | `null` o ambas horas válidas; inicio < fin dentro del mismo día                |

Estos rangos son validación de formulario del prototipo. **El tipado TypeScript no valida un JSON recibido por red.** El backend real necesita validación estructural y de dominio propia: tipos, campos requeridos, números finitos, límites de matrices, catálogo coherente e IDs referenciados. Esas validaciones adicionales no se presentan como ya implementadas por el mock. Límite máximo de alternativas, longitud de notas y tamaño máximo de payload no están acordados.

### 7.2. Error funcional consumido por la UI

```typescript
interface ServiceError {
  category: 'network' | 'unavailable' | 'unknown' | 'validation' | 'horizon' | 'coverage';
  message: string;
  retryable: boolean;
  code?: string;
  fieldErrors?: Record<string, string>;
}
```

El proveedor lanza `ProductServiceFailure` con este detalle. Un fallo desconocido se transforma en mensaje genérico recuperable mediante `serviceError()`. El adaptador futuro debe traducir errores de transporte/servidor a esta interfaz o a su versión acordada. No se han fijado status HTTP, códigos externos ni envoltura de error definitiva.

| Error actual                         | Tratamiento                                                                                               |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `VALIDATION`                         | No reintentar automáticamente la misma configuración inválida; mostrar campos afectados                   |
| `HORIZON`                            | Corregir fecha/hora o disponibilidad; no inventar pronóstico                                              |
| `COVERAGE`                           | Corregir referencia espacial; no extrapolar                                                               |
| `DEMO_RECOVERABLE`                   | Solo escenario de demo; primer OP03 con 7 dic falla una vez por solicitud/instancia y reintentar recupera |
| Red / indisponibilidad / desconocido | Mensaje legible, conservar entradas; ofrecer reintento según `retryable`                                  |
| Cancelación                          | No mostrar como error de negocio si la consulta fue abandonada; no aplicar su respuesta tardía            |

Matiz del mock: las infracciones de horizonte/cobertura detectadas por `validateRequest` en OP03 se agrupan bajo `VALIDATION` y sus `fieldErrors`; OP02/OP04 pueden emitir `HORIZON`/`COVERAGE` directamente. El adaptador debe conservar el significado, no suponer un único código universal por caso.

Claves internas actuales para `fieldErrors`, con índice de alternativa desde **cero**:

```text
alternatives
alternative.<index>.itineraryId
alternative.<index>.departure
alternative.<index>.declaration
alternative.<index>.coverage
alternative.<index>.horizon
alternative.<index>.duplicate
alternative.<index>.id
minTemperature
maxWind
maxDuration
allowedHours
```

Estas claves son de presentación, no rutas JSON del contrato definitivo. Por ejemplo, el error de `preferences.minTemperatureC` se mapea actualmente a `minTemperature`. Acordar esa traducción; no devolver trazas de servidor ni secretos al usuario.

### 7.3. Estados que no deben colapsarse

- `loading`, `error`, `ready`: estado de consulta; catálogo vacío o muestra ausente no equivalen a fallo de red.
- `null`: valor desconocido/ausente según el campo; cero puede ser un valor válido.
- `not_configured`: preferencia no configurada; distinto de `unavailable`.
- `unknown`: restricción sin confirmar; distinto de recurso/acceso `unavailable`.
- Una muestra faltante mantiene su etapa y motivo; no eliminar la fila para ocultarla.

## 8. Sesión, cancelación, repetición y caché

`PlanningProvider` conserva catálogo/disponibilidad, borrador, evaluación y selección en memoria React. Inicia OP01/OP05; S01 tiene además una carga propia de catálogo/disponibilidad, por lo que no se debe asumir una sola llamada global por sesión. La demo inicializa dos horarios (05:00/09:00), primer itinerario y fecha sugerida; ambas declaraciones empiezan desconocidas.

`useQuery` cancela consultas abandonadas y descarta respuestas anteriores. `useEvaluationAction` cancela la evaluación activa antes de iniciar otra y captura la solicitud/borrador. OP03 correcto sustituye resultados y abre S04; si cambia el borrador, S04/S05 advierten que la evaluación corresponde a la configuración anterior. Reintentar usa los datos del formulario conservados.

Una recarga pierde la sesión: S04/S05 ofrecen volver a planificar. No hay consulta de historial por ID ni almacenamiento de evaluaciones implementados. El `id` de evaluación actual es una referencia del mock, no un identificador persistido en base de datos.

**Caché pendiente de diseño:** reutilizar horas/grillas del mismo origen, emisión y versión del modelo; no descargar GFS ni inferir de nuevo por cada cambio de selección, gráfico o celda. Acordar claves, vigencia, concurrencia y trabajo compartido. Cancelar una petición de UI no obliga a cancelar una inferencia reutilizable por otros consumidores. No se fijan TTL, SLA ni latencias sin medirlos.

## 9. Artefactos incluidos y fuentes exactas

| Artefacto                         | Ruta desde la raíz del repositorio                                                                                                         | Para qué sirve                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Producto: RF/CU/RN/RNF y P0–P2    | `docs/ESPECIFICACION_FUNCIONAL.md`                                                                                                         | Alcance y aceptación del producto real                                 |
| Esta guía                         | `app/frontend/docs/GUIA_IMPLEMENTACION_BACKEND_ARGON.md`                                                                                   | Documento de trabajo consolidado y anexos portables                    |
| Mapeo detallado                   | `app/frontend/docs/MAPEO_FUNCIONAL_BACKEND.md`                                                                                             | Trazabilidad pantalla/acción/RF/operación/estados                      |
| Entrega / publicación             | `app/frontend/docs/ENTREGA_BACKEND.md`, `PUBLICACION.md` en el mismo directorio                                                            | Acceso, commits, evidencias y limitaciones                             |
| Frontera funcional                | `app/frontend/src/services/product-service.ts`                                                                                             | Firmas OP01–OP06 y proveedor actual                                    |
| Tipos internos                    | `app/frontend/src/types/domain.ts`                                                                                                         | Todos los campos, enumeraciones y nulabilidad; copia exacta en anexo A |
| Errores                           | `app/frontend/src/services/errors.ts`                                                                                                      | Traducción al error consumido por UI                                   |
| Validación / normalización        | `app/frontend/src/features/planning/validation.ts`                                                                                         | Reglas y conversión de borrador a solicitud                            |
| Tiempo / formato / escala         | `app/frontend/src/lib/time.ts`, `src/lib/format.ts`, `src/config/weather.ts` bajo frontend                                                 | UTC–Lima, presentación, unidades y etiquetas                           |
| Estado y concurrencia             | `app/frontend/src/app/PlanningProvider.tsx`, `src/app/planning-context.ts`, `src/hooks/use-query.ts`, `src/hooks/use-evaluation-action.ts` | Sesión y respuestas obsoletas                                          |
| Proveedor / motor / catálogo demo | `app/frontend/src/mocks/mock-provider.ts`, `weather-engine.ts`, `catalog.ts` en el mismo directorio                                        | Referencia ejecutable; no modelo meteorológico real                    |
| Exportación de ejemplos           | `app/frontend/scripts/export-examples.ts`                                                                                                  | Regenera los nueve JSON desde el proveedor                             |
| Motor: pruebas de coherencia      | `app/frontend/tests/mock-engine.test.ts`                                                                                                   | Nueve pruebas de referencia                                            |
| UI y regresiones                  | `app/frontend/tests/navigation.spec.ts`, `audit.spec.ts`, `fixtures.ts` en el mismo directorio                                             | Flujos, estados y cuatro tamaños                                       |

### 9.1. Nueve JSON canónicos

Todos tienen envoltura documental `{isDemo, provisional, operation, note, payload}`. **Esa envoltura no es el formato de respuesta de ProductService ni un contrato HTTP aprobado.**

| Archivo                                                       | Operación | Cómo interpretar `payload`                                                      |
| ------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------- |
| [catalog.json](examples/catalog.json)                         | OP01      | `{itineraries: [...]}`; el método interno retorna directamente el array         |
| [localized-weather.json](examples/localized-weather.json)     | OP02      | `{request, response}`                                                           |
| [evaluation-request.json](examples/evaluation-request.json)   | OP03      | Solicitud directamente                                                          |
| [evaluation-response.json](examples/evaluation-response.json) | OP03      | Respuesta directamente                                                          |
| [evaluation-partial.json](examples/evaluation-partial.json)   | OP03      | `{request, response}` del 6 dic                                                 |
| [grids.json](examples/grids.json)                             | OP04      | Request, metadatos y extractos de matrices; no sustituye una respuesta completa |
| [service-status.json](examples/service-status.json)           | OP05      | Estado/horas disponibles directamente                                           |
| [model-information.json](examples/model-information.json)     | OP06      | Información directamente                                                        |
| [service-error.json](examples/service-error.json)             | OP03      | `{request, error, recovery}`; error demo recuperable                            |

**Diferencia intencional de escenarios:** el JSON de evaluación confirma recursos/acceso de la alternativa B para ejemplificar `compatible`; la demostración manual deja ambas alternativas en `unknown`. No confundir esas declaraciones con una diferencia meteorológica o un fallo.

Las copias integrales de los nueve archivos están en el anexo B de este Markdown. Se conservan números sin redondear. Si cambia el código, regenerar y revisar conjuntamente; no editar resultados meteorológicos a mano para forzar coherencia.

## 10. H12 — Adaptaciones obligatorias antes de datos reales

El diseño separa proveedor de pantallas, pero **no admite conectar cualquier respuesta real sin cambios de tipos y adaptación**.

| Restricción actual                                                             | Impacto                                                  | Acuerdo/adaptación necesaria                                         |
| ------------------------------------------------------------------------------ | -------------------------------------------------------- | -------------------------------------------------------------------- |
| `WeatherGrid.coordinates: null`                                                | No puede representar coordenadas oficiales               | Definir estructura/CRS/ejes y ampliar tipos/adaptador                |
| `ServiceStatus.geographicCoverage: 'unverified'`                               | No representa cobertura real verificada/fuera de dominio | Acordar estados y detalle espacial; conservar semántica del catálogo |
| `samplingPolicy: 'previous-full-hour'` en estado/metadatos                     | Restringe políticas temporales                           | Documentar política real y sus metadatos antes de ampliar el literal |
| `Stage.syntheticCell` requerida                                                | Catálogo real no debe depender de celdas ficticias       | Separar referencia real/sintética o mapear mediante modelo acordado  |
| `LocalWeatherResponse.syntheticCell` requerida, heredada por `StageEvaluation` | La limitación también afecta consultas y evaluaciones    | Adaptar conjuntamente; no resolver solo OP01                         |
| `Itinerary.illustration: ridge                                                 | valley`                                                  | Acoplamiento visual de demo                                          | Resolver valor de presentación en el adaptador; no imponerlo al dominio backend |
| `ModelInformation.officialNotices: 'not_consulted'`                            | No soporta todavía avisos oficiales conectados           | Mantener no consultado o ampliar en el alcance P1 acordado           |

No ocultar incompatibilidades con `as any`, coordenadas ficticias o `isDemo: false` sobre datos sintéticos. `ForecastMetadata.spatialReference` ya contempla `geographic-grid`, pero eso solo no resuelve los demás campos H12. La marca visible de demo debe permanecer mientras existan datos simulados; la transición a datos reales necesita trazabilidad y pruebas, especialmente si hay fuentes mezcladas.

### 10.1. Decisiones abiertas para acordar con Evelyn y Brian

| Tema                     | Resultado de coordinación necesario                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Transporte               | Endpoints, métodos, agrupación OP01–OP06, formato de error, estados HTTP, versionado y esquema validable           |
| Payloads                 | Qué campos viajan por red y cuáles resuelve el adaptador; unidades, nulabilidad y matrices completas               |
| Catálogo                 | Dos o más itinerarios reales verificables cuando sea viable, IDs/etapas/tiempos/fuentes/coordenadas                |
| Modelo                   | Acceso al mismo modelo/pesos de Kaggle, normalización, entrada RH/T/U/V, ventanas y salida                         |
| Espacio                  | `static.npz`, dominio/CRS, orientación y coordenada→celda                                                          |
| Tiempo                   | Hora válida, muestreo, emisión/generación, horizonte efectivo, lagunas y antigüedad                                |
| Cálculos                 | Dónde convertir unidades, derivar viento, resumir y evaluar criterios                                              |
| Errores y disponibilidad | Códigos, parciales, reintentos, expiración, cancelación y falta de cobertura                                       |
| Rendimiento              | Caché, actualización GFS, reutilización de inferencia, concurrencia y medición; sin SLA inventado                  |
| Despliegue               | URL/base de backend, CORS para frontend publicado, configuración y límites; todavía sin variables de API acordadas |
| Validación del contrato  | Muestras reales válidas/parciales/fallidas y pruebas conjuntas; OpenAPI/JSON Schema solo después del acuerdo       |

No se deduce de esta guía que deban crear tablas, endpoints CRUD, autenticación o reservas. Tampoco se elige por ellos el lenguaje o framework del backend.

## 11. Escenarios reproducibles para comprender el frontend

Estos datos y valores prueban **el mock**, no pronósticos reales ni resultados que deba copiar el modelo.

| Escenario                   | Configuración                                            | Resultado observable                                                                         |
| --------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Dos horarios / preferencias | Cumbres, 5 dic 2026, 05:00 y 09:00; mínima 5 °C          | Cinco etapas por alternativa; mínimas mostradas 1.9 y 7.4 °C; A fuera, B cumple              |
| Restricciones desconocidas  | Mantener recursos/acceso iniciales                       | Ambas por confirmar aunque B cumpla clima                                                    |
| Compatibilidad declarada    | Confirmar recursos/acceso de B, sin otras restricciones  | B compatible con lo declarado, sin autorización oficial                                      |
| Comparar itinerarios        | Cambiar B a Travesía del valle                           | Otra duración/etapas; gráfico por tiempo transcurrido, no equivalencia geográfica artificial |
| Restricción incumplida      | Cumbres y duración máxima 3 h, o recursos no disponibles | Incompatible; preferencias se calculan aparte                                                |
| Parcialidad                 | Cumbres, 6 dic                                           | Falta Paso de altura; conservar etapa y hueco; indicador usa disponibles                     |
| Ausencia total              | 8 dic                                                    | `condition: null`, indicadores `null`, sin inventar valores                                  |
| Reintento                   | 7 dic                                                    | Primer OP03 de la misma solicitud falla una vez y el reintento recupera en esa instancia     |
| Horizonte completo          | Cumbres, 12 dic, 20:00                                   | Rechazo: termina después del horizonte                                                       |
| Consulta puntual            | `r-ascent`, 5 dic, 06:15 Perú                            | Paso 11:15Z, muestra 11:00Z; temperatura aproximada 1.94097 °C                               |
| Coherencia de grilla        | Humedad, 5 dic, 10:00; ARGON fila 15, columna 8          | Valor mostrado 58.8 %, simulado                                                              |
| Borrador cambiado           | Evaluar; editar un campo; volver a S04/S05 sin reevaluar | Advertencia de evaluación anterior, incluida al copiar ficha                                 |

## 12. Criterios de aceptación para la futura integración real

Esta es una lista de pruebas que deberá ejecutar el equipo; **no son resultados ya aprobados del backend**.

| ID    | Comprobación de aceptación                                                                                                       |
| ----- | -------------------------------------------------------------------------------------------------------------------------------- |
| INT01 | Catálogo con IDs estables; etapas ordenadas y tiempos acumulados coherentes con duración; coordenadas/fuentes verificadas        |
| INT02 | OP02 y OP03 devuelven el mismo valor para la misma etapa, celda, hora, emisión y versión                                         |
| INT03 | El valor localizado coincide con la celda fina de OP04 para esa variable/hora                                                    |
| INT04 | Hora de paso añade minutos acumulados una vez; validar también cambio de día UTC/Perú                                            |
| INT05 | Conversión Kelvin/°C y U/V/magnitud/dirección ocurre una sola vez; unidades y signos comprobados                                 |
| INT06 | Ambas grillas tienen shape/ejes/orientación correctos, misma hora/variable/unidad y escala comparable                            |
| INT07 | Casos completo/parcial/sin datos conservan nulos, motivos, etapas y conteos N=V+F; sin medias infladas                           |
| INT08 | Preferencias opcionales, igualdad de umbral y prioridad de `outside`/`unavailable` reproducen lo acordado                        |
| INT09 | Restricciones se mantienen separadas; incompatibilidad prevalece sobre desconocido; sin seguridad inferida                       |
| INT10 | Entradas estructuralmente inválidas, IDs desconocidos/duplicados y criterios no finitos se rechazan de forma controlada          |
| INT11 | Fuera de dominio o falta de coordenadas no se extrapola; fuera de horizonte se valida todo el recorrido                          |
| INT12 | Disponibilidad considera t−2/t−1/t y horas realmente utilizables; fuente/emisión/versiones son verificables                      |
| INT13 | Fallo recuperable conserva entradas y reintenta; fallo no recuperable permite corregir; mensajes sin detalles internos sensibles |
| INT14 | Respuestas tardías de solicitudes abandonadas no sustituyen la evaluación o consulta actual                                      |
| INT15 | Cambiar selección, gráfico, ficha o celda no repite inferencia innecesaria; caché no mezcla emisiones/versiones                  |
| INT16 | S05 usa la misma alternativa/solicitud y mantiene advertencias/procedencia al copiar o imprimir                                  |
| INT17 | Carga, vacío, error, parcial y no aplicable se distinguen en seis pantallas; avisos demo/reales corresponden a la fuente         |
| INT18 | URL real, CORS/configuración, recursos, rutas directas, recarga y flujo escritorio/móvil funcionan con backend acordado          |
| INT19 | Ejecución desde README por otra persona; muestra GFS actual + mismos pesos de Kaggle; sin secretos en cliente o repositorio      |
| INT20 | H12 está resuelto con tipos/adaptador y muestras reales; no mediante casts ni fixtures disfrazados de resultados reales          |

Para la aceptación P0 real: seleccionar itinerario verificado y dos horarios utilizables; evaluar con GFS actual/modelo del equipo; comparar condiciones por etapa/hora/cobertura y revisar grillas; demostrar además errores, ausencia, límites y reproducibilidad.

## 13. Ejecución y próximos pasos de coordinación

Con el repositorio disponible, desde `app/frontend/` y Node 22.12+:

```powershell
npm ci
npm run dev
```

La demo no requiere API, claves ni backend. Para revisar reglas/ejemplos:

```powershell
npm run typecheck
npm run lint
npm run test:unit
npm run build
npm run examples
npm run format:check
# Instalar Chromium si falta; la suite normal necesita HTTP accesible.
npx playwright install chromium
npm test
```

`npm run examples` reescribe los nueve JSON desde el proveedor; revisar el diff. El modo `ARGON_OFFLINE_TESTS=1` comprueba dist mediante interceptación y no valida hosting/API. En Encargo 03 se aprobaron 9/9 motor y 72/72 pruebas interceptadas; la suite CLI contra hosting quedó bloqueada por red de Chromium, mientras las seis pantallas/recargas/flujo/móvil y recursos públicos sí se verificaron mediante HTTP real/navegador. Son antecedentes, no pruebas de integración con backend.

Secuencia propuesta: revisar esta guía juntos → acordar decisiones §10.1 → compartir muestras reales y parciales → definir contrato/adaptador y resolver H12 → implementar operaciones y pruebas INT01–20 → realizar aceptación conjunta. Esta entrega documental no inicia la integración.

## Anexo A. Modelos internos actuales y frontera de servicio

Copias exactas del código inspeccionado para esta instantánea; **no son un esquema público validado ni un contrato definitivo**. Se incluyen todas las interfaces para no perder nulabilidad o estados al compartir solo este archivo. Para cambios posteriores consultar las fuentes enlazadas.

### A.1. `domain.ts`

```typescript
/** Internal presentation models; not an agreed API contract. */
export type Coverage = 'pending' | 'verified' | 'outside';
export interface Stage {
  id: string;
  name: string;
  elapsedMinutes: number;
  coordinates: { latitude: number; longitude: number } | null;
  elevationMeters: number | null;
  syntheticCell: { row: number; column: number };
}
export interface Itinerary {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  kind: string;
  coverage: Coverage;
  source: string;
  isDemo: boolean;
  stages: Stage[];
  illustration: 'ridge' | 'valley';
}
export interface ForecastAvailability {
  state: 'not_queried' | 'available' | 'unavailable';
  source: string | null;
  issuedAt: string | null;
  validFrom: string | null;
  validTo: string | null;
  modelVersion: string | null;
  isDemo: boolean;
}
export interface ServiceError {
  category: 'network' | 'unavailable' | 'unknown' | 'validation' | 'horizon' | 'coverage';
  message: string;
  retryable: boolean;
  code?: string;
  fieldErrors?: Record<string, string>;
}

export type Declaration = 'confirmed' | 'unavailable' | 'unknown';
export type WeatherVariable = 'temperature' | 'humidity' | 'u' | 'v' | 'wind';
export interface ServiceStatus extends ForecastAvailability {
  timeZone: 'America/Lima';
  suggestedDate: string;
  availableTimes: string[];
  samplingPolicy: 'previous-full-hour';
  geographicCoverage: 'unverified';
}
export interface WeatherPreferences {
  minTemperatureC: number | null;
  maxWindKmh: number | null;
}
export interface OperationalRestrictions {
  maxDurationMinutes: number | null;
  allowedHours: { start: string; end: string } | null;
}
export interface PlanningAlternative {
  id: string;
  itineraryId: string;
  date: string;
  time: string;
  resources: Declaration;
  access: Declaration;
}
export interface EvaluationRequest {
  alternatives: PlanningAlternative[];
  preferences: WeatherPreferences;
  restrictions: OperationalRestrictions;
  operatorNotes: string;
}
export interface PlanningDraft {
  alternatives: PlanningAlternative[];
  minTemperature: string;
  maxWind: string;
  maxDuration: string;
  allowedStart: string;
  allowedEnd: string;
  operatorNotes: string;
}
export interface ForecastMetadata {
  isDemo: boolean;
  source: string;
  issuedAt: string | null;
  generatedAt: string | null;
  modelVersion: string | null;
  validAt: string;
  samplingPolicy: 'previous-full-hour';
  spatialReference: 'synthetic-grid' | 'geographic-grid';
}
export interface WeatherCondition {
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  uMps: number;
  vMps: number;
  windDirectionDegrees: number;
}
export type PreferenceState = 'not_configured' | 'meets' | 'outside' | 'unavailable';
export interface LocalWeatherRequest {
  itineraryId: string;
  stageId: string;
  date: string;
  time: string;
}
export interface LocalWeatherResponse {
  isDemo: boolean;
  itineraryId: string;
  stageId: string;
  estimatedAt: string;
  dataState: 'available' | 'missing';
  reason: string | null;
  syntheticCell: { row: number; column: number };
  condition: WeatherCondition | null;
  metadata: ForecastMetadata;
}
export interface StageEvaluation extends LocalWeatherResponse {
  name: string;
  elapsedMinutes: number;
  preference: PreferenceState;
  preferenceReasons: string[];
}
export interface AlternativeEvaluation {
  id: string;
  itineraryId: string;
  itineraryName: string;
  departureAt: string;
  finishAt: string;
  durationMinutes: number;
  dataState: 'complete' | 'partial' | 'unavailable';
  stages: StageEvaluation[];
  summary: {
    minTemperatureC: number | null;
    maxWindKmh: number | null;
    meanHumidityPct: number | null;
    totalStages: number;
    evaluatedStages: number;
    missingStages: number;
    preference: PreferenceState;
    meetingStages: number;
  };
  operational: { state: 'compatible' | 'incompatible' | 'unknown'; reasons: string[] };
}
export interface EvaluationResponse {
  isDemo: boolean;
  id: string;
  request: EvaluationRequest;
  alternatives: AlternativeEvaluation[];
  metadata: ForecastMetadata;
}
export interface GridRequest {
  variable: WeatherVariable;
  date: string;
  time: string;
}
export interface WeatherGrid {
  kind: 'gfs' | 'argon';
  rows: number;
  columns: number;
  resolutionKm: number;
  rowZero: 'north' | 'south';
  columnZero: 'west';
  coordinates: null;
  values: (number | null)[][];
}
export interface GridResponse {
  isDemo: boolean;
  variable: WeatherVariable;
  unit: string;
  metadata: ForecastMetadata;
  scale: { min: number; max: number };
  grids: [WeatherGrid, WeatherGrid];
}
export interface ModelInformation {
  isDemo: boolean;
  modelVersion: string | null;
  metrics: { name: string; value: number; dataset: string; source: string }[] | null;
  officialNotices: 'not_consulted';
  explanation: string;
}
```

### A.2. `product-service.ts`

```typescript
import { createMockProvider } from '../mocks/mock-provider.ts';
import type {
  EvaluationRequest,
  EvaluationResponse,
  GridRequest,
  GridResponse,
  Itinerary,
  LocalWeatherRequest,
  LocalWeatherResponse,
  ModelInformation,
  ServiceStatus,
} from '../types/domain.ts';

export interface ProductService {
  getItineraries(signal?: AbortSignal): Promise<Itinerary[]>;
  getAvailability(signal?: AbortSignal): Promise<ServiceStatus>;
  getLocalWeather(
    request: LocalWeatherRequest,
    signal?: AbortSignal,
  ): Promise<LocalWeatherResponse>;
  evaluate(request: EvaluationRequest, signal?: AbortSignal): Promise<EvaluationResponse>;
  getGrids(request: GridRequest, signal?: AbortSignal): Promise<GridResponse>;
  getModelInformation(signal?: AbortSignal): Promise<ModelInformation>;
}

// Provider boundary: replace only after agreeing transport and mapping with backend.
export const productService: ProductService = createMockProvider();
```

## Anexo B. Nueve ejemplos JSON íntegros del prototipo

Instantánea copiada de `docs/examples/`. Todos los datos son simulados/provisionales; conservar la envoltura documental y sus aclaraciones. Los bloques se pueden desplegar individualmente para mantener legible la guía. No sustituir matrices completas por los extractos del ejemplo de grillas.

<details>
<summary>catalog.json · OP01</summary>

```json
{
  "isDemo": true,
  "provisional": true,
  "operation": "OP01",
  "note": "Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.",
  "payload": {
    "itineraries": [
      {
        "id": "demo-ridge",
        "name": "Sendero de las cumbres",
        "description": "Un recorrido de referencia con ascenso y paso por una zona de altura.",
        "durationMinutes": 360,
        "kind": "Caminata de altura",
        "coverage": "pending",
        "source": "Ejemplo ficticio para diseño de interfaz; no es una ruta operativa.",
        "isDemo": true,
        "illustration": "ridge",
        "stages": [
          {
            "id": "r1",
            "name": "Punto de partida",
            "elapsedMinutes": 0,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 15,
              "column": 8
            }
          },
          {
            "id": "r-ascent",
            "name": "Ladera de ascenso",
            "elapsedMinutes": 75,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 32,
              "column": 15
            }
          },
          {
            "id": "r2",
            "name": "Paso de altura",
            "elapsedMinutes": 180,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 58,
              "column": 25
            }
          },
          {
            "id": "r-descent",
            "name": "Mirador de retorno",
            "elapsedMinutes": 270,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 39,
              "column": 19
            }
          },
          {
            "id": "r3",
            "name": "Retorno",
            "elapsedMinutes": 360,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 15,
              "column": 8
            }
          }
        ]
      },
      {
        "id": "demo-valley",
        "name": "Travesía del valle",
        "description": "Una alternativa de referencia entre el valle y un mirador de montaña.",
        "durationMinutes": 270,
        "kind": "Recorrido de naturaleza",
        "coverage": "pending",
        "source": "Ejemplo ficticio para diseño de interfaz; no es una ruta operativa.",
        "isDemo": true,
        "illustration": "valley",
        "stages": [
          {
            "id": "v1",
            "name": "Inicio del valle",
            "elapsedMinutes": 0,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 8,
              "column": 6
            }
          },
          {
            "id": "v-ascent",
            "name": "Tramo del valle",
            "elapsedMinutes": 60,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 17,
              "column": 12
            }
          },
          {
            "id": "v2",
            "name": "Mirador",
            "elapsedMinutes": 135,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 28,
              "column": 18
            }
          },
          {
            "id": "v-descent",
            "name": "Tramo de regreso",
            "elapsedMinutes": 210,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 17,
              "column": 12
            }
          },
          {
            "id": "v3",
            "name": "Retorno",
            "elapsedMinutes": 270,
            "coordinates": null,
            "elevationMeters": null,
            "syntheticCell": {
              "row": 8,
              "column": 6
            }
          }
        ]
      }
    ]
  }
}
```

</details>

<details>
<summary>localized-weather.json · OP02</summary>

```json
{
  "isDemo": true,
  "provisional": true,
  "operation": "OP02",
  "note": "Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.",
  "payload": {
    "request": {
      "itineraryId": "demo-ridge",
      "stageId": "r-ascent",
      "date": "2026-12-05",
      "time": "06:15"
    },
    "response": {
      "isDemo": true,
      "itineraryId": "demo-ridge",
      "stageId": "r-ascent",
      "estimatedAt": "2026-12-05T11:15:00.000Z",
      "syntheticCell": {
        "row": 32,
        "column": 15
      },
      "dataState": "available",
      "reason": null,
      "condition": {
        "temperatureC": 1.9409698460208915,
        "humidityPct": 74.59291951384209,
        "uMps": 4.429411764705882,
        "vMps": 1.1431399477766213,
        "windKmh": 16.46836025470867,
        "windDirectionDegrees": 255.52890615830904
      },
      "metadata": {
        "isDemo": true,
        "source": "Escenario sintético ARGON; no es un pronóstico real",
        "issuedAt": null,
        "generatedAt": null,
        "modelVersion": null,
        "validAt": "2026-12-05T11:00:00.000Z",
        "samplingPolicy": "previous-full-hour",
        "spatialReference": "synthetic-grid"
      }
    }
  }
}
```

</details>

<details>
<summary>evaluation-request.json · OP03</summary>

```json
{
  "isDemo": true,
  "provisional": true,
  "operation": "OP03",
  "note": "Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.",
  "payload": {
    "alternatives": [
      {
        "id": "alternative-1",
        "itineraryId": "demo-ridge",
        "date": "2026-12-05",
        "time": "05:00",
        "resources": "unknown",
        "access": "unknown"
      },
      {
        "id": "alternative-2",
        "itineraryId": "demo-ridge",
        "date": "2026-12-05",
        "time": "09:00",
        "resources": "confirmed",
        "access": "confirmed"
      }
    ],
    "preferences": {
      "minTemperatureC": 5,
      "maxWindKmh": null
    },
    "restrictions": {
      "maxDurationMinutes": null,
      "allowedHours": null
    },
    "operatorNotes": "Confirmar recursos y acceso antes de organizar una salida real."
  }
}
```

</details>

<details>
<summary>evaluation-response.json · OP03</summary>

```json
{
  "isDemo": true,
  "provisional": true,
  "operation": "OP03",
  "note": "Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.",
  "payload": {
    "isDemo": true,
    "id": "demo-alternative-1-2026-12-05-05:00_alternative-2-2026-12-05-09:00",
    "request": {
      "alternatives": [
        {
          "id": "alternative-1",
          "itineraryId": "demo-ridge",
          "date": "2026-12-05",
          "time": "05:00",
          "resources": "unknown",
          "access": "unknown"
        },
        {
          "id": "alternative-2",
          "itineraryId": "demo-ridge",
          "date": "2026-12-05",
          "time": "09:00",
          "resources": "confirmed",
          "access": "confirmed"
        }
      ],
      "preferences": {
        "minTemperatureC": 5,
        "maxWindKmh": null
      },
      "restrictions": {
        "maxDurationMinutes": null,
        "allowedHours": null
      },
      "operatorNotes": "Confirmar recursos y acceso antes de organizar una salida real."
    },
    "alternatives": [
      {
        "id": "alternative-1",
        "itineraryId": "demo-ridge",
        "itineraryName": "Sendero de las cumbres",
        "departureAt": "2026-12-05T10:00:00.000Z",
        "finishAt": "2026-12-05T16:00:00.000Z",
        "durationMinutes": 360,
        "dataState": "complete",
        "stages": [
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r1",
            "estimatedAt": "2026-12-05T10:00:00.000Z",
            "syntheticCell": {
              "row": 15,
              "column": 8
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 2.741190514544485,
              "humidityPct": 78.12873152677894,
              "uMps": 4.121019428496793,
              "vMps": 1.272812784413831,
              "windKmh": 15.527169141354472,
              "windDirectionDegrees": 252.83624051357913
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T10:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Punto de partida",
            "elapsedMinutes": 0,
            "preference": "outside",
            "preferenceReasons": ["Temperatura inferior a la preferencia."]
          },
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r-ascent",
            "estimatedAt": "2026-12-05T11:15:00.000Z",
            "syntheticCell": {
              "row": 32,
              "column": 15
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 1.9409698460208915,
              "humidityPct": 74.59291951384209,
              "uMps": 4.429411764705882,
              "vMps": 1.1431399477766213,
              "windKmh": 16.46836025470867,
              "windDirectionDegrees": 255.52890615830904
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T11:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Ladera de ascenso",
            "elapsedMinutes": 75,
            "preference": "outside",
            "preferenceReasons": ["Temperatura inferior a la preferencia."]
          },
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r2",
            "estimatedAt": "2026-12-05T13:00:00.000Z",
            "syntheticCell": {
              "row": 58,
              "column": 25
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 2.247098008790374,
              "humidityPct": 62.501064593459574,
              "uMps": 4.541198667988461,
              "vMps": 2.710782164694801,
              "windKmh": 19.039482548481093,
              "windDirectionDegrees": 239.1657141191506
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T13:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Paso de altura",
            "elapsedMinutes": 180,
            "preference": "outside",
            "preferenceReasons": ["Temperatura inferior a la preferencia."]
          },
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r-descent",
            "estimatedAt": "2026-12-05T14:30:00.000Z",
            "syntheticCell": {
              "row": 39,
              "column": 19
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 4.057678746861143,
              "humidityPct": 59.645348766778845,
              "uMps": 4.043380441429903,
              "vMps": 1.7039033643410364,
              "windKmh": 15.795843390467999,
              "windDirectionDegrees": 247.14916737890712
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T14:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Mirador de retorno",
            "elapsedMinutes": 270,
            "preference": "outside",
            "preferenceReasons": ["Temperatura inferior a la preferencia."]
          },
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r3",
            "estimatedAt": "2026-12-05T16:00:00.000Z",
            "syntheticCell": {
              "row": 15,
              "column": 8
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 11.22647188878301,
              "humidityPct": 55.50131452880942,
              "uMps": 2.8482272223610083,
              "vMps": 0.6347826952997963,
              "windKmh": 10.50518453196501,
              "windDirectionDegrees": 257.4358614883233
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T16:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Retorno",
            "elapsedMinutes": 360,
            "preference": "meets",
            "preferenceReasons": []
          }
        ],
        "summary": {
          "minTemperatureC": 1.9409698460208915,
          "maxWindKmh": 19.039482548481093,
          "meanHumidityPct": 66.07387578593378,
          "totalStages": 5,
          "evaluatedStages": 5,
          "missingStages": 0,
          "preference": "outside",
          "meetingStages": 1
        },
        "operational": {
          "state": "unknown",
          "reasons": ["Disponibilidad de recursos desconocida.", "Estado de acceso desconocido."]
        }
      },
      {
        "id": "alternative-2",
        "itineraryId": "demo-ridge",
        "itineraryName": "Sendero de las cumbres",
        "departureAt": "2026-12-05T14:00:00.000Z",
        "finishAt": "2026-12-05T20:00:00.000Z",
        "durationMinutes": 360,
        "dataState": "complete",
        "stages": [
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r1",
            "estimatedAt": "2026-12-05T14:00:00.000Z",
            "syntheticCell": {
              "row": 15,
              "column": 8
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 8.53674547227888,
              "humidityPct": 62.67391830615384,
              "uMps": 3.6551451473122563,
              "vMps": 0.7138837637503511,
              "windKmh": 13.407144377003796,
              "windDirectionDegrees": 258.94872073595724
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T14:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Punto de partida",
            "elapsedMinutes": 0,
            "preference": "meets",
            "preferenceReasons": []
          },
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r-ascent",
            "estimatedAt": "2026-12-05T15:15:00.000Z",
            "syntheticCell": {
              "row": 32,
              "column": 15
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 7.9409698460208915,
              "humidityPct": 58.592919513842084,
              "uMps": 3.5294117647058822,
              "vMps": 1.3154706118041726,
              "windKmh": 13.559728830117768,
              "windDirectionDegrees": 249.55873666517013
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T15:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Ladera de ascenso",
            "elapsedMinutes": 75,
            "preference": "meets",
            "preferenceReasons": []
          },
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r2",
            "estimatedAt": "2026-12-05T17:00:00.000Z",
            "syntheticCell": {
              "row": 58,
              "column": 25
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 7.443250431497006,
              "humidityPct": 48.64465813290856,
              "uMps": 2.9823529411764707,
              "vMps": 3.4693240041281883,
              "windKmh": 16.47000515856863,
              "windDirectionDegrees": 220.68351287078298
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T17:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Paso de altura",
            "elapsedMinutes": 180,
            "preference": "meets",
            "preferenceReasons": []
          },
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r-descent",
            "estimatedAt": "2026-12-05T18:30:00.000Z",
            "syntheticCell": {
              "row": 39,
              "column": 19
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 8.300319433980405,
              "humidityPct": 48.331640267794086,
              "uMps": 2.304713954109581,
              "vMps": 2.4530307260284157,
              "windKmh": 12.117124136702804,
              "windDirectionDegrees": 223.21445359783158
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T18:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Mirador de retorno",
            "elapsedMinutes": 270,
            "preference": "meets",
            "preferenceReasons": []
          },
          {
            "isDemo": true,
            "itineraryId": "demo-ridge",
            "stageId": "r3",
            "estimatedAt": "2026-12-05T20:00:00.000Z",
            "syntheticCell": {
              "row": 15,
              "column": 8
            },
            "dataState": "available",
            "reason": null,
            "condition": {
              "temperatureC": 12.779386159398143,
              "humidityPct": 51.360209807169085,
              "uMps": 1.1095607350406853,
              "vMps": 0.9377774082836973,
              "windKmh": 5.229985405268148,
              "windDirectionDegrees": 229.79620780260169
            },
            "metadata": {
              "isDemo": true,
              "source": "Escenario sintético ARGON; no es un pronóstico real",
              "issuedAt": null,
              "generatedAt": null,
              "modelVersion": null,
              "validAt": "2026-12-05T20:00:00.000Z",
              "samplingPolicy": "previous-full-hour",
              "spatialReference": "synthetic-grid"
            },
            "name": "Retorno",
            "elapsedMinutes": 360,
            "preference": "meets",
            "preferenceReasons": []
          }
        ],
        "summary": {
          "minTemperatureC": 7.443250431497006,
          "maxWindKmh": 16.47000515856863,
          "meanHumidityPct": 53.92066920557353,
          "totalStages": 5,
          "evaluatedStages": 5,
          "missingStages": 0,
          "preference": "meets",
          "meetingStages": 5
        },
        "operational": {
          "state": "compatible",
          "reasons": [
            "Cumple las restricciones declaradas; no equivale a una autorización oficial."
          ]
        }
      }
    ],
    "metadata": {
      "isDemo": true,
      "source": "Escenario sintético ARGON; no es un pronóstico real",
      "issuedAt": null,
      "generatedAt": null,
      "modelVersion": null,
      "validAt": "2026-12-05T10:00:00.000Z",
      "samplingPolicy": "previous-full-hour",
      "spatialReference": "synthetic-grid"
    }
  }
}
```

</details>

<details>
<summary>evaluation-partial.json · OP03</summary>

```json
{
  "isDemo": true,
  "provisional": true,
  "operation": "OP03",
  "note": "Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.",
  "payload": {
    "request": {
      "alternatives": [
        {
          "id": "alternative-1",
          "itineraryId": "demo-ridge",
          "date": "2026-12-06",
          "time": "05:00",
          "resources": "unknown",
          "access": "unknown"
        },
        {
          "id": "alternative-2",
          "itineraryId": "demo-ridge",
          "date": "2026-12-06",
          "time": "09:00",
          "resources": "confirmed",
          "access": "confirmed"
        }
      ],
      "preferences": {
        "minTemperatureC": 5,
        "maxWindKmh": null
      },
      "restrictions": {
        "maxDurationMinutes": null,
        "allowedHours": null
      },
      "operatorNotes": "Confirmar recursos y acceso antes de organizar una salida real."
    },
    "response": {
      "isDemo": true,
      "id": "demo-alternative-1-2026-12-06-05:00_alternative-2-2026-12-06-09:00",
      "request": {
        "alternatives": [
          {
            "id": "alternative-1",
            "itineraryId": "demo-ridge",
            "date": "2026-12-06",
            "time": "05:00",
            "resources": "unknown",
            "access": "unknown"
          },
          {
            "id": "alternative-2",
            "itineraryId": "demo-ridge",
            "date": "2026-12-06",
            "time": "09:00",
            "resources": "confirmed",
            "access": "confirmed"
          }
        ],
        "preferences": {
          "minTemperatureC": 5,
          "maxWindKmh": null
        },
        "restrictions": {
          "maxDurationMinutes": null,
          "allowedHours": null
        },
        "operatorNotes": "Confirmar recursos y acceso antes de organizar una salida real."
      },
      "alternatives": [
        {
          "id": "alternative-1",
          "itineraryId": "demo-ridge",
          "itineraryName": "Sendero de las cumbres",
          "departureAt": "2026-12-06T10:00:00.000Z",
          "finishAt": "2026-12-06T16:00:00.000Z",
          "durationMinutes": 360,
          "dataState": "partial",
          "stages": [
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r1",
              "estimatedAt": "2026-12-06T10:00:00.000Z",
              "syntheticCell": {
                "row": 15,
                "column": 8
              },
              "dataState": "available",
              "reason": null,
              "condition": {
                "temperatureC": 2.991190514544485,
                "humidityPct": 78.42873152677893,
                "uMps": 4.221019428496794,
                "vMps": 1.272812784413831,
                "windKmh": 15.871492176317082,
                "windDirectionDegrees": 253.2197581697704
              },
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T10:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Punto de partida",
              "elapsedMinutes": 0,
              "preference": "outside",
              "preferenceReasons": ["Temperatura inferior a la preferencia."]
            },
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r-ascent",
              "estimatedAt": "2026-12-06T11:15:00.000Z",
              "syntheticCell": {
                "row": 32,
                "column": 15
              },
              "dataState": "available",
              "reason": null,
              "condition": {
                "temperatureC": 2.1909698460208915,
                "humidityPct": 74.89291951384209,
                "uMps": 4.529411764705882,
                "vMps": 1.1431399477766213,
                "windKmh": 16.817179453552427,
                "windDirectionDegrees": 255.83540270776396
              },
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T11:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Ladera de ascenso",
              "elapsedMinutes": 75,
              "preference": "outside",
              "preferenceReasons": ["Temperatura inferior a la preferencia."]
            },
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r2",
              "estimatedAt": "2026-12-06T13:00:00.000Z",
              "syntheticCell": {
                "row": 58,
                "column": 25
              },
              "dataState": "missing",
              "reason": "Muestra ausente en el escenario sintético; no se interpola.",
              "condition": null,
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T13:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Paso de altura",
              "elapsedMinutes": 180,
              "preference": "unavailable",
              "preferenceReasons": []
            },
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r-descent",
              "estimatedAt": "2026-12-06T14:30:00.000Z",
              "syntheticCell": {
                "row": 39,
                "column": 19
              },
              "dataState": "available",
              "reason": null,
              "condition": {
                "temperatureC": 4.307678746861143,
                "humidityPct": 59.94534876677885,
                "uMps": 4.143380441429903,
                "vMps": 1.7039033643410364,
                "windKmh": 16.128196133491738,
                "windDirectionDegrees": 247.64581620986414
              },
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T14:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Mirador de retorno",
              "elapsedMinutes": 270,
              "preference": "outside",
              "preferenceReasons": ["Temperatura inferior a la preferencia."]
            },
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r3",
              "estimatedAt": "2026-12-06T16:00:00.000Z",
              "syntheticCell": {
                "row": 15,
                "column": 8
              },
              "dataState": "available",
              "reason": null,
              "condition": {
                "temperatureC": 11.47647188878301,
                "humidityPct": 55.80131452880942,
                "uMps": 2.9482272223610084,
                "vMps": 0.6347826952997963,
                "windKmh": 10.856846089495635,
                "windDirectionDegrees": 257.8491459832804
              },
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T16:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Retorno",
              "elapsedMinutes": 360,
              "preference": "meets",
              "preferenceReasons": []
            }
          ],
          "summary": {
            "minTemperatureC": 2.1909698460208915,
            "maxWindKmh": 16.817179453552427,
            "meanHumidityPct": 67.26707858405233,
            "totalStages": 5,
            "evaluatedStages": 4,
            "missingStages": 1,
            "preference": "outside",
            "meetingStages": 1
          },
          "operational": {
            "state": "unknown",
            "reasons": ["Disponibilidad de recursos desconocida.", "Estado de acceso desconocido."]
          }
        },
        {
          "id": "alternative-2",
          "itineraryId": "demo-ridge",
          "itineraryName": "Sendero de las cumbres",
          "departureAt": "2026-12-06T14:00:00.000Z",
          "finishAt": "2026-12-06T20:00:00.000Z",
          "durationMinutes": 360,
          "dataState": "partial",
          "stages": [
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r1",
              "estimatedAt": "2026-12-06T14:00:00.000Z",
              "syntheticCell": {
                "row": 15,
                "column": 8
              },
              "dataState": "available",
              "reason": null,
              "condition": {
                "temperatureC": 8.78674547227888,
                "humidityPct": 62.97391830615384,
                "uMps": 3.7551451473122563,
                "vMps": 0.7138837637503511,
                "windKmh": 13.760641575437457,
                "windDirectionDegrees": 259.23605140882586
              },
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T14:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Punto de partida",
              "elapsedMinutes": 0,
              "preference": "meets",
              "preferenceReasons": []
            },
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r-ascent",
              "estimatedAt": "2026-12-06T15:15:00.000Z",
              "syntheticCell": {
                "row": 32,
                "column": 15
              },
              "dataState": "available",
              "reason": null,
              "condition": {
                "temperatureC": 8.190969846020892,
                "humidityPct": 58.89291951384209,
                "uMps": 3.6294117647058823,
                "vMps": 1.3154706118041726,
                "windKmh": 13.897628619316485,
                "windDirectionDegrees": 250.0770865446229
              },
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T15:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Ladera de ascenso",
              "elapsedMinutes": 75,
              "preference": "meets",
              "preferenceReasons": []
            },
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r2",
              "estimatedAt": "2026-12-06T17:00:00.000Z",
              "syntheticCell": {
                "row": 58,
                "column": 25
              },
              "dataState": "missing",
              "reason": "Muestra ausente en el escenario sintético; no se interpola.",
              "condition": null,
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T17:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Paso de altura",
              "elapsedMinutes": 180,
              "preference": "unavailable",
              "preferenceReasons": []
            },
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r-descent",
              "estimatedAt": "2026-12-06T18:30:00.000Z",
              "syntheticCell": {
                "row": 39,
                "column": 19
              },
              "dataState": "available",
              "reason": null,
              "condition": {
                "temperatureC": 8.550319433980405,
                "humidityPct": 48.63164026779409,
                "uMps": 2.404713954109581,
                "vMps": 2.4530307260284157,
                "windKmh": 12.366410793488857,
                "windDirectionDegrees": 224.4301355859953
              },
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T18:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Mirador de retorno",
              "elapsedMinutes": 270,
              "preference": "meets",
              "preferenceReasons": []
            },
            {
              "isDemo": true,
              "itineraryId": "demo-ridge",
              "stageId": "r3",
              "estimatedAt": "2026-12-06T20:00:00.000Z",
              "syntheticCell": {
                "row": 15,
                "column": 8
              },
              "dataState": "available",
              "reason": null,
              "condition": {
                "temperatureC": 13.029386159398143,
                "humidityPct": 51.66020980716909,
                "uMps": 1.2095607350406852,
                "vMps": 0.9377774082836973,
                "windKmh": 5.50983926848536,
                "windDirectionDegrees": 232.213431438218
              },
              "metadata": {
                "isDemo": true,
                "source": "Escenario sintético ARGON; no es un pronóstico real",
                "issuedAt": null,
                "generatedAt": null,
                "modelVersion": null,
                "validAt": "2026-12-06T20:00:00.000Z",
                "samplingPolicy": "previous-full-hour",
                "spatialReference": "synthetic-grid"
              },
              "name": "Retorno",
              "elapsedMinutes": 360,
              "preference": "meets",
              "preferenceReasons": []
            }
          ],
          "summary": {
            "minTemperatureC": 8.190969846020892,
            "maxWindKmh": 13.897628619316485,
            "meanHumidityPct": 55.53967197373978,
            "totalStages": 5,
            "evaluatedStages": 4,
            "missingStages": 1,
            "preference": "unavailable",
            "meetingStages": 4
          },
          "operational": {
            "state": "compatible",
            "reasons": [
              "Cumple las restricciones declaradas; no equivale a una autorización oficial."
            ]
          }
        }
      ],
      "metadata": {
        "isDemo": true,
        "source": "Escenario sintético ARGON; no es un pronóstico real",
        "issuedAt": null,
        "generatedAt": null,
        "modelVersion": null,
        "validAt": "2026-12-06T10:00:00.000Z",
        "samplingPolicy": "previous-full-hour",
        "spatialReference": "synthetic-grid"
      }
    }
  }
}
```

</details>

<details>
<summary>grids.json · OP04</summary>

```json
{
  "isDemo": true,
  "provisional": true,
  "operation": "OP04",
  "note": "Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.",
  "payload": {
    "request": {
      "variable": "temperature",
      "date": "2026-12-05",
      "time": "06:00"
    },
    "responseMetadata": {
      "isDemo": true,
      "variable": "temperature",
      "unit": "°C",
      "metadata": {
        "isDemo": true,
        "source": "Escenario sintético ARGON; no es un pronóstico real",
        "issuedAt": null,
        "generatedAt": null,
        "modelVersion": null,
        "validAt": "2026-12-05T11:00:00.000Z",
        "samplingPolicy": "previous-full-hour",
        "spatialReference": "synthetic-grid"
      },
      "scale": {
        "min": -8,
        "max": 22
      }
    },
    "storage": "values[row][column]; row-major; null = muestra ausente; UI orienta norte arriba",
    "fullMatrixIncluded": false,
    "grids": [
      {
        "kind": "gfs",
        "rows": 17,
        "columns": 13,
        "resolutionKm": 27,
        "rowZero": "north",
        "columnZero": "west",
        "coordinates": null,
        "fullMatrixShape": [17, 13],
        "sampleOnly": true,
        "omittedValues": 215,
        "cellsExcerpt": [
          {
            "row": 0,
            "column": 0,
            "value": 1.569973380047044
          },
          {
            "row": 0,
            "column": 1,
            "value": 1.5969225855125728
          },
          {
            "row": 0,
            "column": 2,
            "value": 0.8006045077719237
          },
          {
            "row": 1,
            "column": 0,
            "value": 1.6797150244786774
          },
          {
            "row": 1,
            "column": 1,
            "value": 1.9025128151922734
          },
          {
            "row": 1,
            "column": 2,
            "value": 1.336581057084503
          }
        ]
      },
      {
        "kind": "argon",
        "rows": 70,
        "columns": 35,
        "resolutionKm": 3,
        "rowZero": "south",
        "columnZero": "west",
        "coordinates": null,
        "fullMatrixShape": [70, 35],
        "sampleOnly": true,
        "omittedValues": 2444,
        "cellsExcerpt": [
          {
            "row": 0,
            "column": 0,
            "value": 7.050000000000011
          },
          {
            "row": 0,
            "column": 1,
            "value": 7.2725328110492455
          },
          {
            "row": 0,
            "column": 2,
            "value": 7.426798860150882
          },
          {
            "row": 1,
            "column": 0,
            "value": 7.033936220684325
          },
          {
            "row": 1,
            "column": 1,
            "value": 7.250855151605094
          },
          {
            "row": 1,
            "column": 2,
            "value": 7.391459759186489
          }
        ]
      }
    ]
  }
}
```

</details>

<details>
<summary>service-status.json · OP05</summary>

```json
{
  "isDemo": true,
  "provisional": true,
  "operation": "OP05",
  "note": "Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.",
  "payload": {
    "state": "available",
    "isDemo": true,
    "source": "Escenario sintético ARGON; no es un pronóstico real",
    "issuedAt": null,
    "modelVersion": null,
    "validFrom": "2026-12-04T05:00:00.000Z",
    "validTo": "2026-12-13T04:00:00.000Z",
    "timeZone": "America/Lima",
    "suggestedDate": "2026-12-05",
    "samplingPolicy": "previous-full-hour",
    "geographicCoverage": "unverified",
    "availableTimes": [
      "2026-12-04T05:00:00.000Z",
      "2026-12-04T06:00:00.000Z",
      "2026-12-04T07:00:00.000Z",
      "2026-12-04T08:00:00.000Z",
      "2026-12-04T09:00:00.000Z",
      "2026-12-04T10:00:00.000Z",
      "2026-12-04T11:00:00.000Z",
      "2026-12-04T12:00:00.000Z",
      "2026-12-04T13:00:00.000Z",
      "2026-12-04T14:00:00.000Z",
      "2026-12-04T15:00:00.000Z",
      "2026-12-04T16:00:00.000Z",
      "2026-12-04T17:00:00.000Z",
      "2026-12-04T18:00:00.000Z",
      "2026-12-04T19:00:00.000Z",
      "2026-12-04T20:00:00.000Z",
      "2026-12-04T21:00:00.000Z",
      "2026-12-04T22:00:00.000Z",
      "2026-12-04T23:00:00.000Z",
      "2026-12-05T00:00:00.000Z",
      "2026-12-05T01:00:00.000Z",
      "2026-12-05T02:00:00.000Z",
      "2026-12-05T03:00:00.000Z",
      "2026-12-05T04:00:00.000Z",
      "2026-12-05T05:00:00.000Z",
      "2026-12-05T06:00:00.000Z",
      "2026-12-05T07:00:00.000Z",
      "2026-12-05T08:00:00.000Z",
      "2026-12-05T09:00:00.000Z",
      "2026-12-05T10:00:00.000Z",
      "2026-12-05T11:00:00.000Z",
      "2026-12-05T12:00:00.000Z",
      "2026-12-05T13:00:00.000Z",
      "2026-12-05T14:00:00.000Z",
      "2026-12-05T15:00:00.000Z",
      "2026-12-05T16:00:00.000Z",
      "2026-12-05T17:00:00.000Z",
      "2026-12-05T18:00:00.000Z",
      "2026-12-05T19:00:00.000Z",
      "2026-12-05T20:00:00.000Z",
      "2026-12-05T21:00:00.000Z",
      "2026-12-05T22:00:00.000Z",
      "2026-12-05T23:00:00.000Z",
      "2026-12-06T00:00:00.000Z",
      "2026-12-06T01:00:00.000Z",
      "2026-12-06T02:00:00.000Z",
      "2026-12-06T03:00:00.000Z",
      "2026-12-06T04:00:00.000Z",
      "2026-12-06T05:00:00.000Z",
      "2026-12-06T06:00:00.000Z",
      "2026-12-06T07:00:00.000Z",
      "2026-12-06T08:00:00.000Z",
      "2026-12-06T09:00:00.000Z",
      "2026-12-06T10:00:00.000Z",
      "2026-12-06T11:00:00.000Z",
      "2026-12-06T12:00:00.000Z",
      "2026-12-06T13:00:00.000Z",
      "2026-12-06T14:00:00.000Z",
      "2026-12-06T15:00:00.000Z",
      "2026-12-06T16:00:00.000Z",
      "2026-12-06T17:00:00.000Z",
      "2026-12-06T18:00:00.000Z",
      "2026-12-06T19:00:00.000Z",
      "2026-12-06T20:00:00.000Z",
      "2026-12-06T21:00:00.000Z",
      "2026-12-06T22:00:00.000Z",
      "2026-12-06T23:00:00.000Z",
      "2026-12-07T00:00:00.000Z",
      "2026-12-07T01:00:00.000Z",
      "2026-12-07T02:00:00.000Z",
      "2026-12-07T03:00:00.000Z",
      "2026-12-07T04:00:00.000Z",
      "2026-12-07T05:00:00.000Z",
      "2026-12-07T06:00:00.000Z",
      "2026-12-07T07:00:00.000Z",
      "2026-12-07T08:00:00.000Z",
      "2026-12-07T09:00:00.000Z",
      "2026-12-07T10:00:00.000Z",
      "2026-12-07T11:00:00.000Z",
      "2026-12-07T12:00:00.000Z",
      "2026-12-07T13:00:00.000Z",
      "2026-12-07T14:00:00.000Z",
      "2026-12-07T15:00:00.000Z",
      "2026-12-07T16:00:00.000Z",
      "2026-12-07T17:00:00.000Z",
      "2026-12-07T18:00:00.000Z",
      "2026-12-07T19:00:00.000Z",
      "2026-12-07T20:00:00.000Z",
      "2026-12-07T21:00:00.000Z",
      "2026-12-07T22:00:00.000Z",
      "2026-12-07T23:00:00.000Z",
      "2026-12-08T00:00:00.000Z",
      "2026-12-08T01:00:00.000Z",
      "2026-12-08T02:00:00.000Z",
      "2026-12-08T03:00:00.000Z",
      "2026-12-08T04:00:00.000Z",
      "2026-12-08T05:00:00.000Z",
      "2026-12-08T06:00:00.000Z",
      "2026-12-08T07:00:00.000Z",
      "2026-12-08T08:00:00.000Z",
      "2026-12-08T09:00:00.000Z",
      "2026-12-08T10:00:00.000Z",
      "2026-12-08T11:00:00.000Z",
      "2026-12-08T12:00:00.000Z",
      "2026-12-08T13:00:00.000Z",
      "2026-12-08T14:00:00.000Z",
      "2026-12-08T15:00:00.000Z",
      "2026-12-08T16:00:00.000Z",
      "2026-12-08T17:00:00.000Z",
      "2026-12-08T18:00:00.000Z",
      "2026-12-08T19:00:00.000Z",
      "2026-12-08T20:00:00.000Z",
      "2026-12-08T21:00:00.000Z",
      "2026-12-08T22:00:00.000Z",
      "2026-12-08T23:00:00.000Z",
      "2026-12-09T00:00:00.000Z",
      "2026-12-09T01:00:00.000Z",
      "2026-12-09T02:00:00.000Z",
      "2026-12-09T03:00:00.000Z",
      "2026-12-09T04:00:00.000Z",
      "2026-12-09T05:00:00.000Z",
      "2026-12-09T06:00:00.000Z",
      "2026-12-09T07:00:00.000Z",
      "2026-12-09T08:00:00.000Z",
      "2026-12-09T09:00:00.000Z",
      "2026-12-09T10:00:00.000Z",
      "2026-12-09T11:00:00.000Z",
      "2026-12-09T12:00:00.000Z",
      "2026-12-09T13:00:00.000Z",
      "2026-12-09T14:00:00.000Z",
      "2026-12-09T15:00:00.000Z",
      "2026-12-09T16:00:00.000Z",
      "2026-12-09T17:00:00.000Z",
      "2026-12-09T18:00:00.000Z",
      "2026-12-09T19:00:00.000Z",
      "2026-12-09T20:00:00.000Z",
      "2026-12-09T21:00:00.000Z",
      "2026-12-09T22:00:00.000Z",
      "2026-12-09T23:00:00.000Z",
      "2026-12-10T00:00:00.000Z",
      "2026-12-10T01:00:00.000Z",
      "2026-12-10T02:00:00.000Z",
      "2026-12-10T03:00:00.000Z",
      "2026-12-10T04:00:00.000Z",
      "2026-12-10T05:00:00.000Z",
      "2026-12-10T06:00:00.000Z",
      "2026-12-10T07:00:00.000Z",
      "2026-12-10T08:00:00.000Z",
      "2026-12-10T09:00:00.000Z",
      "2026-12-10T10:00:00.000Z",
      "2026-12-10T11:00:00.000Z",
      "2026-12-10T12:00:00.000Z",
      "2026-12-10T13:00:00.000Z",
      "2026-12-10T14:00:00.000Z",
      "2026-12-10T15:00:00.000Z",
      "2026-12-10T16:00:00.000Z",
      "2026-12-10T17:00:00.000Z",
      "2026-12-10T18:00:00.000Z",
      "2026-12-10T19:00:00.000Z",
      "2026-12-10T20:00:00.000Z",
      "2026-12-10T21:00:00.000Z",
      "2026-12-10T22:00:00.000Z",
      "2026-12-10T23:00:00.000Z",
      "2026-12-11T00:00:00.000Z",
      "2026-12-11T01:00:00.000Z",
      "2026-12-11T02:00:00.000Z",
      "2026-12-11T03:00:00.000Z",
      "2026-12-11T04:00:00.000Z",
      "2026-12-11T05:00:00.000Z",
      "2026-12-11T06:00:00.000Z",
      "2026-12-11T07:00:00.000Z",
      "2026-12-11T08:00:00.000Z",
      "2026-12-11T09:00:00.000Z",
      "2026-12-11T10:00:00.000Z",
      "2026-12-11T11:00:00.000Z",
      "2026-12-11T12:00:00.000Z",
      "2026-12-11T13:00:00.000Z",
      "2026-12-11T14:00:00.000Z",
      "2026-12-11T15:00:00.000Z",
      "2026-12-11T16:00:00.000Z",
      "2026-12-11T17:00:00.000Z",
      "2026-12-11T18:00:00.000Z",
      "2026-12-11T19:00:00.000Z",
      "2026-12-11T20:00:00.000Z",
      "2026-12-11T21:00:00.000Z",
      "2026-12-11T22:00:00.000Z",
      "2026-12-11T23:00:00.000Z",
      "2026-12-12T00:00:00.000Z",
      "2026-12-12T01:00:00.000Z",
      "2026-12-12T02:00:00.000Z",
      "2026-12-12T03:00:00.000Z",
      "2026-12-12T04:00:00.000Z",
      "2026-12-12T05:00:00.000Z",
      "2026-12-12T06:00:00.000Z",
      "2026-12-12T07:00:00.000Z",
      "2026-12-12T08:00:00.000Z",
      "2026-12-12T09:00:00.000Z",
      "2026-12-12T10:00:00.000Z",
      "2026-12-12T11:00:00.000Z",
      "2026-12-12T12:00:00.000Z",
      "2026-12-12T13:00:00.000Z",
      "2026-12-12T14:00:00.000Z",
      "2026-12-12T15:00:00.000Z",
      "2026-12-12T16:00:00.000Z",
      "2026-12-12T17:00:00.000Z",
      "2026-12-12T18:00:00.000Z",
      "2026-12-12T19:00:00.000Z",
      "2026-12-12T20:00:00.000Z",
      "2026-12-12T21:00:00.000Z",
      "2026-12-12T22:00:00.000Z",
      "2026-12-12T23:00:00.000Z",
      "2026-12-13T00:00:00.000Z",
      "2026-12-13T01:00:00.000Z",
      "2026-12-13T02:00:00.000Z",
      "2026-12-13T03:00:00.000Z",
      "2026-12-13T04:00:00.000Z"
    ]
  }
}
```

</details>

<details>
<summary>model-information.json · OP06</summary>

```json
{
  "isDemo": true,
  "provisional": true,
  "operation": "OP06",
  "note": "Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.",
  "payload": {
    "isDemo": true,
    "modelVersion": null,
    "metrics": null,
    "officialNotices": "not_consulted",
    "explanation": "Grillas relacionadas de un campo matemático sintético. No son salidas del modelo real ni una demostración de precisión."
  }
}
```

</details>

<details>
<summary>service-error.json · OP03</summary>

```json
{
  "isDemo": true,
  "provisional": true,
  "operation": "OP03",
  "note": "Ejemplo del prototipo, no contrato API definitivo. Sin endpoints acordados.",
  "payload": {
    "request": {
      "alternatives": [
        {
          "id": "alternative-1",
          "itineraryId": "demo-ridge",
          "date": "2026-12-07",
          "time": "05:00",
          "resources": "unknown",
          "access": "unknown"
        },
        {
          "id": "alternative-2",
          "itineraryId": "demo-ridge",
          "date": "2026-12-07",
          "time": "09:00",
          "resources": "confirmed",
          "access": "confirmed"
        }
      ],
      "preferences": {
        "minTemperatureC": 5,
        "maxWindKmh": null
      },
      "restrictions": {
        "maxDurationMinutes": null,
        "allowedHours": null
      },
      "operatorNotes": "Confirmar recursos y acceso antes de organizar una salida real."
    },
    "error": {
      "category": "unavailable",
      "code": "DEMO_RECOVERABLE",
      "message": "El servicio de demostración tuvo una interrupción temporal. Tus entradas se conservan; vuelve a intentarlo.",
      "retryable": true
    },
    "recovery": "Reintentar exactamente la misma solicitud en esta sesión."
  }
}
```

</details>
