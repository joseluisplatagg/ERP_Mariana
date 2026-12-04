# Especificación Backend: contabilidad y flujo de efectivo (Finance A)

**Fecha:** 04-dic-2026
**Estado:** propuesta de contratos. **Nada de esto existe todavía en la API.**
**Revisado en la API:** `main`, commit `4603a92`.
**Desarrolla:** el paso 9 de [Instrucciones por módulo](Instrucciones_Backend_Por_Modulo.md), cuyas reglas para todos los módulos siguen aplicando.
**Referencias:** [bd/05_fin_finance.sql](bd/05_fin_finance.sql) y la sección 2.2 del [desglose](Desglose_Contable_Fiscal_Nomina_Pantallas_BD.md).
**Los criterios contables y fiscales de este documento están por validar con el contador.**

---

## 1. Qué hay hoy

| Pieza | Estado en la API |
|---|---|
| Módulo `Finance` (`fin`), cuentas, pólizas, periodos, reportes | **No existen** |
| `PermissionCatalog` | El módulo `finanzas` está en la lista; faltan las constantes `Finanzas.*` |
| Compras | Inventory publica `PurchaseReceivedEvent` y `PurchaseCancelledEvent` |
| Consumo | Inventory publica `StockConsumedEvent`; **no hay evento de reversa del consumo** |
| Ventas | En `main` los eventos no traen importes ni forma de pago y nadie los publica. La rama `claude/sales-module-eb7643` (commit `a1ce0b0`) tiene un módulo `Sales` sin integrar; los eventos de venta siguen sin importes |
| Facturación | Billing no publica eventos; no hay cobros ni complemento de pago |
| Nómina, gastos, tesorería, activos | Sin módulo o sin eventos |

En el front, `/accountingModule` y `/cashFlow` calculan sus reportes de **pólizas de ejemplo** (`accounting/exampleData.js`) y lo advierten en pantalla.

---

## 2. Cambios propuestos al modelo

| Falta en `bd/05` | Consecuencia si no se agrega |
|---|---|
| Actividad de flujo por cuenta | No se puede separar operación, inversión y financiamiento |
| Reversa de póliza | La corrección con póliza inversa no queda ligada a la original |
| Quién y cuándo cerró el periodo | El cierre no es auditable |
| Eventos sin regla o con falla | "Queda pendiente visible" no tiene dónde quedar |
| Partidas programadas | El flujo proyectado no tiene fuente para lo que ningún módulo conoce (renta, préstamo, impuestos estimados) |
| Póliza sin renglones | El disparador solo actúa sobre el detalle: validar en el dominio que haya al menos dos renglones |

```sql
ALTER TABLE fin.cuenta_contable
    ADD actividad_flujo varchar(15) NOT NULL DEFAULT 'OPERACION'
        CHECK (actividad_flujo IN ('OPERACION','INVERSION','FINANCIAMIENTO'));

ALTER TABLE fin.poliza
    ADD reversa_de_id      bigint UNIQUE REFERENCES fin.poliza(id),
    ADD llave_idempotencia varchar(80) UNIQUE;               -- pólizas manuales

ALTER TABLE fin.periodo_contable
    ADD cerrado_en  timestamptz,
    ADD cerrado_por varchar(256);

CREATE TABLE fin.evento_pendiente (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    evento      varchar(40)  NOT NULL,
    origen_tipo varchar(40)  NOT NULL,
    origen_id   bigint       NOT NULL,
    fecha       date         NOT NULL,
    datos       jsonb        NOT NULL,
    motivo      varchar(500) NOT NULL,
    resuelto_en timestamptz,
    UNIQUE (evento, origen_tipo, origen_id)
);

CREATE TABLE fin.flujo_programado (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fecha       date          NOT NULL,
    categoria   varchar(10)   NOT NULL CHECK (categoria IN ('COBRO','NOMINA','IMPUESTOS','PAGO','DEUDA')),
    concepto    varchar(200)  NOT NULL,
    importe     numeric(14,2) NOT NULL CHECK (importe <> 0),  -- positivo entra, negativo sale
    es_estimado boolean       NOT NULL DEFAULT true,
    liquidado_en date,
    creado_por  varchar(256)  NOT NULL
);
```

`ux_poliza_origen` permite una póliza por (`origen_tipo`, `origen_id`): la emisión, la cancelación y cada cobro necesitan un `origen_tipo` distinto.

---

## 3. Reglas

