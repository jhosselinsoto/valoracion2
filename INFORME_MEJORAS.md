# INFORME DE MEJORAS Y OPTIMIZACIÓN — RUTABOL-SCZ

**Materia:** Tecnología Web I · **Docente:** Ing. Paul Melgar Zabala  
**Base utilizada:** Repositorio `MauroMelgar98/Rutabol-scz` (Next.js + NestJS, Clase 7)

## Mejoras implementadas

1. **3 Consolas Separadas por Rol (RF-01, RNF-07, RNF-12):** Login con acceso independiente para **Pasajero** (interfaz grande y simple para 60+), **Micrero / Chofer** (alertas de parada) y **Administrador**.
2. **Validación Automática sin Cuello de Botella (RF-08, RF-09, RF-10, RN-04):** El registro valida automáticamente por correo sin que el Admin apruebe uno por uno: `@gmail.com` (Normal, Escolar con RUDE, o 60+ por año de nacimiento) y **5 dominios universitarios** (`@upds.edu.bo`, `@uagrm.edu.bo`, `@upsa.edu.bo`, `@utepsa.edu.bo`, `@ucb.edu.bo`). Incluye bloqueo de uso duplicado de descuento por 15 min y reloj en vivo anti-captura en el boleto.
3. **Paradas Exactas y Consola del Micrero (RF-04, RF-05, RF-14):** Cada línea cuenta con paradas fijas; el pasajero marca dónde sube y dónde baja, y el **Chofer** ve en pantalla en qué parada exactamente debe detenerse y si el pasaje ya fue pagado o se cobra al subir.
4. **Aforo 18–25 y Comparador de Líneas Repetidas (RF-03, RF-05, RF-06, RN-02):** Filtro GPS Haversine en 5 km que compara unidades de la misma línea (ej. dos Línea 10 Sur) y recomienda automáticamente la menos llena.
5. **4 Tarifas y 3 Métodos de Pago (RF-02, RF-11, RF-12, RNF-03, RNF-08):** Normal, Universitario, Niño/Escolar y Tercera Edad (60+); pago por **QR**, **Efectivo exacto al subir** y **Tarjeta** (solo últimos 4 dígitos e idempotencia).
6. **Trasbordos y Emergencias (RF-07, RF-13, RN-05..07):** Relevo programado (`DESCANSO`) y falla mecánica (`EMERGENCIA`) con selectores claros (`Línea + Interno + Placa`), verificación de cupo y auditoría.
