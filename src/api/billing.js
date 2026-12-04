import { apiClient } from './apiClient';

// Módulo Billing de la API. Ver: `facturacion.ver`; alta: `facturacion.crear`;
// editar y emitir: `facturacion.editar`; cancelar: `facturacion.eliminar`.
// La API no timbra: "emitir" solo cambia el estatus y, si se captura, guarda el folio fiscal.
export const invoicesApi = {
  search: (query) => apiClient.get('/invoices', { query }),
  get: (id) => apiClient.get(`/invoices/${id}`),
  create: (input) => apiClient.post('/invoices', input),
  update: (id, input) => apiClient.put(`/invoices/${id}`, input),
  issue: (id, uuid) => apiClient.patch(`/invoices/${id}/issue`, undefined, { query: { uuid } }),
  cancel: (id, reason) => apiClient.del(`/invoices/${id}`, { query: { reason } }),
};

export const creditNotesApi = {
  search: (query) => apiClient.get('/credit-notes', { query }),
  create: (input) => apiClient.post('/credit-notes', input),
  cancel: (id) => apiClient.del(`/credit-notes/${id}`),
};

export const seriesApi = {
  search: (query) => apiClient.get('/invoice-series', { query }),
  create: (input) => apiClient.post('/invoice-series', input),
  setActive: (id, isActive) => apiClient.put(`/invoice-series/${id}`, { isActive }),
};
