import { apiClient } from './apiClient';

// Bitácora de cambios y registro de accesos (AuditController). Solo lectura; requiere `auditoria.ver`.
export const auditApi = {
  changes: (query) => apiClient.get('/audit', { query }),
  accesses: (query) => apiClient.get('/audit/accesses', { query }),
};
