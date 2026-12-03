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

/** Pide el correo de restablecimiento. La API responde igual exista o no la cuenta. */
export const forgotPassword = (email) => apiClient.post('/login/forgot-password', { email }, { auth: false });

/** Fija la contraseña con el token de un solo uso del correo; la API cierra todas las sesiones. */
export const resetPassword = ({ token, newPassword }) =>
  apiClient.post('/login/reset-password', { token, newPassword }, { auth: false });

/** Cambia la contraseña propia. La API cierra las demás sesiones y devuelve tokens nuevos. */
export const changePassword = async ({ currentPassword, newPassword }) => {
  const tokens = await apiClient.post('/login/change-password', { currentPassword, newPassword });
  session.set(tokens);
  return tokens;
};

/** Roles y permisos (`modulo.accion`) del usuario con sesión. */
export const getUserState = () => apiClient.get('/login/user-state');

export const userStateQuery = {
  queryKey: ['current-user'],
  queryFn: getUserState,
  staleTime: 5 * 60 * 1000,
};
