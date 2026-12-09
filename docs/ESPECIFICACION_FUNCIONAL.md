# ARGON — Especificación funcional y diseño del producto

**Proyecto:** SYSFORCE ARGON | Hackathon IA PUCP 2026  
**Versión:** 1.0  
**Estado:** propuesta de trabajo para revisión del equipo.  
**Entrega oficial:** 8 de diciembre de 2026, 23:59 (Lima).

## 0. Propósito y decisiones de alcance

Este documento reúne E01 especificación funcional, E02 flujo de navegación, E03 wireframes y E04 matriz pantalla–funcionalidad–datos. Su finalidad es desbloquear el desarrollo paralelo del frontend y backend.

- Usuario principal: responsable de operaciones de una agencia turística. Usuarios secundarios: guías y visitantes.
- Producto central: planificación y evaluación meteorológica de operaciones turísticas, no un gestor integral de reservas.
- T01 exploración, T03 evaluación espacio-temporal, T02 comparación y T04 planificación comparten un catálogo y un motor. T05 ordenamiento/optimización se incorpora progresivamente.
- El mismo modelo de Kaggle, alimentado con el GFS actual de Open-Meteo, debe ser el núcleo de la entrega. Mocks solo para desarrollo, identificados como tales.
- No se certifica seguridad de rutas, no se infieren cierres o disponibilidad y no se prometen ahorros o precisión superiores sin evidencia.
- La investigación documental respalda la relevancia del sector y la existencia de reprogramaciones, no demuestra frecuencia de cambios, uso de herramientas concretas ni disposición a pagar.

# E01 — Especificación funcional

## 1. Identidad y propuesta de valor

**Nombre provisional:** ARGON — Inteligencia meteorológica para operaciones turísticas.

**Sistema de interés:** sistema de apoyo a la planificación y adaptación meteorológica de operaciones turísticas en la Cordillera Blanca, dentro del dominio del modelo.

**Problema operativo (hipótesis sustentada parcialmente):** un operador debe revisar las condiciones meteorológicas que encontrará un grupo a lo largo de un itinerario, teniendo en cuenta ubicación, tiempo y restricciones logísticas; los pronósticos generales no siempre ofrecen suficiente detalle local.

**Propuesta de valor:** evaluar y comparar itinerarios con predicciones localizadas de IA por etapa y hora, incorporando preferencias y restricciones declaradas para que el operador pueda mantener, preparar, ajustar o descartar alternativas de planificación.

**Resultado para el visitante:** explorar destinos y consultar condiciones de una salida; experiencia secundaria sobre el mismo motor, sin crear un segundo sistema ni exigir una cuenta de usuario.

## 2. Requerimientos funcionales

| ID | Requerimiento | Prioridad |
|---|---|---|
| RF01 | Consultar catálogo de destinos e itinerarios | P0 |
| RF02 | Consultar condiciones por lugar y hora dentro de cobertura | P0 |
| RF03 | Configurar ruta, fecha y horario de salida | P0 |
| RF04 | Configurar preferencias y restricciones operativas básicas | P0 |
| RF05 | Evaluar cada etapa del recorrido por posición y hora | P0 |
| RF06 | Comparar dos o más alternativas de horario, fecha o itinerario | P0 |
| RF07 | Identificar etapas fuera de preferencias | P0 |
| RF08 | Mostrar origen, vigencia y cobertura de predicciones | P0 |
| RF09 | Comparar GFS original y modelo a 3 km | P0 |
| RF10 | Informar errores y datos no disponibles | P0 |
| RF11 | Visualizar mapas meteorológicos interactivos | P1 |
| RF12 | Ordenar alternativas con criterios explícitos | P1 |
| RF13 | Generar ficha informativa para guías y visitantes | P1 |
| RF14 | Consultar información turística complementaria | P1 |
| RF15 | Incorporar enlaces y avisos oficiales verificados | P1 |
| RF16 | Optimizar múltiples grupos, vehículos y guías | P2 |
| RF17 | Importar rutas personalizadas y gestionar reservas | P2 |
| RF18 | Incorporar asistentes conversacionales y alertas automáticas | P2 |

