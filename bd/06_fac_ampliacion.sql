-- Ampliación del módulo Billing (esquema fac, ya existe): cobranza y complemento de pago.
-- Requiere fac.facturas, creada por las migraciones de Billing.
BEGIN;
CREATE TABLE fac.pago_cliente (
    id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cliente_id         bigint        NOT NULL,
    fecha              date          NOT NULL,
    forma_pago         char(2)       NOT NULL,
    importe            numeric(18,2) NOT NULL CHECK (importe > 0),
    cuenta_bancaria_id bigint,
    referencia         varchar(100),
    uuid_rep           uuid          UNIQUE,
    creado_en          timestamptz   NOT NULL DEFAULT now(),
    creado_por         varchar(256)  NOT NULL,
    actualizado_en     timestamptz,
    actualizado_por    varchar(256)
);

CREATE TABLE fac.pago_aplicacion (
    pago_id       bigint        NOT NULL REFERENCES fac.pago_cliente(id),
    factura_id    bigint        NOT NULL REFERENCES fac.facturas(id),
    importe       numeric(18,2) NOT NULL CHECK (importe > 0),
    retencion_isr numeric(18,2) NOT NULL DEFAULT 0 CHECK (retencion_isr >= 0),
    PRIMARY KEY (pago_id, factura_id)
);
COMMIT;
