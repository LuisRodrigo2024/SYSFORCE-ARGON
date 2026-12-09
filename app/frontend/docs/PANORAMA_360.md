# Mapa y panoramas por etapa

En **Explorar**, seleccionar un itinerario y una etapa. La misma selección actualiza la consulta simulada, el punto del mapa, la foto y el enlace al panorama. El mapa usa alturas de [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), con datos SRTM cortesía del USGS y curvas trazadas cada 200 m. Se puede regenerar con `python scripts/render-pilot-terrain.py` y las dependencias de Python Pillow, NumPy y Matplotlib.

**Sendero de las cumbres** usa Chinancocha, Orconcocha y Laguna 69 como puntos de referencia. **Travesía del valle** usa Chinancocha, Orconcocha y el Mirador Natural de Portachuelo. Los dos itinerarios repiten referencias del tramo de regreso. La correspondencia se define por identificador de itinerario y etapa en [panorama-pilot.ts](../src/components/tourism/panorama-pilot.ts), junto con las coordenadas, la cota y los créditos de la fotografía. La ubicación que se abre en Google Maps es la referencia del atractivo. El trazado y las condiciones meteorológicas del recorrido siguen siendo simulados.

## Encaje con OP01 y OP02

1. Para crear una alternativa, conservar una salida y una lista ordenada de etapas. Cada etapa tendrá coordenadas confirmadas y tiempo acumulado desde la salida. Un nombre o dirección puede sugerir la ubicación y un pin permite confirmarla o corregirla.
2. El backend resolverá con Brian el dominio, los ejes y la asignación espacial sobre la grilla de salida mediante la referencia del modelo. Con la hora prevista de paso determinará la hora válida, según la política que se acuerde con Evelyn y Brian. La consulta devolverá estado, celda y hora válida, además de temperatura, humedad y viento cuando haya muestra.
3. Etapas en la misma celda, con la misma hora válida y la misma corrida, comparten la muestra si se usa muestreo por celda. La elevación del punto se conserva por separado. Cualquier ajuste por altitud requiere una regla explícita del modelo y su validación. Para puntos fuera de dominio, horas fuera de horizonte o muestras ausentes se muestra el estado correspondiente.
4. El panorama se selecciona con un identificador, crédito y cobertura verificados por etapa. Si falta, se conservan las métricas y la ubicación, con una foto de referencia debidamente identificada cuando exista. La búsqueda por coordenadas y el guardado de alternativas quedan para la siguiente iteración.

## Uso de las fotografías

Las fotografías esféricas de Arroz Marisco se abren en 360Cities. Orconcocha y Laguna 69 cuentan con panoramas identificados por lugar. Chinancocha y Portachuelo tienen una foto de referencia del atractivo y un panorama publicado de la zona de Llanganuco, con la cobertura exacta indicada como pendiente. Las fotos que se ven en ARGON se distribuyen con la licencia indicada junto a cada foto.
