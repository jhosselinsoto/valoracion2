'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import type {
  CategoriaPasajero,
  ComprobantePago,
  Linea,
  MetodoPago,
  Micro,
  NivelOcupacion,
  Tarifario,
  TrasbordoRegistro,
  Usuario,
} from '@/lib/types';

type VistaCliente = 'cerca' | 'pagar';

interface Props {
  usuario: Usuario;
  onLogout: () => void;
}

function textoOcupacion(nivel: NivelOcupacion) {
  if (nivel === 'DISPONIBLE') return { texto: 'Con asientos libres', clase: 'verde' };
  if (nivel === 'MEDIO_LLENO') return { texto: 'Medio lleno', clase: 'amarillo' };
  return { texto: 'Lleno (no suben más)', clase: 'rojo' };
}

function nombreCategoria(cat: CategoriaPasajero) {
  if (cat === 'GENERAL') return 'Normal';
  if (cat === 'ESCOLAR') return 'Niño / Escolar';
  if (cat === 'UNIVERSITARIO') return 'Universitario';
  return 'Tercera Edad (60+)';
}

function nuevaClavePago() {
  return `PAY-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

export function ClienteConsole({ usuario, onLogout }: Props) {
  const [vista, setVista] = useState<VistaCliente>('cerca');
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [cercanos, setCercanos] = useState<Micro[]>([]);
  const [tarifas, setTarifas] = useState<Tarifario>({ GENERAL: 2.3, ESCOLAR: 1, UNIVERSITARIO: 1.5, TERCERA_EDAD: 1 });
  const [pagos, setPagos] = useState<ComprobantePago[]>([]);
  const [trasbordos, setTrasbordos] = useState<TrasbordoRegistro[]>([]);
  const [horaViva, setHoraViva] = useState('');

  const [lat, setLat] = useState(-17.7833);
  const [lng, setLng] = useState(-63.1821);
  const [zonaNombre, setZonaNombre] = useState('Plaza 24 de Septiembre');
  const [filtroLineaCerca, setFiltroLineaCerca] = useState('todas');

  const [lineaSel, setLineaSel] = useState(3);
  const [internoSel, setInternoSel] = useState('310');
  const [microListo, setMicroListo] = useState<Micro | null>(null);
  const [paradaSubida, setParadaSubida] = useState('');
  const [paradaBajada, setParadaBajada] = useState('');
  const [categoria, setCategoria] = useState<CategoriaPasajero>(usuario.tarifaAutorizada);
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('QR');
  const [titular, setTitular] = useState(usuario.nombre);
  const [ultimos4, setUltimos4] = useState('');
  const [clavePago, setClavePago] = useState(nuevaClavePago);
  const [recibo, setRecibo] = useState<ComprobantePago | null>(null);

  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    const tick = () => setHoraViva(new Date().toLocaleTimeString());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  const cargar = useCallback(async () => {
    setError('');
    try {
      const [l, c, tf, pg, tr] = await Promise.all([
        api.lineas(),
        api.microsCercanos(lat, lng, 5),
        api.tarifas(),
        api.pagos(),
        api.trasbordos(),
      ]);
      setLineas(l);
      setCercanos(c);
      setTarifas(tf);
      setPagos(pg);
      setTrasbordos(tr);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la información');
    }
  }, [lat, lng]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const paradasDeLinea = useMemo(() => {
    const idLinea = microListo?.lineaId ?? lineaSel;
    return lineas.find((l) => l.id === idLinea)?.paradas ?? [];
  }, [lineas, microListo, lineaSel]);

  useEffect(() => {
    if (paradasDeLinea.length >= 2) {
      if (!paradasDeLinea.includes(paradaSubida)) setParadaSubida(paradasDeLinea[0]);
      if (!paradasDeLinea.includes(paradaBajada)) setParadaBajada(paradasDeLinea[1]);
    }
  }, [paradasDeLinea, paradaSubida, paradaBajada]);

  const misPagos = useMemo(() => pagos.filter((p) => p.usuarioId === usuario.id), [pagos, usuario.id]);

  const cercanosFiltrados = useMemo(
    () => cercanos.filter((m) => filtroLineaCerca === 'todas' || m.lineaId === Number(filtroLineaCerca)),
    [cercanos, filtroLineaCerca],
  );

  const mejorPorLinea = useMemo(() => {
    const grupos = new Map<number, Micro[]>();
    for (const m of cercanos) {
      const lista = grupos.get(m.lineaId) ?? [];
      lista.push(m);
      grupos.set(m.lineaId, lista);
    }
    const recomendados = new Set<number>();
    grupos.forEach((lista) => {
      if (lista.length > 1) {
        const menosLleno = [...lista].sort((a, b) => a.pasajerosActuales / a.capacidad - b.pasajerosActuales / b.capacidad)[0];
        if (menosLleno && menosLleno.nivelOcupacion !== 'LLENO') recomendados.add(menosLleno.id);
      }
    });
    return recomendados;
  }, [cercanos]);

  function nombreLinea(id: number) {
    return lineas.find((l) => l.id === id)?.nombre ?? `Línea ${id}`;
  }

  function elegirMicroParaPagar(m: Micro) {
    setLineaSel(m.lineaId);
    setInternoSel(m.interno);
    setMicroListo(m);
    const paradas = lineas.find((l) => l.id === m.lineaId)?.paradas ?? [];
    if (paradas.length >= 2) {
      setParadaSubida(paradas[0]);
      setParadaBajada(paradas[1]);
    }
    setClavePago(nuevaClavePago());
    setRecibo(null);
    setError('');
    setAviso(`Elegiste ${nombreLinea(m.lineaId)} (Int. ${m.interno}). Ahora marca en qué parada esperas para avisar al chofer.`);
    setVista('pagar');
  }

  async function buscarMicro(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setAviso('');
    try {
      const m = await api.validarMicro(lineaSel, internoSel);
      setMicroListo(m);
      setClavePago(nuevaClavePago());
      setAviso(`¡Micro encontrado! ${nombreLinea(m.lineaId)} · Interno ${m.interno} (${m.placa}).`);
    } catch (err) {
      setMicroListo(null);
      setError(err instanceof Error ? err.message : 'No encontramos ese micro');
    }
  }

  async function pagarAhora(e: React.FormEvent) {
    e.preventDefault();
    if (!microListo) {
      setError('Primero elige un micro en "Ver micros cerca" o toca "Confirmar micro".');
      return;
    }
    setError('');
    setAviso('');
    try {
      const comp = await api.pagarPasaje({
        microId: microListo.id,
        usuarioId: usuario.id,
        paradaSubida,
        paradaBajada,
        categoria,
        metodoPago,
        titular,
        ciTitular: usuario.ci,
        ...(metodoPago === 'TARJETA' ? { ultimos4Digitos: ultimos4 } : {}),
        idempotencyKey: clavePago,
      });
      setRecibo(comp);
      setAviso(`¡Listo! Ya avisamos al micrero que te espera en "${comp.paradaSubida}".`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el viaje');
    }
  }

  return (
    <div>
      <header className="topbar cliente">
        <div className="contenedor topbarInner">
          <div className="marca">
            <h2>RUTABOL - SCZ</h2>
            <small>Consola del Pasajero · Paradas exactas</small>
          </div>
          <div className="usuarioBar">
            <span className="rolTag">{usuario.nombre} · {nombreCategoria(usuario.tarifaAutorizada)}</span>
            <button className="btnSalir" onClick={onLogout}>Salir</button>
          </div>
        </div>
      </header>

      <main className="contenedor mainBody">
        <div className="clienteSaludo">
          <h1>Hola, {usuario.nombre}</h1>
          <p>{usuario.validacionAutomatica}. Tu tarifa autorizada es <strong>{nombreCategoria(usuario.tarifaAutorizada)} (Bs {tarifas[usuario.tarifaAutorizada]})</strong>.</p>
        </div>

        {trasbordos[0] && (
          <div className="alerta info">
            Aviso de viaje: Trasbordo ({trasbordos[0].tipo.toLowerCase()}) del micro #{trasbordos[0].origenMicroId} al #{trasbordos[0].destinoMicroId}. Tu pasaje sigue válido sin pagar dos veces.
          </div>
        )}
        {error && <div className="alerta error" role="alert">{error}</div>}
        {aviso && <div className="alerta exito" role="status">{aviso}</div>}

        <div className="menuGrande">
          <button className={`cardMenu ${vista === 'cerca' ? 'activa' : ''}`} onClick={() => setVista('cerca')}>
            <strong>1. Ver micros cerca (5 km)</strong>
            <span>Compara micros de la misma línea y elige el menos lleno.</span>
          </button>
          <button className={`cardMenu ${vista === 'pagar' ? 'activa' : ''}`} onClick={() => setVista('pagar')}>
            <strong>2. Elegir parada y pagar</strong>
            <span>Marca tu parada exacta para que el chofer sepa dónde parar.</span>
          </button>
        </div>

        {vista === 'cerca' && (
          <section className="panel">
            <h2>Micros cerca de: {zonaNombre} ({cercanosFiltrados.length} unidades)</h2>
            <p className="panelDesc">Si vienen 2 micros de la misma línea (ej. dos Línea 10 Sur), te recomendamos el más vacío:</p>

            <div className="accionesRow" style={{ marginBottom: 14 }}>
              <button className="btnGrande claro" onClick={() => { setLat(-17.7833); setLng(-63.1821); setZonaNombre('Plaza 24 de Septiembre'); }}>Plaza 24 Sept</button>
              <button className="btnGrande claro" onClick={() => { setLat(-17.7689); setLng(-63.1835); setZonaNombre('Universidad UPDS'); }}>Universidad UPDS</button>
              <button className="btnGrande claro" onClick={() => { setLat(-17.7920); setLng(-63.1870); setZonaNombre('Zona Sur / UAGRM'); }}>Zona Sur / UAGRM</button>
            </div>

            <label className="campo" style={{ maxWidth: 360 }}>
              Filtrar por línea para comparar
              <select value={filtroLineaCerca} onChange={(e) => setFiltroLineaCerca(e.target.value)}>
                <option value="todas">Ver todas las líneas cercanas</option>
                {lineas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
              </select>
            </label>

            <div className="tarjetasMicro">
              {cercanosFiltrados.map((m) => {
                const badge = textoOcupacion(m.nivelOcupacion);
                const esMejor = mejorPorLinea.has(m.id);
                const libres = m.capacidad - m.pasajerosActuales;
                return (
                  <article className="microCard" key={m.id} style={esMejor ? { borderColor: '#0f766e', background: '#f0fdfa' } : undefined}>
                    {esMejor && <div><span className="pill azul">Recomendado: el menos lleno de esta línea</span></div>}
                    <h3>{nombreLinea(m.lineaId)}</h3>
                    <div className="microDato"><strong>Interno:</strong> {m.interno} · <strong>Placa:</strong> {m.placa}</div>
                    <div className="microDato"><strong>Distancia:</strong> a {m.distanciaKm} km · <strong>Libres:</strong> {libres}</div>
                    <div><span className={`pill ${badge.clase}`}>{badge.texto}</span></div>
                    <button className="btnGrande" disabled={m.nivelOcupacion === 'LLENO'} onClick={() => elegirMicroParaPagar(m)}>
                      {m.nivelOcupacion === 'LLENO' ? 'Micro lleno' : 'Elegir micro y marcar parada'}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {vista === 'pagar' && (
          <section className="panel">
            <h2>Marca tu parada exacta y paga</h2>
            <p className="panelDesc">Al confirmar, al chofer le aparece en su pantalla exactamente en qué parada te recoge y dónde bajas.</p>

            <div className="pasoBox">
              <div className="pasoTitulo">Paso 1: Micro seleccionado</div>
              <form className="gridForm" onSubmit={(e) => void buscarMicro(e)}>
                <label className="campo">
                  Línea del micro
                  <select value={lineaSel} onChange={(e) => setLineaSel(Number(e.target.value))}>
                    {lineas.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
                  </select>
                </label>
                <label className="campo">
                  Número interno
                  <input required value={internoSel} onChange={(e) => setInternoSel(e.target.value)} placeholder="Ej: 310" />
                </label>
                <div style={{ display: 'flex', alignItems: 'end' }}>
                  <button type="submit" className="btnGrande claro" style={{ width: '100%' }}>Confirmar micro</button>
                </div>
              </form>
              {microListo && (
                <p style={{ margin: '12px 0 0', fontSize: 18 }}>
                  <strong>Confirmado:</strong> {nombreLinea(microListo.lineaId)} · Interno {microListo.interno} ({microListo.placa}) — {microListo.pasajerosActuales}/{microListo.capacidad} pasajeros.
                </p>
              )}
            </div>

            <div className="pasoBox">
              <div className="pasoTitulo">Paso 2: ¿En qué parada subes y dónde bajas?</div>
              <form className="formStack" onSubmit={(e) => void pagarAhora(e)}>
                <div className="gridForm">
                  <label className="campo">
                    Parada exacta donde SUBES (el chofer parará aquí)
                    <select value={paradaSubida} onChange={(e) => setParadaSubida(e.target.value)}>
                      {paradasDeLinea.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </label>
                  <label className="campo">
                    Parada exacta donde BAJAS
                    <select value={paradaBajada} onChange={(e) => setParadaBajada(e.target.value)}>
                      {paradasDeLinea.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </label>
                </div>

                <div className="gridForm">
                  <label className="campo">
                    Tu tarifa (validada por tu correo)
                    <select value={categoria} onChange={(e) => { setCategoria(e.target.value as CategoriaPasajero); setClavePago(nuevaClavePago()); }}>
                      <option value="GENERAL">Normal — Bs {tarifas.GENERAL}</option>
                      {usuario.tarifaAutorizada !== 'GENERAL' && (
                        <option value={usuario.tarifaAutorizada}>
                          {nombreCategoria(usuario.tarifaAutorizada)} (Autorizada) — Bs {tarifas[usuario.tarifaAutorizada]}
                        </option>
                      )}
                    </select>
                  </label>

                  <label className="campo">
                    Forma de pago
                    <select value={metodoPago} onChange={(e) => { setMetodoPago(e.target.value as MetodoPago); setClavePago(nuevaClavePago()); }}>
                      <option value="QR">QR bancario</option>
                      <option value="AL_SUBIR">Efectivo exacto al subir</option>
                      <option value="TARJETA">Tarjeta (solo últimos 4 dígitos)</option>
                    </select>
                  </label>
                </div>

                <div className="gridForm">
                  <label className="campo">
                    Nombre del pasajero
                    <input required value={titular} onChange={(e) => setTitular(e.target.value)} />
                  </label>
                  {metodoPago === 'TARJETA' && (
                    <label className="campo">
                      Últimos 4 dígitos tarjeta
                      <input required maxLength={4} pattern="\d{4}" value={ultimos4} onChange={(e) => setUltimos4(e.target.value)} placeholder="4242" />
                    </label>
                  )}
                </div>

                <div className="accionesRow">
                  <button type="submit" className="btnGrande">
                    Confirmar parada y pagar Bs {tarifas[categoria].toFixed(2)}
                  </button>
                  <button type="button" className="btnGrande claro" onClick={() => { setClavePago(nuevaClavePago()); setRecibo(null); }}>Nuevo viaje</button>
                </div>
              </form>

              {recibo && (
                <div className="recibo">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <strong>{recibo.estadoPago === 'PAGADO' ? 'BOLETO PAGADO' : 'RESERVA PARA PAGAR AL SUBIR'} · {recibo.codigoComprobante}</strong>
                    <span className="pill verde">Reloj en vivo: {horaViva}</span>
                  </div>
                  <p style={{ margin: '10px 0 4px' }}>
                    <strong>Pasajero:</strong> {recibo.titular} (CI: {recibo.ciTitular || usuario.ci})<br />
                    <strong>Micro:</strong> {recibo.placa} (Interno {recibo.interno}) · <strong>Tarifa:</strong> {nombreCategoria(recibo.categoria)} (Bs {recibo.montoBs.toFixed(2)})<br />
                    <strong>Subes en:</strong> {recibo.paradaSubida}<br />
                    <strong>Bajas en:</strong> {recibo.paradaBajada}
                  </p>
                  {recibo.codigoQr && <code>QR verificado: {recibo.codigoQr}</code>}
                </div>
              )}
            </div>

            {misPagos.length > 0 && (
              <div className="tablaWrap">
                <h3>Tus últimos viajes</h3>
                <table>
                  <thead><tr><th>Boleto</th><th>Micro</th><th>Sube → Baja</th><th>Pago</th><th>Estado</th></tr></thead>
                  <tbody>
                    {misPagos.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.codigoComprobante}</strong></td>
                        <td>{p.placa} (Int. {p.interno})</td>
                        <td>{p.paradaSubida} → {p.paradaBajada}</td>
                        <td>Bs {p.montoBs.toFixed(2)} ({p.metodoPago.replace('_', ' ')})</td>
                        <td><span className={`pill ${p.recogido ? 'verde' : 'amarillo'}`}>{p.recogido ? 'A bordo' : 'Esperando micro'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
