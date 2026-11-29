import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { MicrosService } from '../micros/micros.service';
import { CreateEstudianteDto, CreatePagoDto, RevisarEstudianteDto, UpdateTarifarioDto, VerificarOtpDto } from './dto/pasajes.dto';
import { ComprobantePago, EstudianteRegistro, Tarifario } from './pasaje.interface';

@Injectable()
export class PasajesService {
  private tarifario: Tarifario = { GENERAL: 2.3, ESCOLAR: 1.0, UNIVERSITARIO: 1.5, TERCERA_EDAD: 1.0 };
  private estudiantes: EstudianteRegistro[] = [];
  private pagos: ComprobantePago[] = [];
  private nextEstudianteId = 1;
  private nextPagoId = 1;

  constructor(
    private readonly micros: MicrosService,
    private readonly auth: AuthService,
  ) {}

  obtenerTarifario(): Tarifario { return { ...this.tarifario }; }

  actualizarTarifario(dto: UpdateTarifarioDto): Tarifario {
    this.tarifario = { GENERAL: dto.GENERAL, ESCOLAR: dto.ESCOLAR, UNIVERSITARIO: dto.UNIVERSITARIO, TERCERA_EDAD: dto.TERCERA_EDAD };
    return this.obtenerTarifario();
  }

  listarEstudiantes(): EstudianteRegistro[] { return [...this.estudiantes]; }

  registrarEstudiante(dto: CreateEstudianteDto): EstudianteRegistro {
    const registro: EstudianteRegistro = {
      id: this.nextEstudianteId++,
      usuarioId: dto.usuarioId,
      nombre: dto.nombre.trim(),
      ci: dto.ci.trim(),
      categoria: dto.categoria,
      rude: dto.rude?.trim(),
      codigoEstudiantil: dto.codigoEstudiantil?.trim(),
      correoInstitucional: dto.correoInstitucional?.trim().toLowerCase(),
      anioNacimiento: dto.anioNacimiento,
      fotoReferencia: dto.fotoReferencia.trim(),
      otpVerificado: true,
      estado: 'APROBADO',
      fechaRegistro: new Date().toISOString(),
    };
    this.estudiantes.unshift(registro);
    return registro;
  }

  verificarOtp(id: number, dto: VerificarOtpDto): EstudianteRegistro {
    const est = this.estudiantes.find((e) => e.id === id);
    if (!est) throw new NotFoundException('Solicitud no encontrada');
    if (est.otpCodigo && est.otpCodigo !== dto.codigo.trim()) throw new BadRequestException('OTP inválido');
    est.otpVerificado = true;
    return est;
  }

  revisarEstudiante(id: number, dto: RevisarEstudianteDto): EstudianteRegistro {
    const est = this.estudiantes.find((e) => e.id === id);
    if (!est) throw new NotFoundException('Solicitud no encontrada');
    est.estado = dto.estado;
    return est;
  }

  procesarPago(dto: CreatePagoDto): ComprobantePago {
    const existente = this.pagos.find((p) => p.idempotencyKey === dto.idempotencyKey);
    if (existente) return existente;

    if (dto.paradaSubida.trim() === dto.paradaBajada.trim()) {
      throw new BadRequestException('La parada donde bajas debe ser diferente a la parada donde subes');
    }

    const user = dto.usuarioId ? this.auth.findById(dto.usuarioId) : undefined;
    if (dto.categoria !== 'GENERAL') {
      if (!user || user.tarifaAutorizada !== dto.categoria) {
        throw new BadRequestException(
          `Tu cuenta (${user?.correo ?? 'sin sesión'}) está autorizada solo para tarifa ${user?.tarifaAutorizada ?? 'GENERAL'}. Para Universitario debes ingresar con tu correo institucional.`,
        );
      }
      const hace15Min = Date.now() - 15 * 60 * 1000;
      const abuso = this.pagos.find(
        (p) =>
          p.usuarioId === dto.usuarioId &&
          p.microId === dto.microId &&
          p.categoria !== 'GENERAL' &&
          new Date(p.fecha).getTime() >= hace15Min,
      );
      if (abuso) {
        throw new ConflictException(
          'Antifraude: ya usaste tu descuento personal en este micro hace menos de 15 minutos.',
        );
      }
    }

    const micro = this.micros.registrarAbordaje(dto.microId);
    const montoBs = this.tarifario[dto.categoria];

    const comprobante: ComprobantePago = {
      id: this.nextPagoId++,
      codigoComprobante: `RUT-${String(this.nextPagoId).padStart(4, '0')}-${Date.now().toString().slice(-4)}`,
      idempotencyKey: dto.idempotencyKey,
      usuarioId: dto.usuarioId,
      microId: micro.id,
      placa: micro.placa,
      interno: micro.interno,
      paradaSubida: dto.paradaSubida.trim(),
      paradaBajada: dto.paradaBajada.trim(),
      recogido: false,
      categoria: dto.categoria,
      metodoPago: dto.metodoPago,
      estadoPago: dto.metodoPago === 'AL_SUBIR' ? 'PENDIENTE_AL_SUBIR' : 'PAGADO',
      montoBs,
      titular: dto.titular.trim(),
      ciTitular: dto.ciTitular?.trim() || user?.ci,
      ultimos4Digitos: dto.metodoPago === 'TARJETA' ? dto.ultimos4Digitos : undefined,
      codigoQr: dto.metodoPago === 'QR' ? `QR-RUTABOL-${micro.placa}-${Date.now().toString().slice(-5)}` : undefined,
      fecha: new Date().toISOString(),
    };
    this.pagos.unshift(comprobante);
    return comprobante;
  }

  marcarRecogido(id: number): ComprobantePago {
    const pago = this.pagos.find((p) => p.id === id);
    if (!pago) throw new NotFoundException('Boleto no encontrado');
    pago.recogido = true;
    pago.estadoPago = 'PAGADO';
    return pago;
  }

  listarPagos(): ComprobantePago[] { return [...this.pagos]; }
}
