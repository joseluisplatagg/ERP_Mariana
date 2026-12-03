import { apiClient } from './apiClient';

// Usuarios (módulo Users) y alta de cuentas (módulo Login).
export const usersApi = {
  search: (query) => apiClient.get('/users', { query }),
  profile: (userId) => apiClient.get(`/users/${userId}`),
  /** Crea la cuenta y su perfil; devuelve el id. Requiere `usuarios.crear`. */
  register: (input) => apiClient.post('/login/register', input),
  update: (userId, input) => apiClient.put(`/users/${userId}`, input),
  activate: (userId) => apiClient.post(`/users/${userId}/activate`),
  deactivate: (userId) => apiClient.post(`/users/${userId}/deactivate`),
};

export const rolesApi = {
  /** Sin paginar, la API devuelve todos los roles vigentes. */
  list: () => apiClient.get('/roles'),
  detail: (roleId) => apiClient.get(`/roles/${roleId}`),
  create: (input) => apiClient.post('/roles', input),
  clone: (roleId, input) => apiClient.post(`/roles/${roleId}/clone`, input),
  update: (roleId, input) => apiClient.put(`/roles/${roleId}`, input),
  setPermissions: (roleId, permissionIds, version) =>
    apiClient.put(`/roles/${roleId}/permissions`, { permissionIds, version }),
  activate: (roleId) => apiClient.patch(`/roles/${roleId}/activate`),
  deactivate: (roleId) => apiClient.patch(`/roles/${roleId}/deactivate`),
  userAccess: (userId) => apiClient.get(`/roles/users/${userId}`),
  assign: (userId, roleId) => apiClient.post(`/roles/users/${userId}/${roleId}`),
  remove: (userId, roleId) => apiClient.del(`/roles/users/${userId}/${roleId}`),
};

/** Módulos y acciones; con el id de un rol, marca en `granted` los permisos que tiene. */
export const getPermissionMatrix = (roleId) => apiClient.get('/permissions/matrix', { query: { roleId } });
