import { CATALOGS, findCatalog } from '../catalogs/definitions';

// Permiso `modulo.accion` que se exige para ver cada pantalla; null: basta con la sesión.
// Una pantalla que no esté aquí queda cerrada. La API valida los permisos por su cuenta.
const SCREENS = {
  '/homepage': null,
  '/unauthorized': null,
  '/changepassword': null,
  // La API deja a cada trabajador registrar su propia jornada sin permisos de nómina.
  '/employeeattendence': null,
  '/employeefiles': 'catalogos.ver',
  '/payrollcalculate': 'nomina.ver',
  '/benefits': 'nomina.ver',
  '/accountingmodule': 'finanzas.ver',
  '/invoices': 'facturacion.ver',
  '/accountperpay': 'finanzas.ver',
  '/cashflow': 'finanzas.ver',
  '/controlcosts': 'finanzas.ver',
  '/sales': 'ventas.ver',
  '/saleshistory': 'ventas.ver',
  // La API aún no tiene órdenes ni permisos propios; se usa el de los catálogos que consulta cada pantalla.
  '/orders': 'ventas.ver',
  '/orders/board': 'ventas.ver',
  '/orders/inspection': 'catalogos.ver',
  '/purchases': 'inventario.crear',
  '/purchaseshistory': 'inventario.ver',
  '/inventory': 'inventario.ver',
  '/generaldashboard': 'kpis.ver',
  '/salesincomes': 'ingresos.ver',
  '/userssettings': 'usuarios.ver',
  '/permissionssettings': 'roles.ver',
  '/auditsettings': 'auditoria.ver',
  '/priceservicessettings': 'servicios.ver',
  '/providerssettings': 'productos.ver',
  '/company': 'catalogos.ver',
  '/payrollsettings': 'nomina.ver',
  '/timeattendencesettings': 'nomina.ver',
};

const CATALOG_PREFIX = '/catalogs/';

export function canOpen(path, permissions = []) {
  const key = path.toLowerCase().replace(/(.)\/+$/, '$1');

  // El índice de catálogos se abre si hay al menos un catálogo permitido.
  if (key === '/catalogs') {
    return CATALOGS.some((catalog) => permissions.includes(`${catalog.module}.ver`));
  }
  if (key.startsWith(CATALOG_PREFIX)) {
    const catalog = findCatalog(key.slice(CATALOG_PREFIX.length));
    // Un catálogo inexistente pasa: la ruta responde "no encontrado".
    return !catalog || permissions.includes(`${catalog.module}.ver`);
  }

  if (!Object.hasOwn(SCREENS, key)) return false;
  return SCREENS[key] === null || permissions.includes(SCREENS[key]);
}
