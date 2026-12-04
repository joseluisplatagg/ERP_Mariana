import { apiClient } from './apiClient';

const PERIODS = '/payroll-periods';
const HOLIDAYS = '/payroll-holidays';

/** Nómina por periodo (módulo Payroll de la API). El cálculo es de control: no timbra. */
export const payrollApi = {
  periods: (query) => apiClient.get(PERIODS, { query }),
  period: (id) => apiClient.get(`${PERIODS}/${id}`),
  // Valores y tarifas que pide un periodo, y cuáles faltan por aprobar.
  requirements: (query) => apiClient.get(`${PERIODS}/requirements`, { query }),
  create: (input) => apiClient.post(PERIODS, input),
  remove: (id) => apiClient.del(`${PERIODS}/${id}`),
  calculate: (id) => apiClient.post(`${PERIODS}/${id}/calculate`),
  close: (id) => apiClient.post(`${PERIODS}/${id}/close`),
  receipt: (id, employeeId) => apiClient.get(`${PERIODS}/${id}/employees/${employeeId}`),
  setIncidences: (id, employeeId, input) => apiClient.put(`${PERIODS}/${id}/employees/${employeeId}/incidences`, input),
  review: (id, employeeId, note) => apiClient.patch(`${PERIODS}/${id}/employees/${employeeId}/review`, { note }),
  holidays: (year) => apiClient.get(HOLIDAYS, { query: { year } }),
  addHoliday: (input) => apiClient.post(HOLIDAYS, input),
  removeHoliday: (id) => apiClient.del(`${HOLIDAYS}/${id}`),
};
