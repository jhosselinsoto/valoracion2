import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { LineasService } from '../lineas/lineas.service';
import { CreateMicroDto } from './dto/create-micro.dto';
import { CreateTrasbordoDto } from './dto/create-trasbordo.dto';
import { UpdateMicroDto } from './dto/update-micro.dto';
import { Micro, MicroRespuesta, NivelOcupacion, TrasbordoRegistro } from './micro.interface';

@Injectable()
export class MicrosService {
  private micros: Micro[] = [
    { id: 1, placa: 'SCZ-001', interno: '101', capacidad: 22, pasajerosActuales: 18, estado: 'ACTIVO', lineaId: 1, lat: -17.7810, lng: -63.1815, ubicacionActualizadaEn: new Date().toISOString() },
    { id: 2, placa: 'SCZ-004', interno: '104', capacidad: 24, pasajerosActuales: 5, estado: 'ACTIVO', lineaId: 1, lat: -17.7760, lng: -63.1840, ubicacionActualizadaEn: new Date().toISOString() },
    { id: 3, placa: 'SCZ-002', interno: '202', capacidad: 20, pasajerosActuales: 15, estado: 'ACTIVO', lineaId: 2, lat: -17.7755, lng: -63.1750, ubicacionActualizadaEn: new Date().toISOString() },
    { id: 4, placa: 'SCZ-008', interno: '208', capacidad: 22, pasajerosActuales: 4, estado: 'ACTIVO', lineaId: 2, lat: -17.7850, lng: -63.1780, ubicacionActualizadaEn: new Date().toISOString() },
    { id: 5, placa: 'SCZ-003', interno: '303', capacidad: 25, pasajerosActuales: 23, estado: 'ACTIVO', lineaId: 3, lat: -17.7910, lng: -63.1860, ubicacionActualizadaEn: new Date().toISOString() },
    { id: 6, placa: 'SCZ-010', interno: '310', capacidad: 24, pasajerosActuales: 6, estado: 'ACTIVO', lineaId: 3, lat: -17.7960, lng: -63.1890, ubicacionActualizadaEn: new Date().toISOString() },
    { id: 7, placa: 'SCZ-040', interno: '401', capacidad: 20, pasajerosActuales: 9, estado: 'ACTIVO', lineaId: 4, lat: -17.7790, lng: -63.1700, ubicacionActualizadaEn: new Date().toISOString() },
  ];
  private trasbordos: TrasbordoRegistro[] = [];
  private nextId = 8;
  private nextTrasbordoId = 1;

  constructor(private readonly lineas: LineasService) {}

  private calcularNivel(pasajeros: number, capacidad: number): NivelOcupacion {
    if (pasajeros >= capacidad) return 'LLENO';
    if (pasajeros >= Math.ceil(capacidad * 0.5)) return 'MEDIO_LLENO';
    return 'DISPONIBLE';
  }

  private enriquecer(micro: Micro, distanciaKm?: number): MicroRespuesta {
    return {
      ...micro,
      nivelOcupacion: this.calcularNivel(micro.pasajerosActuales, micro.capacidad),
      ...(distanciaKm !== undefined ? { distanciaKm } : {}),
    };
  }

