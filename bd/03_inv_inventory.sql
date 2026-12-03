-- Módulo Inventory (esquema inv). Diseño de referencia para las migraciones EF.
-- Reglas y cálculos: ../Especificacion_Backend_Inventario.md
-- Ids de cat y ven SIN llave foránea. Cantidades en unidad de consumo. Requiere PostgreSQL 15+.
-- La concurrencia usa la columna de sistema xmin, como en Catalogs.
BEGIN;
CREATE SCHEMA IF NOT EXISTS inv;

CREATE TABLE inv.lote (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    producto_id     bigint        NOT NULL,
    numero          varchar(50)   NOT NULL,
    caducidad       date,
    bloqueado       boolean       NOT NULL DEFAULT false,
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL,
    actualizado_en  timestamptz,
    actualizado_por varchar(256),
    UNIQUE (producto_id, numero)
);

CREATE TABLE inv.existencia (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    producto_id    bigint        NOT NULL,
    almacen_id     bigint        NOT NULL,
    lote_id        bigint        REFERENCES inv.lote(id),
    cantidad       numeric(14,4) NOT NULL DEFAULT 0 CHECK (cantidad >= 0),
    actualizado_en timestamptz   NOT NULL DEFAULT now(),
    UNIQUE NULLS NOT DISTINCT (producto_id, almacen_id, lote_id)
);

CREATE TABLE inv.costo_producto (
    producto_id    bigint        PRIMARY KEY,
    costo_promedio numeric(18,6) NOT NULL CHECK (costo_promedio >= 0),
    ultimo_costo   numeric(18,6) NOT NULL CHECK (ultimo_costo >= 0),
    actualizado_en timestamptz   NOT NULL DEFAULT now()
);

CREATE TABLE inv.compra (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    folio           varchar(30)   NOT NULL UNIQUE,
    proveedor_id    bigint        NOT NULL,
    almacen_id      bigint        NOT NULL,
    fecha           date          NOT NULL,
    uuid_fiscal     uuid          UNIQUE,
    estatus         varchar(10)   NOT NULL DEFAULT 'BORRADOR' CHECK (estatus IN ('BORRADOR','RECIBIDA','CANCELADA')),
    subtotal        numeric(14,2) NOT NULL DEFAULT 0,
    iva             numeric(14,2) NOT NULL DEFAULT 0,
    total           numeric(14,2) NOT NULL DEFAULT 0,
    recibido_en     timestamptz,
    recibido_por    varchar(256),
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL,
    actualizado_en  timestamptz,
    actualizado_por varchar(256)
);

CREATE TABLE inv.compra_detalle (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    compra_id       bigint        NOT NULL REFERENCES inv.compra(id),
    producto_id     bigint        NOT NULL,
    lote_id         bigint        REFERENCES inv.lote(id),            -- se asigna al recibir
    cantidad_compra numeric(14,4) NOT NULL CHECK (cantidad_compra > 0),
    factor          numeric(14,4) NOT NULL CHECK (factor > 0),        -- copia
    precio_unitario numeric(18,6) NOT NULL CHECK (precio_unitario >= 0), -- por unidad de compra, sin IVA acreditable
    costo_unitario  numeric(18,6) NOT NULL CHECK (costo_unitario >= 0),  -- por unidad de consumo
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL,
    actualizado_en  timestamptz,
    actualizado_por varchar(256)
);

CREATE TABLE inv.conteo (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    almacen_id      bigint        NOT NULL,
    fecha_corte     timestamptz   NOT NULL DEFAULT now(),
    estatus         varchar(10)   NOT NULL DEFAULT 'ABIERTO' CHECK (estatus IN ('ABIERTO','CAPTURADO','APLICADO','CANCELADO')),
    capturado_por   varchar(256),                         -- el último que capturó
    capturadores    text[]        NOT NULL DEFAULT '{}',  -- todos: ninguno puede aprobar
    aprobado_por    varchar(256),
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL,
    actualizado_en  timestamptz,
    actualizado_por varchar(256),
    CHECK (aprobado_por IS NULL OR (aprobado_por IS DISTINCT FROM capturado_por AND NOT (aprobado_por = ANY (capturadores))))
);
CREATE UNIQUE INDEX ux_conteo_abierto ON inv.conteo (almacen_id) WHERE estatus IN ('ABIERTO','CAPTURADO');

CREATE TABLE inv.conteo_detalle (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conteo_id          bigint        NOT NULL REFERENCES inv.conteo(id),
    producto_id        bigint        NOT NULL,
    lote_id            bigint        REFERENCES inv.lote(id),
    cantidad_sistema   numeric(14,4) NOT NULL CHECK (cantidad_sistema >= 0),
    cantidad_pendiente numeric(14,4) NOT NULL DEFAULT 0 CHECK (cantidad_pendiente >= 0),
    cantidad_contada   numeric(14,4) CHECK (cantidad_contada >= 0),
    costo_unitario     numeric(18,6) NOT NULL CHECK (costo_unitario >= 0),
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL,
    actualizado_en  timestamptz,
    actualizado_por varchar(256),
    UNIQUE NULLS NOT DISTINCT (conteo_id, producto_id, lote_id)
);

