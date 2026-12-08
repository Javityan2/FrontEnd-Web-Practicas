import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { useClase } from '../hooks/useClase.ts';
import { useSesion } from '../sesion/useSesion.ts';
import { useInscripciones } from '../estado/inscripciones.ts';
import { inscribirse } from '../servicios/gimnasio.ts';
import { mensajeDeError, urlImagen } from '../servicios/api.ts';
import { Cargando } from '../componentes/Cargando.tsx';
import { MensajeError } from '../componentes/MensajeError.tsx';

interface Aviso {
  tipo: 'exito' | 'error';
  texto: string;
}

export default function PaginaClase() {
  const { id } = useParams();
  const { clase, cargando, error, reintentar } = useClase(Number(id));

  const navegar = useNavigate();

  const ubicacion = useLocation();
  const { usuario } = useSesion();
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [enlaceManual, setEnlaceManual] = useState<string | null>(null);
  const [horarioPendiente, setHorarioPendiente] = useState<number | null>(null);
  
  const misInscripciones = useInscripciones((estado) => estado.lista);
  const cargarInscripciones = useInscripciones((estado) => estado.cargar);

  
  async function inscribir(horarioId: number) {
    if (horarioPendiente !== null) return;
    if (!navigator.onLine) {
      setAviso({ tipo: 'error', texto: 'Necesitas conexión para confirmar tu inscripción.' });
      return;
    }
    if (!usuario) {
      navegar('/entrar', { state: { desde: ubicacion.pathname } });
      return;
    }
    setHorarioPendiente(horarioId);
    try {
      await inscribirse(horarioId);
      setAviso({ tipo: 'exito', texto: '¡Listo! Ya estás inscrito. Lo verás en Mis inscripciones.' });
      // La confirmación sigue siendo válida aunque el dispositivo no permita vibrar.
      try { navigator.vibrate?.(80); } catch { /* API opcional del dispositivo. */ }
      reintentar();
      cargarInscripciones();
    } catch (e) {
      setAviso({ tipo: 'error', texto: mensajeDeError(e, 'No se pudo completar la inscripción.') });
    } finally {
      setHorarioPendiente(null);
    }
  }

  async function compartir() {
    if (!clase) return;
    setEnlaceManual(null);
    const datos = {
      title: clase.nombre,
      text: `${clase.nombre} en Gimnasio Titanes · ${clase.duracionMin} min`,
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(datos);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        // Si el navegador rechaza compartir, se intenta copiar el enlace.
      }
    }
    try {
      await navigator.clipboard.writeText(datos.url);
      setAviso({ tipo: 'exito', texto: 'Enlace copiado. Pégalo donde quieras compartirlo.' });
    } catch {
      setEnlaceManual(datos.url);
      setAviso({ tipo: 'error', texto: 'No se pudo copiar automáticamente. Selecciona y copia el enlace.' });
    }
  }

  if (cargando) return <Cargando />;
  if (error || !clase) return <MensajeError mensaje={error ?? 'No existe esa clase.'} onReintentar={reintentar} />;

  return (
    <>
      <Link to="/clases" className="detalle__volver">← Todas las clases</Link>
      <article className="detalle">
        <img className="detalle__imagen" crossOrigin="anonymous" src={urlImagen(clase.imagen)} alt={clase.nombre} />
        <div className="detalle__datos">
          <span className={`etiqueta etiqueta--${clase.categoria}`}>{clase.categoria}</span>
          <h1>{clase.nombre}</h1>
          <p className="pagina__bajada">{clase.descripcion} · {clase.duracionMin} min</p>
          <p>
            <button className="boton boton--secundario boton--chico" onClick={compartir}>
              Compartir
            </button>
          </p>
          <h2>Horarios</h2>
          {aviso && <p className={`aviso aviso--${aviso.tipo}`} role="status">{aviso.texto}</p>}
          {enlaceManual && (
            <label className="enlace-compartir">
              Enlace de la clase
              <input readOnly value={enlaceManual} onFocus={(evento) => evento.currentTarget.select()} />
            </label>
          )}
          <ul className="horarios">
            {clase.horarios.map((h) => (
              <li key={h.id} className="horario">
                <div>
                  <div className="horario__dia">{h.dia} · {h.horaInicio}</div>
                  <div className="horario__meta">{h.entrenador} · {h.disponibles} de {h.cupoMaximo} lugares</div>
                </div>
                {misInscripciones.some((i) => i.horario.id === h.id) ? (
                  <span className="horario__inscrito">✓ Inscrito</span>
                ) : h.disponibles === 0 ? (
                  <span className="horario__lleno">Lleno</span>
                ) : (
                  <button className="boton boton--chico" disabled={horarioPendiente !== null} onClick={() => inscribir(h.id)}>
                    {horarioPendiente === h.id ? 'Inscribiendo…' : 'Inscribirme'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </article>
    </>
  );
}
