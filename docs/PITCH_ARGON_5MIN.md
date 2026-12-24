# ARGON - Pitch integral de cinco minutos

**Versión:** 3  
**Duración:** máximo oficial de cinco minutos.  
**Audiencia:** jurado de IA, agencias de turismo, operadores y guías.  
**Tesis:** ARGON conecta pronóstico meteorológico de alta resolución con la operación real de una ruta turística, etapa por etapa y hora por hora.

## Guion oral

Los tiempos son una guía. Las acotaciones entre corchetes no se leen en voz alta.

### 0:00-0:40 | Enganche y oportunidad

El 5 de diciembre de 2026, el acceso a Laguna 69 se suspendió tras lluvias intensas y un deslizamiento en Llanganuco. Para una agencia, eso obliga a revisar transporte, guías y horarios mientras el visitante espera respuestas. Huascarán recibió 230 956 visitas en 2025. Chinancocha está a unos 3 820 metros y Laguna 69, a 4 604: planificar en montaña exige seguir el relieve y el recorrido.

### 0:40-1:15 | Problema y propuesta de valor

Un pronóstico general no contesta la pregunta operativa: ¿qué encontrará el grupo en cada etapa y a qué hora? Hay que cruzar clima, ruta, tiempos, recursos y acceso, y comunicar cambios a agencia, guía y visitante. Hoy esa síntesis consume trabajo manual.

ARGON convierte información meteorológica y geográfica dispersa en una planificación por etapas, comparable y utilizable por agencias y operadores de turismo de naturaleza.

### 1:15-2:00 | Tecnología y confianza

En el reto, ARGON transforma una grilla meteorológica de 17 por 13 puntos en una grilla regional objetivo de 70 por 35, con espaciamiento nominal cercano a tres kilómetros. Estima temperatura, humedad y viento con inteligencia artificial y contexto del relieve.

Vinculamos cada etapa con coordenadas y hora de paso; así, una matriz se vuelve una consulta contextual para la operación. Validamos por variable contra referencias adecuadas. Tres kilómetros describe espaciamiento, no exactitud. El pronóstico informa: acceso y decisiones de seguridad siguen en manos de autoridades y operadores.

### 2:00-3:05 | Demostración

[En Explorar, elige un itinerario y cambia de etapa.]

En **Explorar**, cambiar de etapa actualiza ubicación, relieve, panorama, temperatura, humedad y viento.

[Pulsa «Planificar este itinerario» y muestra dos salidas.]

En **Planificar**, la agencia compara horarios o rutas, declara preferencias y define restricciones de duración, horario, recursos y acceso.

[En Laboratorio, muestra las grillas. En Evaluación, muestra el detalle por etapa y luego la ficha.]

En **Laboratorio**, se comparan ambas grillas para la misma variable y hora. Así se puede inspeccionar qué aporta el modelo y comunicar unidades y escala de forma consistente.

En **Evaluación**, cada alternativa se revisa por etapa y hora estimada. ARGON separa pronóstico, preferencias y límites operativos; presenta evidencia sin imponer un ganador. La **Ficha de salida** reúne horarios, condiciones e indicaciones para compartir o imprimir. El flujo conecta explorar, comparar y coordinar.

### 3:05-4:05 | Negocio y costo-beneficio

El cliente pagador es la agencia u operador; proponemos suscripción B2B según rutas, salidas y usuarios. El valor se mide con horas de planificación ahorradas, costos comprometidos que una decisión oportuna podría evitar y mejor coordinación. Una devolución no equivale automáticamente a ahorro: depende de contratos y costos recuperables.

Frente a ese valor están meteorología, cómputo, mapas, almacenamiento, mantenimiento, soporte y la cuota. El piloto medirá salidas atendidas, tiempo ahorrado, costo por evaluación, cambios operativos y disposición de pago; el precio debe quedar por debajo del valor recurrente comprobado para el cliente.

Técnicamente, generar pronósticos por ciclos y reutilizar resultados en múltiples consultas reduce trabajo repetido. La expansión depende de demostrar uso recurrente y márgenes sostenibles.

### 4:05-4:40 | Sostenibilidad y crecimiento

ARGON aborda sostenibilidad económica, operativa, social y ambiental: un precio viable, menos coordinación manual, un plan común para guías y visitantes, y posibles traslados evitados. Mediremos el impacto ambiental en kilómetros y combustible; no lo damos por supuesto.

