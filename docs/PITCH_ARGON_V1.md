# ARGON - Pitch, versi�n 1

**Formato:** presentaci�n oral con demostraci�n breve del frontend  
**Duraci�n de referencia:** alrededor de 3 minutos; ajustar cuando se confirme el tiempo oficial.  
**P�blico:** jurado de la hackathon, agencias y operadores tur�sticos.  
**Estado del texto:** primera versi�n para iterar. Evita atribuir al modelo resultados que a�n no est�n acreditados.

## Guion oral

### 0:00-0:25 | El problema

Si una agencia organiza una caminata de varias horas en la Cordillera Blanca, necesita responder algo m�s concreto que ��c�mo estar� el clima en el destino?�: **�qu� condiciones podr�a encontrar el grupo en cada tramo y a la hora prevista de llegada?**

El relieve andino cambia mucho en distancias cortas. Una grilla meteorol�gica amplia puede no mostrar toda esa variaci�n local. Pero generar m�s puntos en un mapa tampoco demuestra, por s� solo, que el pron�stico sea m�s exacto.

### 0:25-0:55 | La propuesta

Por eso estamos creando **ARGON**, una herramienta de apoyo para planificar operaciones tur�sticas con informaci�n meteorol�gica vinculada a la ubicaci�n y al tiempo estimado de cada etapa.

En el reto, la entrada meteorol�gica se organiza en una grilla de 17 por 13 puntos y la salida objetivo en una grilla regional de 70 por 35, con un espaciamiento nominal cercano a 3 kil�metros. El prop�sito del modelo es aportar detalle espacial �til para la Cordillera Blanca. La precisi�n de esas estimaciones debe demostrarse con evaluaci�n; no la damos por garantizada.

### 0:55-1:45 | C�mo se usa

En ARGON, el operador elige un itinerario, una fecha y una hora de salida. Cada etapa tiene una ubicaci�n y un tiempo estimado desde la partida. As�, la consulta considera tanto **d�nde** estar�a el grupo como **cu�ndo** llegar�a.

Despu�s puede comparar distintas salidas o itinerarios, revisar temperatura, humedad y viento por etapa, y contrastarlos con preferencias meteorol�gicas y restricciones operativas declaradas. La herramienta organiza la informaci�n para la decisi�n; no confirma accesos, no determina si una ruta es segura y no sustituye los avisos oficiales.

La diferencia de ARGON no es mostrar otra pantalla del clima. Es conectar la informaci�n meteorol�gica con el recorrido que la agencia realmente est� considerando, y hacer visibles las diferencias entre sus alternativas.

### 1:45-2:15 | Usuario y oportunidad de negocio

El usuario principal es quien coordina las salidas en una agencia u operador tur�stico. Gu�as y visitantes tambi�n pueden beneficiarse de una mejor preparaci�n y comunicaci�n.

La oportunidad comercial que proponemos es un servicio B2B para agencias, inicialmente mediante una suscripci�n cuyo precio y estructura todav�a deben validarse. No afirmamos ahorros econ�micos ni disposici�n de pago: necesitamos medirlos con operadores, junto con el tiempo que dedican hoy a planificar y su capacidad real para cambiar una salida.

### 2:15-2:50 | Estado y siguiente paso

El prototipo actual permite recorrer ese flujo, pero las condiciones meteorol�gicas que muestra son **datos sint�ticos de demostraci�n**; no es un pron�stico operativo ni una integraci�n acreditada con el modelo.

El siguiente paso es cerrar la integraci�n, documentar la arquitectura y los resultados reales de evaluaci�n del modelo, y probar el flujo con agencias y gu�as de �ncash. All� debemos comprobar si la informaci�n es �til, si las rutas y sus tiempos est�n bien representados y si el beneficio justifica el costo del servicio.

**ARGON parte de una grilla meteorol�gica y busca llevarla hasta una decisi�n concreta de planificaci�n. La resoluci�n es el habilitador; relacionar cada condici�n con una etapa y una hora es el valor del producto.**

## Marcas para la demostraci�n

Usa la pantalla como apoyo del relato, sin recorrer todas las secciones:

1. **Explorar:** muestra un itinerario y selecciona una etapa. Se�ala que el punto, la hora y la vista geogr�fica cambian juntos. Las rutas y los tiempos del cat�logo son referencias de demostraci�n, no trazados de campo validados.
2. **Planificar:** pasa una fecha y hora de salida, agrega una segunda alternativa y muestra que sus campos se completan al elegir el itinerario. Menciona que recursos y acceso se declaran como confirmados, desconocidos u otras opciones disponibles; el sistema no los verifica por s� mismo.
3. **Evaluaci�n:** explica que se comparan las condiciones por etapa con las preferencias y restricciones. No llames �ganadora� a una alternativa si los datos son parciales o hay factores operativos desconocidos.
4. **Laboratorio:** si lo muestras, di expresamente que la comparaci�n visible de grillas es sint�tica/ilustrativa mientras no est� conectada a salidas reales verificadas.
5. Mant�n visible la identificaci�n de **datos simulados**. Si la interfaz indica que una foto, panorama, relieve, coordenada o ruta es ilustrativa o aproximada, no la presentes como evidencia meteorol�gica ni como validaci�n del recorrido.

## Argumento de negocio para ampliar el pitch

