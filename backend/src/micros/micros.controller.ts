import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { MicrosService } from './micros.service';
import { CreateMicroDto } from './dto/create-micro.dto';
import { UpdateMicroDto } from './dto/update-micro.dto';
import { CreateTrasbordoDto } from './dto/create-trasbordo.dto';

@Controller('micros')
export class MicrosController {
  constructor(private readonly service: MicrosService) {}

  @Get() findAll() { return this.service.findAll(); }
  @Get('cercanos') findCercanos(@Query('lat') lat: string, @Query('lng') lng: string, @Query('radioKm') radioKm?: string) {
    return this.service.findCercanos(Number(lat), Number(lng), radioKm ? Number(radioKm) : 5);
  }
  @Get('validar') validar(@Query('lineaId', ParseIntPipe) lineaId: number, @Query('interno') interno: string) {
    return this.service.validarUnidad(lineaId, interno);
  }
  @Get('trasbordos') listarTrasbordos() { return this.service.listarTrasbordos(); }
  @Post('trasbordos') crearTrasbordo(@Body() dto: CreateTrasbordoDto) { return this.service.realizarTrasbordo(dto); }

  @Get(':id') findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOne(id); }
  @Post() create(@Body() dto: CreateMicroDto) { return this.service.create(dto); }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMicroDto) { return this.service.update(id, dto); }
  @Post(':id/abordar') abordar(@Param('id', ParseIntPipe) id: number) { return this.service.registrarAbordaje(id); }
  @Post(':id/descender') descender(@Param('id', ParseIntPipe) id: number) { return this.service.registrarDescenso(id); }
  @Delete(':id') @HttpCode(204) remove(@Param('id', ParseIntPipe) id: number) { this.service.remove(id); }
}
