# ARGON - Pitch integral de cinco minutos

**Versi�n:** 3  
**Duraci�n:** m�ximo oficial de cinco minutos.  
**Audiencia:** jurado de IA, agencias de turismo, operadores y gu�as.  
**Tesis:** ARGON conecta pron�stico meteorol�gico de alta resoluci�n con la operaci�n real de una ruta tur�stica, etapa por etapa y hora por hora.

## Guion oral

Los tiempos son una gu�a. Las acotaciones entre corchetes no se leen en voz alta.

### 0:00-0:40 | Enganche y oportunidad

El 5 de diciembre de 2026, el acceso a Laguna 69 se suspendi� tras lluvias intensas y un deslizamiento en Llanganuco. Para una agencia, eso obliga a revisar transporte, gu�as y horarios mientras el visitante espera respuestas. Huascar�n recibi� 230 956 visitas en 2025. Chinancocha est� a unos 3 820 metros y Laguna 69, a 4 604: planificar en monta�a exige seguir el relieve y el recorrido.

### 0:40-1:15 | Problema y propuesta de valor

Un pron�stico general no contesta la pregunta operativa: �qu� encontrar� el grupo en cada etapa y a qu� hora? Hay que cruzar clima, ruta, tiempos, recursos y acceso, y comunicar cambios a agencia, gu�a y visitante. Hoy esa s�ntesis consume trabajo manual.

ARGON convierte informaci�n meteorol�gica y geogr�fica dispersa en una planificaci�n por etapas, comparable y utilizable por agencias y operadores de turismo de naturaleza.

### 1:15-2:00 | Tecnolog�a y confianza

En el reto, ARGON transforma una grilla meteorol�gica de 17 por 13 puntos en una grilla regional objetivo de 70 por 35, con espaciamiento nominal cercano a tres kil�metros. Estima temperatura, humedad y viento con inteligencia artificial y contexto del relieve.

Vinculamos cada etapa con coordenadas y hora de paso; as�, una matriz se vuelve una consulta contextual para la operaci�n. Validamos por variable contra referencias adecuadas. Tres kil�metros describe espaciamiento, no exactitud. El pron�stico informa: acceso y decisiones de seguridad siguen en manos de autoridades y operadores.

### 2:00-3:05 | Demostraci�n

[En Explorar, elige un itinerario y cambia de etapa.]

En **Explorar**, cambiar de etapa actualiza ubicaci�n, relieve, panorama, temperatura, humedad y viento.

[Pulsa �Planificar este itinerario� y muestra dos salidas.]

En **Planificar**, la agencia compara horarios o rutas, declara preferencias y define restricciones de duraci�n, horario, recursos y acceso.

[En Laboratorio, muestra las grillas. En Evaluaci�n, muestra el detalle por etapa y luego la ficha.]

En **Laboratorio**, se comparan ambas grillas para la misma variable y hora. As� se puede inspeccionar qu� aporta el modelo y comunicar unidades y escala de forma consistente.

En **Evaluaci�n**, cada alternativa se revisa por etapa y hora estimada. ARGON separa pron�stico, preferencias y l�mites operativos; presenta evidencia sin imponer un ganador. La **Ficha de salida** re�ne horarios, condiciones e indicaciones para compartir o imprimir. El flujo conecta explorar, comparar y coordinar.

### 3:05-4:05 | Negocio y costo-beneficio

El cliente pagador es la agencia u operador; proponemos suscripci�n B2B seg�n rutas, salidas y usuarios. El valor se mide con horas de planificaci�n ahorradas, costos comprometidos que una decisi�n oportuna podr�a evitar y mejor coordinaci�n. Una devoluci�n no equivale autom�ticamente a ahorro: depende de contratos y costos recuperables.

Frente a ese valor est�n meteorolog�a, c�mputo, mapas, almacenamiento, mantenimiento, soporte y la cuota. El piloto medir� salidas atendidas, tiempo ahorrado, costo por evaluaci�n, cambios operativos y disposici�n de pago; el precio debe quedar por debajo del valor recurrente comprobado para el cliente.

T�cnicamente, generar pron�sticos por ciclos y reutilizar resultados en m�ltiples consultas reduce trabajo repetido. La expansi�n depende de demostrar uso recurrente y m�rgenes sostenibles.

### 4:05-4:40 | Sostenibilidad y crecimiento

ARGON aborda sostenibilidad econ�mica, operativa, social y ambiental: un precio viable, menos coordinaci�n manual, un plan com�n para gu�as y visitantes, y posibles traslados evitados. Mediremos el impacto ambiental en kil�metros y combustible; no lo damos por supuesto.

Empezamos en la Cordillera Blanca. Para crecer a Huayhuash y otros territorios, verificaremos itinerarios y elevaciones, cobertura y desempe�o local. Cada consulta mantiene trazabilidad de modelo, variable, hora y ubicaci�n.

