import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { CreateEstudianteDto, CreatePagoDto, RevisarEstudianteDto, UpdateTarifarioDto, VerificarOtpDto } from './dto/pasajes.dto';
import { PasajesService } from './pasajes.service';

@Controller('pasajes')
export class PasajesController {
  constructor(private readonly service: PasajesService) {}

  @Get('tarifas') obtenerTarifas() { return this.service.obtenerTarifario(); }
  @Patch('tarifas') actualizarTarifas(@Body() dto: UpdateTarifarioDto) { return this.service.actualizarTarifario(dto); }

  @Get('estudiantes') listarEstudiantes() { return this.service.listarEstudiantes(); }
  @Post('estudiantes') registrarEstudiante(@Body() dto: CreateEstudianteDto) { return this.service.registrarEstudiante(dto); }
  @Post('estudiantes/:id/verificar-otp') verificarOtp(@Param('id', ParseIntPipe) id: number, @Body() dto: VerificarOtpDto) {
    return this.service.verificarOtp(id, dto);
  }
  @Patch('estudiantes/:id/estado') revisarEstudiante(@Param('id', ParseIntPipe) id: number, @Body() dto: RevisarEstudianteDto) {
    return this.service.revisarEstudiante(id, dto);
  }

  @Get('pagos') listarPagos() { return this.service.listarPagos(); }
  @Post('pagos') procesarPago(@Body() dto: CreatePagoDto) { return this.service.procesarPago(dto); }
  @Patch('pagos/:id/recoger') marcarRecogido(@Param('id', ParseIntPipe) id: number) { return this.service.marcarRecogido(id); }
}
