import { Injectable, NotFoundException } from '@nestjs/common';
import { Linea } from './linea.interface';

@Injectable()
export class LineasService {
  private readonly lineas: Linea[] = [
    {
      id: 1,
      nombre: 'Línea 47 Norte',
      zona: 'Zona norte',
      descripcion: 'Ruta Universitaria Norte',
      color: '#0f766e',
      paradas: ['Parada 1: 2do Anillo y Av. Banzer', 'Parada 2: Campus UPDS', 'Parada 3: 4to Anillo y Cristo Redentor', 'Parada 4: Av. Alemana y 3er Anillo'],
    },
    {
      id: 2,
      nombre: 'Línea 55 Centro',
      zona: 'Zona central',
      descripcion: 'Ruta Anillo Central',
      color: '#2563eb',
      paradas: ['Parada 1: Plaza 24 de Septiembre', 'Parada 2: Mercado Los Pozos', 'Parada 3: Av. Cañoto y 1er Anillo', 'Parada 4: Parque Urbano Central'],
    },
    {
      id: 3,
      nombre: 'Línea 10 Sur',
      zona: 'Zona sur',
      descripcion: 'Ruta Zona Sur',
      color: '#c2410c',
      paradas: ['Parada 1: Plaza Blacutt', 'Parada 2: Mercado La Ramada', 'Parada 3: Av. Santos Dumont 3er Anillo', 'Parada 4: Campus UAGRM (Módulos)'],
    },
    {
      id: 4,
      nombre: 'Línea 40 Este',
      zona: 'Zona este',
      descripcion: 'Ruta Zona Este',
      color: '#7c3aed',
      paradas: ['Parada 1: Av. Virgen de Cotoca 2do Anillo', 'Parada 2: Hospital Japonés', 'Parada 3: 4to Anillo y Mutualista', 'Parada 4: Plaza Villa 1ro de Mayo'],
    },
  ];

  findAll(): Linea[] { return this.lineas; }
  findOne(id: number): Linea {
    const linea = this.lineas.find((item) => item.id === id);
    if (!linea) throw new NotFoundException('La línea no existe');
    return linea;
  }
}