### 4:40-5:00 | Cierre

ARGON conecta pron�stico, relieve y operaci�n en cada etapa y hora. Ayudamos a las agencias a comparar alternativas y coordinar mejor a gu�as y visitantes. **De la grilla meteorol�gica a una decisi�n de ruta mejor informada: eso es ARGON.**

## Cifras para la exposici�n

Limita las cifras habladas a estos cuatro anclajes para que el pitch conserve ritmo:

- **230 956 visitas** al Parque Nacional Huascar�n en 2025: evidencia de actividad del destino, no n�mero de compradores potenciales.
- **3 820 m y 4 604 m**: altitudes de referencia de Chinancocha y Laguna 69; diferencia de **784 m**.
- **17 � 13  70 � 35**: dimensiones de las grillas del reto y de salida objetivo.
- **~3 km**: espaciamiento nominal de la grilla regional objetivo.

NOAA describe el GFS operativo con resoluci�n aproximada de 13 km; el producto de 0.25� usado por la competencia corresponde a unos 27-28 km en esta regi�n. Al hablar de la entrada, di �grilla de 0.25� usada en el reto�, no �el GFS opera a 27 km�.

## Datos de rendimiento del modelo

La hackathon combina modelo y producto: la preselecci�n considera resultado de Kaggle y calidad del producto, y la final contempla pitch y producto en vivo. Para la secci�n t�cnica, inserta los resultados medidos por Brian antes de grabar:

> �En la competencia, ARGON obtuvo **[score real]**. En nuestra validaci�n temporal, registr� **[m�trica por variable]**, comparado con **[baseline]**. Por eso evaluamos tanto el detalle espacial como el desempe�o meteorol�gico.�

No inventes el score, la posici�n, el MAE/RMSE, el porcentaje de mejora, el tiempo de inferencia ni la paridad con la submission. Si el equipo no presenta un n�mero verificable, conserva la explicaci�n de resoluci�n y presenta la evaluaci�n real disponible sin a�adir una cifra.

## Argumento financiero para preguntas del jurado

### C�lculo de valor por agencia

Usa el periodo que el cliente considere -por ejemplo, un mes- y compara conceptos que no se solapen:

```text
Valor neto estimado =
    (horas de planificaci�n ahorradas � costo laboral total por hora)
  + costos operativos no recuperables que una decisi�n oportuna podr�a evitar
  - suscripci�n de ARGON
  - costos indirectos de cambio o reprogramaci�n
```

Una devoluci�n al pasajero no equivale autom�ticamente a una p�rdida neta del mismo importe: hay que restar costos recuperables y considerar contratos, m�rgenes y recursos ya comprometidos.

### Punto de equilibrio

```text
Salidas cuyo valor debe recuperarse al mes =
    cuota mensual de ARGON � beneficio operativo neto medido por salida
```

Para fijar precios, entrevista agencias sobre horas de planificaci�n, salidas mensuales, costos comprometidos, frecuencia de cambios, plazo para reprogramar y disposici�n de pago. Sin esos datos se puede presentar una estructura de suscripci�n, pero no afirmar un precio �ptimo ni un retorno de inversi�n comprobado.

El tama�o de mercado se calcula de abajo hacia arriba: n�mero de agencias y operadores elegibles en registros de MINCETUR, filtrados por territorio y tipo de operaci�n, multiplicado por un rango de cuota que el piloto valide. Las visitas a Huascar�n contextualizan la demanda tur�stica, pero no son el n�mero de compradores ni sustituyen TAM/SAM/SOM.

### Costo tecnol�gico y reutilizaci�n

El costo total incluye proveedor meteorol�gico, inferencia, memoria, c�mputo, hosting, base de datos, mapas, actualizaci�n del cat�logo, validaci�n y soporte. El dise�o ejecuta el modelo por corrida y reutiliza sus resultados para consultar etapas y comparar alternativas.

Como referencia de escala, un instante con las dos grillas completas y sus cuatro variables contiene 10 684 valores. En `float32` son unos **42.7 kB de valores num�ricos** antes de metadatos y m�scaras. Esto permite dimensionar el dato meteorol�gico transferido; no estima el uso de memoria del modelo ni el costo de c�mputo, que dependen de la implementaci�n y deben medirse.

## Sostenibilidad: qu� afirmamos y qu� medimos

