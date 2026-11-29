'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import type { Usuario } from '@/lib/types';

interface Props {
  onLogin: (usuario: Usuario) => void;
}

export function LoginView({ onLogin }: Props) {
  const [modo, setModo] = useState<'login' | 'registro'>('login');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [ci, setCi] = useState('');
  const [anioNacimiento, setAnioNacimiento] = useState('');
  const [rude, setRude] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function ingresar(correoVal: string, passVal: string) {
    setError('');
    setCargando(true);
    try {
      const user = await api.login({ correo: correoVal, password: passVal });
      onLogin(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setCargando(false);
    }
  }

  async function enviarFormulario(e: React.FormEvent) {
    e.preventDefault();
    if (modo === 'login') {
      await ingresar(correo, password);
      return;
    }
    setError('');
    setCargando(true);
    try {
      const user = await api.register({
        nombre,
        ci,
        correo,
        anioNacimiento: anioNacimiento ? Number(anioNacimiento) : undefined,
        rude: rude.trim() || undefined,
        password,
      });
      onLogin(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta');
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="loginWrap">
      <div className="loginCard" style={{ maxWidth: 540 }}>
        <div className="loginBrand">
          <div className="loginLogo">R</div>
          <div>
            <h1>RUTABOL - SCZ</h1>
            <p className="loginSub">Validación automática por correo · Sin trámites</p>
          </div>
        </div>

        <div className="alerta info" style={{ fontSize: 14, display: 'block', padding: '12px 14px' }}>
          <strong>Validación automática al registrarte:</strong><br />
          • <strong>No estudiantes:</strong> usa tu <code>@gmail.com</code> (si naces antes de 1966 activa 60+, o pon RUDE para escolar).<br />
          • <strong>Universitarios (descuento al instante):</strong> entra con tu correo de <code>@upds.edu.bo</code>, <code>@uagrm.edu.bo</code>, <code>@upsa.edu.bo</code>, <code>@utepsa.edu.bo</code> o <code>@ucb.edu.bo</code>.
        </div>

        <div className="loginModos">
          <button type="button" className={`modoBtn ${modo === 'login' ? 'modoBtnActivo' : ''}`} onClick={() => { setModo('login'); setError(''); }}>
            Iniciar sesión
          </button>
          <button type="button" className={`modoBtn ${modo === 'registro' ? 'modoBtnActivo' : ''}`} onClick={() => { setModo('registro'); setError(''); }}>
            Crear cuenta (Auto)
          </button>
        </div>

        {error && <div className="alerta error" role="alert">{error}</div>}

        <form className="formStack" onSubmit={(e) => void enviarFormulario(e)}>
          {modo === 'registro' && (
            <>
              <label className="campo">
                Tu nombre completo
                <input required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Juan Pérez" />
              </label>
              <label className="campo">
                Carnet de Identidad (CI)
                <input required value={ci} onChange={(e) => setCi(e.target.value)} placeholder="Ej: 5432100 SC" />
              </label>
              <div className="gridForm">
                <label className="campo">
                  Año de nacimiento (60+ automático)
                  <input type="number" min={1915} max={2026} value={anioNacimiento} onChange={(e) => setAnioNacimiento(e.target.value)} placeholder="Ej: 1960" />
                </label>
                <label className="campo">
                  Código RUDE (solo escolar)
                  <input value={rude} onChange={(e) => setRude(e.target.value)} placeholder="Opcional" />
                </label>
              </div>
            </>
          )}

          <label className="campo">
            Correo (@gmail.com o universitario)
            <input required type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="nombre@gmail.com o nombre@upds.edu.bo" />
          </label>
          <label className="campo">
            Contraseña
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Escribe tu contraseña" />
          </label>

          <button type="submit" className="btnGrande" disabled={cargando}>
            {cargando ? 'Ingresando...' : modo === 'login' ? 'Entrar ahora' : 'Crear cuenta y activar tarifa'}
          </button>
        </form>

        <div className="accesosRapidos">
          <p>Accesos rápidos de demostración (1 clic):</p>
          <div className="rapidoGrid">
            <button type="button" className="btnGrande" disabled={cargando} onClick={() => void ingresar('carlos@gmail.com', '1234')}>
              Pasajero (Gmail)
            </button>
            <button type="button" className="btnGrande" style={{ background: '#0369a1' }} disabled={cargando} onClick={() => void ingresar('ana.lopez@upds.edu.bo', '1234')}>
              Universitario (UPDS)
            </button>
            <button type="button" className="btnGrande" style={{ background: '#b45309' }} disabled={cargando} onClick={() => void ingresar('chofer@rutabol.bo', '1234')}>
              Soy Micrero (Chofer)
            </button>
            <button type="button" className="btnGrande azul" disabled={cargando} onClick={() => void ingresar('admin@rutabol.bo', 'admin123')}>
              Soy Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
