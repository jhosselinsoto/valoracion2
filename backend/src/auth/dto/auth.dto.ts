import { IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Ingresa un correo válido' })
  correo!: string;

  @IsString() @IsNotEmpty({ message: 'Ingresa tu contraseña' })
  password!: string;
}

export class RegisterDto {
  @IsString() @IsNotEmpty() @MaxLength(80)
  nombre!: string;

  @IsString() @IsNotEmpty() @MaxLength(20)
  ci!: string;

  @IsEmail({}, { message: 'Ingresa un correo válido' })
  correo!: string;

  @IsOptional() @IsString() @MaxLength(20)
  telefono?: string;

  @IsOptional() @IsInt() @Min(1915) @Max(2026)
  anioNacimiento?: number;

  @IsOptional() @IsString() @MaxLength(40)
  rude?: string;

  @IsString() @MinLength(4, { message: 'La contraseña debe tener al menos 4 caracteres' })
  password!: string;
}
