-- Módulo Finance (esquema fin): bancos, contabilidad, activos y cumplimiento.
BEGIN;
CREATE SCHEMA IF NOT EXISTS fin;

CREATE TABLE fin.cuenta_contable (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo             varchar(20)  NOT NULL UNIQUE,
    nombre             varchar(150) NOT NULL,
    codigo_agrupador   varchar(10)  NOT NULL,   -- Anexo 24
    naturaleza         char(1)      NOT NULL CHECK (naturaleza IN ('D','A')),
    padre_id           bigint       REFERENCES fin.cuenta_contable(id),
    acepta_movimientos boolean      NOT NULL DEFAULT true,
    activa             boolean      NOT NULL DEFAULT true
);

CREATE TABLE fin.cuenta_bancaria (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre        varchar(150)  NOT NULL,
    tipo          varchar(7)    NOT NULL CHECK (tipo IN ('BANCO','CAJA','TARJETA')),
    ultimos       varchar(4),
    saldo_inicial numeric(14,2) NOT NULL DEFAULT 0,
    cuenta_id     bigint        REFERENCES fin.cuenta_contable(id),
    activa        boolean       NOT NULL DEFAULT true
);

CREATE TABLE fin.regla_contable (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    evento     varchar(40) NOT NULL,
    concepto   varchar(40) NOT NULL,
    movimiento char(1)     NOT NULL CHECK (movimiento IN ('C','A')),
    cuenta_id  bigint      NOT NULL REFERENCES fin.cuenta_contable(id),
    UNIQUE (evento, concepto, movimiento)
);

CREATE TABLE fin.periodo_contable (
    anio    smallint    NOT NULL,
    mes     smallint    NOT NULL CHECK (mes BETWEEN 1 AND 12),
    estatus varchar(8)  NOT NULL DEFAULT 'ABIERTO' CHECK (estatus IN ('ABIERTO','CERRADO')),
    PRIMARY KEY (anio, mes)
);

CREATE TABLE fin.poliza (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    folio       varchar(30)  NOT NULL UNIQUE,
    fecha       date         NOT NULL,
    tipo        varchar(7)   NOT NULL CHECK (tipo IN ('INGRESO','EGRESO','DIARIO')),
    concepto    varchar(300) NOT NULL,
    origen_tipo varchar(40),
    origen_id   bigint,
    creado_en   timestamptz  NOT NULL DEFAULT now(),
    creado_por  varchar(256) NOT NULL
);
CREATE UNIQUE INDEX ux_poliza_origen ON fin.poliza (origen_tipo, origen_id) WHERE origen_id IS NOT NULL;

CREATE TABLE fin.poliza_detalle (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    poliza_id    bigint        NOT NULL REFERENCES fin.poliza(id),
    cuenta_id    bigint        NOT NULL REFERENCES fin.cuenta_contable(id),
    cargo        numeric(14,2) NOT NULL DEFAULT 0 CHECK (cargo >= 0),
    abono        numeric(14,2) NOT NULL DEFAULT 0 CHECK (abono >= 0),
    uuid_cfdi    uuid,
    centro_costo varchar(30),
    CHECK ((cargo = 0) <> (abono = 0))
);
CREATE INDEX ix_poliza_detalle_cuenta ON fin.poliza_detalle (cuenta_id);

CREATE FUNCTION fin.fn_poliza_cuadrada() RETURNS trigger AS $$
DECLARE
    v_poliza bigint;
    v_dif    numeric;
BEGIN
    IF TG_OP = 'DELETE' THEN v_poliza := OLD.poliza_id; ELSE v_poliza := NEW.poliza_id; END IF;
    SELECT COALESCE(SUM(cargo) - SUM(abono), 0) INTO v_dif FROM fin.poliza_detalle WHERE poliza_id = v_poliza;
    IF v_dif <> 0 THEN
        RAISE EXCEPTION 'La póliza % no está cuadrada (diferencia %)', v_poliza, v_dif;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_poliza_cuadrada
    AFTER INSERT OR UPDATE OR DELETE ON fin.poliza_detalle
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION fin.fn_poliza_cuadrada();

CREATE TABLE fin.activo_fijo (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    descripcion      varchar(200)  NOT NULL,
    equipo_id        bigint,                         -- cat.equipo
    unidad_movil_id  bigint,                         -- cat.unidad_movil
    comprobante_id   bigint,                         -- gas.comprobante_recibido
    fecha_inicio_uso date          NOT NULL,
    monto_original   numeric(14,2) NOT NULL CHECK (monto_original > 0),
    monto_deducible  numeric(14,2) NOT NULL CHECK (monto_deducible >= 0),
    porcentaje_anual numeric(5,2)  NOT NULL CHECK (porcentaje_anual > 0 AND porcentaje_anual <= 100),
    fecha_baja       date,
    CHECK (monto_deducible <= monto_original)
);

CREATE TABLE fin.documento_cumplimiento (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tipo        varchar(30) NOT NULL,
    cliente_id  bigint,
    empleado_id bigint,
    emitido_el  date        NOT NULL,
    vence_el    date,
    archivo_url varchar(500),
    CHECK (vence_el IS NULL OR vence_el >= emitido_el)
);
COMMIT;
