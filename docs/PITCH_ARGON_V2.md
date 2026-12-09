# ARGON - Pitch integral, versi�n 2

**Enfoque:** presentar el producto completo, desde el problema y la oportunidad de negocio hasta la experiencia de usuario.  
**Duraci�n orientativa:** 4 minutos, m�s una demostraci�n de 1 minuto si el formato lo permite.  
**Audiencia:** jurado, agencias de viaje, operadores tur�sticos y gu�as.

## Idea central

**ARGON transforma pron�sticos meteorol�gicos de mayor resoluci�n en informaci�n por etapa y hora para que las agencias puedan comparar y coordinar sus salidas en la Cordillera Blanca.**

## Guion oral

### 0:00-0:35 | Enganche: una operaci�n real en la monta�a

El 5 de diciembre de 2026, el acceso tur�stico a Laguna 69 fue suspendido temporalmente luego de lluvias intensas y un deslizamiento en Llanganuco. Para una agencia, un cambio as� no afecta solo el pron�stico: implica coordinar transporte, gu�as, horarios y comunicaci�n con los visitantes.

Ese d�a deja una pregunta concreta: **�c�mo puede una agencia planificar una salida cuando la informaci�n meteorol�gica se consulta por zonas generales, pero el grupo recorrer� varios puntos, alturas y horarios?**

La Cordillera Blanca concentra atractivos con condiciones geogr�ficas muy distintas. Por ejemplo, Chinancocha est� a unos 3 820 metros y Laguna 69 a unos 4 604: casi 800 metros de diferencia dentro de un mismo itinerario. El Parque Nacional Huascar�n registr� 230 956 visitas durante 2025. Hay actividad tur�stica y una operaci�n que depende de decisiones bien coordinadas.

### 0:35-1:15 | El problema y la oportunidad

Una salida re�ne transporte, gu�as, equipos, horarios y expectativas de los visitantes. Cuando cambia el tiempo, el operador debe decidir si mantiene la hora, ajusta la planificaci�n o considera otra alternativa. Esa decisi�n puede tener consecuencias en costos de personal y transporte, reprogramaciones, devoluciones y en la experiencia del cliente.

Las aplicaciones meteorol�gicas ayudan a consultar el tiempo, pero el operador todav�a necesita traducir esa informaci�n a su propio recorrido: qu� podr�a encontrar el grupo en cada etapa y a qu� hora. ARGON se ocupa de conectar esas dos partes.

### 1:15-1:55 | La soluci�n y su base tecnol�gica

ARGON utiliza los campos meteorol�gicos del GFS y un modelo de inteligencia artificial para generar informaci�n regional de mayor resoluci�n, con el relieve como contexto. En el conjunto del reto, la entrada tiene 17 por 13 puntos y la grilla de salida regional tiene 70 por 35, con un espaciamiento nominal cercano a 3 kil�metros.

El resultado incluye temperatura, humedad relativa y las componentes del viento, que se interpretan como velocidad y direcci�n. Despu�s, ARGON asocia cada etapa con su ubicaci�n y su hora estimada de paso. As�, una matriz meteorol�gica se convierte en informaci�n vinculada a un itinerario y a una operaci�n concreta.

### 1:55-2:55 | C�mo funciona el producto

Primero, el operador explora un recorrido y selecciona una etapa. El mapa del terreno, la referencia panor�mica y las condiciones cambian con el punto elegido, para que pueda entender d�nde est� la consulta y qu� variables encontrar� all�.

Luego define la fecha y hora de salida. ARGON calcula la hora prevista de cada etapa y permite comparar salidas con distintos horarios o itinerarios. El operador puede indicar sus preferencias meteorol�gicas -por ejemplo, temperatura m�nima o viento m�ximo deseado- y declarar restricciones como duraci�n, horario habilitado, recursos y acceso.

La evaluaci�n presenta las condiciones por etapa y distingue las preferencias del clima y de las restricciones operativas. No elige autom�ticamente una salida por el operador: muestra la informaci�n para que este compare las alternativas con criterio.

Finalmente, ARGON prepara una ficha clara e imprimible para gu�as y visitantes, con el horario, el resumen meteorol�gico, las condiciones por etapa y las indicaciones de la operaci�n. As�, la decisi�n no se queda en la pantalla del planificador: puede comunicarse a quienes participan en la salida.

### 2:55-3:35 | Cliente, modelo de negocio y crecimiento

Nuestro cliente inicial es la agencia o el operador tur�stico que organiza salidas en �ncash. Quien paga es la agencia; quien usa la herramienta en el d�a a d�a es su responsable de operaciones; y gu�as y visitantes reciben una planificaci�n mejor organizada.

