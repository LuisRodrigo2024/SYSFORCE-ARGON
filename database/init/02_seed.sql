-- Carga inicial idempotente del catálogo de referencia (Quebrada de Llanganuco, Huascarán)
-- UTF-8

INSERT INTO rutas_catalogo (codigo, nombre, descripcion, tipo, duracion_minutos, fuente, verificada)
VALUES
  (
    'demo-ridge',
    'Sendero de las cumbres',
    'De la Laguna Chinancocha a la Laguna 69, pasando por Orconcocha, y retorno.',
    'Caminata de altura',
    360,
    'Itinerario de referencia ARGON en la Quebrada de Llanganuco. Coordenadas y cotas de MINCETUR (inventario turístico); tiempos de paso estimados por el equipo.',
    TRUE
  ),
  (
    'demo-valley',
    'Travesía del valle',
    'Del valle de Llanganuco al Mirador Natural de Portachuelo y retorno.',
    'Recorrido de naturaleza',
    270,
    'Itinerario de referencia ARGON en la Quebrada de Llanganuco. Coordenadas y cotas de MINCETUR (inventario turístico); tiempos de paso estimados por el equipo.',
    TRUE
  )
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO puntos_ruta_catalogo (ruta_id, orden, codigo, nombre, minutos_desde_salida, latitud, longitud, elevacion_metros)
SELECT r.id, v.orden, v.codigo, v.nombre, v.minutos, v.lat, v.lon, v.elev
FROM rutas_catalogo r
CROSS JOIN (
  VALUES
    (1, 'r1', 'Punto de partida', 0, -9.075358, -77.646014, 3820.00),
    (2, 'r-ascent', 'Ladera de ascenso', 75, -9.060900, -77.628200, 3855.00),
    (3, 'r2', 'Paso de altura', 180, -9.010526, -77.612097, 4604.00),
    (4, 'r-descent', 'Mirador de retorno', 270, -9.060900, -77.628200, 3855.00),
    (5, 'r3', 'Retorno', 360, -9.075358, -77.646014, 3820.00)
) AS v(orden, codigo, nombre, minutos, lat, lon, elev)
WHERE r.codigo = 'demo-ridge'
ON CONFLICT (ruta_id, orden) DO NOTHING;

INSERT INTO puntos_ruta_catalogo (ruta_id, orden, codigo, nombre, minutos_desde_salida, latitud, longitud, elevacion_metros)
SELECT r.id, v.orden, v.codigo, v.nombre, v.minutos, v.lat, v.lon, v.elev
FROM rutas_catalogo r
CROSS JOIN (
  VALUES
    (1, 'v1', 'Inicio del valle', 0, -9.075358, -77.646014, 3820.00),
    (2, 'v-ascent', 'Tramo del valle', 60, -9.060900, -77.628200, 3855.00),
    (3, 'v2', 'Mirador', 135, -9.043326, -77.597419, 4580.00),
    (4, 'v-descent', 'Tramo de regreso', 210, -9.060900, -77.628200, 3855.00),
    (5, 'v3', 'Retorno', 270, -9.075358, -77.646014, 3820.00)
) AS v(orden, codigo, nombre, minutos, lat, lon, elev)
WHERE r.codigo = 'demo-valley'
ON CONFLICT (ruta_id, orden) DO NOTHING;
