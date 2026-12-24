# train/

Entrenamiento del modelo de downscaling (GFS 27 km → WRF 3 km para RH, T, U y V), solo con la data oficial de Kaggle (`data/`).

## Para reproducir la submission final

`entrenar_modelo_final.ipynb` calcula la corrección de sesgo de junio, vuelve a entrenar los 7 miembros del ensamble con los hiperparámetros de `receta_final.json` y escribe `submission.csv` (unos 60 min con una RTX 4090). Escribe los modelos en `models_reproducido/` para no reemplazar `models/`, que es la carpeta que generó el envío y la que usa el producto.

## Notebooks de investigación (en orden)

| Notebook | Qué hace | Resultado principal |
|---|---|---|
| `01_ingenieria_datos.ipynb` | Carga y verifica la data, construye variables derivadas (relieve, física, dinámica, climatología) | Tablas de entrada para el 02 |
| `02_ciencia_datos_parte1.ipynb` y `_parte2` | EDA, selección de variables (Boruta, permutación, SHAP, VIF), búsqueda Optuna de 11 modelos (Ridge, LightGBM, MLP, KAN, CNN), comparación en junio, placebos y explicabilidad (curvas y fórmulas KAN) | CNN con capa física: desarrollo 0,5091 y junio 0,4768, la mejor |
| `03_unet_viento.ipynb` | Búsqueda de U-Net con y sin capa física | U-Net con capa física: junio 0,4736 |
| `04_temporada_seca.ipynb` | Adaptación al test (julio, temporada seca): peso a lo reciente, línea base reciente, factor sobre la anomalía, nueva búsqueda y CNN con cabeza KAN | Ensamble CNN + U-Net con capa física: junio 0,4887, público 0,50087 |
| `05_ensamble_pesos.ipynb` | Selección voraz de miembros sobre las predicciones de abril, mayo y junio, validada fuera de muestra (ajuste en mayo, prueba en junio) | Ensamble de 7 miembros: junio 0,4905, público 0,50250 |
| `sesgo_junio.py` | Corrección de sesgo por celda y hora con el error de junio; se calcula con una semana y se prueba con la otra, en las dos direcciones | +0,0072 y +0,0098 en junio; público **0,50501** |
| `sesgo_junio_v2.py`, `sesgo_junio_v3.py`, `sesgo_tendencia.py` | Variantes probadas: suavizado espacial por variable, sesgo en dos niveles (zona y celda) y extrapolación de la tendencia del sesgo de abril a junio | No superaron con claridad a la corrección de `sesgo_junio.py` |
| `mas_semillas.py` | 4 semillas más por miembro (56 redes) | Generado, no enviado: lo superó `capacidad.py` |
| `capacidad.py` | Los mismos 7 miembros más anchos (CNN 128 → 192, U-Net 64 → 96): en las dos búsquedas el mejor ancho era el máximo probado | Junio 0,4905 → 0,4941 (mejoran 6 de 7 miembros); con la corrección de sesgo, público **0,50766** (modelo final) |

`sysforce_modelo.py` (arquitecturas y `Predictor`) y `busqueda_modelos.py` (búsqueda, evaluación y entrenamiento final) son los módulos que usan los notebooks; cada notebook también escribe su copia al ejecutarse.

**Validación.** Cortes temporales con un día de separación: abril y mayo para la búsqueda de hiperparámetros, y la segunda quincena de junio (16 al 30, el periodo más parecido a julio) para elegir. El test va del 2 de julio al 4 de agosto de 2024.

**Score público por envío:** CNN del starter 0,46665 · U-Net con capa física + CNN 0,49394 · ensamble de 2 (04) 0,50087 · ensamble de 7 (05) 0,50250 · ensamble de 7 con corrección de sesgo 0,50501 · ensamble de 7 más ancho con corrección de sesgo **0,50766** (final).

Los scripts `sesgo_*.py`, `mas_semillas.py` y `capacidad.py` se corren en la carpeta de trabajo del 04 y el 05 (usan sus predicciones guardadas en `temporada/trabajos/`).

**Próximo paso.** Ensanchar las redes todavía mejoró 6 de 7 miembros: con más tiempo, el siguiente paso es buscar anchos mayores que 192 (CNN) y 96 (U-Net).

**Nota sobre `02_ciencia_datos_parte2`.** El archivo se guardó mientras corría la sección 13 (modelo final de ese notebook): las dos últimas celdas aparecen sin salida. Ese modelo intermedio no es el de la submission final.