P0 = primera versión funcional propuesta; P1 = mejora; P2 = fuera de compromiso de entrega inicial (solo si alcanza tiempo se hace). 

## 3. Casos de uso principales

| ID | Actor | Entrada / acción | Resultado esperado |
|---|---|---|---|
| CU01 | Operador / visitante | Explorar catálogo y seleccionar itinerario | Detalle de ruta, etapas, duración y cobertura conocida |
| CU02 | Operador | Elegir itinerario, fecha y una o más horas | Configuración de alternativas válidas o explicación de campos inválidos |
| CU03 | Operador | Declarar preferencias y restricciones | Criterios visibles y editables, sin tratarlos como límites oficiales |
| CU04 | Operador | Solicitar evaluación | Condiciones previstas por etapa, hora y ubicación, con trazabilidad |
| CU05 | Operador | Comparar alternativas | Diferencias de temperatura, humedad y viento; cumplimiento y datos faltantes |
| CU06 | Operador | Seleccionar una alternativa para revisar | Detalle meteorológico y restricciones declaradas; no confirmación de reservas |
| CU07 | Operador / guía / visitante | Consultar o preparar ficha de salida (P1) | Resumen compartible con fuentes, vigencia y limitaciones |
| CU08 | Operador / jurado | Consultar laboratorio técnico | Comparación GFS/modelo de una misma hora y variable, con escalas comparables |

### Flujo principal CU02–CU06

1. Seleccionar una o varias alternativas: itinerario, fecha y hora local de salida.
2. Indicar preferencias opcionales (p. ej. temperatura mínima deseada, viento máximo deseado) y restricciones conocidas (horarios habilitados, duración máxima, disponibilidad declarada).
3. Validar entradas, horizonte y dominio del modelo.
4. Solicitar predicciones para horas necesarias; reutilizar cálculos/caché del backend cuando corresponda.
5. Asociar cada etapa y su hora prevista a una celda de salida según coordenadas oficiales.
6. Mostrar condiciones, estado de datos, preferencias y restricciones por separado.
7. Comparar alternativas y abrir detalle; permitir modificar configuración y reevaluar.
8. El operador toma la decisión fuera del sistema; opcionalmente comparte una ficha informativa.

Excepciones: fuera de cobertura, horario fuera de horizonte, ausencia de coordenadas o tiempos, fallo del motor, dato faltante, fuente desactualizada. En estos casos mostrar motivo y permitir corregir o reintentar; no fabricar valores ni presentar una comparación incompleta como conclusión definitiva.

## 4. Reglas de negocio y evaluación

