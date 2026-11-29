import { IsIn, IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CreateTrasbordoDto {
  @IsInt() @Min(1)
  origenMicroId!: number;

  @IsInt() @Min(1)
  destinoMicroId!: number;

  @IsIn(['PROGRAMADO', 'EMERGENCIA'])
  tipo!: 'PROGRAMADO' | 'EMERGENCIA';

  @IsString() @IsNotEmpty() @MaxLength(160)
  motivo!: string;
}