El modelo comercial es B2B por suscripci�n, con planes seg�n el tama�o de la operaci�n: cantidad de salidas evaluadas, rutas activas y usuarios del equipo. La ficha puede compartirse con gu�as y visitantes como parte del servicio de la agencia.

La arquitectura permite reutilizar una misma corrida meteorol�gica para distintas consultas y comparaciones. Eso hace posible atender varias operaciones a partir de informaci�n ya generada, en lugar de ejecutar todo el proceso de nuevo para cada cambio de preferencia.

### 3:35-4:00 | Cierre

Empezamos en la Cordillera Blanca, donde el relieve hace especialmente importante relacionar la ubicaci�n con el tiempo. Despu�s, la plataforma puede ampliarse a otros destinos andinos que cuenten con datos, rutas y validaci�n adecuados.

**ARGON no se queda en decir qu� tiempo habr� en una zona. Ayuda a entender qu� condiciones corresponden a cada etapa de una salida y a comparar c�mo organizarla. Convertimos pron�stico en planificaci�n; y planificaci�n, en una mejor coordinaci�n entre agencias, gu�as y visitantes.**

## Secuencia de demostraci�n en pantalla

Mant�n el relato unido a una decisi�n: comparar dos salidas y preparar la comunicaci�n para el grupo.

| Momento | Pantalla | Qu� decir y mostrar |
|---|---|---|
| 1 | **Explorar** | Selecciona un itinerario y cambia de etapa. Muestra que la ubicaci�n del mapa, el panorama y las condiciones corresponden al punto elegido. |
| 2 | **Planificar** | Pasa fecha y hora desde el recorrido, crea una segunda alternativa y compara otro horario o itinerario. |
| 3 | **Preferencias y restricciones** | Ajusta temperatura m�nima y viento m�ximo deseados; separa esos criterios de los recursos, el acceso y los horarios declarados. |
| 4 | **Evaluaci�n** | Abre el detalle por etapas y la evoluci�n durante el recorrido. Explica c�mo la hora de paso cambia la consulta de cada punto. |
| 5 | **Ficha de salida** | Imprime o copia la ficha que recibir� el gu�a y que la agencia puede compartir con los visitantes. |
| 6 | **Laboratorio de IA** | Si queda tiempo, compara GFS y modelo en la misma variable, hora, unidad y escala para explicar la transformaci�n t�cnica. |

## Modelo de negocio

### Cliente y beneficiarios

- **Cliente y pagador:** agencia de viajes u operador tur�stico que coordina recorridos en zonas de monta�a.
- **Usuario principal:** responsable de operaciones que organiza itinerarios, horarios, equipos y cambios.
- **Usuarios indirectos:** gu�as que reciben el plan y visitantes que consultan su ficha de salida.
- **Entrada al mercado:** agencias y operadores de Huaraz y �ncash, con foco inicial en recorridos de la Cordillera Blanca.

### Ingresos

Suscripci�n mensual o anual por agencia, organizada en planes por volumen de operaci�n. Los criterios de segmentaci�n pueden ser n�mero de salidas evaluadas, rutas activas y miembros del equipo. Los visitantes reciben la ficha a trav�s de la agencia, como parte de la coordinaci�n del servicio.

### Valor econ�mico que ARGON busca crear

- Reducir el trabajo de reunir informaci�n meteorol�gica, geogr�fica y operativa antes de una salida.
- Dar al operador una comparaci�n estructurada de horarios e itinerarios posibles.
- Facilitar la coordinaci�n entre operaciones, gu�as y visitantes mediante una ficha com�n.
- Ayudar a revisar alternativas antes de comprometer recursos y comunicar cambios.
- Reutilizar pron�sticos regionales entre consultas para sostener el servicio con un costo operativo controlado.

La oportunidad econ�mica se eval�a con indicadores concretos: tiempo de planificaci�n por salida, cantidad de alternativas comparadas, frecuencia de reprogramaci�n, costos no recuperables, adopci�n de las fichas y costo de atender cada operaci�n.

## Mensajes que deben quedar claros

1. **El problema es operativo:** las agencias deben llevar informaci�n meteorol�gica a un recorrido con varias etapas, tiempos y recursos.
2. **La resoluci�n es el habilitador t�cnico:** una grilla regional m�s detallada permite representar m�s variaci�n espacial, pero la resoluci�n nominal no es por s� sola una medida de exactitud.
3. **El valor diferencial est� en la integraci�n:** coordenada de etapa + hora de paso + condiciones meteorol�gicas + comparaci�n de alternativas.
4. **La decisi�n permanece con el operador:** ARGON separa clima, preferencias y restricciones; no convierte un umbral personal en una declaraci�n de seguridad.
5. **El producto completa el circuito:** el resultado se consulta, compara y comunica a gu�as y visitantes.

