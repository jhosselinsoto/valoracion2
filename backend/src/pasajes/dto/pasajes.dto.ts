import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { CategoriaBeneficio, CategoriaPasajero, EstadoValidacion, MetodoPago } from '../pasaje.interface';

export class UpdateTarifarioDto {
  @IsNumber() @Min(0.5)
  GENERAL!: number;

  @IsNumber() @Min(0.5)
  ESCOLAR!: number;

  @IsNumber() @Min(0.5)
  UNIVERSITARIO!: number;

  @IsNumber() @Min(0.5)
  TERCERA_EDAD!: number;
}

export class CreateEstudianteDto {
  @IsInt() @Min(1)
  usuarioId!: number;

  @IsString() @IsNotEmpty() @MaxLength(80)
  nombre!: string;

  @IsString() @IsNotEmpty() @MaxLength(20)
  ci!: string;

  @IsIn(['ESCOLAR', 'UNIVERSITARIO', 'TERCERA_EDAD'])
  categoria!: CategoriaBeneficio;

  @IsOptional() @IsString() @MaxLength(40)
  rude?: string;

  @IsOptional() @IsString() @MaxLength(30)
  codigoEstudiantil?: string;

  @IsOptional() @IsString() @MaxLength(80)
  correoInstitucional?: string;

  @IsOptional() @IsInt() @Min(1915) @Max(2026)
  anioNacimiento?: number;

  @IsString() @IsNotEmpty() @MaxLength(120)
  fotoReferencia!: string;
}

export class VerificarOtpDto {
  @IsString() @Matches(/^\d{6}$/, { message: 'El código de verificación debe tener 6 dígitos' })
  codigo!: string;
}

export class RevisarEstudianteDto {
  @IsIn(['APROBADO', 'RECHAZADO'])
  estado!: Exclude<EstadoValidacion, 'PENDIENTE'>;
}

export class CreatePagoDto {
  @IsInt() @Min(1)
  microId!: number;

  @IsOptional() @IsInt() @Min(1)
  usuarioId?: number;

  @IsString() @IsNotEmpty() @MaxLength(100)
  paradaSubida!: string;

  @IsString() @IsNotEmpty() @MaxLength(100)
  paradaBajada!: string;

  @IsIn(['GENERAL', 'ESCOLAR', 'UNIVERSITARIO', 'TERCERA_EDAD'])
  categoria!: CategoriaPasajero;

  @IsIn(['TARJETA', 'QR', 'AL_SUBIR'])
  metodoPago!: MetodoPago;

  @IsString() @IsNotEmpty() @MaxLength(80)
  titular!: string;

  @IsOptional() @IsString() @MaxLength(20)
  ciTitular?: string;

  @ValidateIf((o: CreatePagoDto) => o.metodoPago === 'TARJETA')
  @IsString()
  @Matches(/^\d{4}$/, { message: 'Para tarjeta ingresa solo los últimos 4 dígitos' })
  ultimos4Digitos?: string;

  @IsString() @IsNotEmpty() @MaxLength(64)
  idempotencyKey!: string;
}
