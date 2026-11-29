import {
  ComprobantePago,
  Linea,
  LoginInput,
  Micro,
  MicroInput,
  PagoInput,
  RegisterInput,
  Tarifario,
  TrasbordoInput,
  TrasbordoRegistro,
  Usuario,
} from './types';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...options,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...options?.headers },
    });
  } catch {
    throw new Error('No hay conexión con el servidor (puerto 3001).');
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = Array.isArray(body?.message) ? body.message.join('. ') : body?.message;
    throw new Error(detail || `Error ${response.status}`);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  login: (data: LoginInput) => request<Usuario>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data: RegisterInput) => request<Usuario>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  usuarios: () => request<Usuario[]>('/auth/usuarios'),

  lineas: () => request<Linea[]>('/lineas'),
  micros: () => request<Micro[]>('/micros'),
  microsCercanos: (lat: number, lng: number, radioKm = 5) =>
    request<Micro[]>(`/micros/cercanos?lat=${lat}&lng=${lng}&radioKm=${radioKm}`),
  validarMicro: (lineaId: number, interno: string) =>
    request<Micro>(`/micros/validar?lineaId=${lineaId}&interno=${encodeURIComponent(interno)}`),
  crearMicro: (data: MicroInput) => request<Micro>('/micros', { method: 'POST', body: JSON.stringify(data) }),
  actualizarMicro: (id: number, data: MicroInput) =>
    request<Micro>(`/micros/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  eliminarMicro: (id: number) => request<void>(`/micros/${id}`, { method: 'DELETE' }),
  abordar: (id: number) => request<Micro>(`/micros/${id}/abordar`, { method: 'POST' }),
  descender: (id: number) => request<Micro>(`/micros/${id}/descender`, { method: 'POST' }),

  trasbordos: () => request<TrasbordoRegistro[]>('/micros/trasbordos'),
  crearTrasbordo: (data: TrasbordoInput) =>
    request<TrasbordoRegistro>('/micros/trasbordos', { method: 'POST', body: JSON.stringify(data) }),

  tarifas: () => request<Tarifario>('/pasajes/tarifas'),
  actualizarTarifas: (data: Tarifario) =>
    request<Tarifario>('/pasajes/tarifas', { method: 'PATCH', body: JSON.stringify(data) }),

  pagos: () => request<ComprobantePago[]>('/pasajes/pagos'),
  pagarPasaje: (data: PagoInput) =>
    request<ComprobantePago>('/pasajes/pagos', { method: 'POST', body: JSON.stringify(data) }),
  marcarRecogido: (id: number) =>
    request<ComprobantePago>(`/pasajes/pagos/${id}/recoger`, { method: 'PATCH' }),
};