  private distanciaHaversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = rad(lat2 - lat1);
    const dLng = rad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
  }

  findAll(): MicroRespuesta[] {
    return this.micros.map((m) => this.enriquecer(m));
  }

  findCercanos(lat: number, lng: number, radioKm = 5): MicroRespuesta[] {
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      throw new BadRequestException('Coordenadas lat y lng inválidas');
    }
    return this.micros
      .filter((m) => m.estado === 'ACTIVO')
      .map((m) => ({ micro: m, dist: this.distanciaHaversineKm(lat, lng, m.lat, m.lng) }))
      .filter((item) => item.dist <= radioKm)
      .sort((a, b) => a.dist - b.dist)
      .map((item) => this.enriquecer(item.micro, item.dist));
  }

  validarUnidad(lineaId: number, interno: string): MicroRespuesta {
    const micro = this.micros.find(
      (m) => m.lineaId === lineaId && m.interno.toUpperCase() === interno.trim().toUpperCase(),
    );
    if (!micro) throw new NotFoundException('No existe un micro con esa línea y número interno');
    return this.enriquecer(micro);
  }

  findOne(id: number): MicroRespuesta {
    const micro = this.micros.find((item) => item.id === id);
    if (!micro) throw new NotFoundException('El micro no existe');
    return this.enriquecer(micro);
  }

  private verificarDuplicados(placa: string, interno: string, lineaId: number, ignorarId?: number) {
    if (this.micros.some((m) => m.id !== ignorarId && m.placa.toUpperCase() === placa.toUpperCase())) {
      throw new ConflictException('La placa ya está registrada');
    }
    if (this.micros.some((m) => m.id !== ignorarId && m.lineaId === lineaId && m.interno.toUpperCase() === interno.toUpperCase())) {
      throw new ConflictException('Ya existe ese número interno en la misma línea');
    }
  }

  create(dto: CreateMicroDto): MicroRespuesta {
    this.lineas.findOne(dto.lineaId);
    const placa = dto.placa.trim().toUpperCase();
    const interno = dto.interno.trim();
    const pasajerosActuales = dto.pasajerosActuales ?? 0;
    if (pasajerosActuales > dto.capacidad) {
      throw new BadRequestException('Los pasajeros actuales no pueden superar la capacidad autorizada');
    }
    this.verificarDuplicados(placa, interno, dto.lineaId);
    const micro: Micro = {
      id: this.nextId++,
      placa,
      interno,
      capacidad: dto.capacidad,
      pasajerosActuales,
      estado: dto.estado,
      lineaId: dto.lineaId,
      lat: dto.lat ?? -17.7833,
      lng: dto.lng ?? -63.1821,
      ubicacionActualizadaEn: new Date().toISOString(),
    };
    this.micros.push(micro);
    return this.enriquecer(micro);
  }

  update(id: number, dto: UpdateMicroDto): MicroRespuesta {
    const actual = this.micros.find((m) => m.id === id);
    if (!actual) throw new NotFoundException('El micro no existe');
    const lineaId = dto.lineaId ?? actual.lineaId;
    if (dto.lineaId !== undefined) this.lineas.findOne(dto.lineaId);
    const placa = (dto.placa ?? actual.placa).trim().toUpperCase();
    const interno = (dto.interno ?? actual.interno).trim();
    const capacidad = dto.capacidad ?? actual.capacidad;
    const pasajerosActuales = dto.pasajerosActuales ?? actual.pasajerosActuales;
    if (pasajerosActuales > capacidad) {
      throw new BadRequestException('Los pasajeros actuales no pueden superar la capacidad autorizada');
    }
    this.verificarDuplicados(placa, interno, lineaId, id);
    const actualizado: Micro = {
      ...actual,
      ...dto,
      placa,
      interno,
      lineaId,
      capacidad,
      pasajerosActuales,
      ubicacionActualizadaEn:
        dto.lat !== undefined || dto.lng !== undefined ? new Date().toISOString() : actual.ubicacionActualizadaEn,
    };
    this.micros = this.micros.map((m) => (m.id === id ? actualizado : m));
    return this.enriquecer(actualizado);
  }

  registrarAbordaje(id: number): MicroRespuesta {
    const micro = this.micros.find((m) => m.id === id);
    if (!micro) throw new NotFoundException('El micro no existe');
    if (micro.estado !== 'ACTIVO') {
      throw new BadRequestException(`Unidad no habilitada para abordaje (estado: ${micro.estado})`);
    }
    if (micro.pasajerosActuales >= micro.capacidad) {
      throw new ConflictException('Aforo completo: no se permiten nuevos abordajes en esta unidad');
    }
    micro.pasajerosActuales += 1;
    return this.enriquecer(micro);
  }

  registrarDescenso(id: number): MicroRespuesta {
    const micro = this.micros.find((m) => m.id === id);
    if (!micro) throw new NotFoundException('El micro no existe');
    if (micro.pasajerosActuales > 0) micro.pasajerosActuales -= 1;
    return this.enriquecer(micro);
  }

  realizarTrasbordo(dto: CreateTrasbordoDto): TrasbordoRegistro {
    if (dto.origenMicroId === dto.destinoMicroId) {
      throw new BadRequestException('La unidad origen y destino deben ser distintas');
    }
    const origen = this.micros.find((m) => m.id === dto.origenMicroId);
    const destino = this.micros.find((m) => m.id === dto.destinoMicroId);
    if (!origen || !destino) throw new NotFoundException('Micro origen o destino no encontrado');
    if (destino.estado !== 'ACTIVO') {
      throw new BadRequestException('La unidad destino debe estar en estado ACTIVO');
    }
    if (destino.pasajerosActuales + origen.pasajerosActuales > destino.capacidad) {
      throw new ConflictException(
        `Cupo insuficiente en destino: caben ${destino.capacidad - destino.pasajerosActuales} y se requieren ${origen.pasajerosActuales}`,
      );
    }
    const transferidos = origen.pasajerosActuales;
    destino.pasajerosActuales += transferidos;
    origen.pasajerosActuales = 0;
    origen.estado = dto.tipo === 'EMERGENCIA' ? 'EMERGENCIA' : 'DESCANSO';
    const registro: TrasbordoRegistro = {
      id: this.nextTrasbordoId++,
      tipo: dto.tipo,
      origenMicroId: origen.id,
      destinoMicroId: destino.id,
      pasajerosTransferidos: transferidos,
      motivo: dto.motivo.trim(),
      fecha: new Date().toISOString(),
    };
    this.trasbordos.unshift(registro);
    return registro;
  }

  listarTrasbordos(): TrasbordoRegistro[] {
    return [...this.trasbordos];
  }

  remove(id: number): void {
    this.findOne(id);
    this.micros = this.micros.filter((m) => m.id !== id);
  }
}