| Dimensi�n | Aporte de ARGON | Indicador que lo comprueba |
|---|---|---|
| Econ�mica | Reutilizaci�n de pron�sticos y suscripci�n por operaci�n | Costo por evaluaci�n, margen y retenci�n |
| Operativa | Menos recopilaci�n manual y una salida comparable | Minutos por planificaci�n y alternativas evaluadas |
| Social | Informaci�n de salida com�n para agencia, gu�a y visitante | Comprensi�n, adopci�n y consistencia de comunicaci�n |
| Ambiental | Potencial para evitar movilizaciones innecesarias | Kil�metros y combustible realmente evitados |
| Cient�fica | Resultado trazable por variable, hora, cobertura y modelo | M�tricas, reproducibilidad y datos faltantes informados |

No sumes beneficios hipot�ticos como ahorros realizados. Para probarlos, compara operaciones antes/despu�s con casos equivalentes y registra costos recuperables y no recuperables.

## Encaje con la evaluaci�n de la hackathon

La informaci�n p�blica del evento confirma un pitch de **m�ximo cinco minutos**. La preselecci�n considera el resultado en Kaggle y la calidad del producto; los finalistas presentan el pitch y el producto en vivo ante un jurado especializado. No sustituimos una r�brica oficial que no est� publicada aqu�: estructuramos el relato para responder a esos componentes confirmados.

| Aspecto que suele examinar un jurado exigente | Evidencia que ofrece ARGON |
|---|---|
| Relevancia del problema | Operaci�n tur�stica de monta�a; etapas, clima, horarios y recursos |
| Sustento del modelo | Datos GFS/WRF del reto, topograf�a, m�tricas por variable y score oficial |
| Innovaci�n aplicada | Llevar una grilla meteorol�gica a ubicaciones y horas previstas de una ruta |
| Producto funcional | Exploraci�n, planificaci�n, comparaci�n, evaluaci�n y ficha de salida |
| Usabilidad | El mismo itinerario conecta mapa, etapa, hora, condiciones y ficha |
| Viabilidad econ�mica | Cliente pagador identificado, suscripci�n B2B y c�lculo de valor por salida |
| Escalabilidad | Reutilizaci�n de corridas y expansi�n territorial sujeta a datos y evaluaci�n local |
| Confianza y responsabilidad | Resoluci�n separada de exactitud; clima separado de acceso y seguridad |
| Comunicaci�n | Caso concreto, recorrido de demo corto y cierre orientado al valor |

## Preguntas dif�ciles

**�Tres kil�metros significa que el dato es exacto en cada punto?**  
No. Es el espaciamiento nominal de la grilla objetivo. La exactitud se eval�a con m�tricas y referencias apropiadas.

**�ARGON detecta huaicos, avalanchas o cierres?**  
No. Interpreta las variables que produce el modelo; los peligros, cierres y autorizaciones requieren fuentes oficiales y protocolos especializados.

**�ARGON selecciona autom�ticamente la salida m�s segura?**  
No. Compara condiciones frente a preferencias y restricciones declaradas. El operador conserva la decisi�n y consulta las autoridades para el acceso y la seguridad.

**�Cu�l es el tama�o real del mercado?**  
Las visitas al parque dan contexto de actividad tur�stica, pero no equivalen a clientes B2B. El mercado inicial se dimensiona contando agencias y operadores elegibles en el directorio de MINCETUR y validando su frecuencia de operaci�n.

**�C�mo demostrar�n que la soluci�n paga su costo?**  
Midiendo el tiempo ahorrado, el costo por salida, la suscripci�n y las p�rdidas realmente evitables. El valor neto se calcula con costos comprobables, no con el monto bruto de una reserva reembolsada.

## Fuentes

- [DSC PUCP en Luma - duraci�n y formato de la hackathon](https://luma.com/rdg0awcq)
- [Agencia Andina - suspensi�n temporal del acceso a Laguna 69, 5 de diciembre de 2026](https://andina.pe/agencia/noticia-ancash-suspenden-acceso-turistico-a-laguna-69-deslizamiento-llanganuco-1102704.aspx)
- [Gobierno Regional de �ncash - visitas al Parque Nacional Huascar�n en 2025](https://regionancash.gob.pe/noticias.php?id=3091)
- [MINCETUR - Reportes Regionales de Turismo 2025](https://www.gob.pe/institucion/mincetur/informes-publicaciones/6659083-reportes-de-turismo-reporte-regional-de-turismo-2025)
- [MINCETUR - Inventario Nacional de Recursos Tur�sticos](https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=2089)
- [NOAA - documentaci�n del GFS](https://www.emc.ncep.noaa.gov/emc/pages/numerical_forecast_systems/gfs/documentation_spectralgfs.php)
- [Repositorio base de la Hackathon IA PUCP 2026](https://github.com/D4rkPatata/Hackathon-IA-PUCP-2026)
- [Especificaci�n funcional de ARGON](ESPECIFICACION_FUNCIONAL.md)
- [Entrega del frontend y mapeo para backend](../app/frontend/docs/ENTREGA_BACKEND.md)