Empezamos en la Cordillera Blanca. Para crecer a Huayhuash y otros territorios, verificaremos itinerarios y elevaciones, cobertura y desempeño local. Cada consulta mantiene trazabilidad de modelo, variable, hora y ubicación.

### 4:40-5:00 | Cierre

ARGON conecta pronóstico, relieve y operación en cada etapa y hora. Ayudamos a las agencias a comparar alternativas y coordinar mejor a guías y visitantes. **De la grilla meteorológica a una decisión de ruta mejor informada: eso es ARGON.**

## Cifras para la exposición

Limita las cifras habladas a estos cuatro anclajes para que el pitch conserve ritmo:

- **230 956 visitas** al Parque Nacional Huascarán en 2025: evidencia de actividad del destino, no número de compradores potenciales.
- **3 820 m y 4 604 m**: altitudes de referencia de Chinancocha y Laguna 69; diferencia de **784 m**.
- **17 × 13 → 70 × 35**: dimensiones de las grillas del reto y de salida objetivo.
- **~3 km**: espaciamiento nominal de la grilla regional objetivo.

NOAA describe el GFS operativo con resolución aproximada de 13 km; el producto de 0.25° usado por la competencia corresponde a unos 27-28 km en esta región. Al hablar de la entrada, di «grilla de 0.25° usada en el reto», no «el GFS opera a 27 km».

## Datos de rendimiento del modelo

La hackathon combina modelo y producto: la preselección considera resultado de Kaggle y calidad del producto, y la final contempla pitch y producto en vivo. En la competencia, ARGON alcanzó **0,50766** en el leaderboard público (**0,4941** en la validación temporal de la segunda quincena de junio antes de la corrección de sesgo), superando al baseline del starter (0,46665).

## Argumento financiero para preguntas del jurado

### Cálculo de valor por agencia

Usa el periodo que el cliente considere —por ejemplo, un mes— y compara conceptos que no se solapen:

```text
Valor neto estimado =
    (horas de planificación ahorradas × costo laboral total por hora)
  + costos operativos no recuperables que una decisión oportuna podría evitar
  - suscripción de ARGON
  - costos indirectos de cambio o reprogramación
```

Una devolución al pasajero no equivale automáticamente a una pérdida neta del mismo importe: hay que restar costos recuperables y considerar contratos, márgenes y recursos ya comprometidos.

### Punto de equilibrio

```text
Salidas cuyo valor debe recuperarse al mes =
    cuota mensual de ARGON ÷ beneficio operativo neto medido por salida
```

Para fijar precios, entrevista agencias sobre horas de planificación, salidas mensuales, costos comprometidos, frecuencia de cambios, plazo para reprogramar y disposición de pago. Sin esos datos se puede presentar una estructura de suscripción, pero no afirmar un precio óptimo ni un retorno de inversión comprobado.

El tamaño de mercado se calcula de abajo hacia arriba: número de agencias y operadores elegibles en registros de MINCETUR, filtrados por territorio y tipo de operación, multiplicado por un rango de cuota que el piloto valide. Las visitas a Huascarán contextualizan la demanda turística, pero no son el número de compradores ni sustituyen TAM/SAM/SOM.

### Costo tecnológico y reutilización

El costo total incluye proveedor meteorológico, inferencia, memoria, cómputo, hosting, base de datos, mapas, actualización del catálogo, validación y soporte. El diseño ejecuta el modelo por corrida y reutiliza sus resultados para consultar etapas y comparar alternativas.

Como referencia de escala, un instante con las dos grillas completas y sus cuatro variables contiene 10 684 valores. En `float32` son unos **42.7 kB de valores numéricos** antes de metadatos y máscaras. Esto permite dimensionar el dato meteorológico transferido; no estima el uso de memoria del modelo ni el costo de cómputo, que dependen de la implementación y deben medirse.

## Sostenibilidad: qué afirmamos y qué medimos

