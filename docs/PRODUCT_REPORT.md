# Reporte del producto · SYSFORCE ARGON

**Equipo:** SYSFORCE ARGON (Luis Nuñez, Evelyn, Brian, Joel, Yauris)  
**Repositorio:** https://github.com/LuisRodrigo2024/SYSFORCE-ARGON  
**Dominio:** Cordillera Blanca, Áncash, Perú

---

## 1. ¿Qué modelo o arquitectura usaron?

Un ensamble de 7 redes convolucionales con capa física, de dos arquitecturas: 4 CNN (ancho 192) que procesan el GFS en su grilla y lo llevan a la de 3 km con una interpolación fija, y 3 U-Net (ancho 96) que trabajan directamente en la grilla de 3 km. La capa física arma una base antes de la red: la temperatura del GFS corregida por la diferencia de altura entre la celda de 27 km y la de 3 km, con un gradiente térmico aprendido para cada hora del día (inicia en el gradiente medido en el entrenamiento, ≈ −3,4 K/km), y la humedad relativa recalculada con Magnus a presión de vapor constante. La red predice la anomalía sobre esa base y la climatología de cada celda y hora.

**Entradas:** las 4 variables del GFS en las horas t−2 a t (CNN) o t−2 a t+2 (U-Net), la hora del día y canales fijos del relieve a 3 km calculados del DEM oficial (relieve local a 9 y 21 km, pendientes, rugosidad, curvatura y diferencia con la altura media de la celda del GFS). **Pérdida:** error cuadrático de cada variable dividido entre su denominador oficial. **Validación:** cortes temporales con un día de separación (abril/mayo para búsqueda de hiperparámetros con Optuna y segunda quincena de junio para selección final), con corrección de sesgo por celda y hora (`beta = 0.25`).

| Métrica / Especificación | Detalle |
|---|---|
| Arquitectura | Ensamble de 4 CNN (ancho 192) y 3 U-Net (ancho 96) con capa física, 4 semillas c/u (28 redes) + corrección de sesgo |
| Parámetros / peso en disco | 137 millones de parámetros · ~530 MB |
| Score público en Kaggle | **0,50766** (baseline starter: 0,46665; sin corrección de sesgo: 0,50250) |
| Validación local (16–30 jun) | **0,4941** (sin corrección de sesgo) |
| Tiempo de inferencia (24 h) | ≈ 15 s en CPU con 2 núcleos (carga de pesos: ≈ 1 s) |

## 2. ¿Para quién es y qué problema le resuelve?

Está dirigido a **responsables de operaciones de agencias y operadores de turismo de aventura** en la Cordillera Blanca (con guías y visitantes como beneficiarios secundarios mediante fichas de salida). Hoy, los operadores consultan pronósticos generales por ciudad o punto amplio sin distinguir el desnivel extremo entre etapas de un mismo itinerario (por ejemplo, Chinancocha a 3 820 m vs. Laguna 69 a 4 604 m) ni la hora exacta de paso por cada tramo. ARGON vincula condiciones localizadas por etapa y hora prevista de paso para comparar alternativas de salida antes de comprometer guías, transporte y logística.

## 3. ¿Cuál es la propuesta de valor del producto?

Convertir pronósticos meteorológicos en una **evaluación comparable por etapa, altitud y hora de paso** para una operación turística real, separando claramente variables del clima, preferencias del operador y restricciones operativas declaradas (duración, ventana horaria, recursos y acceso), sin reemplazar autorizaciones oficiales.

## 4. ¿Por qué tu producto es diferente a algo usual?

A diferencia de una aplicación meteorológica convencional que muestra el clima de un punto único o una hora aislada, ARGON:
1. Modela cada etapa según su **ubicación en grilla de 3 km** y su **hora estimada acumulada** (`salida + minutos de etapa`) bajo política de hora completa anterior sin extrapolación fuera de cobertura.
2. Permite **comparar múltiples alternativas** lado a lado con alertas orientativas (temperatura < 0 °C, viento fuerte/muy fuerte, sensación térmica NWS) y generar una **ficha de salida compartible/imprimible**.
3. Incluye un **Laboratorio de IA** para auditar visualmente la grilla gruesa GFS (17×13) frente a la salida de alta resolución ARGON (70×35) con trazabilidad de versión y huella SHA-256 de pesos.

## 5. ¿Cómo usa el producto la salida de tu modelo?

1. **Ingesta:** un pipeline programado consulta el pronóstico GFS (`gfs_forecast.py` vía Open-Meteo) para el horizonte configurado, arma ventanas temporales `[t−2, t−1, t]` y verifica marcas UTC.
2. **Inferencia:** el motor configurable (`torch` con el ensamble de `models/argon_model.py` o `mock` determinista para desarrollo/CI) genera las grillas `70×35×4` (`RH`, `T`, `U`, `V`) y las persiste de forma atómica en `.npz` indexados en PostgreSQL/SQLite.
3. **API y Web:** FastAPI expone operaciones tipadas (`OP01`–`OP06`) con autenticación JWT y roles; el frontend en React/TypeScript consulta el catálogo, evalúa alternativas, visualiza las matrices del laboratorio y genera la ficha para guías y visitantes.

## 6. Limitaciones y próximos pasos

- **Dependencia de `static.npz`:** por reglas de la competencia Kaggle, la geometría y el DEM oficiales no se redistribuyen en el repositorio público; sin ese archivo local, el backend opera con geometría sintética marcada explícitamente como `isDemo: true`.
- **Alcance operativo:** ARGON no predice precipitación, deslizamientos, avalanchas ni cierres oficiales de SERNANP; las declaraciones de acceso y recursos quedan bajo responsabilidad del operador.
- **Próximos pasos:** validar tiempos de paso y nuevas rutas en campo (Huayhuash y otros sectores), incorporar alertas oficiales verificadas y medir métricas operativas en piloto con agencias locales.
