'use client';

import { useEffect, useState } from 'react';
import { AdminConsole } from '@/components/AdminConsole';
import { ChoferConsole } from '@/components/ChoferConsole';
import { ClienteConsole } from '@/components/ClienteConsole';
import { LoginView } from '@/components/LoginView';
import type { Usuario } from '@/lib/types';

const STORAGE_KEY = 'rutabol_usuario_v2';

export default function Home() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const guardado = window.sessionStorage.getItem(STORAGE_KEY);
    if (guardado) {
      try {
        setUsuario(JSON.parse(guardado) as Usuario);
      } catch {
        window.sessionStorage.removeItem(STORAGE_KEY);
      }
    }
    setListo(true);
  }, []);

  function iniciarSesion(u: Usuario) {
    setUsuario(u);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(u));
  }

  function cerrarSesion() {
    setUsuario(null);
    window.sessionStorage.removeItem(STORAGE_KEY);
  }

  if (!listo) return null;
  if (!usuario) return <LoginView onLogin={iniciarSesion} />;
  if (usuario.rol === 'ADMIN') return <AdminConsole usuario={usuario} onLogout={cerrarSesion} />;
  if (usuario.rol === 'CHOFER') return <ChoferConsole usuario={usuario} onLogout={cerrarSesion} />;
  return <ClienteConsole usuario={usuario} onLogout={cerrarSesion} />;
}
