// Definición de cada catálogo según los contratos del módulo Catalogs de la API.
// `name` de cada campo = propiedad JSON; los valores de las enumeraciones viajan como texto.

const f = (name, label, type = 'text', extra = {}) => ({ name, label, type, ...extra });
const req = (name, label, type = 'text', extra = {}) => f(name, label, type, { required: true, ...extra });
const ref = (name, label, source, extra = {}) => f(name, label, 'ref', { source, ...extra });
const select = (name, label, options) => req(name, label, 'select', { options });
const bool = (name, label, extra = {}) => f(name, label, 'bool', extra);
const num = (name, label, extra = {}) => f(name, label, 'number', extra);

const base = ({ autoCode = false, nameLabel = 'Nombre' } = {}) => [
  f('code', autoCode ? 'Código (vacío = automático)' : 'Código', 'text', {
    required: !autoCode,
    createOnly: true,
    maxLength: 20,
  }),
  req('name', nameLabel),
  f('description', 'Descripción', 'textarea'),
];

const validity = [f('validFrom', 'Vigente desde', 'date'), f('validTo', 'Vigente hasta', 'date')];

const SKILL = ['BASICO', 'INTERMEDIO', 'ESPECIALISTA'];
const EQUIPMENT_TYPES = [
  'HIDROLAVADORA', 'ESPUMADOR', 'ASPIRADORA', 'EXTRACTORA', 'PULIDORA', 'OZONO', 'COMPRESOR', 'SUAVIZADOR', 'OTRO',
];

const sizeFields = [
  ref('serviceId', 'Servicio', 'services', { required: true }),
  ref('vehicleTypeId', 'Tamaño de vehículo', 'vehicle-types', { required: true }),
  ref('modalityId', 'Modalidad (vacío = ambas)', 'service-modalities'),
];

// Lista de renglones capturados dentro de un registro (rangos, escalas).
const rows = (name, label, columns, extra = {}) => f(name, label, 'rows', { columns, ...extra });

const fiscalSource = req('source', 'Fuente (DOF, publicación oficial)', 'textarea', { maxLength: 300 });

export const GROUPS = ['Base', 'Productos', 'Servicios', 'Precios y clientes', 'Operación', 'Personal', 'Fiscal', 'Sistema'];

// kind: 'catalog' (baja lógica), 'readonly' (sistema) o 'version' (vigencias).
// approvable: cada periodo nace pendiente y requiere aprobación (`nomina.editar`).
// module: módulo de permisos que exige la API (`modulo.accion`).
const define = (path, title, group, module, fields, extra = {}) => ({
  path, title, group, module, fields, kind: 'catalog', ...extra,
});

