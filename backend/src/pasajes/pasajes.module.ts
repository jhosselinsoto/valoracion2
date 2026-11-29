import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MicrosModule } from '../micros/micros.module';
import { PasajesController } from './pasajes.controller';
import { PasajesService } from './pasajes.service';

@Module({
  imports: [AuthModule, MicrosModule],
  controllers: [PasajesController],
  providers: [PasajesService],
})
export class PasajesModule {}