| ID | Regla |
|---|---|
| RN01 | El catálogo inicial contiene al menos dos itinerarios representativos si se logra verificar su cobertura, coordenadas y tiempos. No publicar rutas concretas como validadas hasta revisar `static.npz` y fuentes de itinerario. |
| RN02 | Hora de etapa = hora de salida + desplazamiento acumulado estimado. No confundir hora de salida con hora válida en todos los puntos. |
| RN03 | Consultar la hora meteorológica correspondiente mediante una política explícita de redondeo/muestreo que acuerde el equipo. No interpolar temporalmente sin documentarlo. |
| RN04 | Georreferenciar con latitudes/longitudes oficiales; confirmar orientación, orden de ejes y método de asignación de celda. No extrapolar fuera del dominio. |
| RN05 | Convertir Kelvin a Celsius: T°C = TK − 273.15; velocidad del viento = sqrt(U² + V²), km/h = m/s × 3.6. Acordar dónde se convierten para evitar duplicación. |
| RN06 | Los pronósticos de origen usan UTC; interfaz en America/Lima (UTC−5). Mostrar hora de emisión/generación y hora válida por separado. |
| RN07 | Los límites configurados son preferencias del usuario, no estándares de seguridad. Si no hay criterio seleccionado, no emitir cumplimiento. |
| RN08 | La factibilidad operativa se basa en restricciones declaradas o fuentes verificadas; lo desconocido debe aparecer como desconocido, no como disponible. |
| RN09 | Comparar alternativas con temperatura mínima prevista, viento máximo entre muestras horarias y humedad. No presentar viento máximo muestreado como ráfaga. |
| RN10 | Mostrar número de etapas evaluadas y faltantes; si difieren los recorridos, no ordenar por conteo bruto. Un porcentaje de etapas evaluadas que cumplen preferencias no equivale a probabilidad de seguridad ni a duración. |
| RN11 | P1: ordenar únicamente alternativas compatibles con restricciones conocidas y con datos suficientes, según criterio visible (p. ej. proporción de etapas que cumplen preferencias). Empates explícitos, sin ganador artificial; no priorizar una alternativa con restricciones desconocidas como si estuviera confirmada. |
| RN12 | Predicciones de caché deben indicar su origen, fecha y estado de actualización. Si no hay datos adecuados, mostrar indisponibilidad. Mocks de desarrollo llevan marca visible y no son resultado final. |
| RN13 | Diferenciar pronóstico meteorológico, restricciones operativas y avisos/autorizaciones oficiales. No inferir precipitación, tormentas, avalanchas o cierres a partir de RH/T/U/V. |
| RN14 | Comparación técnica GFS–modelo: misma variable, hora válida, unidades y escala de color; mostrar su cobertura y resolución. Mayor resolución no implica automáticamente mayor precisión. |
| RN15 | P0 usa catálogo estático (JSON u otro formato acordado) y configuración temporal de sesión; no requiere autenticación, pagos, persistencia ni gestión de reservas. |

## 5. Requerimientos no funcionales y criterios de aceptación

| ID | Criterio verificable |
|---|---|
| RNF01 | El flujo central es usable en escritorio y conserva funciones esenciales en móvil. Controles con etiquetas, contraste legible y estados comprensibles. |
| RNF02 | La interfaz separa presentación, lógica de visualización y servicio de datos; cambiar de mock a backend real no requiere reescribir pantallas. |
| RNF03 | La aplicación no expone claves o secretos; el repo público conserva las exigencias oficiales. |
| RNF04 | Las solicitudes muestran estado de carga, error y reintento; una respuesta tardía no sustituye resultados de una configuración distinta. |
| RNF05 | El producto puede ejecutarse siguiendo el README desde un entorno limpio; prueba por una persona ajena al equipo antes de la entrega. |
| RNF06 | No se afirma una latencia, precisión o disponibilidad que no se haya medido. |

**Prueba P0 de extremo a extremo (aceptación del producto):** una persona selecciona un itinerario verificado y dos horarios válidos, solicita la evaluación con datos GFS actuales y pesos del modelo de Kaggle, recibe valores por etapas con hora/localización y vigencia, compara alternativas y visualiza la comparación GFS/modelo. El equipo prueba adicionalmente entradas inválidas, fuera de cobertura, fallos y respuestas incompletas. El evaluador puede repetir la ejecución desde el README. Los mocks no aprueban esta prueba final.

# E02 — Flujo de navegación

## 6. Arquitectura de información

- S01 Centro de operaciones: entrada principal del operador, navegación e inicio de evaluación.
- S02 Explorador de destinos: catálogo P0; mapa avanzado e información turística P1.
- S03 Configuración: itinerarios, fecha/hora, restricciones y preferencias P0.
- S04 Evaluación y comparador: núcleo P0; ordenamiento P1.
- S05 Ficha para guías/visitantes: P1; el detalle básico puede mostrarse en S02/S04 sin pantalla separada.
- S06 Laboratorio del modelo: comparación GFS/modelo P0; métricas detalladas cuando Brian las facilite.

No se exige desarrollar seis rutas web independientes: S01 puede ser una entrada compacta y S05 una sección o vista imprimible. Priorizar S02 → S03 → S04 y S06.

