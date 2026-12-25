-- ARGON · Esquema PostgreSQL (UTF-8)
-- Incluye catálogo de rutas, trazabilidad de corridas/grillas y cuentas con control de acceso por rol.

CREATE TABLE IF NOT EXISTS usuarios (
  id            BIGSERIAL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  full_name     VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'operator')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_usuarios_role ON usuarios (role);

CREATE TABLE IF NOT EXISTS rutas_catalogo (
  id               BIGSERIAL PRIMARY KEY,
  codigo           VARCHAR(40) NOT NULL UNIQUE,
  nombre           VARCHAR(160) NOT NULL,
  descripcion      TEXT,
  tipo             VARCHAR(80) NOT NULL DEFAULT 'Recorrido',
  duracion_minutos INTEGER NOT NULL CHECK (duracion_minutos > 0),
  fuente           TEXT NOT NULL,
  verificada       BOOLEAN NOT NULL DEFAULT FALSE
);
COMMENT ON TABLE rutas_catalogo IS 'Recorridos de referencia compartidos. No almacena recorridos GPX personales.';

CREATE TABLE IF NOT EXISTS puntos_ruta_catalogo (
  ruta_id              BIGINT NOT NULL REFERENCES rutas_catalogo(id) ON DELETE CASCADE,
  orden                INTEGER NOT NULL CHECK (orden > 0),
  codigo               VARCHAR(40),
  nombre               VARCHAR(160),
  minutos_desde_salida INTEGER NOT NULL CHECK (minutos_desde_salida >= 0),
  latitud              DECIMAL(9,6) NOT NULL CHECK (latitud BETWEEN -90 AND 90),
  longitud             DECIMAL(9,6) NOT NULL CHECK (longitud BETWEEN -180 AND 180),
  elevacion_metros     DECIMAL(8,2),
  CONSTRAINT pk_puntos_ruta_catalogo PRIMARY KEY (ruta_id, orden)
);

CREATE TABLE IF NOT EXISTS corridas_pronostico (
  id                  BIGSERIAL PRIMARY KEY,
  version_modelo      VARCHAR(80) NOT NULL,
  huella_pesos_sha256 CHAR(64) NOT NULL,
  gfs_emitido_en_utc  TIMESTAMPTZ NOT NULL,
  generado_en_utc     TIMESTAMPTZ NOT NULL,
  fuente_emision      VARCHAR(20) NOT NULL DEFAULT 'estimada',
  motor               VARCHAR(20) NOT NULL DEFAULT 'mock-rules'
);
CREATE INDEX IF NOT EXISTS idx_corrida_ciclo_generacion ON corridas_pronostico (gfs_emitido_en_utc, generado_en_utc);
CREATE INDEX IF NOT EXISTS idx_corrida_version_pesos ON corridas_pronostico (version_modelo, huella_pesos_sha256);

CREATE TABLE IF NOT EXISTS pronosticos_horarios (
  corrida_id        BIGINT NOT NULL REFERENCES corridas_pronostico(id) ON DELETE CASCADE,
  hora_valida_utc   TIMESTAMPTZ NOT NULL,
  estado            VARCHAR(20) NOT NULL CHECK (estado IN ('completo', 'parcial')),
  archivo_resultado TEXT NOT NULL,
  CONSTRAINT pk_pronosticos_horarios PRIMARY KEY (corrida_id, hora_valida_utc)
);
CREATE INDEX IF NOT EXISTS idx_pronostico_hora_estado ON pronosticos_horarios (hora_valida_utc, estado);
