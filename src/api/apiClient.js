// Cliente de la API .NET (WS-02-ERP-SYSTEM). En desarrollo, Vite redirige /api al backend.
const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api/v1';
const SESSION_KEY = 'erp_session';
/** Evento de `window`: la sesión venció y no se pudo renovar. */
export const SESSION_EXPIRED = 'erp:session-expired';

export const session = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch {
      return null;
    }
  },
  set: (tokens) => localStorage.setItem(SESSION_KEY, JSON.stringify(tokens)),
  clear: () => localStorage.removeItem(SESSION_KEY),
};

export class ApiError extends Error {
  constructor(status, problem) {
    // ProblemDetails: { title, detail, errorCode, errors: { campo: [mensajes] } }
    const fieldErrors = problem?.errors && !Array.isArray(problem.errors) ? problem.errors : {};
    const messages = Object.values(fieldErrors).flat();
    super(messages.join(' ') || problem?.detail || problem?.title || `Error ${status} al llamar a la API.`);
    this.status = status;
    this.errorCode = problem?.errorCode;
    this.fieldErrors = fieldErrors;
  }
}

function buildUrl(path, query) {
  const params = new URLSearchParams();
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.append(key, value);
  });
  const text = params.toString();
  return `${API_BASE_URL}${path}${text ? `?${text}` : ''}`;
}

function send(method, path, { body, query, auth = true }) {
  const headers = { 'Accept-Language': 'es' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = session.get()?.accessToken;
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  return fetch(buildUrl(path, query), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

// Una sola renovación a la vez: las peticiones simultáneas comparten el resultado.
let refreshing = null;

function refreshSession() {
  refreshing ??= (async () => {
    const refreshToken = session.get()?.refreshToken;
    if (!refreshToken) return false;
    const response = await send('POST', '/login/refresh-session', { body: { refreshToken }, auth: false });
    if (!response.ok) {
      session.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED));
      return false;
    }
    session.set((await response.json()).result.data);
    return true;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function sendWithRefresh(method, path, options) {
  const response = await send(method, path, options);
  if (response.status === 401 && options.auth !== false && (await refreshSession())) {
    return send(method, path, options);
  }
  return response;
}

async function request(method, path, options = {}) {
  const response = await sendWithRefresh(method, path, options);
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, payload);
  // Sobre común de la API: { message, result: { data, resultCode, warnings } }
  return payload?.result?.data;
}

/** Archivo (p. ej. CSV): la respuesta no viene en el sobre JSON. */
async function download(path, options = {}) {
  const response = await sendWithRefresh('GET', path, options);
  if (!response.ok) throw new ApiError(response.status, await response.json().catch(() => null));
  return response.blob();
}

export const apiClient = {
  download,
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { ...options, body }),
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  patch: (path, body, options) => request('PATCH', path, { ...options, body }),
  del: (path, options) => request('DELETE', path, options),
};
