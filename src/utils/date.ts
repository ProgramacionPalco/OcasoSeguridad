// El API usa DateTime.Now (hora local del servidor) sin zona horaria.
// Por eso se interpretan y envían las fechas como hora local, sin "Z".

const pad = (n: number) => String(n).padStart(2, '0');

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function parseLocal(value?: string | null): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(value);
  if (!m) {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  const [, y, mo, d, h = '0', mi = '0', s = '0'] = m;
  const date = new Date(+y, +mo - 1, +d, +h, +mi, +s);
  // Valores "vacíos" de SQL Server (1900-01-01)
  if (date.getFullYear() <= 1900) return null;
  return date;
}

/** yyyy-MM-dd */
export const toDateParam = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** yyyy-MM-ddTHH:mm:ss (local, sin zona) */
export const toLocalIso = (d: Date) =>
  `${toDateParam(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

export const formatTime = (value?: string | Date | null) => {
  const d = value instanceof Date ? value : parseLocal(value);
  if (!d) return '—';
  const h = d.getHours();
  return `${((h + 11) % 12) + 1}:${pad(d.getMinutes())} ${h < 12 ? 'a. m.' : 'p. m.'}`;
};

export const formatDate = (value?: string | Date | null) => {
  const d = value instanceof Date ? value : parseLocal(value);
  if (!d) return '—';
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
};

export const formatLongDate = (d: Date) =>
  `${DIAS[d.getDay()].replace(/^./, (c) => c.toUpperCase())}, ${d.getDate()} de ${
    ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][d.getMonth()]
  }`;

export const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function elapsed(from?: string | null, to: Date = new Date()) {
  const d = parseLocal(from);
  if (!d) return '';
  const mins = Math.max(0, Math.floor((to.getTime() - d.getTime()) / 60000));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} h ${mins % 60} min`;
  return `${Math.floor(h / 24)} d ${h % 24} h`;
}

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}
