'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import type { ComprobantePago, Linea, Micro, Usuario } from '@/lib/types';

interface Props {
  usuario: Usuario;
  onLogout: () => void;
}

export function ChoferConsole({ usuario, onLogout }: Props) {
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [micros, setMicros] = useState<Micro[]>([]);
  const [pagos, setPagos] = useState<ComprobantePago[]>([]);
  const [microIdSel, setMicroIdSel] = useState<number>(6);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const [l, m, p] = await Promise.all([api.lineas(), api.micros(), api.pagos()]);
      setLineas(l);
      setMicros(m);
      setPagos(p);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos del recorrido');
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const miMicro = useMemo(() => micros.find((m) => m.id === microIdSel) ?? micros[0], [micros, microIdSel]);
  const miLinea = useMemo(() => lineas.find((l) => l.id === miMicro?.lineaId), [lineas, miMicro]);
  const pasajerosDeMiMicro = useMemo(() => pagos.filter((p) => p.microId === miMicro?.id), [pagos, miMicro]);

  const esperandoPorParada = useMemo(() => {
    const pendientes = pasajerosDeMiMicro.filter((p) => !p.recogido);
    const mapa = new Map<string, ComprobantePago[]>();
    pendientes.forEach((p) => {
      const arr = mapa.get(p.paradaSubida) ?? [];
      arr.push(p);
      mapa.set(p.paradaSubida, arr);
    });
    return Array.from(mapa.entries());
  }, [pasajerosDeMiMicro]);

  function nombreLinea(id: number) {
    return lineas.find((l) => l.id === id)?.nombre ?? `Línea ${id}`;
  }

  async function recoger(id: number) {
    setError('');
    try {
      const p = await api.marcarRecogido(id);
      setAviso(`Pasajero ${p.titular} marcado como recogido en ${p.paradaSubida}.`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar');
    }
  }

  async function cambiarAforo(accion: 'abordar' | 'descender') {
    if (!miMicro) return;
    setError('');
    try {
      const m = accion === 'abordar' ? await api.abordar(miMicro.id) : await api.descender(miMicro.id);
      setAviso(`Aforo actualizado: ${m.pasajerosActuales}/${m.capacidad}`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el aforo');
    }
  }

  return (
    <div>
      <header className="topbar chofer">
        <div className="contenedor topbarInner">
          <div className="marca">
            <h2>RUTABOL - SCZ · Consola del Micrero</h2>
            <small>Paradas con pasajeros esperando y control de aforo</small>
          </div>
          <div className="usuarioBar">
            <span className="rolTag">Chofer: {usuario.nombre}</span>
            <button className="btnSalir" onClick={onLogout}>Salir</button>
          </div>
        </div>
      </header>

      <main className="contenedor mainBody">
        {error && <div className="alerta error">{error}</div>}
        {aviso && <div className="alerta exito">{aviso}</div>}

        <section className="panel">
          <h2>Tu unidad en servicio</h2>
          <div className="gridForm" style={{ alignItems: 'end' }}>
            <label className="campo">
              Selecciona el micro que estás conduciendo
              <select value={miMicro?.id ?? ''} onChange={(e) => setMicroIdSel(Number(e.target.value))}>
                {micros.map((m) => (
                  <option key={m.id} value={m.id}>
                    {nombreLinea(m.lineaId)} · Int. {m.interno} ({m.placa}) — {m.pasajerosActuales}/{m.capacidad}
                  </option>
                ))}
              </select>
            </label>
            <div className="accionesRow">
              <button className="btnGrande" onClick={() => void cambiarAforo('abordar')}>+1 Subió pasajero</button>
              <button className="btnGrande claro" onClick={() => void cambiarAforo('descender')}>-1 Bajó pasajero</button>
              <button className="btnGrande claro" onClick={() => void cargar()}>Actualizar</button>
            </div>
          </div>

          {miMicro && (
            <div className="kpiGrid" style={{ marginTop: 18, marginBottom: 0 }}>
              <div className="kpi"><small>Línea y Unidad</small><strong>{miLinea?.nombre} · Int. {miMicro.interno}</strong></div>
              <div className="kpi"><small>Aforo actual</small><strong>{miMicro.pasajerosActuales} / {miMicro.capacidad}</strong></div>
              <div className="kpi"><small>Paradas con pasajeros esperando</small><strong>{esperandoPorParada.length}</strong></div>
            </div>
          )}
        </section>

        <section className="panel">
          <h2>Dónde debes parar ahora (Pasajeros esperando)</h2>
          <p className="panelDesc">Solo detente en las paradas con personas esperando abajo:</p>

          {esperandoPorParada.length === 0 ? (
            <p className="panelDesc">No hay pasajeros esperando por ahora en este micro. (Prueba crear un viaje desde la Consola Pasajero en este mismo micro).</p>
          ) : (
            <div className="formStack">
              {esperandoPorParada.map(([parada, lista]) => (
                <div className="pasoBox" key={parada} style={{ marginBottom: 0 }}>
                  <div className="paradaBadge">PARAR EN: {parada} ({lista.length} esperando)</div>
                  <div className="tablaWrap" style={{ marginTop: 12 }}>
                    <table>
                      <thead><tr><th>Pasajero (CI)</th><th>Baja en</th><th>Tarifa / Pago</th><th>Acción</th></tr></thead>
                      <tbody>
                        {lista.map((p) => (
                          <tr key={p.id}>
                            <td><strong>{p.titular}</strong> ({p.ciTitular})</td>
                            <td>{p.paradaBajada}</td>
                            <td>Bs {p.montoBs.toFixed(2)} · <span className={`pill ${p.estadoPago === 'PAGADO' ? 'verde' : 'amarillo'}`}>{p.estadoPago === 'PAGADO' ? 'YA PAGÓ' : 'COBRAR AL SUBIR'}</span></td>
                            <td>
                              <button className="btnChico verde" onClick={() => void recoger(p.id)}>Ya subió / Listo</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {miLinea && (
          <section className="panel">
            <h2>Todas las paradas oficiales de {miLinea.nombre}</h2>
            <ul>
              {miLinea.paradas.map((parada) => <li key={parada} style={{ fontSize: 18, marginBottom: 6 }}>{parada}</li>)}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
