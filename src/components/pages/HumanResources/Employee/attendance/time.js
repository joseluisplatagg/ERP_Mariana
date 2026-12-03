// Fechas y horas en la zona del negocio (la misma que usa la API para el día y la semana),
// sin depender de la zona configurada en el equipo.
export const TIME_ZONE = 'America/Mexico_City';

const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  hourCycle: 'h23',
});

/** 'YYYY-MM-DDTHH:mm' en la zona del negocio. */
export function toLocalInput(value) {
  const p = Object.fromEntries(parts.formatToParts(new Date(value)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Instante ISO (UTC) a partir de una hora capturada en la zona del negocio. */
export function toIso(localInput) {
  const wanted = Date.parse(`${localInput}Z`);
  const offset = Date.parse(`${toLocalInput(wanted)}Z`) - wanted;
  return new Date(wanted - offset).toISOString();
}

/** Duración máxima de una jornada que admite la API. */
export const MAX_SHIFT_MS = 24 * 60 * 60 * 1000;

export const today = () => toLocalInput(Date.now()).slice(0, 10);

export function addDays(date, days) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

/** El lunes de la semana de la fecha. */
export const weekStart = (date) => addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));

const dayFormat = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'short', day: '2-digit', month: 'short' });
export const formatDay = (date) => dayFormat.format(new Date(`${date}T00:00:00Z`));

export const formatTime = (value) => (value ? toLocalInput(value).slice(11) : '—');

export function formatMinutes(minutes) {
  if (minutes === null || minutes === undefined) return '—';
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}