```mermaid
flowchart TD
    A[S01 Centro de operaciones] --> B[S02 Explorar destinos]
    A --> C[S03 Configurar operación]
    A --> H[S06 Laboratorio del modelo]
    B --> C
    B -. Vista secundaria P1 .-> G[S05 Ficha informativa]
    C --> D{Entradas válidas y dentro de dominio}
    D -- No --> C
    D -- Sí --> E[Solicitar evaluación]
    E --> F{Datos disponibles}
    F -- No --> I[Mostrar causa y reintento]
    I --> C
    F -- Sí --> J[S04 Evaluar y comparar]
    J --> K[Revisar detalle por etapa]
    K --> C
    J --> C
    J -. P1 .-> G
    J --> H
    G --> B
    H --> A
```

### Recorridos por usuario

- Operador: S01 → S02/S03 → S04 → ajuste de S03 o detalle → ficha P1.
- Visitante: S02 → detalle del destino/itinerario → ficha P1. No se le exige gestionar recursos empresariales.
- Guía: consulta del itinerario evaluado en S04 o ficha P1.
- Jurado: recorrido del operador → S06, con evidencia del modelo real.

# E03 — Wireframes funcionales detallados

## 7. Layout compartido

Escritorio: navegación lateral o superior, título de sección, estado del pronóstico y área principal. Móvil: navegación compacta; tablas anchas pueden transformarse en tarjetas con las mismas unidades. Sin autenticación P0. Los ejemplos son esquemas de estructura, no diseños visuales aprobados ni predicciones reales.

### S01 — Centro de operaciones (entrada P0, resumen avanzado P1)

```text
+--------------------------------------------------------------------+
| ARGON    Explorar | Planificar | Laboratorio     Estado de datos   |
+--------------------------------------------------------------------+
| Planifica una salida con información meteorológica localizada       |
| [Evaluar una operación]          [Explorar itinerarios]             |
|                                                                    |
| Catálogo de referencia                  | Cómo funciona             |
| [Itinerario A] duración / cobertura     | GFS → IA → 3 km           |
| [Itinerario B] duración / cobertura     | [Ver modelo]              |
|                                                                    |
| Fuente y vigencia del último dato disponible / aún no consultado   |
+--------------------------------------------------------------------+
```

**Componentes:** introducción, llamadas a la acción, accesos al catálogo y al laboratorio. **Acciones:** navegar a S02/S03/S06. **Datos:** catálogo y estado del pronóstico si existe. No inventar operaciones activas, reservas o indicadores empresariales. **Estados:** catálogo cargando/vacío/error; no se ha consultado pronóstico.

### S02 — Explorador de destinos (catálogo P0, mapa P1)

```text
+--------------------------------------------------------------------+
| Explorar itinerarios       [Fecha/hora de consulta, si aplica]      |
| [Buscar] [Filtro por tipo, si hay datos]                             |
+--------------------------------+-----------------------------------+
| Itinerario A                   | Detalle / mapa P1                 |
| Duración estimada              | Ubicación y cobertura             |
| Cobertura: verificada/pend.    | Etapas y tiempos acumulados       |
| [Ver detalle] [Evaluar]        | Temp. / RH / viento (si consultado)|
|                                | [Evaluar esta ruta]               |
| Itinerario B                   | Fuente y vigencia                 |
| ...                            | Estado de acceso: desconocido     |
+--------------------------------+-----------------------------------+
```

**Componentes:** tarjetas/lista, detalle de etapas, información meteorológica bajo demanda, mapa P1. **Acciones:** seleccionar, consultar condición puntual, evaluar. **Datos:** ID, nombre, etapas con coordenadas y desplazamiento acumulado, duración, dominio, fuente de información y estado de acceso si verificado. **Estados:** fuera de cobertura, búsqueda sin resultados, datos de ruta incompletos, pronóstico no disponible.

### S03 — Configuración de la operación (P0)