export const CATALOGS = [
  define('units-of-measure', 'Unidades de medida', 'Base', 'catalogos', [
    ...base(),
    req('abbreviation', 'Abreviatura', 'text', { maxLength: 10 }),
    select('type', 'Tipo', ['VOLUMEN', 'PESO', 'PIEZA', 'SERVICIO']),
    f('satCode', 'Clave SAT'),
    num('baseFactor', 'Factor base', { required: true, default: 1 }),
  ], { columns: ['code', 'name', 'abbreviation', 'type'] }),
  define('vehicle-types', 'Tipos de vehículo', 'Base', 'catalogos', [
    ...base(),
    num('sortOrder', 'Orden', { required: true, default: 10 }),
    num('timeFactor', 'Factor tiempo', { required: true, default: 1 }),
    num('priceFactor', 'Factor precio', { required: true, default: 1 }),
    num('consumptionFactor', 'Factor consumo', { required: true, default: 1 }),
    ref('baseTypeId', 'Tamaño base', 'vehicle-types'),
  ], {
    columns: ['code', 'name', 'sortOrder', 'status'],
    actions: [
      { name: 'preload', label: 'Precargar' },
      { name: 'validate', label: 'Validar' },
      { name: 'publish', label: 'Publicar' },
    ],
  }),
  define('vehicle-brands', 'Marcas de vehículo', 'Base', 'catalogos', base()),
  define('vehicle-models', 'Modelos de vehículo', 'Base', 'catalogos', [
    ...base(),
    ref('brandId', 'Marca', 'vehicle-brands', { required: true }),
    ref('defaultVehicleTypeId', 'Tamaño por defecto', 'vehicle-types', { required: true }),
    num('yearFrom', 'Año inicial'),
    num('yearTo', 'Año final'),
  ], { columns: ['code', 'name', 'brandId', 'defaultVehicleTypeId'] }),

  define('product-categories', 'Categorías de producto', 'Productos', 'productos', [
    ...base(),
    ref('parentId', 'Categoría padre', 'product-categories'),
  ], { columns: ['code', 'name', 'parentId'] }),
  define('product-brands', 'Marcas de producto', 'Productos', 'productos', base()),
  define('suppliers', 'Proveedores', 'Productos', 'productos', [
    ...base({ nameLabel: 'Razón social' }),
    f('rfc', 'RFC', 'text', { maxLength: 13 }),
    f('contactName', 'Contacto'),
    f('email', 'Correo', 'email'),
    f('phone', 'Teléfono'),
    num('creditDays', 'Días de crédito', { default: 0 }),
  ], { columns: ['code', 'name', 'rfc', 'phone'] }),
  define('products', 'Productos e insumos', 'Productos', 'productos', [
    ...base({ autoCode: true }),
    ref('categoryId', 'Subcategoría', 'product-categories', { required: true }),
    ref('brandId', 'Marca', 'product-brands'),
    ref('preferredSupplierId', 'Proveedor preferente', 'suppliers'),
    f('supplierSku', 'SKU del proveedor'),
    f('barcode', 'Código de barras'),
    ref('purchaseUnitId', 'Unidad de compra', 'units-of-measure', { required: true }),
    ref('consumptionUnitId', 'Unidad de consumo', 'units-of-measure', { required: true }),
    num('conversionFactor', 'Factor de conversión', { required: true }),
    bool('isConcentrate', 'Es concentrado'),
    f('recommendedDilution', 'Dilución (1:N)'),
    num('estimatedYield', 'Rendimiento estimado'),
    num('standardCost', 'Costo estándar inicial', { required: true, createOnly: true }),
    select('costingMethod', 'Método de costeo', ['PROMEDIO', 'ULTIMO']),
    num('minStock', 'Stock mínimo', { required: true }),
    num('maxStock', 'Stock máximo', { required: true }),
    num('reorderPoint', 'Punto de reorden', { required: true }),
    bool('tracksLot', 'Maneja lote'),
    bool('tracksExpiry', 'Maneja caducidad'),
    bool('isHazardous', 'Es peligroso'),
    f('safetySheetUrl', 'URL hoja de seguridad'),
    bool('isInventoried', 'Es inventariable', { default: true }),
    bool('isReusable', 'Es reutilizable'),
    num('usefulLifeUses', 'Vida útil (usos)'),
  ], { columns: ['code', 'name', 'categoryId', 'reorderPoint'] }),
  define('product-costs', 'Costos estándar', 'Productos', 'finanzas', [
    ref('productId', 'Producto', 'products', { required: true }),
    num('standardCost', 'Costo estándar', { required: true }),
    ...validity,
  ], { kind: 'version', owner: 'productId' }),

  define('service-categories', 'Categorías de servicio', 'Servicios', 'servicios', base()),
  define('services', 'Servicios', 'Servicios', 'servicios', [
    ...base({ autoCode: true }),
    ref('categoryId', 'Categoría', 'service-categories', { required: true }),
    req('scope', 'Alcance (qué incluye y qué no)', 'textarea'),
    req('satProductKey', 'Clave producto/servicio SAT', 'text', { maxLength: 8 }),
    req('satUnitKey', 'Clave unidad SAT', 'text', { default: 'E48', maxLength: 3 }),
    req('taxObject', 'Objeto de impuesto', 'text', { default: '02', maxLength: 2 }),
    ref('taxId', 'Impuesto', 'taxes', { required: true }),
    bool('allowsInstallation', 'En instalaciones', { default: true }),
    bool('allowsOnSite', 'En sitio'),
    bool('requiresPressureWater', 'Requiere agua a presión'),
    bool('requiresBay', 'Requiere bahía'),
    f('requiredEquipment', 'Equipos requeridos', 'multiselect', { options: EQUIPMENT_TYPES }),
    bool('requiresChecklist', 'Requiere checklist'),
    bool('requiresPhotoEvidence', 'Requiere fotos'),
    select('skillLevel', 'Nivel de habilidad', SKILL),
    bool('isAddOn', 'Es adicional'),
    num('warrantyDays', 'Días de garantía'),
    bool('allowsCommission', 'Permite comisión'),
  ], { columns: ['code', 'name', 'categoryId', 'skillLevel'] }),
  define('service-times', 'Tiempos estándar', 'Servicios', 'servicios', [
    ...sizeFields,
    num('standardMinutes', 'Minutos estándar', { required: true }),
    num('suggestedOperators', 'Operarios sugeridos', { required: true, default: 1 }),
    num('waitMinutes', 'Minutos de espera', { default: 0 }),
    ...validity,
  ], { kind: 'version', owner: 'serviceId' }),
  define('service-supplies', 'Recetas de consumo', 'Servicios', 'servicios', [
    ...sizeFields,
    ref('productId', 'Insumo', 'products', { required: true }),
    num('quantity', 'Cantidad (unidad de consumo)', { required: true }),
    select('consumptionKind', 'Tipo de consumo', ['FIJO', 'OPCIONAL']),
    num('tolerancePct', 'Tolerancia %', { default: 0 }),
    ...validity,
  ], { kind: 'version', owner: 'serviceId' }),
  define('service-incompatibilities', 'Servicios incompatibles', 'Servicios', 'servicios', [
    ref('serviceId', 'Servicio', 'services', { required: true }),
    ref('otherServiceId', 'No se vende con', 'services', { required: true }),
    f('notes', 'Notas', 'textarea'),
  ], { columns: ['serviceId', 'otherServiceId', 'notes'] }),

  define('packages', 'Paquetes', 'Precios y clientes', 'ventas', [
    ...base({ autoCode: true }),
    f('satProductKey', 'Clave SAT', 'text', { maxLength: 8 }),
    f('serviceIds', 'Servicios (mínimo 2)', 'multiref', {
      source: 'services',
      required: true,
      read: (record) => record.services?.map((s) => s.serviceId) ?? [],
    }),
  ]),
  define('price-lists', 'Listas de precios', 'Precios y clientes', 'ventas', [
    ...base({ autoCode: true }),
    select('type', 'Tipo', ['GENERAL', 'CONVENIO']),
    req('currency', 'Moneda', 'text', { default: 'MXN', maxLength: 3 }),
    bool('includesTax', 'Incluye IVA'),
    ...validity,
    f('onSiteSurchargeType', 'Tipo de recargo en sitio', 'select', { options: ['MONTO', 'PORCENTAJE'] }),
    num('onSiteSurcharge', 'Recargo en sitio'),
  ], { columns: ['code', 'name', 'type', 'validTo'] }),
  define('price-list-lines', 'Precios por servicio y tamaño', 'Precios y clientes', 'ventas', [
    ref('priceListId', 'Lista de precios', 'price-lists', { required: true }),
    ref('serviceId', 'Servicio (o paquete)', 'services'),
    ref('packageId', 'Paquete (o servicio)', 'packages'),
    ref('vehicleTypeId', 'Tamaño de vehículo', 'vehicle-types', { required: true }),
    ref('modalityId', 'Modalidad (vacío = ambas)', 'service-modalities'),
    num('price', 'Precio', { required: true }),
    num('minimumPrice', 'Precio mínimo', { required: true }),
    rows('tiers', 'Escalas por volumen mensual', [
      num('fromUnits', 'Desde (unidades)', { required: true }),
      num('price', 'Precio', { required: true }),
    ]),
    ...validity,
  ], { kind: 'version', owner: 'priceListId' }),
  define('clients', 'Clientes (agencias)', 'Precios y clientes', 'ventas', [
    ...base({ autoCode: true, nameLabel: 'Razón social' }),
    f('tradeName', 'Nombre comercial'),
    f('automotiveGroup', 'Grupo automotriz'),
    f('distributedBrand', 'Marca que distribuye'),
    req('rfc', 'RFC', 'text', { maxLength: 13 }),
    f('taxRegime', 'Régimen fiscal'),
    f('taxPostalCode', 'C.P. fiscal', 'text', { maxLength: 5 }),
    f('cfdiUse', 'Uso de CFDI'),
    f('defaultPaymentForm', 'Forma de pago'),
    f('defaultPaymentMethod', 'Método de pago'),
    num('creditDays', 'Días de crédito', { default: 0 }),
    num('creditLimit', 'Límite de crédito', { default: 0 }),
    ref('priceListId', 'Lista de convenio', 'price-lists'),
    bool('requiresPurchaseOrder', 'Requiere orden de compra'),
    select('billingConsolidation', 'Facturación', ['POR_ORDEN', 'SEMANAL', 'QUINCENAL', 'MENSUAL']),
    bool('itemizePackages', 'Desglosar paquetes', { default: true }),
  ], { columns: ['code', 'name', 'rfc', 'billingConsolidation'] }),
  define('client-branches', 'Sucursales de cliente', 'Precios y clientes', 'ventas', [
    ...base({ autoCode: true }),
    ref('clientId', 'Cliente', 'clients', { required: true }),
    req('address', 'Dirección', 'textarea'),
    f('receptionHours', 'Horario de recepción'),
    f('accessInstructions', 'Instrucciones de acceso', 'textarea'),
    bool('allowsOnSiteService', 'Permite servicio en sitio'),
    bool('hasWaterSupply', 'Tiene toma de agua'),
    bool('hasPowerSupply', 'Tiene toma eléctrica'),
    f('assignedSpace', 'Espacio asignado'),
    num('assignedSpots', 'Lugares asignados'),
    f('scheduleRestrictions', 'Restricciones de horario'),
    f('accessRequirements', 'Requisitos de acceso'),
  ], { columns: ['code', 'name', 'clientId'] }),
  define('client-contacts', 'Contactos de cliente', 'Precios y clientes', 'ventas', [
    ref('branchId', 'Sucursal', 'client-branches', { required: true }),
    req('fullName', 'Nombre completo'),
    req('jobTitle', 'Puesto'),
    f('phone', 'Teléfono'),
    f('email', 'Correo', 'email'),
    bool('receivesNotifications', 'Recibe notificaciones'),
    bool('authorizesOrders', 'Autoriza órdenes'),
  ], { columns: ['fullName', 'jobTitle', 'branchId', 'phone'] }),

  define('equipment', 'Equipos y herramientas', 'Operación', 'inventario', [
    ...base({ autoCode: true }),
    select('type', 'Tipo', EQUIPMENT_TYPES),
    f('brandModel', 'Marca / modelo'),
    f('serialNumber', 'Número de serie'),
    f('purchaseDate', 'Fecha de compra', 'date'),
    num('maintenanceFrequencyDays', 'Mantenimiento cada (días)'),
    select('status', 'Estatus', ['OPERATIVO', 'EN_MANTENIMIENTO', 'BAJA']),
  ], { columns: ['code', 'name', 'type', 'status'] }),
  define('bays', 'Bahías', 'Operación', 'inventario', [
    ...base({ autoCode: true }),
    select('type', 'Tipo', ['LAVADO', 'SECADO', 'DETALLADO', 'MOVIL']),
    num('capacity', 'Capacidad simultánea', { required: true, default: 1 }),
    f('location', 'Ubicación'),
    ref('clientBranchId', 'Sucursal de cliente', 'client-branches'),
  ], { columns: ['code', 'name', 'type', 'capacity'] }),
  define('mobile-units', 'Unidades móviles', 'Operación', 'inventario', [
    ...base(),
    f('plates', 'Placas'),
    f('serialNumber', 'Número de serie'),
    num('waterCapacityLiters', 'Agua (litros)', { default: 0 }),
    bool('hasGenerator', 'Cuenta con generador'),
    f('equipmentIds', 'Equipos asignados', 'multiref', { source: 'equipment' }),
    select('status', 'Estatus', ['OPERATIVA', 'EN_MANTENIMIENTO', 'BAJA']),
  ], { columns: ['code', 'name', 'plates', 'status'] }),
  define('warehouses', 'Almacenes', 'Operación', 'inventario', [
    ...base(),
    select('type', 'Tipo', ['CENTRAL', 'MOVIL']),
    ref('mobileUnitId', 'Unidad móvil (si es móvil)', 'mobile-units'),
    ref('responsibleEmployeeId', 'Responsable', 'employees'),
    select('countFrequency', 'Conteo físico', ['SEMANAL', 'DIARIO']),
  ], { columns: ['code', 'name', 'type'] }),
  define('warehouse-stock-rules', 'Stock por almacén', 'Operación', 'inventario', [
    ref('warehouseId', 'Almacén', 'warehouses', { required: true }),
    ref('productId', 'Producto', 'products', { required: true }),
    num('minStock', 'Mínimo', { required: true }),
    num('maxStock', 'Máximo', { required: true }),
  ], { columns: ['warehouseId', 'productId', 'minStock', 'maxStock'] }),

  define('positions', 'Puestos', 'Personal', 'catalogos', base()),
  define('employees', 'Empleados', 'Personal', 'catalogos', [
    ...base(),
    req('lastName', 'Apellidos'),
    ref('positionId', 'Puesto', 'positions', { required: true }),
    select('skillLevel', 'Nivel de habilidad', SKILL),
    bool('worksAtInstallation', 'Trabaja en instalaciones', { default: true }),
    bool('worksOnSite', 'Trabaja en sitio'),
    req('hireDate', 'Fecha de ingreso', 'date'),
    f('terminationDate', 'Fecha de baja', 'date'),
    f('terminationReason', 'Motivo de baja'),
    // Cuenta con la que el trabajador registra y acepta su jornada; vacía = sin cuenta.
    f('userId', 'Cuenta de usuario (id)'),
  ], { columns: ['code', 'name', 'lastName', 'positionId'] }),
  define('employment-records', 'Relación laboral y pago', 'Personal', 'nomina', [
    ref('employeeId', 'Empleado', 'employees', { required: true }),
    ref('relationTypeId', 'Tipo de relación', 'employment-relation-types', { required: true }),
    select('payScheme', 'Esquema de pago', ['FIJO', 'DESTAJO', 'MIXTO']),
    num('baseSalary', 'Salario base'),
    f('payPeriod', 'Periodicidad', 'select', { options: ['SEMANAL', 'QUINCENAL'] }),
    f('rfc', 'RFC'),
    f('curp', 'CURP'),
    f('identification', 'Identificación'),
    f('paymentDetails', 'Datos de pago'),
    f('socialSecurityNumber', 'NSS'),
    num('integratedDailySalary', 'Salario diario integrado'),
    f('socialSecurityDate', 'Fecha de alta IMSS', 'date'),
    f('employerRegistry', 'Registro patronal'),
    ...validity,
  ], { kind: 'version', owner: 'employeeId', columns: ['employeeId', 'relationTypeId', 'payScheme', 'validFrom', 'validTo'] }),
  define('piecework-rates', 'Tarifas de destajo', 'Personal', 'nomina', [
    ...sizeFields,
    ref('positionId', 'Puesto (vacío = cualquiera)', 'positions'),
    select('rateType', 'Tipo de tarifa', ['MONTO', 'PORCENTAJE']),
    num('value', 'Valor', { required: true }),
    ...validity,
  ], { kind: 'version', owner: 'serviceId' }),
  define('split-rules', 'Reglas de reparto', 'Personal', 'nomina', [
    ...base(),
    select('method', 'Método', ['PARTES_IGUALES', 'PORCENTAJE_ORDEN']),
  ], { columns: ['code', 'name', 'method'] }),

  define('companies', 'Empresa', 'Fiscal', 'catalogos', [
    ...base({ autoCode: true, nameLabel: 'Razón social' }),
    req('rfc', 'RFC', 'text', { maxLength: 13 }),
    select('personType', 'Tipo de persona', ['MORAL', 'FISICA']),
    req('taxRegime', 'Régimen fiscal'),
    req('postalCode', 'C.P. fiscal', 'text', { maxLength: 5 }),
    req('state', 'Entidad federativa', 'text', { maxLength: 60 }),
    bool('isBorderRegion', 'Región fronteriza'),
    f('employerRegistry', 'Registro patronal', 'text', { maxLength: 15 }),
    f('specializedServicesRegistry', 'Registro REPSE', 'text', { maxLength: 40 }),
  ], { columns: ['code', 'name', 'rfc', 'personType'] }),
  define('fiscal-parameters', 'Parámetros fiscales', 'Fiscal', 'nomina', base()),
  define('fiscal-parameter-values', 'Valores de parámetros', 'Fiscal', 'nomina', [
    ref('parameterId', 'Parámetro', 'fiscal-parameters', { required: true }),
    num('value', 'Valor', { required: true }),
    fiscalSource,
    ...validity,
  ], { kind: 'version', owner: 'parameterId', approvable: true }),
  define('rate-tables', 'Tarifas por rangos', 'Fiscal', 'nomina', base()),
  define('rate-table-versions', 'Rangos de tarifas', 'Fiscal', 'nomina', [
    ref('rateTableId', 'Tarifa', 'rate-tables', { required: true }),
    rows('brackets', 'Rangos (el último puede quedar sin límite superior)', [
      num('lowerLimit', 'Límite inferior', { required: true }),
      num('upperLimit', 'Límite superior'),
      num('fixedFee', 'Cuota fija', { required: true }),
      num('percentage', 'Porcentaje', { required: true }),
    ], { required: true }),
    fiscalSource,
    ...validity,
  ], { kind: 'version', owner: 'rateTableId', approvable: true }),

  define('service-modalities', 'Modalidades de servicio', 'Sistema', 'catalogos', base(), { kind: 'readonly' }),
  define('employment-relation-types', 'Tipos de relación laboral', 'Sistema', 'catalogos', base(), { kind: 'readonly' }),
  define('order-statuses', 'Estatus de orden', 'Sistema', 'catalogos', base(), {
    kind: 'readonly', columns: ['code', 'name', 'nextCodes'],
  }),
  define('reasons', 'Motivos', 'Sistema', 'catalogos', [
    ...base(),
    select('type', 'Tipo', ['CANCELACION', 'RETRABAJO', 'MERMA', 'AJUSTE_INVENTARIO']),
  ], { columns: ['code', 'name', 'type'] }),
  define('checklist-items', 'Checklist de inspección', 'Sistema', 'catalogos', [
    ...base(),
    num('sortOrder', 'Orden', { default: 10 }),
    bool('requiresPhoto', 'Requiere foto'),
  ], { columns: ['code', 'name', 'sortOrder', 'requiresPhoto'] }),
  define('damage-types', 'Tipos de daño', 'Sistema', 'catalogos', base()),
  define('taxes', 'Impuestos', 'Sistema', 'catalogos', [
    ...base(),
    num('rate', 'Tasa %', { required: true }),
    select('kind', 'Clase', ['TRASLADO', 'RETENCION']),
  ], { columns: ['code', 'name', 'rate', 'kind'] }),
];

export const findCatalog = (path) => CATALOGS.find((catalog) => catalog.path === path);
