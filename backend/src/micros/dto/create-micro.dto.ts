import { IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { EstadoMicro } from '../micro.interface';

export class CreateMicroDto {
  @IsString() @IsNotEmpty() @MaxLength(20)
  placa!: string;

  @IsString() @IsNotEmpty() @MaxLength(20)
  interno!: string;

  @IsInt() @Min(18) @Max(25)
  capacidad!: number;

  @IsOptional() @IsInt() @Min(0) @Max(25)
  pasajerosActuales?: number;

  @IsIn(['ACTIVO', 'MANTENIMIENTO', 'INACTIVO', 'DESCANSO', 'EMERGENCIA'])
  estado!: EstadoMicro;

  @IsInt() @Min(1)
  lineaId!: number;

  @IsOptional() @IsNumber()
  lat?: number;

  @IsOptional() @IsNumber()
  lng?: number;
}