| Dimensión | Aporte de ARGON | Indicador que lo comprueba |
|---|---|---|
| Económica | Reutilización de pronósticos y suscripción por operación | Costo por evaluación, margen y retención |
| Operativa | Menos recopilación manual y una salida comparable | Minutos por planificación y alternativas evaluadas |
| Social | Información de salida común para agencia, guía y visitante | Comprensión, adopción y consistencia de comunicación |
| Ambiental | Potencial para evitar movilizaciones innecesarias | Kilómetros y combustible realmente evitados |
| Científica | Resultado trazable por variable, hora, cobertura y modelo | Métricas, reproducibilidad y datos faltantes informados |

No sumes beneficios hipotéticos como ahorros realizados. Para probarlos, compara operaciones antes/después con casos equivalentes y registra costos recuperables y no recuperables.

## Encaje con la evaluación de la hackathon

La información pública del evento confirma un pitch de **máximo cinco minutos**. La preselección considera el resultado en Kaggle y la calidad del producto; los finalistas presentan el pitch y el producto en vivo ante un jurado especializado.

| Aspecto que suele examinar un jurado exigente | Evidencia que ofrece ARGON |
|---|---|
| Relevancia del problema | Operación turística de montaña; etapas, clima, horarios y recursos |
| Sustento del modelo | Datos GFS/WRF del reto, topografía, métricas por variable y score oficial |
| Innovación aplicada | Llevar una grilla meteorológica a ubicaciones y horas previstas de una ruta |
| Producto funcional | Exploración, planificación, comparación, evaluación y ficha de salida |
| Usabilidad | El mismo itinerario conecta mapa, etapa, hora, condiciones y ficha |
| Viabilidad económica | Cliente pagador identificado, suscripción B2B y cálculo de valor por salida |
| Escalabilidad | Reutilización de corridas y expansión territorial sujeta a datos y evaluación local |
| Confianza y responsabilidad | Resolución separada de exactitud; clima separado de acceso y seguridad |
| Comunicación | Caso concreto, recorrido de demo corto y cierre orientado al valor |

## Preguntas difíciles

**¿Tres kilómetros significa que el dato es exacto en cada punto?**  
No. Es el espaciamiento nominal de la grilla objetivo. La exactitud se evalúa con métricas y referencias apropiadas.

**¿ARGON detecta huaicos, avalanchas o cierres?**  
No. Interpreta las variables que produce el modelo; los peligros, cierres y autorizaciones requieren fuentes oficiales y protocolos especializados.

**¿ARGON selecciona automáticamente la salida más segura?**  
No. Compara condiciones frente a preferencias y restricciones declaradas. El operador conserva la decisión y consulta las autoridades para el acceso y la seguridad.

**¿Cuál es el tamaño real del mercado?**  
Las visitas al parque dan contexto de actividad turística, pero no equivalen a clientes B2B. El mercado inicial se dimensiona contando agencias y operadores elegibles en el directorio de MINCETUR y validando su frecuencia de operación.

**¿Cómo demostrarán que la solución paga su costo?**  
Midiendo el tiempo ahorrado, el costo por salida, la suscripción y las pérdidas realmente evitables. El valor neto se calcula con costos comprobables, no con el monto bruto de una reserva reembolsada.

## Fuentes

- [DSC PUCP en Luma - duración y formato de la hackathon](https://luma.com/rdg0awcq)
- [Agencia Andina - suspensión temporal del acceso a Laguna 69, 5 de diciembre de 2026](https://andina.pe/agencia/noticia-ancash-suspenden-acceso-turistico-a-laguna-69-deslizamiento-llanganuco-1102704.aspx)
- [Gobierno Regional de Áncash - visitas al Parque Nacional Huascarán en 2025](https://regionancash.gob.pe/noticias.php?id=3091)
- [MINCETUR - Reportes Regionales de Turismo 2025](https://www.gob.pe/institucion/mincetur/informes-publicaciones/6659083-reportes-de-turismo-reporte-regional-de-turismo-2025)
- [MINCETUR - Inventario Nacional de Recursos Turísticos](https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=2089)
- [NOAA - documentación del GFS](https://www.emc.ncep.noaa.gov/emc/pages/numerical_forecast_systems/gfs/documentation_spectralgfs.php)
- [Repositorio base de la Hackathon IA PUCP 2026](https://github.com/D4rkPatata/Hackathon-IA-PUCP-2026)
- [Especificación funcional de ARGON](ESPECIFICACION_FUNCIONAL.md)
- [Mapeo funcional frontend–backend](frontend/MAPEO_FUNCIONAL_BACKEND.md)
