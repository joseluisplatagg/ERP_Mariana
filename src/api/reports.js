import { apiClient } from './apiClient';
import { fetchAll } from './catalogs';

// Lecturas para tableros y costos. Los totales recorren todas las páginas: uno parcial no cuadraría.
const count = async (path, query) => (await apiClient.get(path, { query: { ...query, page: 1, pageSize: 1 } })).totalCount;

// Módulo Sales de la API: si la que está en ejecución no lo incluye, estas rutas responden 404.
export const publicSales = ({ from, to }) => fetchAll('public-sales', { from, to });
export const uninvoicedSalesCount = () => count('/public-sales', { status: 'PAGADA', requiresInvoice: true, invoiced: false });
export const closedCashShifts = ({ from, to }) => fetchAll('cash-shifts', { status: 'CERRADO', from, to });

const DETAIL_BATCH = 6;

/** Detalle (partidas y pagos) de cada venta: el listado no los incluye. */
export async function saleDetails(ids) {
  const details = [];
  for (let start = 0; start < ids.length; start += DETAIL_BATCH) {
    details.push(...(await Promise.all(ids.slice(start, start + DETAIL_BATCH).map((id) => apiClient.get(`/public-sales/${id}`)))));
  }
  return details;
}

export const invoices = ({ from, to }) => fetchAll('invoices', { from, to });
// La API no filtra las notas de crédito por fecha.
export const creditNotes = () => fetchAll('credit-notes');

export const receivedPurchases = ({ from, to }) => fetchAll('purchases', { status: 'RECIBIDA', from, to });
export const stockRows = () => fetchAll('stock');
export const stockAlertCount = (type) => count('/stock/alerts', { type });
export const vehicleCosts = (query) => fetchAll('costs/per-vehicle', query);
export const consumptionDeviation = (query) => apiClient.get('/consumption/deviation', { query });

export const timeEntries = ({ from, to }) => fetchAll('time-entries', { from, to });
export const expiringPriceLists = () => apiClient.get('/price-lists/expiring');
