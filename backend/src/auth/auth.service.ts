import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { LoginDto, RegisterDto } from './dto/auth.dto';

export type RolUsuario = 'CLIENTE' | 'CHOFER' | 'ADMIN';
export type TarifaAutorizada = 'GENERAL' | 'ESCOLAR' | 'UNIVERSITARIO' | 'TERCERA_EDAD';

export const UNIVERSIDADES_PERMITIDAS: Record<string, string> = {
  '@upds.edu.bo': 'UPDS (Univ. Privada Domingo Savio)',
  '@uagrm.edu.bo': 'UAGRM (Gabriel René Moreno)',
  '@upsa.edu.bo': 'UPSA',
  '@utepsa.edu.bo': 'UTEPSA',
  '@ucb.edu.bo': 'UCB (Universidad Católica)',
};

export interface UsuarioPublico {
  id: number;
  nombre: string;
  ci: string;
  correo: string;
  telefono: string;
  rol: RolUsuario;
  tarifaAutorizada: TarifaAutorizada;
  universidad?: string;
  validacionAutomatica: string;
}

interface UsuarioInterno extends UsuarioPublico {
  password: string;
}

@Injectable()
export class AuthService {
  private usuarios: UsuarioInterno[] = [
    {
      id: 1,
      nombre: 'Carlos Mendoza',
      ci: '4582190 SC',
      correo: 'carlos@gmail.com',
      telefono: '71000001',
      rol: 'CLIENTE',
      tarifaAutorizada: 'GENERAL',
      validacionAutomatica: 'Cuenta Gmail verificada (Tarifa Normal)',
      password: '1234',
    },
    {
      id: 2,
      nombre: 'Ana López',
      ci: '9876543 SC',
      correo: 'ana.lopez@upds.edu.bo',
      telefono: '71000005',
      rol: 'CLIENTE',
      tarifaAutorizada: 'UNIVERSITARIO',
      universidad: 'UPDS (Univ. Privada Domingo Savio)',
      validacionAutomatica: 'Dominio universitario @upds.edu.bo verificado automáticamente',
      password: '1234',
    },
    {
      id: 3,
      nombre: 'Don Mario (Chofer)',
      ci: '3321098 SC',
      correo: 'chofer@rutabol.bo',
      telefono: '71000003',
      rol: 'CHOFER',
      tarifaAutorizada: 'GENERAL',
      validacionAutomatica: 'Conductor habilitado',
      password: '1234',
    },
    {
      id: 4,
      nombre: 'Administrador General',
      ci: '1000001 SC',
      correo: 'admin@rutabol.bo',
      telefono: '71000002',
      rol: 'ADMIN',
      tarifaAutorizada: 'GENERAL',
      validacionAutomatica: 'Administrador del sistema',
      password: 'admin123',
    },
  ];
  private nextId = 5;

  private limpiar(u: UsuarioInterno): UsuarioPublico {
    const { password: _, ...publico } = u;
    return publico;
  }

  private detectarUniversidad(correo: string): string | undefined {
    const lower = correo.toLowerCase();
    const dominio = Object.keys(UNIVERSIDADES_PERMITIDAS).find((d) => lower.endsWith(d));
    return dominio ? UNIVERSIDADES_PERMITIDAS[dominio] : undefined;
  }

  listarUsuarios(): UsuarioPublico[] {
    return this.usuarios.map((u) => this.limpiar(u));
  }

  findById(id: number): UsuarioPublico | undefined {
    const user = this.usuarios.find((u) => u.id === id);
    return user ? this.limpiar(user) : undefined;
  }

  login(dto: LoginDto): UsuarioPublico {
    const correo = dto.correo.trim().toLowerCase();
    const user = this.usuarios.find((u) => u.correo === correo && u.password === dto.password);
    if (!user) throw new UnauthorizedException('Correo o contraseña incorrectos');
    return this.limpiar(user);
  }

  register(dto: RegisterDto): UsuarioPublico {
    const correo = dto.correo.trim().toLowerCase();
    if (this.usuarios.some((u) => u.correo === correo)) {
      throw new ConflictException('Ese correo ya está registrado');
    }

    const universidad = this.detectarUniversidad(correo);
    const esGmail = correo.endsWith('@gmail.com');
    if (!universidad && !esGmail) {
      throw new BadRequestException(
        'Usa @gmail.com (pasajero normal/escolar/60+) o un correo universitario autorizado (@upds.edu.bo, @uagrm.edu.bo, @upsa.edu.bo, @utepsa.edu.bo, @ucb.edu.bo)',
      );
    }

    let tarifaAutorizada: TarifaAutorizada = 'GENERAL';
    let validacionAutomatica = 'Cuenta Gmail verificada (Tarifa Normal)';

    if (universidad) {
      tarifaAutorizada = 'UNIVERSITARIO';
      validacionAutomatica = `Validado automáticamente por dominio de ${universidad}`;
    } else if (dto.rude?.trim()) {
      tarifaAutorizada = 'ESCOLAR';
      validacionAutomatica = `Validado automáticamente con RUDE ${dto.rude.trim()}`;
    } else if (dto.anioNacimiento && new Date().getFullYear() - dto.anioNacimiento >= 60) {
      tarifaAutorizada = 'TERCERA_EDAD';
      validacionAutomatica = `Validado automáticamente: Tercera Edad (nacido en ${dto.anioNacimiento})`;
    }

    const nuevo: UsuarioInterno = {
      id: this.nextId++,
      nombre: dto.nombre.trim(),
      ci: dto.ci.trim(),
      correo,
      telefono: dto.telefono?.trim() || 'Sin teléfono',
      rol: 'CLIENTE',
      tarifaAutorizada,
      universidad,
      validacionAutomatica,
      password: dto.password,
    };
    this.usuarios.push(nuevo);
    return this.limpiar(nuevo);
  }
}
