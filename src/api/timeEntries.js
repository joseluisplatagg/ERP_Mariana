import { apiClient } from './apiClient';

const PATH = '/time-entries';

/** Registro de jornada (módulo Payroll de la API). Las horas viajan en UTC. */
export const timeEntryApi = {
  search: (query) => apiClient.get(PATH, { query }),
  // Sin employeeId, la API responde con el empleado ligado al usuario.
  weeklySummary: (query) => apiClient.get(`${PATH}/weekly-summary`, { query }),
  // Jornada ya terminada (entrada, salida y motivo): sirve para días que no se registraron.
  capture: (input) => apiClient.post(PATH, input),
  clockIn: (input = {}) => apiClient.post(`${PATH}/clock-in`, input),
  clockOut: (id, input) => apiClient.patch(`${PATH}/${id}/clock-out`, input),
  correct: (id, input) => apiClient.post(`${PATH}/${id}/corrections`, input),
  accept: (id) => apiClient.patch(`${PATH}/${id}/accept`),
  exportCsv: (query) => apiClient.download(`${PATH}/export`, { query }),
};
