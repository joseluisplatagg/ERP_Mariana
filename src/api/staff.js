import { apiClient } from './apiClient';
import { catalogApi } from './catalogs';

/** Personas activas con y sin alta (`{ registered, unregistered }`); exige `nomina.ver`. */
export const getStaffRegistration = () => apiClient.get('/employees/registration-summary');

export const getActiveEmployeeCount = async () =>
  (await catalogApi('employees').search({ isActive: true, page: 1, pageSize: 1 })).totalCount;
