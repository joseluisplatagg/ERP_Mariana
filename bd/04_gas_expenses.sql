-- Módulo Expenses (esquema gas): gastos, comprobantes recibidos y cuentas por pagar.
BEGIN;
CREATE SCHEMA IF NOT EXISTS gas;

CREATE TABLE gas.categoria (
    id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    codigo varchar(20)  NOT NULL UNIQUE,
    nombre varchar(150) NOT NULL,
    activo boolean      NOT NULL DEFAULT true
);

CREATE TABLE gas.comprobante_recibido (
    id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid_fiscal         uuid          UNIQUE,
    categoria_id        bigint        NOT NULL REFERENCES gas.categoria(id),
    proveedor_id        bigint,                          -- cat.proveedor
    fecha               date          NOT NULL,
    vence_el            date,
    concepto            varchar(300)  NOT NULL,
    subtotal            numeric(14,2) NOT NULL CHECK (subtotal >= 0),
    iva                 numeric(14,2) NOT NULL DEFAULT 0,
    retencion_isr       numeric(14,2) NOT NULL DEFAULT 0,
    retencion_iva       numeric(14,2) NOT NULL DEFAULT 0,
    total               numeric(14,2) NOT NULL CHECK (total >= 0),
    metodo_pago         char(3)       CHECK (metodo_pago IN ('PUE','PPD')),
    forma_pago          char(2),
    es_combustible      boolean       NOT NULL DEFAULT false,
    deducible           boolean       NOT NULL,
    motivo_no_deducible varchar(300),
    archivo_xml_url     varchar(500),
    origen_tipo         varchar(30),                     -- COMPRA, DESTAJO, MANUAL
    origen_id           bigint,
    creado_en           timestamptz   NOT NULL DEFAULT now(),
    creado_por          varchar(256)  NOT NULL,
    actualizado_en      timestamptz,
    actualizado_por     varchar(256),
    CHECK (deducible OR motivo_no_deducible IS NOT NULL),
    CHECK (NOT deducible OR uuid_fiscal IS NOT NULL),
    CHECK (NOT (deducible AND COALESCE(forma_pago, '') = '01' AND (es_combustible OR total > 2000)))
);
CREATE UNIQUE INDEX ux_comprobante_origen ON gas.comprobante_recibido (origen_tipo, origen_id) WHERE origen_id IS NOT NULL;

CREATE TABLE gas.pago (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    comprobante_id     bigint        NOT NULL REFERENCES gas.comprobante_recibido(id),
    fecha              date          NOT NULL,
    importe            numeric(14,2) NOT NULL CHECK (importe > 0),
    forma_pago         char(2)       NOT NULL,
    cuenta_bancaria_id bigint,                           -- fin.cuenta_bancaria
    referencia         varchar(100),
    creado_por         varchar(256)  NOT NULL
);
COMMIT;