CREATE TABLE inv.movimiento (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    folio              varchar(30)  NOT NULL UNIQUE,
    fecha              timestamptz  NOT NULL DEFAULT now(),
    tipo               varchar(12)  NOT NULL CHECK (tipo IN ('ENTRADA','SALIDA','TRASPASO','CONSUMO','MERMA','AJUSTE')),
    estatus            varchar(12)  NOT NULL DEFAULT 'APLICADO' CHECK (estatus IN ('EN_TRANSITO','APLICADO','REVERTIDO')),
    almacen_origen_id  bigint,
    almacen_destino_id bigint,
    motivo_id          bigint,
    empleado_id        bigint,                              -- dotación o responsable
    compra_id          bigint       REFERENCES inv.compra(id),
    conteo_id          bigint       REFERENCES inv.conteo(id),
    revierte_id        bigint       UNIQUE REFERENCES inv.movimiento(id),
    origen_tipo        varchar(30),                         -- COMPRA, ORDEN, VENTA, CONTEO, SALDO_INICIAL, MANUAL
    origen_id          bigint,
    llave_idempotencia varchar(100) UNIQUE,
    observaciones      varchar(500),
    recibido_en        timestamptz,
    recibido_por       varchar(256),
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL,
    actualizado_en  timestamptz,
    actualizado_por varchar(256),
    CHECK (almacen_origen_id IS NOT NULL OR almacen_destino_id IS NOT NULL),
    CHECK (almacen_origen_id IS DISTINCT FROM almacen_destino_id),
    CHECK (tipo <> 'TRASPASO' OR (almacen_origen_id IS NOT NULL AND almacen_destino_id IS NOT NULL)),
    CHECK (tipo NOT IN ('MERMA','AJUSTE') OR motivo_id IS NOT NULL)
);
CREATE INDEX ix_movimiento_origen ON inv.movimiento (origen_tipo, origen_id);

CREATE TABLE inv.consumo (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    origen_tipo        varchar(5)    NOT NULL CHECK (origen_tipo IN ('ORDEN','VENTA')),
    origen_id          bigint        NOT NULL,
    origen_detalle_id  bigint        NOT NULL,
    tipo_vehiculo_id   bigint        NOT NULL,              -- copia
    servicio_id        bigint        NOT NULL,              -- copia
    cantidad_servicio  numeric(14,4) NOT NULL DEFAULT 1 CHECK (cantidad_servicio > 0), -- cantidad del renglón
    producto_id        bigint        NOT NULL,
    almacen_id         bigint        NOT NULL,
    servicio_insumo_id bigint,                              -- línea de receta aplicada
    clase              varchar(10)   NOT NULL CHECK (clase IN ('RECETA','OPCIONAL','EXTRA','RETRABAJO')),
    estatus            varchar(20)   NOT NULL DEFAULT 'APLICADO'
                       CHECK (estatus IN ('APLICADO','PENDIENTE','CERRADO_POR_CONTEO','REVERTIDO')),
    motivo_id          bigint,
    cantidad_teorica   numeric(14,4) NOT NULL DEFAULT 0 CHECK (cantidad_teorica >= 0),
    cantidad_real      numeric(14,4) CHECK (cantidad_real >= 0),
    cantidad_pendiente numeric(14,4) NOT NULL DEFAULT 0 CHECK (cantidad_pendiente >= 0),
    costo_unitario     numeric(18,6) NOT NULL CHECK (costo_unitario >= 0),
    tolerancia_pct     numeric(5,2)  NOT NULL DEFAULT 0 CHECK (tolerancia_pct BETWEEN 0 AND 100),
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL,
    actualizado_en  timestamptz,
    actualizado_por varchar(256),
    CHECK (clase <> 'RETRABAJO' OR motivo_id IS NOT NULL),
    CHECK (clase <> 'EXTRA' OR motivo_id IS NOT NULL)
);
CREATE UNIQUE INDEX ux_consumo_receta ON inv.consumo (origen_tipo, origen_detalle_id, producto_id) WHERE clase = 'RECETA';
CREATE INDEX ix_consumo_pendiente ON inv.consumo (almacen_id, producto_id, creado_en) WHERE estatus = 'PENDIENTE';

CREATE TABLE inv.movimiento_detalle (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    movimiento_id  bigint        NOT NULL REFERENCES inv.movimiento(id),
    producto_id    bigint        NOT NULL,
    lote_id        bigint        REFERENCES inv.lote(id),
    consumo_id     bigint        REFERENCES inv.consumo(id),
    cantidad       numeric(14,4) NOT NULL CHECK (cantidad > 0),
    costo_unitario numeric(18,6) NOT NULL CHECK (costo_unitario >= 0),
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL
);
CREATE INDEX ix_movimiento_detalle_producto ON inv.movimiento_detalle (producto_id, movimiento_id);

CREATE TABLE inv.uso_reutilizable (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    consumo_id    bigint        NOT NULL UNIQUE REFERENCES inv.consumo(id),
    usos          integer       NOT NULL CHECK (usos > 0),
    costo_por_uso numeric(18,6) NOT NULL CHECK (costo_por_uso >= 0),
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL
);

CREATE TABLE inv.preparacion (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    almacen_id      bigint        NOT NULL,
    producto_id     bigint        NOT NULL,
    lote_id         bigint        REFERENCES inv.lote(id),
    concentrado     numeric(14,4) NOT NULL CHECK (concentrado > 0),
    dilucion        varchar(20)   NOT NULL,
    solucion_litros numeric(14,4) NOT NULL CHECK (solucion_litros > 0),
    empleado_id     bigint        NOT NULL,
    creado_en       timestamptz   NOT NULL DEFAULT now(),
    creado_por      varchar(256)  NOT NULL
);

CREATE TABLE inv.evento_fallido (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    evento         varchar(60)   NOT NULL,
    origen_tipo    varchar(5)    NOT NULL,
    origen_id      bigint        NOT NULL,
    datos          jsonb         NOT NULL,
    error          varchar(1000) NOT NULL,
    intentos       integer       NOT NULL DEFAULT 1,
    resuelto_en    timestamptz,
    creado_en      timestamptz   NOT NULL DEFAULT now(),
    actualizado_en timestamptz
);
COMMIT;
