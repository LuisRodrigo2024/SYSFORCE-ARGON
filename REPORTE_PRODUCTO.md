# Reporte del producto · [Nombre del equipo]

> **Plantilla.** Copia este archivo a la raíz del repositorio de tu equipo y responde cada sección. Sé breve y concreto: 1 a 2 párrafos por pregunta, con números donde puedas. El jurado lo lee durante la preselección.

**Integrantes:** [Nombre 1], [Nombre 2], [Nombre 3], [Nombre 4]
**Producto:** [link al aplicativo o "se ejecuta en local, ver README"]
**Video pitch:** [link]

---

## 1. ¿Qué modelo o arquitectura usaron?

Un ensamble de 7 redes convolucionales con capa física, de dos arquitecturas: 4 CNN (ancho 192) que procesan el GFS en su grilla y lo llevan a la de 3 km con una interpolación fija, y 3 U-Net (ancho 96) que trabajan directamente en la grilla de 3 km. La capa física arma una base antes de la red: la temperatura del GFS corregida por la diferencia de altura entre la celda de 27 km y la de 3 km, con un gradiente térmico aprendido para cada hora del día (inicia en el gradiente medido en el entrenamiento, ≈ −3,4 K/km), y la humedad relativa recalculada con Magnus a presión de vapor constante. La red predice la anomalía sobre esa base y la climatología de cada celda y hora.

**Entradas:** las 4 variables del GFS en las horas t−2 a t (CNN) o t−2 a t+2 (U-Net), la hora del día y canales fijos del relieve a 3 km calculados del DEM oficial (relieve local a 9 y 21 km, pendientes, rugosidad, curvatura y diferencia con la altura media de la celda del GFS). **Pérdida:** error cuadrático de cada variable dividido entre su denominador oficial, igual que la métrica. **Validación:** cortes temporales con un día de separación; abril y mayo para buscar hiperparámetros (Optuna, más de 3 000 pruebas entre 13 modelos, incluidos Ridge, LightGBM, MLP y varias KAN) y la segunda quincena de junio, la más parecida al test de julio, para elegir. Los miembros difieren en arquitectura y en la forma de dar los datos (peso a lo reciente con vida media de 30 o 60 días, y línea base de los últimos 30 días); la combinación se eligió por selección voraz ajustada en mayo y comprobada en junio. Al final se resta una corrección de sesgo: 0,25 veces el error medio por celda y hora que tuvo el mismo ensamble, entrenado hasta el 14 de junio, en la segunda quincena de junio; calculada con una semana y probada en la otra, ganó +0,007 y +0,010, y en Kaggle subió el público de 0,50250 a 0,50501. Por último se ensancharon las redes (CNN 128 → 192, U-Net 64 → 96), porque las dos búsquedas habían elegido el ancho máximo probado: junio pasó de 0,4905 a 0,4941 y el público, a 0,50766.

| | |
|---|---|
| Arquitectura | Ensamble de 4 CNN y 3 U-Net con capa física, 4 semillas cada una (28 redes), con corrección de sesgo por celda y hora |
| Parámetros / tamaño de los pesos | 137 millones de parámetros · 530 MB (CNN: 1,3 M; U-Net: 9,7 M por red) |
| Score en el leaderboard público | 0,50766 (antes de ensanchar: 0,50501; sin corrección de sesgo: 0,50250; CNN del starter: 0,46665) |
| Score en tu validación local | 0,4941 en la segunda quincena de junio sin la corrección de sesgo (periodo no usado para entrenar los modelos de ese corte) |
| Tiempo de inferencia (24 horas de pronóstico) y hardware | ≈ 15 s en CPU con 2 núcleos (carga de pesos: 1 s) |

## 2. ¿Para quién es y qué problema le resuelve?

¿Quién es tu usuario concreto (agricultor, guía de montaña, municipalidad…)? ¿Qué decisión/accion/etc toma hoy sin buena información y qué decide/toma/etc distinto con tu producto?

## 3. ¿Cuál es la propuesta de valor del producto?

En una o dos frases: qué gana el usuario al usar tu producto. Si puedes, cuantifícalo (tiempo, dinero, riesgo evitado, alcance).

## 4. ¿Por qué tu producto es diferente a algo usual?

¿Qué lo distingue de una app de clima común o de un mapa con el pronóstico? ¿Qué hace que el usuario lo prefiera?

## 5. ¿Cómo usa el producto la salida de tu modelo?

Explica el flujo de punta a punta: de dónde sale el GFS, cómo pasa por tu modelo y qué hace el producto con los mapas de 3 km. Si agregaste otras herramientas alrededor (LLM, traducción, alertas, otras fuentes de datos), di qué aporta cada una.

## 6. Limitaciones y próximos pasos

¿Dónde falla o es menos confiable tu modelo o tu producto (zonas, variables, horas)? ¿Que podrías agregarle al producto? ¿Qué harían con más tiempo?