```text
+--------------------------------------------------------------------+
| Configurar evaluación                                              |
| 1. Alternativas                                                    |
| Ruta [Itinerario A v] Fecha [aaaa-mm-dd] Salida [hh:mm]             |
| Ruta [Itinerario A v] Fecha [aaaa-mm-dd] Salida [hh:mm] [Quitar]    |
| [+ Agregar alternativa]                                            |
|                                                                    |
| 2. Preferencias (opcionales)                                       |
| Temp. mínima deseada [   ] °C   Viento máximo deseado [   ] km/h   |
|                                                                    |
| 3. Restricciones declaradas                                        |
| Duración máxima [   ] h  Disponibilidad por alternativa [v]        |
| Acceso/recursos: declarado o desconocido                            |
|                                                                    |
| Resumen de configuración / errores por campo                       |
| [Volver]                                      [Evaluar alternativas]|
+--------------------------------------------------------------------+
```

**Componentes:** selector de itinerario, fecha y hora, lista de alternativas, preferencias opcionales, restricciones básicas, validación. **Datos enviados:** IDs de ruta, salida con zona horaria, criterios y disponibilidad declarada. **Reglas:** mínimo dos alternativas para comparar, permitir una para evaluar si el flujo lo soporta; no usar umbrales predeterminados como estándar de seguridad. **Estados:** fecha inválida, horizonte insuficiente, duplicados, falta de datos de ruta, carga y fallo.

### S04 — Evaluación y comparador (P0, ordenamiento y mapa P1)

```text
+--------------------------------------------------------------------+
| Comparación de alternativas       [Editar configuración] [Modelo]  |
| Pronóstico emitido ... | válido ... | modelo ... | estado ...       |
+--------------------------------+-----------------------------------+
| Alternativa A: ruta / hora     | Alternativa B: ruta / hora        |
| Temp. mín. / viento máx. / RH  | Temp. mín. / viento máx. / RH     |
| Etapas evaluadas / faltantes   | Etapas evaluadas / faltantes      |
| Preferencias: cumplimiento     | Preferencias: cumplimiento       |
| Restricciones: estado separado | Restricciones: estado separado   |
+--------------------------------+-----------------------------------+
| [Ver A] [Ver B]   [Mapa P1]    [Ordenar P1]                         |
| ETAPA | HORA LIMA | TEMP. °C | RH % | VIENTO km/h | ESTADO        |
| ...                                                                |
| Gráfico de evolución por etapa/hora (opcional)                      |
| Límites de interpretación / [Ficha P1]                             |
+--------------------------------------------------------------------+
```

**Componentes:** resumen por alternativa, comparación, tabla de etapas, preferencias y restricciones diferenciadas, trazabilidad. **Acciones:** revisar detalle, editar, reevaluar, abrir laboratorio, compartir ficha P1. **Datos:** resultados por alternativa y etapa, unidades, hora válida, ubicación/celda, estado de datos y metadatos. **Estados:** carga, resultados parciales, sin coincidencias, fallo, datos vencidos; no emitir orden definitivo cuando falte información relevante.

### S05 — Ficha para visitantes y guías (P1)

```text
+--------------------------------------------------------------------+
| ARGON | Ficha de salida                                            |
| Nombre del itinerario | Fecha y hora previstas                     |
| Resumen meteorológico: temperatura, humedad, viento                |
| Etapas destacadas y horas                                          |
| Preparación sugerida / indicaciones del operador                   |
| Avisos oficiales: enlace verificado o no consultado                |
| Fuente, vigencia y limitaciones                                    |
| [Copiar resumen] [Imprimir] [Volver]                               |
+--------------------------------------------------------------------+
```

**Componentes:** resumen, etapas, indicaciones, enlaces. **Datos:** derivados de evaluación y notas del operador, no nueva inferencia si la evaluación está disponible. **Acciones:** copiar/imprimir; no necesita usuario ni envío automático. **Estados:** no hay evaluación, datos antiguos, avisos no verificados. No prometer acceso o seguridad.

