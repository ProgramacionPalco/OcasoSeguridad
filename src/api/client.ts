import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const STORAGE_KEY = 'ocaso.apiUrl';
const DEFAULT_URL: string =
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ??
  'http://201.174.154.242:9099';

let baseUrl = DEFAULT_URL;

export const getDefaultApiUrl = () => DEFAULT_URL;
export const getApiUrl = () => baseUrl;

export async function loadApiUrl() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved) baseUrl = saved;
  } catch {}
  return baseUrl;
}

export async function setApiUrl(url: string) {
  baseUrl = url.trim().replace(/\/+$/, '') || DEFAULT_URL;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, baseUrl);
  } catch {}
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Convierte las llaves de la respuesta a camelCase (PascalCase -> camelCase). */
function camelize<T>(value: unknown): T {
  if (Array.isArray(value)) return value.map((v) => camelize(v)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k.charAt(0).toLowerCase() + k.slice(1)] = camelize(v);
    }
    return out as T;
  }
  return value as T;
}

function extractMessage(body: unknown, status: number): string {
  if (typeof body === 'string' && body.trim()) return body.replace(/^"|"$/g, '');
  if (body && typeof body === 'object') {
    const b = body as Record<string, any>;
    const msg = b.mensaje ?? b.Mensaje ?? b.message ?? b.Message ?? b.detail;
    if (typeof msg === 'string') {
      if (/error occurred while saving the entity changes/i.test(msg))
        return 'El servidor no pudo guardar el cambio en la base de datos. Avisa a Sistemas.';
      return msg;
    }
    const errors = b.errors ?? b.Errors;
    if (errors && typeof errors === 'object') {
      const all = Object.entries(errors)
        .flatMap(([campo, v]) => (Array.isArray(v) ? v : [v]).map((m) => `${campo}: ${m}`))
        .slice(0, 4);
      if (all.length) return all.join('\n');
    }
    if (typeof b.title === 'string') return b.title;
  }
  if (status === 404) return 'Registro no encontrado.';
  if (status >= 500) return 'El servidor tuvo un problema al procesar la solicitud.';
  return `Error inesperado (${status}).`;
}

type Query = Record<string, string | number | undefined | null>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  query?: Query;
  body?: unknown;
  formData?: FormData;
  timeoutMs?: number;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, formData, timeoutMs = 20000 } = opts;

  const qs = query
    ? Object.entries(query)
        .filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&')
    : '';
  const url = `${baseUrl}/api/seguridad-palco${path}${qs ? `?${qs}` : ''}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal: controller.signal,
    });
  } catch (e: any) {
    clearTimeout(timer);
    if (e?.name === 'AbortError') {
      throw new ApiError('El servidor tardó demasiado en responder. Revisa la conexión.', 0);
    }
    throw new ApiError('No se pudo conectar con el servidor. Verifica la red Wi‑Fi de la tablet.', 0);
  }
  clearTimeout(timer);

  const text = await res.text();
  let parsed: unknown = text;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {}

  if (!res.ok) throw new ApiError(extractMessage(parsed, res.status), res.status);
  return camelize<T>(parsed);
}
