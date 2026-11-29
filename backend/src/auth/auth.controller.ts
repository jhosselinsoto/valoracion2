import { Body, Controller, Get, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Post('login') login(@Body() dto: LoginDto) { return this.service.login(dto); }
  @Post('register') register(@Body() dto: RegisterDto) { return this.service.register(dto); }
  @Get('usuarios') listarUsuarios() { return this.service.listarUsuarios(); }
}