1. Los saldos no se capturan ni se editan: todo sale de pólizas. Los saldos iniciales son una póliza con `originType = SALDO_INICIAL`.
2. Cargos = abonos; cada renglón lleva solo cargo o solo abono, mayor a cero; solo cuentas que aceptan movimientos y están activas.
3. Una póliza no se modifica ni se borra. Se corrige con su reversa, fechada en un periodo abierto.
4. Un periodo cerrado no admite pólizas. Se cierra en orden y solo si no tiene eventos pendientes.
5. Folio consecutivo por tipo y mes, asignado por el servidor.
6. El código agrupador (Anexo 24) define el rubro del reporte: 100–149 activo circulante, 150–199 no circulante, 200–249 pasivo a corto plazo, 250–299 a largo plazo, 300–399 capital, 400–499 ingresos, 500–599 costos, 600–699 gastos (611 impuesto sobre la renta), 700–799 resultado financiero. Efectivo: 101 y 102. Validar contra el catálogo vigente.
7. Sin póliza de cierre anual, el balance muestra el resultado acumulado dentro del capital.
8. Flujo (método directo): en las pólizas que tocan efectivo, cada contrapartida aporta `abono − cargo` y se clasifica por la actividad de su cuenta. La carga de saldos iniciales cuenta como saldo, no como flujo.
9. ISR, PTU e IVA solo aparecen si una póliza los registra. El sistema no los estima en los reportes.

---

## 4. API

Prefijo `/api/v1`, sobre común y paginación como en los demás módulos. Ver: `finanzas.ver`; alta: `finanzas.crear`; el resto: `finanzas.editar`.

| Método y ruta | Uso |
|---|---|
| `GET /ledger-accounts` · `GET /ledger-accounts/{id}` | Catálogo de cuentas |
| `POST /ledger-accounts` · `PUT /ledger-accounts/{id}` | Alta y cambio; inactivar en vez de borrar |
| `GET/POST/PUT /bank-accounts` | Cuentas de banco, caja y tarjeta |
| `GET/POST/PUT /accounting-rules` | Evento + concepto + movimiento → cuenta |
| `GET /journal-entries?from&to&type&accountId&originType&page&pageSize` | Pólizas con renglones |
| `GET /journal-entries/{id}` | Detalle |
| `POST /journal-entries` | Póliza manual (con `idempotencyKey`) |
| `POST /journal-entries/{id}/reverse` | `{ date, reason }` |
| `GET /accounting-periods` · `POST /accounting-periods/{year}/{month}/close` | Periodos y cierre |
| `GET /accounting-events/pending` · `POST /accounting-events/{id}/retry` | Eventos sin póliza |
| `GET /finance-reports/trial-balance?from&to` | Balanza |
| `GET /finance-reports/balance-sheet?to` | Balance general |
| `GET /finance-reports/income-statement?from&to` | Estado de resultados |
| `GET /finance-reports/cash-flow?from&to` | Flujo real del periodo |
| `GET /finance-reports/cash-flow/weekly?cutoff&weeks=13` | Flujo real por semana |
| `GET /finance-reports/cash-flow/projection?cutoff&weeks=13` | Proyección |
| `GET /finance-reports/ledger?accountId&from&to` | Auxiliar de una cuenta |
| `GET/POST/PUT/DELETE /scheduled-cash-flows` | Partidas programadas |

Los reportes se calculan en el servidor: con meses de operación no es viable bajar todas las pólizas al navegador. El front ya tiene el cálculo en `accounting/ledger.js`, que sirve de referencia y de caso de comparación.

### 4.1 Formas

```jsonc
// Cuenta
{ "id": 1, "code": "501.01", "name": "Costo del servicio: insumos", "satGroupingCode": "501.01",
  "nature": "D", "cashFlowActivity": "OPERACION", "parentId": null, "acceptsEntries": true, "isActive": true }

// Póliza
{ "id": 10, "folio": "D-2026-11-0001", "date": "2026-11-20", "type": "DIARIO", "concept": "Factura PPD",
  "originType": "FACTURA", "originId": 55, "reversalOfId": null,
  "lines": [ { "accountId": 3, "accountCode": "105", "debit": 1160.00, "credit": 0, "fiscalUuid": null, "costCenter": null } ] }

// GET trial-balance (saldos con signo: positivo deudor)
{ "from": "2026-11-01", "to": "2026-11-30",
  "rows": [ { "accountId": 3, "code": "105", "name": "Clientes", "satGroupingCode": "105",
              "initial": 0, "debit": 1160.00, "credit": 0, "final": 1160.00 } ],
  "totals": { "initialDebit": 0, "initialCredit": 0, "debit": 0, "credit": 0, "finalDebit": 0, "finalCredit": 0 } }

// GET balance-sheet
{ "to": "2026-11-30",
  "assetSections": [ { "title": "Activo circulante", "total": 0, "items": [ { "code": "101", "name": "Caja", "amount": 0 } ] } ],
  "claimSections": [], "assets": 0, "liabilities": 0, "equity": 0, "accumulatedResult": 0, "difference": 0 }

// GET income-statement: cada sección con la forma anterior
{ "revenue": {}, "costs": {}, "expenses": {}, "financial": {}, "taxes": {},
  "grossProfit": 0, "operatingProfit": 0, "profitBeforeTaxes": 0, "netProfit": 0 }

// GET cash-flow
{ "opening": 0, "net": 0, "closing": 0, "sections": [] }

// GET cash-flow/weekly
{ "weeks": [ { "from": "2026-11-24", "to": "2026-11-30", "inflows": 0, "outflows": 0, "net": 0, "closing": 0 } ] }

// GET cash-flow/projection
{ "cutoff": "2026-11-30", "opening": 0, "closing": 0,
  "weeks": [ { "from": "2026-12-01", "to": "2026-12-07", "net": 0, "closing": 0,
               "byCategory": { "COBRO": 0, "NOMINA": 0, "IMPUESTOS": 0, "PAGO": 0, "DEUDA": 0 },
               "items": [ { "date": "2026-12-04", "category": "NOMINA", "concept": "Nómina semanal",
                            "amount": -14500.00, "isEstimate": true, "isOverdue": false, "originType": "PROGRAMADO" } ] } ] }
```

