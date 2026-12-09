# models/

Pesos del modelo final de Kaggle: los mismos que generaron la submission elegida (score público **0,50766**) y los que carga el producto.

**Modelo.** Ensamble `argon-ensamble-fisico-v2-ancho` de 7 miembros, cada uno con 4 semillas (28 redes, 137 millones de parámetros, 530 MB):

| Miembros | Arquitectura | Forma de datos (vida media · línea base) |
|---|---|---|
| 1 a 4 | CNN con capa física (ancho 192) | 30 días · todo el periodo; 60 días · todo; sin peso · últimos 30 días; sin peso · todo |
| 5 a 7 | U-Net con capa física (ancho 96) | 30 días · últimos 30 días; 60 días · últimos 30 días; sin peso · todo |

Los siete pesan lo mismo en las cuatro variables (`pesos_miembros` en `config.json`). A la predicción se le resta una corrección de sesgo (`sesgo.npy`): 0,25 veces el error medio por celda y hora UTC que tuvo el mismo ensamble, entrenado hasta el 14 de junio, del 16 al 30 de junio. Antes de ensanchar las redes (CNN 128, U-Net 64), el mismo ensamble con la corrección sacaba 0,50501 y sin ella 0,50250.

**Archivos**

| Archivo | Contenido |
|---|---|
| `config.json` | miembros, pesos por miembro y variable (RH, T, U, V), origen de cada miembro y corrección de sesgo |
| `sesgo.npy` | corrección de sesgo (24 horas UTC × 70 × 35 × 4), ya multiplicada por 0,25; las horas que no son múltiplo de 3 están interpoladas |
| `miembro_k_*/` | `modelo_semilla*.pt` (solo pesos), `preprocesamiento.pt` (normalización, climatología, gradiente térmico inicial) y `config.json` (hiperparámetros) |
| `sysforce_modelo.py` | arquitecturas y `Predictor`, el mismo código que generó la submission |
| `argon_model.py` | adaptador para el backend (`cargar` y `predecir`, motor externo del producto) |
| `VERSION` | nombre de la versión |

**Uso**

```python
import numpy as np, sys
sys.path.insert(0, "models")
import sysforce_modelo as sm
static = dict(np.load("data/static.npz"))
P = sm.Predictor("models", static)
Y = P.predict(X, times)   # X: GFS horario consecutivo (N,17,13,4); times 'YYYYMMDDHH' UTC -> (N,70,35,4), fila 0 = sur
```

Las U-Net usan las horas t-2 a t+2 del GFS: `predict` necesita la serie horaria completa. Si falta una hora vecina se repite la hora t. `static.npz` es data de la competencia y no se sube al repositorio: se copia desde Kaggle a `data/`.

**Paridad con Kaggle:** `cd app/backend && ARGON_ENGINE=torch python scripts/verificar_paridad.py --submission ruta/a/submission.csv` debe terminar en `PARIDAD OK`.