## Preguntas del jurado

**�Qu� hace ARGON que no haga una aplicaci�n meteorol�gica com�n?**  
Vincula las condiciones previstas con cada etapa y su hora de paso, y las presenta dentro de una planificaci�n que permite comparar alternativas de operaci�n.

**�Una grilla de 3 km significa que el pron�stico es exacto a 3 km?**  
No. Tres kil�metros describe el espaciamiento nominal de la grilla regional. La calidad se demuestra con m�tricas del modelo y validaciones adecuadas, no solo con el tama�o de celda.

**�ARGON determina si una salida es segura?**  
No. Presenta informaci�n meteorol�gica y criterios declarados por la agencia. La seguridad, los cierres y las autorizaciones se determinan con las autoridades y protocolos correspondientes.

**�Qui�n recibe el beneficio y qui�n paga?**  
La agencia contrata la plataforma para planificar y coordinar; su equipo la opera, y gu�as y visitantes reciben la informaci�n de salida.

**�C�mo crece el producto?**  
Primero consolida rutas y cobertura de la Cordillera Blanca. La expansi�n a otra regi�n requiere sus datos geogr�ficos, rutas verificadas y evaluaci�n local del modelo.

## Cifras y referencias para la exposici�n

- **230 956 visitas** al Parque Nacional Huascar�n en 2025: �salo como indicador de actividad tur�stica del destino, no como cantidad de clientes potenciales.
- **3 820 m** en Chinancocha y **4 604 m** en Laguna 69: dos referencias que ilustran el rango altitudinal del recorrido; la diferencia es de 784 m.
- **GFS operativo y grilla del reto:** NOAA describe el GFS operativo con resoluci�n aproximada de 13 km. El producto de 0.25� usado por la competencia equivale aproximadamente a 27-28 km en esta regi�n. Explica la grilla de entrada como la del reto y la salida ARGON como aproximadamente 3 km; no afirmes que el GFS operativo completo tiene 27 km.
- **Interrupci�n tur�stica:** el 5 de diciembre de 2026 se suspendi� temporalmente el acceso a Laguna 69 tras lluvias intensas y un deslizamiento en Llanganuco. Es un ejemplo de c�mo una incidencia puede afectar la operaci�n; no lo presentes como algo que ARGON detecta o predice.

## Datos t�cnicos que se pueden incorporar cuando el equipo los confirme

Para responder con cifras al jurado, sustituye estos espacios solo con los resultados oficiales del modelo:

- M�trica oficial y puntaje: `[resultado y posici�n, si corresponde]`.
- Validaci�n temporal: `[periodo de corte y criterio de comparaci�n]`.
- M�tricas por variable: `[temperatura, humedad, componente U y componente V]`.
- Baseline de comparaci�n: `[m�todo y resultado medido]`.
- Tiempo de inferencia, hardware y costo estimado por corrida: `[medici�n]`.
- Evidencia de validaci�n operacional: `[estaciones, pruebas de campo o piloto con agencias]`.

No a�adas un porcentaje de mejora, ahorro monetario o reducci�n de cancelaciones sin un c�lculo verificable que lo respalde.

## Fuentes

- [Agencia Andina - suspensi�n temporal del acceso a Laguna 69, 5 de diciembre de 2026](https://andina.pe/agencia/noticia-ancash-suspenden-acceso-turistico-a-laguna-69-deslizamiento-llanganuco-1102704.aspx)
- [Gobierno Regional de �ncash - visitas al Parque Nacional Huascar�n en 2025](https://regionancash.gob.pe/noticias.php?id=3091)
- [MINCETUR - Reportes Regionales de Turismo 2025](https://www.gob.pe/institucion/mincetur/informes-publicaciones/6659083-reportes-de-turismo-reporte-regional-de-turismo-2025)
- [MINCETUR - Inventario Nacional de Recursos Tur�sticos](https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=2089)
- [NOAA - documentaci�n del GFS](https://www.emc.ncep.noaa.gov/emc/pages/numerical_forecast_systems/gfs/documentation_spectralgfs.php)
- [Repositorio base de la hackathon](https://github.com/D4rkPatata/Hackathon-IA-PUCP-2026)
- [Especificaci�n funcional de ARGON](ESPECIFICACION_FUNCIONAL.md)
- [Entrega del frontend y mapeo para backend](../app/frontend/docs/ENTREGA_BACKEND.md)