### S06 — Laboratorio del modelo (P0)

```text
+--------------------------------------------------------------------+
| Laboratorio de IA                                                  |
| Variable [T / RH / U / V / magnitud]   Hora válida [selector]       |
| Emisión del GFS | modelo/versión | procedencia                      |
+--------------------------------+-----------------------------------+
| GFS original ~27 km            | Modelo ARGON ~3 km                |
| Grilla 17 × 13                 | Grilla 70 × 35                    |
| [Raster / matriz georrefer.]    | [Raster / matriz georrefer.]      |
+--------------------------------+-----------------------------------+
| Leyenda común / dominio de cada grilla / unidades                  |
| Métricas reales si están disponibles; si no, no reportarlas        |
| Explicación breve del downscaling y sus límites                    |
+--------------------------------------------------------------------+
```

**Componentes:** selector de variable/hora, dos grillas, leyenda compartida, trazabilidad y explicación. **Acciones:** cambiar variable/hora, comparar. **Datos:** grillas cruda y predicha, coordenadas, unidad, orden de ejes, hora y modelo; métricas reales P1. **Estados:** carga, no disponible una de las grillas, datos de versiones incompatibles, cobertura distinta, fallo. Si no hay mapa interactivo P0, renderizar grillas con orientación y leyenda correctas.

# E04 — Matriz pantalla–funcionalidad–datos

## 8. Necesidades de información por pantalla

| Pantalla | Funcionalidad (RF) | Datos de entrada | Datos requeridos / salida | Origen y coordinación | Prioridad |
|---|---|---|---|---|---|
| S01 | Iniciar evaluación / catálogo (RF01,08) | Ninguno o sesión | Lista resumida, estado de última consulta | Catálogo común; metadatos backend si disponibles | P0 |
| S02 | Explorar itinerarios (RF01) | Filtros, ID | Nombre, etapas, coordenadas, tiempo acumulado, duración, cobertura | Catálogo acordado; Brian verifica dominio; producto verifica itinerario | P0 |
| S02 | Consultar meteorología (RF02,08) | Lugar/celda, hora válida | T, RH, U/V o magnitud, unidad, emisión, hora válida, estado | Evelyn + motor de Brian | P0 |
| S02 | Mapa y contexto (RF11,14,15) | Variable, hora, destino | Grilla georreferenciada, descripción, enlaces oficiales | Backend y fuentes verificadas | P1 |
| S03 | Configurar (RF03,04) | Rutas, fecha/hora, preferencias y restricciones | Validación de configuración, horizonte, catálogo y dominio | Frontend + backend valida entradas definitivas | P0 |
| S04 | Evaluar por etapa (RF05,07,08,10) | Alternativas, etapas/IDs, salidas, criterios | Condiciones por etapa, hora, celda, estado, origen y versión | Backend coordina inferencia y muestreo con Brian | P0 |
| S04 | Comparar (RF06) | Resultados evaluados | Indicadores y diferencias, cobertura de muestras, restricciones | Backend o servicio compartido según acuerdo; UI consume/presenta | P0 |
| S04 | Ordenar/mapa (RF11,12) | Criterio explícito | Orden, empates, capas, detalle | Lógica acordada; UI visualiza | P1 |
| S05 | Ficha (RF13–15) | Alternativa evaluada | Resumen, etapas, notas, enlaces, trazabilidad | Frontend reutiliza resultados; avisos externos opcionales | P1 |
| S06 | Comparar grillas (RF09,08,10) | Hora, variable | GFS 17×13, modelo 70×35, coordenadas, unidad, metadatos | Evelyn + Brian | P0 |
| S06 | Métricas | Modelo/versión | Score y métricas con origen y conjunto de evaluación | Brian | P1 |

## 9. Requerimientos de integración

La integración entre el frontend, el backend y el modelo de inteligencia artificial deberá garantizar la disponibilidad, consistencia y trazabilidad de la información necesaria para el funcionamiento del producto.

