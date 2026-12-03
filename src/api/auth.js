import { apiClient, session } from './apiClient';

export const login = async ({ email, password }) => {
  const tokens = await apiClient.post('/login/authenticate-user', { email, password }, { auth: false });
  session.set(tokens);
  return tokens;
};

export const logout = async () => {
  const refreshToken = session.get()?.refreshToken;
  try {
    if (refreshToken) await apiClient.post('/login/revoke-session', { refreshToken });
  } catch {
    // La sesión local se cierra aunque la API no responda.
  } finally {
    session.clear();
  }
};

/** Roles y permisos (`modulo.accion`) del usuario con sesión. */
export const getUserState = () => apiClient.get('/login/user-state');

// TEMPORAL: las pantallas anteriores a la API todavía no exigen sesión.
// Las rutas de catálogos sí la exigen (ver routes/catalogs.*).
export const loginUser = async () => true;
