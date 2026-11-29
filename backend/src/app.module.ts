import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { LineasModule } from './lineas/lineas.module';
import { MicrosModule } from './micros/micros.module';
import { PasajesModule } from './pasajes/pasajes.module';

@Module({ imports: [AuthModule, LineasModule, MicrosModule, PasajesModule] })
export class AppModule {}
