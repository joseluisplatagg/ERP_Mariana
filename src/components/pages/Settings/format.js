const formatter = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' })

export const dateTime = (value) => (value ? formatter.format(new Date(value)) : '—')
