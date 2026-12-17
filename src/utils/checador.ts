// Lectura del QR del gafete de empleados y reglas del número de checador.
//
// El QR trae una URL como: https://conecta.palco.mx/?pin=511543
// El "pin" es el número de checador del empleado.

export type ResultadoPin = { ok: true; pin: string } | { ok: false; error: string };

/** Obtiene el número de checador de lo que leyó la cámara (URL con ?pin=) o de lo que escribió el guardia. */
export function extraerPin(raw: string): string {
  const texto = raw.trim();
  // URL con parámetro pin (sin depender de URL/URLSearchParams, que varían entre motores JS).
  const m = /[?&]pin=([^&#\s]*)/i.exec(texto);
  if (m) {
    try {
      return decodeURIComponent(m[1]).trim();
    } catch {
      return m[1].trim();
    }
  }
  return texto;
}

/**
 * Reglas del número de checador:
 * - Solo letras y números.
 * - Si es solo números, debe tener 6 dígitos; también se aceptan 5 porque RH
 *   dio de alta algunos empleados con 5 dígitos.
 * - Si trae letras, se acepta tal cual.
 */
export function validarPin(pin: string): ResultadoPin {
  const p = pin.trim();
  if (!p) return { ok: false, error: 'No se encontró el número de checador.' };
  if (!/^[A-Za-z0-9]+$/.test(p)) return { ok: false, error: `"${p}" no es un número de checador válido (solo letras y números).` };
  if (/^\d+$/.test(p) && (p.length < 5 || p.length > 6))
    return { ok: false, error: `El número de checador "${p}" debe tener 6 dígitos (o 5 en registros antiguos de RH).` };
  return { ok: true, pin: p };
}

/** Lee el QR o el texto capturado y valida el número de checador. */
export const leerChecador = (raw: string): ResultadoPin => validarPin(extraerPin(raw));

/**
 * Temperatura simulada para la bitácora: siempre menor a 38 °C.
 * Se genera en un rango normal (36.0 – 37.2 °C) con un decimal.
 */
export function temperaturaAleatoria(): number {
  const t = 36 + Math.random() * 1.2;
  return Math.min(37.9, Math.round(t * 10) / 10);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** HH:mm:ss (TimeSpan de .NET) */
export const toTimeSpan = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

/** Formatea un TimeSpan "HH:mm:ss" a "8:05 a. m." */
export function formatHora(hora?: string | null) {
  const m = /^(\d{1,2}):(\d{2})/.exec(hora ?? '');
  if (!m) return '—';
  const h = +m[1];
  return `${((h + 11) % 12) + 1}:${m[2]} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
