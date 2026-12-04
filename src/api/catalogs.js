import { apiClient } from './apiClient';

const PAGE_SIZE_MAX = 100;

export const catalogApi = (path) => ({
  search: (query) => apiClient.get(`/${path}`, { query }),
  create: (input) => apiClient.post(`/${path}`, input),
  update: (id, input, version) => apiClient.put(`/${path}/${id}`, input, { query: { version } }),
  // Catálogos: baja lógica con motivo. Vigencias: borra un periodo que aún no es historial.
  remove: (id, reason) => apiClient.del(`/${path}/${id}`, { query: { reason } }),
  activate: (id) => apiClient.patch(`/${path}/${id}/activate`),
  close: (id) => apiClient.post(`/${path}/${id}/close`),
  action: (id, name) => apiClient.post(`/${path}/${id}/${name}`),
});

/** Todos los registros de un listado paginado, recorriendo sus páginas. */
export async function fetchAll(path, query) {
  const items = [];
  let page = 1;
  let data;
  do {
    data = await apiClient.get(`/${path}`, { query: { ...query, page, pageSize: PAGE_SIZE_MAX } });
    items.push(...data.items);
    page += 1;
  } while (data.hasNextPage);
  return items;
}
