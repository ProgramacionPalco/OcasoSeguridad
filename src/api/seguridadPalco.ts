// Cliente para TODOS los endpoints de SeguridadPalcoController (api/seguridad-palco).
import { request } from './client';
import type {
  BitacoraEmpleado,
  BitacoraVisitantes,
  BusquedaChecador,
  CrearGuardia,
  CrearPaquete,
  CrearVisitante,
  EditarGuardia,
  Guardia,
  Paquete,
  PaseSalida,
  RegistrarMovimientoEmpleado,
  RegistrarMovimientoPaquete,
  RespuestaCreado,
  Sucursal,
  VisitantePersona,
} from './types';

function base64ToBytes(base64: string): Uint8Array {
  const bin = atob(base64.replace(/^data:[^,]+,/, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// ---------- Visitantes ----------
export const visitantesApi = {
  /** POST /visitantes */
  crearBitacora: (dto: CrearVisitante) =>
    request<RespuestaCreado>('/visitantes', { method: 'POST', body: dto }),

  /** GET /visitantes?fecha=yyyy-MM-dd */
  bitacoras: (fecha?: string) =>
    request<BitacoraVisitantes[]>('/visitantes', { query: { fecha } }),

  /** GET /visitantes/{id} */
  bitacora: (id: number) => request<BitacoraVisitantes>(`/visitantes/${id}`),

  /** GET /visitantes/dentro */
  personasDentro: () => request<VisitantePersona[]>('/visitantes/dentro'),

  /** PUT /visitantes/personas/{id}/salida */
  registrarSalida: (idPersona: number, guardiaSalida: string) =>
    request<{ mensaje: string }>(`/visitantes/personas/${idPersona}/salida`, {
      method: 'PUT',
      body: { guardiaSalida },
    }),
};

// ---------- Paquetería ----------
export const paqueteriaApi = {
  /** POST /paqueteria */
  crear: (dto: CrearPaquete) =>
    request<RespuestaCreado>('/paqueteria', { method: 'POST', body: dto }),

  /** GET /paqueteria?estatus=&fecha= */
  listar: (params: { estatus?: string; fecha?: string } = {}) =>
    request<Paquete[]>('/paqueteria', { query: params }),

  /** GET /paqueteria/{id} */
  obtener: (id: number) => request<Paquete>(`/paqueteria/${id}`),

  /** POST /paqueteria/{id}/movimientos */
  registrarMovimiento: (id: number, dto: RegistrarMovimientoPaquete) =>
    request<{ mensaje: string }>(`/paqueteria/${id}/movimientos`, { method: 'POST', body: dto }),

  /**
   * POST /paqueteria/{id}/firma (multipart/form-data)
   * Registra el movimiento (a recepción o al destinatario) con la firma de quien recibe.
   */
  registrarMovimientoConFirma: (
    id: number,
    datos: Omit<RegistrarMovimientoPaquete, 'firmaRuta' | 'usuarioRecibe'>,
    archivo: { base64: string; name?: string; type?: string },
  ) => {
    // El fetch global de Expo (expo/fetch) no acepta partes { uri, name, type } de
    // React Native: solo texto, Blob u objetos con bytes(). Se mandan los bytes del PNG.
    const bytes = base64ToBytes(archivo.base64);
    const fd = new FormData();
    fd.append('archivo', {
      bytes: async () => bytes,
      name: archivo.name ?? `firma-${id}.png`,
      type: archivo.type ?? 'image/png',
    } as any);
    fd.append('tipoMovimiento', datos.tipoMovimiento);
    fd.append('nombreRecibe', datos.nombreRecibe);
    if (datos.nombreEntrega) fd.append('nombreEntrega', datos.nombreEntrega);
    if (datos.usuarioEntrega) fd.append('usuarioEntrega', datos.usuarioEntrega);
    if (datos.observaciones) fd.append('observaciones', datos.observaciones);
    return request<{ mensaje: string }>(`/paqueteria/${id}/firma`, {
      method: 'POST',
      formData: fd,
      timeoutMs: 40000,
    });
  },
};

// ---------- Empleados ----------
export const empleadosApi = {
  /** GET /empleados/bitacora?fecha= */
  bitacora: (fecha?: string) =>
    request<BitacoraEmpleado[]>('/empleados/bitacora', { query: { fecha } }),

  /** GET /empleados/checador/{numeroChecador} */
  buscarPorChecador: (numeroChecador: string) =>
    request<BusquedaChecador>(`/empleados/checador/${encodeURIComponent(numeroChecador)}`),

  /** POST /empleados/movimiento */
  registrarMovimiento: (dto: RegistrarMovimientoEmpleado) =>
    request<{ mensaje: string }>('/empleados/movimiento', { method: 'POST', body: dto }),
};

// ---------- Guardias ----------
export const guardiasApi = {
  listar: () => request<Guardia[]>('/guardias'),
  obtener: (id: number) => request<Guardia>(`/guardias/${id}`),
  crear: (dto: CrearGuardia) => request<string>('/guardias', { method: 'POST', body: dto }),
  editar: (id: number, dto: EditarGuardia) =>
    request<string>(`/guardias/${id}`, { method: 'PUT', body: dto }),
  eliminar: (id: number) => request<string>(`/guardias/${id}`, { method: 'DELETE' }),
};

// ---------- Sucursales ----------
export const sucursalesApi = {
  listar: () => request<Sucursal[]>('/sucursales'),
};

// ---------- Pases de salida ----------
export const pasesSalidaApi = {
  /** GET /pases-salida?idSucursal= */
  recientes: (idSucursal: number) => request<PaseSalida[]>('/pases-salida', { query: { idSucursal } }),
  /** GET /pases-salida/pendientes?idSucursal= */
  pendientes: (idSucursal: number) =>
    request<PaseSalida[]>('/pases-salida/pendientes', { query: { idSucursal } }),
  /** PUT /pases-salida/{id}/salida */
  registrarSalida: (id: number) =>
    request<{ mensaje: string }>(`/pases-salida/${id}/salida`, { method: 'PUT' }),
  /** PUT /pases-salida/{id}/regreso */
  registrarRegreso: (id: number) =>
    request<{ mensaje: string }>(`/pases-salida/${id}/regreso`, { method: 'PUT' }),
};