Los importes viajan en pesos con dos decimales (el front los convierte a centavos).

La proyección parte del efectivo contable al corte y suma: cartera por vencimiento (Billing y días de crédito del cliente), cuentas por pagar (Expenses), nómina por pagar (Payroll) y `fin.flujo_programado`. Lo vencido y no liquidado cae en la primera semana.

### 4.2 Errores

400 con `errors` por campo; 404 inexistente; 409 llave reutilizada; 422 con `errorCode`: `EntryNotBalanced`, `EntryNeedsLines`, `AccountNotPostable`, `PeriodClosed`, `PreviousPeriodOpen`, `PeriodHasPendingEvents`, `EntryAlreadyReversed`, `RuleNotConfigured`, `DuplicatedOrigin`.

---

## 5. Eventos que generan pólizas

Numeración de la sección 2.2 del desglose.

| Pólizas | Evento | Estado hoy |
|---|---|---|
| 5 | `PurchaseReceivedEvent` y su cancelación | Se publica. Revisar que traiga lo necesario para la cuenta por pagar y el IVA pendiente |
| 7, 9 | Traspaso a almacén móvil, merma y ajustes | Falta publicar |
| 8 | `StockConsumedEvent` | Se publica; falta el de reversa |
| 10 | Venta al público y cancelación | Los eventos necesitan importes, IVA y formas de pago |
| 11, 15 | Factura PPD emitida o cancelada, nota de crédito | Falta publicar desde Billing |
| 6, 12, 13, 14 | Pagos, cobros, retenciones y anticipos | Faltan cobranza y cuentas por pagar |
| 16–19 | Nómina, pago, cargas patronales, provisiones | Falta Payroll nómina |
| 20–22 | Gastos | Falta Expenses |
| 1–4, 23 | Tesorería y activos fijos | Propios de Finance |
| 24–26 | IVA mensual, pago provisional, entero de retenciones | Propios de Finance, tras validar el contador |

---

## 6. Pruebas de aceptación

| # | Caso | Resultado |
|:-:|---|---|
| 1 | Póliza descuadrada o sin renglones | Rechazada |
| 2 | Venta de contado de 1,000 + IVA 160 a bancos | Balanza: cargos +1,160. Activo +1,160, pasivo +160, capital +1,000. Utilidad +1,000. Efectivo +1,160 |
| 3 | Balanza de cualquier periodo | Saldos iniciales, movimientos y finales con sumas iguales |
| 4 | Balance a cualquier fecha | Activo = pasivo + capital |
| 5 | Flujo de cualquier periodo | Inicial + variación = caja y bancos del balance |
| 6 | Traspaso de caja a bancos | No cambia la variación del flujo |
| 7 | Póliza en periodo cerrado | `PeriodClosed` |
| 8 | Reversa | Saldos vuelven al valor anterior; ambas pólizas visibles |
| 9 | El mismo evento dos veces | Una sola póliza |
| 10 | Evento sin regla | Queda en pendientes; el reproceso genera la póliza |
| 11 | Proyección | `opening` igual al efectivo del balance al corte |
| 12 | Sin sesión y sin permiso | 401 y 403 |

---

## 7. Front pendiente (cuando exista la API)

1. `src/api/finance.js` sobre `apiClient`; `/accountingModule` y `/cashFlow` consumen los reportes con React Query. Se borran `exampleData.js`, la póliza de prueba y el cálculo local.
2. Pólizas con filtros, paginación y reversa; auxiliar al elegir una cuenta de la balanza.
3. `/ledger`: catálogo de cuentas, cuentas bancarias, reglas, pólizas manuales, eventos pendientes y cierre.
4. Captura de partidas programadas en `/cashFlow`.
5. Exportar CSV o PDF.

---

## 8. Decisiones del contador

1. Régimen fiscal y cómo se provisionan ISR y PTU (sobre renta gravable, no sobre utilidad contable).
2. Actividad de flujo de intereses pagados y cobrados, y del IVA en compras de equipo. El ejemplo del front pone intereses pagados en financiamiento y cobrados en operación.
3. Cuenta de acreedores por compra de equipo (inversión) separada de préstamos (financiamiento).
4. Rubros por código agrupador de la regla 6 y cuentas de cada regla contable.
5. Póliza de cierre anual y traspaso a resultados de ejercicios anteriores.
6. Calendario e importes estimados de impuestos, cuotas, aguinaldo y PTU en la proyección.
