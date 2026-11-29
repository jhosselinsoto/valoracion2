export type CategoriaPasajero = 'GENERAL' | 'ESCOLAR' | 'UNIVERSITARIO' | 'TERCERA_EDAD';
export type CategoriaBeneficio = 'ESCOLAR' | 'UNIVERSITARIO' | 'TERCERA_EDAD';
export type EstadoValidacion = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
export type MetodoPago = 'TARJETA' | 'QR' | 'AL_SUBIR';

export interface Tarifario {
  GENERAL: number;
  ESCOLAR: number;
  UNIVERSITARIO: number;
  TERCERA_EDAD: number;
}

export interface EstudianteRegistro {
  id: number;
  usuarioId: number;
  nombre: string;
  ci: string;
  categoria: CategoriaBeneficio;
  rude?: string;
  codigoEstudiantil?: string;
  correoInstitucional?: string;
  anioNacimiento?: number;
  fotoReferencia: string;
  otpCodigo?: string;
  otpVerificado: boolean;
  estado: EstadoValidacion;
  fechaRegistro: string;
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