| Elemento | Formulaci�n defendible hoy |
|---|---|
| Cliente inicial | Agencias y operadores que organizan salidas en la Cordillera Blanca. |
| Usuario directo | Responsable de operaciones; gu�as como usuarios de la informaci�n compartida. |
| Necesidad | Relacionar condiciones por ubicaci�n y hora con una operaci�n planificada y comparar alternativas. La frecuencia y el costo actuales del problema requieren entrevistas. |
| Beneficio esperado | Mejor contexto para preparar, comparar o ajustar una salida y comunicar sus condiciones. A�n no cuantificado. |
| Ingreso propuesto | Hip�tesis B2B de suscripci�n para agencias, con alcance y precio por validar. |
| Evidencia de mercado | El Parque Nacional Huascar�n registr� 230 956 visitas en 2025. Es contexto de relevancia del destino; **no equivale al n�mero de compradores potenciales ni demuestra demanda por ARGON**. |
| Prueba comercial pendiente | Entrevistar operadores sobre frecuencia de salidas, fuentes usadas, tiempo de planificaci�n, reprogramaciones, costos no recuperables, capacidad de cambiar horarios e inter�s/disposici�n de pago. |

## Preguntas dif�ciles y respuestas breves

**�Tres kil�metros significa que ARGON es m�s preciso?**  
No por s� solo. Es el espaciamiento nominal de la grilla objetivo. La exactitud debe compararse con referencias mediante una evaluaci�n rigurosa y comunicarse con sus l�mites.

**�ARGON predice huaicos, avalanchas o cierres?**  
No. El prototipo eval�a variables meteorol�gicas disponibles y no sustituye alertas, autoridades, informaci�n de acceso ni evaluaci�n de seguridad.

**�Qu� hace distinto a ARGON frente a una aplicaci�n del clima?**  
Organiza las condiciones por etapa, ubicaci�n y hora estimada de paso, y permite comparar salidas con criterios meteorol�gicos y restricciones que declara el operador.

**�El modelo ya est� conectado y validado en la demostraci�n?**  
No en el frontend publicado en `feature/frontend`: el flujo mostrado utiliza datos sint�ticos. Hay que presentar por separado los resultados del modelo solo cuando el equipo confirme su arquitectura, m�tricas, evaluaci�n y correspondencia con la versi�n integrada.

**�Cu�nto ahorra o cu�nto cuesta?**  
Todav�a no tenemos una cifra validada. Primero debemos medir el proceso actual y probar la disposici�n de pago con agencias.

**�C�mo se sostendr�a el producto?**  
La primera hip�tesis es una suscripci�n B2B. Antes de fijar precios, debemos estimar costos de datos, inferencia, hosting, cartograf�a, mantenimiento y soporte, y validar el valor con clientes.

## Evidencia y precisiones para el equipo

- NOAA describe el GFS operativo con una resoluci�n horizontal aproximada de 13 km y tambi�n publica productos en grillas de 0.25�. Por eso, al exponer el reto, distingue **la resoluci�n nativa del sistema GFS** de **la grilla de entrada usada por la competencia**. No digas que todo el GFS opera a 27 km.
- Agencia Andina inform� que el 5 de diciembre de 2026 se suspendi� temporalmente el acceso tur�stico a Laguna 69 luego de lluvias intensas y un deslizamiento. Puede usarse como ejemplo de interrupci�n operativa, con una advertencia expl�cita: no demuestra que ARGON detecte deslizamientos ni habr�a sustituido la decisi�n de SERNANP.
- El reporte de visitas del Parque Nacional Huascar�n aporta contexto sobre la importancia del destino, pero no prueba demanda comercial, tama�o de mercado direccionable ni disposici�n a pagar.
- La investigaci�n no contiene una cifra final verificable del score, MAE/RMSE por variable, mejora frente a baselines, tiempo de inferencia, paridad con la submission o validaci�n contra estaciones. No a�adas porcentajes de mejora ni afirmaciones de superioridad hasta recibir esos resultados del equipo del modelo.
- Los nombres, etapas, coordenadas, tiempos y panoramas del cat�logo frontend son de referencia; no afirmes que las rutas completas o su transitabilidad fueron validadas en campo.

## Fuentes

- [NOAA - Global Forecast System (GFS)](https://www.emc.ncep.noaa.gov/emc/pages/numerical_forecast_systems/gfs/documentation_spectralgfs.php)
- [Agencia Andina - suspensi�n temporal del acceso a Laguna 69, 5 de diciembre de 2026](https://andina.pe/agencia/noticia-ancash-suspenden-acceso-turistico-a-laguna-69-deslizamiento-llanganuco-1102704.aspx)
- [Gobierno Regional de �ncash - reporte de visitas al Parque Nacional Huascar�n en 2025](https://regionancash.gob.pe/noticias.php?id=3091)
- [MINCETUR - Reportes Regionales de Turismo 2025](https://www.gob.pe/institucion/mincetur/informes-publicaciones/6659083-reportes-de-turismo-reporte-regional-de-turismo-2025)
- [Repositorio de la hackathon y convenciones del conjunto de datos](https://github.com/D4rkPatata/Hackathon-IA-PUCP-2026)
- [Especificaci�n funcional de ARGON](ESPECIFICACION_FUNCIONAL.md)
- [Entrega del frontend a backend](../app/frontend/docs/ENTREGA_BACKEND.md)

## Datos que faltan para cerrar la siguiente versi�n

1. Arquitectura final del modelo, entradas exactas y uso efectivo del DEM.
2. Resultado oficial de Kaggle y resultados de la validaci�n temporal, incluidos score, m�tricas por variable y baselines.
3. Evidencia de paridad entre el modelo usado en la submission y el usado en el producto, si ya existe.
4. Confirmaci�n de integraci�n real entre modelo, backend y frontend.
5. Tiempo de inferencia, hardware y costos operativos medidos.
6. Hallazgos de entrevistas o pruebas con agencias y gu�as.
7. Duraci�n oficial del pitch y composici�n/roles del equipo que expondr�.

