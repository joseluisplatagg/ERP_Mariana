-- Módulo Sales (esquema ven). Diseño de referencia para las migraciones EF.
-- Ids de cat y fac SIN llave foránea. Precio, tasa y descripción se copian al confirmar.
BEGIN;
CREATE SCHEMA IF NOT EXISTS ven;

-- Fase A: venta al público y caja
CREATE TABLE ven.caja_turno (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario        varchar(256)  NOT NULL,
    abierto_en     timestamptz   NOT NULL DEFAULT now(),
    fondo_inicial  numeric(14,2) NOT NULL CHECK (fondo_inicial >= 0),
    cerrado_en     timestamptz,
    efectivo_contado numeric(14,2),
    diferencia     numeric(14,2)
);
CREATE UNIQUE INDEX ux_caja_abierta ON ven.caja_turno (usuario) WHERE cerrado_en IS NULL;

CREATE TABLE ven.venta (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    folio            varchar(30)   NOT NULL UNIQUE,
    caja_turno_id    bigint        NOT NULL REFERENCES ven.caja_turno(id),
    cliente_id       bigint,                             -- nulo = público en general
    tipo_vehiculo_id bigint        NOT NULL,
    estatus          varchar(10)   NOT NULL DEFAULT 'PAGADA' CHECK (estatus IN ('PAGADA','CANCELADA')),
    subtotal         numeric(14,2) NOT NULL,
    descuento        numeric(14,2) NOT NULL DEFAULT 0,
    iva              numeric(14,2) NOT NULL,
    total            numeric(14,2) NOT NULL,
    factura_id       bigint,                             -- fac.facturas
    motivo_cancelacion varchar(300),
    creado_en        timestamptz   NOT NULL DEFAULT now(),
    creado_por       varchar(256)  NOT NULL,
    actualizado_en   timestamptz,
    actualizado_por  varchar(256),
    CHECK (estatus <> 'CANCELADA' OR motivo_cancelacion IS NOT NULL)
);

CREATE TABLE ven.venta_detalle (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    venta_id        bigint        NOT NULL REFERENCES ven.venta(id),
    servicio_id     bigint        NOT NULL,
    descripcion     varchar(300)  NOT NULL,
    cantidad        numeric(14,4) NOT NULL CHECK (cantidad > 0),
    precio_unitario numeric(14,2) NOT NULL CHECK (precio_unitario >= 0),
    descuento       numeric(14,2) NOT NULL DEFAULT 0 CHECK (descuento >= 0),
    tasa_iva        numeric(5,4)  NOT NULL
);

CREATE TABLE ven.venta_pago (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    venta_id   bigint        NOT NULL REFERENCES ven.venta(id),
    forma_pago char(2)       NOT NULL,
    importe    numeric(14,2) NOT NULL CHECK (importe > 0),
    referencia varchar(100)
);

-- Fase B: órdenes de servicio
CREATE TABLE ven.orden_servicio (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    folio            varchar(30)   NOT NULL UNIQUE,
    cliente_id       bigint        NOT NULL,
    sucursal_id      bigint,
    modalidad_id     bigint        NOT NULL,
    unidad_movil_id  bigint,
    bahia_id         bigint,
    tipo_vehiculo_id bigint        NOT NULL,
    vin              varchar(17)   CHECK (vin IS NULL OR length(vin) = 17),
    placas           varchar(12),
    numero_economico varchar(30),
    orden_compra     varchar(50),
    estatus          char(3)       NOT NULL DEFAULT 'REG'
                     CHECK (estatus IN ('REG','REC','PRO','CAL','RET','TER','ENT','FAC','CAN')),
    motivo_id        bigint,
    subtotal         numeric(14,2) NOT NULL DEFAULT 0,
    descuento        numeric(14,2) NOT NULL DEFAULT 0,
    iva              numeric(14,2) NOT NULL DEFAULT 0,
    total            numeric(14,2) NOT NULL DEFAULT 0,
    factura_id       bigint,
    creado_en        timestamptz   NOT NULL DEFAULT now(),
    creado_por       varchar(256)  NOT NULL,
    actualizado_en   timestamptz,
    actualizado_por  varchar(256),
    CHECK (estatus <> 'CAN' OR motivo_id IS NOT NULL)
);
CREATE INDEX ix_orden_cliente ON ven.orden_servicio (cliente_id, creado_en);

CREATE TABLE ven.orden_detalle (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    orden_id         bigint        NOT NULL REFERENCES ven.orden_servicio(id),
    servicio_id      bigint        NOT NULL,
    paquete_id       bigint,
    descripcion      varchar(300)  NOT NULL,
    cantidad         numeric(14,4) NOT NULL DEFAULT 1 CHECK (cantidad > 0),
    precio_unitario  numeric(14,2) NOT NULL CHECK (precio_unitario >= 0),
    descuento        numeric(14,2) NOT NULL DEFAULT 0 CHECK (descuento >= 0),
    tasa_iva         numeric(5,4)  NOT NULL,
    minutos_estandar integer       CHECK (minutos_estandar > 0),
    autorizado_por   varchar(256)
);

CREATE TABLE ven.orden_estatus_log (
    id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    orden_id  bigint       NOT NULL REFERENCES ven.orden_servicio(id),
    estatus   char(3)      NOT NULL,
    motivo_id bigint,
    fecha     timestamptz  NOT NULL DEFAULT now(),
    usuario   varchar(256) NOT NULL
);

CREATE TABLE ven.orden_operario (
    orden_detalle_id bigint       NOT NULL REFERENCES ven.orden_detalle(id),
    empleado_id      bigint       NOT NULL,
    porcentaje       numeric(5,2) NOT NULL CHECK (porcentaje > 0 AND porcentaje <= 100),
    inicio           timestamptz,
    fin              timestamptz,
    PRIMARY KEY (orden_detalle_id, empleado_id),
    CHECK (fin IS NULL OR inicio IS NULL OR fin >= inicio)
);

CREATE TABLE ven.orden_inspeccion (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    orden_id          bigint       NOT NULL REFERENCES ven.orden_servicio(id),
    momento           varchar(7)   NOT NULL CHECK (momento IN ('ENTRADA','SALIDA')),
    checklist_item_id bigint       NOT NULL,
    tipo_danio_id     bigint,
    observacion       varchar(500),
    foto_url          varchar(500),
    firmado_por       varchar(200)
);
COMMIT;
