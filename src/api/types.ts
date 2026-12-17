// Tipos que reflejan los DTOs del módulo SeguridadPalco (APIOcaso).
// Las respuestas del API se normalizan a camelCase en client.ts.

// ---------- Catálogos ----------
export interface Guardia {
  id: number;
  nombre: string;
  apellidos: string;
  noEmpleado?: string | null;
}

export interface CrearGuardia {
  nombre: string;
  apellidos: string;
  noEmpleado?: string | null;
}

export type EditarGuardia = CrearGuardia;

export interface Sucursal {
  id: number;
  nombreSucursal: string;
}

// ---------- Visitantes ----------
export interface VisitantePersona {
  id: number;
  tipoRegistro?: string | null;
  vehiculo?: boolean | null;
  numeroPlacas?: string | null;
  tipoIdentificacion?: string | null;
  numeroIdentificacion?: string | null;
  numeroGafete?: string | null;
  nombreCompleto?: string | null;
  compania?: string | null;
  visitaA?: string | null;
  fotoIdentificacionFrente?: string | null;
  fotoIdentificacionReverso?: string | null;
  horaEntrada?: string | null;
  horaSalida?: string | null;
  guardiaEntrada?: string | null;
  guardiaSalida?: string | null;
  observaciones?: string | null;
  idSucursal?: number | null;
  nombreSucursal?: string | null;
}

export interface BitacoraVisitantes {
  id: number;
  folio?: string | null;
  fechaBitacora: string;
  nombreGerenteSeguridad?: string | null;
  sePresentoPercance?: boolean | null;
  comentariosGenerales?: string | null;
  nombreGuardia?: string | null;
  estatus?: string | null;
  idSucursal?: number | null;
  nombreSucursal?: string | null;
  personas: VisitantePersona[];
}

export interface CrearVisitantePersona {
  tipoRegistro: string;
  vehiculo: boolean;
  numeroPlacas?: string | null;
  tipoIdentificacion?: string | null;
  numeroIdentificacion?: string | null;
  numeroGafete?: string | null;
  nombreCompleto: string;
  compania?: string | null;
  visitaA: string;
  horaEntrada?: string | null;
  guardiaEntrada?: string | null;
  observaciones?: string | null;
}

export interface CrearVisitante {
  fechaBitacora: string;
  nombreGerenteSeguridad?: string | null;
  sePresentoPercance: boolean;
  comentariosGenerales?: string | null;
  /** En el API este campo es string (se probó: "56") */
  idGuardia: string;
  nombreGuardia: string;
  idSucursal: number;
  personas: CrearVisitantePersona[];
}

export interface RespuestaCreado {
  id: number;
  mensaje: string;
}

// ---------- Paquetería ----------
export type EstatusPaquete = 'Pendiente' | 'EnRecepcion' | 'Entregada' | 'Cancelada';
export type TipoEntrega = 'Directa' | 'Recepcion';
export type TipoMovimientoPaquete = 'EntregaARecepcion' | 'EntregaADestinatario';

export interface PaqueteriaMovimiento {
  id: number;
  tipoMovimiento: TipoMovimientoPaquete | string;
  nombreEntrega?: string | null;
  nombreRecibe?: string | null;
  usuarioEntrega?: string | null;
  usuarioRecibe?: string | null;
  fechaMovimiento: string;
  firmaRuta?: string | null;
  observaciones?: string | null;
}

export interface Paquete {
  id: number;
  folio?: string | null;
  fechaRecepcion: string;
  proveedor: string;
  nombrePersonaEntrega?: string | null;
  destinatario: string;
  inspeccionado?: boolean | null;
  inspeccionadoPor?: string | null;
  tipoEntrega: TipoEntrega | string;
  comentarios?: string | null;
  estatus: EstatusPaquete | string;
  idSucursal?: number | null;
  nombreSucursal?: string | null;
  movimientos: PaqueteriaMovimiento[];
}

export interface CrearPaquete {
  proveedor: string;
  nombrePersonaEntrega?: string | null;
  destinatario: string;
  inspeccionado: boolean;
  inspeccionadoPor?: string | null;
  tipoEntrega: TipoEntrega;
  comentarios?: string | null;
  idGuardia: number;
  idSucursal: number;
  usuarioRegistro?: string | null;
}

export interface RegistrarMovimientoPaquete {
  tipoMovimiento: TipoMovimientoPaquete;
  nombreEntrega?: string | null;
  nombreRecibe: string;
  usuarioEntrega?: string | null;
  usuarioRecibe?: string | null;
  firmaRuta?: string | null;
  observaciones?: string | null;
}

// ---------- Empleados ----------
export interface EmpleadoChecador {
  id: number;
  nombreEmpleado: string;
  numEmpleado?: string | null;
  numChecado?: string | null;
  puesto?: string | null;
  idDepartamento?: number | null;
}

export interface BusquedaChecador {
  coincidencias: number;
  empleados: EmpleadoChecador[];
}

export interface BitacoraEmpleado {
  id: number;
  idGuardia: number;
  fecha: string;
  hora?: string | null;
  nombreEmpleado: string;
  entradaSalida: 'ENTRADA' | 'SALIDA' | string;
  temperatura?: number | null;
}

export interface RegistrarMovimientoEmpleado {
  idGuardia: number;
  fecha: string;
  hora?: string | null;
  nombreEmpleado: string;
  entradaSalida: 'ENTRADA' | 'SALIDA';
  temperatura?: number | null;
}

// ---------- Pases de salida ----------
export interface PaseSalida {
  id: number;
  idEmpleado?: number | null;
  nombreEmpleado?: string | null;
  idDepartamento?: number | null;
  idResponsable?: number | null;
  motivo?: string | null;
  regresa?: number | null;
  fecha: string;
  horaSalida?: string | null;
  horaRegreso?: string | null;
  validaRegreso?: number | null;
  sucursal?: number | null;
  comentario?: string | null;
  /** Firmado por el jefe y por Recursos Humanos. */
  autorizado?: boolean;
}