La siguiente tabla establece los objetos de información requeridos y sus principales elementos. Su estructura definitiva, formato de intercambio y procesamiento serán acordados entre los responsables de cada componente.

| Objeto de información | Información requerida |
|---|---|
| Itinerario | Identificador, nombre, duración estimada, fuente de información, etapas ordenadas y estado de cobertura geográfica. |
| Etapa | Identificador, nombre, coordenadas geográficas, tiempo acumulado desde la salida y elevación, cuando esté disponible. |
| Alternativa | Identificador, itinerario asociado, fecha y hora de salida, y restricciones operativas declaradas. |
| Preferencias meteorológicas | Temperatura mínima deseada y velocidad máxima del viento deseada, configurables de manera opcional. |
| Restricciones operativas | Duración máxima, disponibilidad de recursos, horarios habilitados y condiciones de acceso conocidas. |
| Condición meteorológica prevista | Etapa asociada, hora estimada de paso, hora válida del pronóstico, ubicación, temperatura, humedad relativa, componentes o magnitud del viento y estado de los datos. |
| Evaluación | Alternativa evaluada, condiciones meteorológicas por etapa, indicadores consolidados, disponibilidad de muestras, cumplimiento de preferencias y estado de las restricciones operativas. |
| Metadatos del pronóstico | Fuente de información, fecha de generación, hora válida, versión del modelo, resolución espacial, horizonte temporal, unidades y estado de actualización. |
| Grilla meteorológica | Tipo de grilla, dimensiones, coordenadas geográficas, orientación de los ejes, variable meteorológica, valores, unidades y hora válida. |
| Estado de error | Categoría del error, descripción, elementos afectados y posibilidad de reintentar la operación. |

Estos objetos representan las necesidades de información del producto y no constituyen una definición definitiva de estructuras JSON, esquemas de base de datos o contratos API.

### 9.1. Servicios requeridos por el frontend

A partir de las funcionalidades y pantallas definidas, se identifican las operaciones necesarias para establecer la comunicación entre los componentes del sistema.

| ID | Servicio requerido | Descripción | Pantallas asociadas | Prioridad |
|---|---|---|---|---|
| OP01 | Consulta de itinerarios | Obtener el catálogo de itinerarios, sus características, etapas, coordenadas y duración estimada. | S01, S02, S03 | P0 |
| OP02 | Consulta meteorológica localizada | Obtener las condiciones meteorológicas previstas para una ubicación y hora determinadas dentro de la cobertura del modelo. | S02 | P0 |
| OP03 | Evaluación de alternativas | Evaluar uno o varios itinerarios considerando sus horarios de salida, condiciones meteorológicas por etapa, preferencias y restricciones operativas. | S04 | P0 |
| OP04 | Consulta de grillas meteorológicas | Obtener las grillas del pronóstico GFS original y del modelo de IA para una variable y hora determinadas, permitiendo su comparación visual. | S06 | P0 |
| OP05 | Consulta de disponibilidad y vigencia | Obtener información sobre el horizonte temporal disponible, estado del servicio, cobertura y actualización de los pronósticos. | S03, S04, S06 | P0 |
| OP06 | Consulta de información complementaria | Obtener las métricas disponibles del modelo y, cuando corresponda, información complementaria proveniente de fuentes oficiales. | S05, S06 | P1 |

Las operaciones identificadas representan necesidades funcionales del frontend. No implican necesariamente la implementación de un endpoint independiente para cada operación.

La definición de los endpoints, métodos HTTP, parámetros, formatos de respuesta y mecanismos de tratamiento de errores será acordada entre los responsables del frontend y backend, considerando las características del motor de inteligencia artificial.

Se priorizará una integración sencilla, consistente y reutilizable, evitando duplicar responsabilidades o realizar cálculos innecesarios entre componentes.

### 9.2. Consideraciones técnicas de integración

La integración del producto deberá respetar las características técnicas establecidas por la organización de la hackathon y las condiciones de funcionamiento del modelo de inteligencia artificial.

