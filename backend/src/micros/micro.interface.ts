export type EstadoMicro = 'ACTIVO' | 'MANTENIMIENTO' | 'INACTIVO' | 'DESCANSO' | 'EMERGENCIA';
export type NivelOcupacion = 'DISPONIBLE' | 'MEDIO_LLENO' | 'LLENO';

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
}

export interface MicroRespuesta extends Micro {
  nivelOcupacion: NivelOcupacion;
  distanciaKm?: number;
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
