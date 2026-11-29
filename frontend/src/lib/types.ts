export type RolUsuario = 'CLIENTE' | 'CHOFER' | 'ADMIN';
export type CategoriaPasajero = 'GENERAL' | 'ESCOLAR' | 'UNIVERSITARIO' | 'TERCERA_EDAD';

export interface Usuario {
  id: number;
  nombre: string;
  ci: string;
  correo: string;
  telefono: string;
  rol: RolUsuario;
  tarifaAutorizada: CategoriaPasajero;
  universidad?: string;
  validacionAutomatica: string;
}

export interface LoginInput {
  correo: string;
  password: string;
}

export interface RegisterInput {
  nombre: string;
  ci: string;
  correo: string;
  telefono?: string;
  anioNacimiento?: number;
  rude?: string;
  password: string;
}

export interface Linea {
  id: number;
  nombre: string;
  zona: string;
  descripcion: string;
  color: string;
  paradas: string[];
}

export type EstadoMicro = 'ACTIVO' | 'MANTENIMIENTO' | 'INACTIVO' | 'DESCANSO' | 'EMERGENCIA';
export type NivelOcupacion = 'DISPONIBLE' | 'MEDIO_LLENO' | 'LLENO';
export type MetodoPago = 'TARJETA' | 'QR' | 'AL_SUBIR';

export interface Micro {
  id: number;
  placa: string;
  interno: string;
  capacidad: number;
  pasajerosActuales: number;
  estado: EstadoMicro;
  lineaId: number;
  lat: number;
  lng: number;
  ubicacionActualizadaEn: string;
  nivelOcupacion: NivelOcupacion;
  distanciaKm?: number;
}

export interface MicroInput {
  placa: string;
  interno: string;
  capacidad: number;
  pasajerosActuales: number;
  estado: EstadoMicro;
  lineaId: number;
  lat: number;
  lng: number;
}

export interface TrasbordoRegistro {
  id: number;
  tipo: 'PROGRAMADO' | 'EMERGENCIA';
  origenMicroId: number;
  destinoMicroId: number;
  pasajerosTransferidos: number;
  motivo: string;
  fecha: string;
}

export interface TrasbordoInput {
  origenMicroId: number;
  destinoMicroId: number;
  tipo: 'PROGRAMADO' | 'EMERGENCIA';
  motivo: string;
}

export interface Tarifario {
  GENERAL: number;
  ESCOLAR: number;
  UNIVERSITARIO: number;
  TERCERA_EDAD: number;
}

export interface ComprobantePago {
  id: number;
  codigoComprobante: string;
  idempotencyKey: string;
  usuarioId?: number;
  microId: number;
  placa: string;
  interno: string;
  paradaSubida: string;
  paradaBajada: string;
  recogido: boolean;
  categoria: CategoriaPasajero;
  metodoPago: MetodoPago;
  estadoPago: 'PAGADO' | 'PENDIENTE_AL_SUBIR';
  montoBs: number;
  titular: string;
  ciTitular?: string;
  ultimos4Digitos?: string;
  codigoQr?: string;
  fecha: string;
}

export interface PagoInput {
  microId: number;
  usuarioId?: number;
  paradaSubida: string;
  paradaBajada: string;
  categoria: CategoriaPasajero;
  metodoPago: MetodoPago;
  titular: string;
  ciTitular?: string;
  ultimos4Digitos?: string;
  idempotencyKey: string;
}
