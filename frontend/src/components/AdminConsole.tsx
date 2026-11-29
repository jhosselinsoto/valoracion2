'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import type {
  ComprobantePago,
  EstadoMicro,
  Linea,
  Micro,
  MicroInput,
  Tarifario,
  TrasbordoRegistro,
  Usuario,
} from '@/lib/types';

type TabAdmin = 'micros' | 'usuarios' | 'trasbordos' | 'tarifas';

interface Props {
  usuario: Usuario;
  onLogout: () => void;
}

const estados: EstadoMicro[] = ['ACTIVO', 'MANTENIMIENTO', 'INACTIVO', 'DESCANSO', 'EMERGENCIA'];
const inicialMicro: MicroInput = {
  placa: '',
  interno: '',
  capacidad: 22,
  pasajerosActuales: 0,
  estado: 'ACTIVO',
  lineaId: 1,
  lat: -17.7833,
  lng: -63.1821,
};

export function AdminConsole({ usuario, onLogout }: Props) {
  const [tab, setTab] = useState<TabAdmin>('micros');
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [micros, setMicros] = useState<Micro[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [trasbordos, setTrasbordos] = useState<TrasbordoRegistro[]>([]);
  const [pagos, setPagos] = useState<ComprobantePago[]>([]);
  const [tarifas, setTarifas] = useState<Tarifario>({ GENERAL: 2.3, ESCOLAR: 1, UNIVERSITARIO: 1.5, TERCERA_EDAD: 1 });
  const [tarifaForm, setTarifaForm] = useState<Tarifario>({ GENERAL: 2.3, ESCOLAR: 1, UNIVERSITARIO: 1.5, TERCERA_EDAD: 1 });

  const [busqueda, setBusqueda] = useState('');
  const [filtroLinea, setFiltroLinea] = useState('todas');
  const [editando, setEditando] = useState<number | null>(null);
  const [form, setForm] = useState<MicroInput>(inicialMicro);

  const [trOrigen, setTrOrigen] = useState(1);
  const [trDestino, setTrDestino] = useState(2);
  const [trTipo, setTrTipo] = useState<'PROGRAMADO' | 'EMERGENCIA'>('PROGRAMADO');
  const [trMotivo, setTrMotivo] = useState('Relevo de turno programado');

  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const [l, m, u, tr, pg, tf] = await Promise.all([
        api.lineas(),
        api.micros(),
        api.usuarios(),
        api.trasbordos(),
        api.pagos(),
        api.tarifas(),
      ]);
      setLineas(l);
      setMicros(m);
      setUsuarios(u);
      setTrasbordos(tr);
      setPagos(pg);
      setTarifas(tf);
      setTarifaForm(tf);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos');
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const microsFiltrados = useMemo(
    () =>
      micros.filter((m) => {
        const okLinea = filtroLinea === 'todas' || m.lineaId === Number(filtroLinea);
        return okLinea && `${m.placa} ${m.interno}`.toLowerCase().includes(busqueda.toLowerCase());
      }),
    [micros, filtroLinea, busqueda],
  );

  const totalPasajeros = useMemo(() => micros.reduce((a, b) => a + b.pasajerosActuales, 0), [micros]);
  const totalRecaudado = useMemo(() => pagos.reduce((a, b) => a + b.montoBs, 0), [pagos]);

  function nombreLinea(id: number) {
    return lineas.find((l) => l.id === id)?.nombre ?? `Línea ${id}`;
  }

  function etiquetaMicro(m: Micro) {
    return `${nombreLinea(m.lineaId)} · Int. ${m.interno} (${m.placa}) — ${m.pasajerosActuales}/${m.capacidad} pax · ${m.estado}`;
  }

  function editar(m: Micro) {
    setEditando(m.id);
    setForm({
      placa: m.placa,
      interno: m.interno,
      capacidad: m.capacidad,
      pasajerosActuales: m.pasajerosActuales,
      estado: m.estado,
      lineaId: m.lineaId,
      lat: m.lat,
      lng: m.lng,
    });
    document.getElementById('formMicro')?.scrollIntoView({ behavior: 'smooth' });
  }

  function cancelar() {
    setEditando(null);
    setForm({ ...inicialMicro, lineaId: lineas[0]?.id ?? 1 });
  }

  async function guardarMicro(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setAviso('');
    try {
      if (editando === null) {
        await api.crearMicro(form);
        setAviso('Unidad registrada correctamente.');
      } else {
        await api.actualizarMicro(editando, form);
        setAviso('Unidad actualizada correctamente.');
      }
      cancelar();
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar');
    }
  }

  async function cambiarAforo(id: number, tipo: 'abordar' | 'descender') {
    setError('');
    setAviso('');
    try {
      const m = tipo === 'abordar' ? await api.abordar(id) : await api.descender(id);
      setAviso(`Aforo actualizado en ${m.placa}: ${m.pasajerosActuales}/${m.capacidad}`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el aforo');
    }
  }

  async function eliminarMicro(id: number) {
    if (!window.confirm('¿Eliminar esta unidad?')) return;
    setError('');
    try {
      await api.eliminarMicro(id);
      setAviso('Unidad eliminada.');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar');
    }
  }

  async function ejecutarTrasbordo(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setAviso('');
    try {
      const tr = await api.crearTrasbordo({ origenMicroId: trOrigen, destinoMicroId: trDestino, tipo: trTipo, motivo: trMotivo });
      setAviso(`Trasbordo ${tr.tipo} completado: ${tr.pasajerosTransferidos} pasajeros reasignados.`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo realizar el trasbordo');
    }
  }

  async function guardarTarifas(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.actualizarTarifas(tarifaForm);
      setAviso('Tarifario oficial actualizado.');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron actualizar las tarifas');
    }
  }

  return (
    <div>
      <header className="topbar admin">
        <div className="contenedor topbarInner">
          <div className="marca">
            <h2>RUTABOL - SCZ · Panel Admin (Automatizado)</h2>
            <small>Supervisión de flota, tarifas y validación automática por correo</small>
          </div>
          <div className="usuarioBar">
            <span className="rolTag">Admin: {usuario.nombre}</span>
            <button className="btnSalir" onClick={onLogout}>Cerrar sesión</button>
          </div>
        </div>
      </header>

      <main className="contenedor mainBody">
        {error && <div className="alerta error" role="alert">{error}</div>}
        {aviso && <div className="alerta exito" role="status">{aviso}</div>}

        <div className="kpiGrid">
          <div className="kpi"><small>Unidades activas</small><strong>{micros.filter((m) => m.estado === 'ACTIVO').length} / {micros.length}</strong></div>
          <div className="kpi"><small>Pasajeros en ruta</small><strong>{totalPasajeros}</strong></div>
          <div className="kpi"><small>Cuentas auto-validadas</small><strong>{usuarios.filter((u) => u.rol === 'CLIENTE').length}</strong></div>
          <div className="kpi"><small>Recaudación / Reservas</small><strong>Bs {totalRecaudado.toFixed(2)} ({pagos.length})</strong></div>
        </div>

        <div className="adminTabs">
          <button className={`adminTab ${tab === 'micros' ? 'activa' : ''}`} onClick={() => setTab('micros')}>Unidades y Aforo</button>
          <button className={`adminTab ${tab === 'usuarios' ? 'activa' : ''}`} onClick={() => setTab('usuarios')}>Usuarios (Auto-Validados)</button>
          <button className={`adminTab ${tab === 'trasbordos' ? 'activa' : ''}`} onClick={() => setTab('trasbordos')}>Trasbordos y Emergencias</button>
          <button className={`adminTab ${tab === 'tarifas' ? 'activa' : ''}`} onClick={() => setTab('tarifas')}>Tarifas y Reportes</button>
        </div>

        {tab === 'micros' && (
          <>
            <section className="panel">
              <h2>Flota registrada y control de aforo (18–25)</h2>
              <div className="gridForm" style={{ marginBottom: 16 }}>
                <label className="campo"><input placeholder="Buscar placa o interno" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} /></label>
                <label className="campo">
                  <select value={filtroLinea} onChange={(e) => setFiltroLinea(e.target.value)}>
                    <option value="todas">Todas las líneas</option>
                    {lineas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
                  </select>
                </label>
              </div>
              <div className="tablaWrap">
                <table>
                  <thead><tr><th>Línea</th><th>Interno</th><th>Placa</th><th>Aforo</th><th>Estado</th><th>Acciones</th></tr></thead>
                  <tbody>
                    {microsFiltrados.map((m) => (
                      <tr key={m.id}>
                        <td><strong>{nombreLinea(m.lineaId)}</strong></td>
                        <td>{m.interno}</td>
                        <td>{m.placa}</td>
                        <td>{m.pasajerosActuales}/{m.capacidad} <span className={`pill ${m.nivelOcupacion === 'DISPONIBLE' ? 'verde' : m.nivelOcupacion === 'MEDIO_LLENO' ? 'amarillo' : 'rojo'}`}>{m.nivelOcupacion.replace('_', ' ')}</span></td>
                        <td><span className={`pill ${m.estado === 'ACTIVO' ? 'verde' : m.estado === 'EMERGENCIA' ? 'rojo' : 'azul'}`}>{m.estado}</span></td>
                        <td className="accionesRow">
                          <button className="btnChico verde" onClick={() => void cambiarAforo(m.id, 'abordar')}>+1</button>
                          <button className="btnChico" onClick={() => void cambiarAforo(m.id, 'descender')}>-1</button>
                          <button className="btnChico" onClick={() => editar(m)}>Editar</button>
                          <button className="btnChico rojo" onClick={() => void eliminarMicro(m.id)}>Borrar</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="formMicro" className="panel">
              <h2>{editando === null ? 'Registrar nueva unidad' : `Editando unidad #${editando}`}</h2>
              <form className="gridForm" onSubmit={(e) => void guardarMicro(e)}>
                <label className="campo">Línea<select value={form.lineaId} onChange={(e) => setForm({ ...form, lineaId: Number(e.target.value) })}>{lineas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}</select></label>
                <label className="campo">Interno<input required value={form.interno} onChange={(e) => setForm({ ...form, interno: e.target.value })} placeholder="105" /></label>
                <label className="campo">Placa<input required value={form.placa} onChange={(e) => setForm({ ...form, placa: e.target.value })} placeholder="SCZ-005" /></label>
                <label className="campo">Capacidad (18–25)<input required type="number" min={18} max={25} value={form.capacidad} onChange={(e) => setForm({ ...form, capacidad: Number(e.target.value) })} /></label>
                <label className="campo">Pasajeros actuales<input required type="number" min={0} max={25} value={form.pasajerosActuales} onChange={(e) => setForm({ ...form, pasajerosActuales: Number(e.target.value) })} /></label>
                <label className="campo">Estado<select value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value as EstadoMicro })}>{estados.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
                <div className="accionesRow" style={{ gridColumn: '1 / -1' }}>
                  <button type="submit" className="btnGrande azul">{editando === null ? 'Guardar unidad' : 'Actualizar unidad'}</button>
                  {editando !== null && <button type="button" className="btnGrande claro" onClick={cancelar}>Cancelar</button>}
                </div>
              </form>
            </section>
          </>
        )}

        {tab === 'usuarios' && (
          <section className="panel">
            <h2>Usuarios validados automáticamente (0 trabajo manual)</h2>
            <p className="panelDesc">El sistema valida automáticamente por dominio de correo: <strong>@gmail.com</strong> (Normal/Escolar/60+) y las 5 universidades (<strong>@upds.edu.bo, @uagrm.edu.bo, @upsa.edu.bo, @utepsa.edu.bo, @ucb.edu.bo</strong>).</p>
            <div className="tablaWrap">
              <table>
                <thead><tr><th>Usuario</th><th>Correo</th><th>Tarifa asignada</th><th>Validación automática</th></tr></thead>
                <tbody>
                  {usuarios.filter((u) => u.rol === 'CLIENTE').map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.nombre}</strong><br /><small>CI: {u.ci}</small></td>
                      <td>{u.correo}</td>
                      <td><span className={`pill ${u.tarifaAutorizada === 'UNIVERSITARIO' ? 'azul' : 'verde'}`}>{u.tarifaAutorizada}</span></td>
                      <td>{u.validacionAutomatica}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === 'trasbordos' && (
          <section className="gridDos">
            <div className="panel">
              <h2>Ejecutar trasbordo / contingencia</h2>
              <p className="panelDesc">Ahora muestra claramente la Línea, el Interno y la Placa de cada micro.</p>
              <form className="formStack" onSubmit={(e) => void ejecutarTrasbordo(e)}>
                <label className="campo">
                  Tipo de evento
                  <select value={trTipo} onChange={(e) => setTrTipo(e.target.value as 'PROGRAMADO' | 'EMERGENCIA')}>
                    <option value="PROGRAMADO">Relevo programado (pasa a DESCANSO)</option>
                    <option value="EMERGENCIA">Emergencia / falla mecánica</option>
                  </select>
                </label>
                <label className="campo">
                  Micro que entrega pasajeros
                  <select value={trOrigen} onChange={(e) => setTrOrigen(Number(e.target.value))}>
                    {micros.map((m) => <option key={m.id} value={m.id}>{etiquetaMicro(m)}</option>)}
                  </select>
                </label>
                <label className="campo">
                  Micro que recibe pasajeros (ACTIVO)
                  <select value={trDestino} onChange={(e) => setTrDestino(Number(e.target.value))}>
                    {micros.map((m) => <option key={m.id} value={m.id}>{etiquetaMicro(m)}</option>)}
                  </select>
                </label>
                <label className="campo">Motivo<input required value={trMotivo} onChange={(e) => setTrMotivo(e.target.value)} /></label>
                <button type="submit" className="btnGrande azul">Confirmar trasbordo</button>
              </form>
            </div>

            <div className="panel">
              <h2>Auditoría de trasbordos ({trasbordos.length})</h2>
              <div className="tablaWrap">
                <table>
                  <thead><tr><th>Tipo</th><th>Origen → Destino</th><th>Pasajeros</th><th>Motivo</th></tr></thead>
                  <tbody>
                    {trasbordos.map((t) => (
                      <tr key={t.id}>
                        <td><span className={`pill ${t.tipo === 'EMERGENCIA' ? 'rojo' : 'azul'}`}>{t.tipo}</span></td>
                        <td>#{t.origenMicroId} → #{t.destinoMicroId}</td>
                        <td>{t.pasajerosTransferidos}</td>
                        <td>{t.motivo}</td>
                      </tr>
                    ))}
                    {!trasbordos.length && <tr><td colSpan={4}>Sin trasbordos registrados.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {tab === 'tarifas' && (
          <section className="gridDos">
            <div className="panel">
              <h2>Tarifario oficial (Bs)</h2>
              <form className="formStack" onSubmit={(e) => void guardarTarifas(e)}>
                <label className="campo">Normal<input required type="number" step="0.1" min={0.5} value={tarifaForm.GENERAL} onChange={(e) => setTarifaForm({ ...tarifaForm, GENERAL: Number(e.target.value) })} /></label>
                <label className="campo">Universitario<input required type="number" step="0.1" min={0.5} value={tarifaForm.UNIVERSITARIO} onChange={(e) => setTarifaForm({ ...tarifaForm, UNIVERSITARIO: Number(e.target.value) })} /></label>
                <label className="campo">Niño / Escolar<input required type="number" step="0.1" min={0.5} value={tarifaForm.ESCOLAR} onChange={(e) => setTarifaForm({ ...tarifaForm, ESCOLAR: Number(e.target.value) })} /></label>
                <label className="campo">Tercera Edad (60+)<input required type="number" step="0.1" min={0.5} value={tarifaForm.TERCERA_EDAD} onChange={(e) => setTarifaForm({ ...tarifaForm, TERCERA_EDAD: Number(e.target.value) })} /></label>
                <button type="submit" className="btnGrande azul">Guardar tarifario</button>
              </form>
            </div>

            <div className="panel">
              <h2>Resumen por línea ({pagos.length} viajes)</h2>
              <div className="tablaWrap">
                <table>
                  <thead><tr><th>Línea</th><th>Unidades</th><th>Ocupación</th></tr></thead>
                  <tbody>
                    {lineas.map((l) => {
                      const deLinea = micros.filter((m) => m.lineaId === l.id);
                      const pax = deLinea.reduce((a, b) => a + b.pasajerosActuales, 0);
                      const cap = deLinea.reduce((a, b) => a + b.capacidad, 0);
                      return (
                        <tr key={l.id}>
                          <td><strong>{l.nombre}</strong></td>
                          <td>{deLinea.length}</td>
                          <td>{pax} / {cap}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