| Aspecto | Especificación técnica | Consideración para el producto |
|---|---|---|
| Datos meteorológicos de entrada | Grilla GFS de 17 × 13 celdas. | Representar el pronóstico original y proporcionar los datos requeridos por el modelo. |
| Ventana temporal de entrada | Tres horas consecutivas: t−2, t−1 y t. | Garantizar la disponibilidad de las ventanas temporales necesarias para cada inferencia. |
| Datos meteorológicos de salida | Grilla de 70 × 35 celdas con resolución espacial aproximada de 3 km. | Consultar y visualizar condiciones meteorológicas localizadas dentro del dominio del modelo. |
| Temperatura | Temperatura del aire a 2 m, expresada originalmente en Kelvin. | Presentar los resultados en grados Celsius para facilitar su interpretación. |
| Humedad relativa | Humedad relativa a 2 m, expresada en porcentaje. | Presentar los valores porcentuales correspondientes a cada ubicación y hora. |
| Viento | Componentes U y V a 10 m, expresadas en m/s. | Obtener la magnitud y dirección del viento; presentar la velocidad en km/h en las interfaces orientadas al usuario. |
| Elevación | Información del relieve asociada a la grilla de salida. | Contextualizar geográficamente las predicciones y las características de los itinerarios. |
| Referencia temporal | Datos meteorológicos expresados en UTC. | Presentar fechas y horas en la zona horaria de Perú (America/Lima, UTC−5). |
| Horizonte del pronóstico | Hasta 16 días, según la capacidad del script oficial de obtención de datos. | Limitar las consultas al horizonte efectivamente disponible, considerando la duración completa del itinerario y las ventanas temporales requeridas por el modelo. |
| Cobertura geográfica | Dominio espacial definido por los datos oficiales de la competencia. | Verificar que los destinos y etapas de los itinerarios se encuentren dentro del área cubierta por el modelo. |
| Referencia geoespacial | Coordenadas y datos estáticos proporcionados por la organización, incluyendo static.npz. | Garantizar la correspondencia entre las ubicaciones de los itinerarios y las celdas meteorológicas. |

Para garantizar la compatibilidad entre los componentes, será necesario acordar los siguientes aspectos durante la integración:

- Formato, dimensiones y orden de los datos de entrada y salida del modelo.
- Orden de las variables meteorológicas y orientación de los ejes de las grillas.
- Método de asociación entre coordenadas geográficas y celdas meteorológicas.
- Tratamiento de las horas de consulta respecto a las horas válidas del pronóstico.
- Responsabilidad de las conversiones de unidades y del cálculo de indicadores derivados.
- Mecanismos de almacenamiento temporal, reutilización y actualización de predicciones.
- Tratamiento de datos faltantes, errores de inferencia y consultas fuera de cobertura.
- Identificación de la fuente, versión y vigencia de los resultados.

La revisión de estos aspectos permitirá establecer un contrato de integración consistente entre el modelo de inteligencia artificial, el backend y el frontend.

Durante el desarrollo inicial podrán utilizarse datos simulados para facilitar el trabajo paralelo, siempre que se encuentren claramente identificados. La versión final deberá operar con datos meteorológicos reales y utilizar el mismo modelo presentado en la competencia de Kaggle, conforme a las disposiciones oficiales de la hackathon.

## 10. Responsabilidades y entregas inmediatas

| Responsable | Próximo resultado |
|---|---|
| Luis | Compartir esta especificación, validar alcance, refinar wireframes y construir P0 con servicios intercambiables |
| Evelyn | Revisar necesidades de datos y proponer contrato API mínimo, ejemplos y mock integrable |
| Brian | Facilitar `static.npz` o acceso autorizado, muestra de datos/grillas, horizonte, disponibilidad del motor y métricas cuando existan |
| Yauris | Preparar casos de prueba de flujo, errores, unidades, cobertura, zona horaria y reproducibilidad |
| Equipo | Confirmar usuario objetivo, catálogo y alcance P0; acordar primera integración |