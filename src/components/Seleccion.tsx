import { SERIES, getSerie } from '../pricing/catalog';
import { IconoProducto } from './IconoProducto';

export function SeleccionSerie({ onElegir }: { onElegir: (serieId: string) => void }) {
  return (
    <section>
      <h2 className="paso-titulo">
        <span className="paso-num">1</span> Elige la serie
      </h2>
      <div className="grid-cards">
        {SERIES.map((s) => (
          <button key={s.id} className="card card-serie" onClick={() => onElegir(s.id)}>
            <span className="serie-num">{s.numero ?? s.nombre.replace(/\D/g, '')}</span>
            <span className="card-titulo">{s.nombre}</span>
            <span className="card-desc">{s.descripcion}</span>
            <span className="card-meta">{s.tipos.length} {s.tipos.length === 1 ? 'tipo' : 'tipos'} de producto</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function SeleccionTipo({ serieId, onElegir }: { serieId: string; onElegir: (tipoId: string) => void }) {
  const serie = getSerie(serieId);
  if (!serie) return null;
  const grupos = (['ventana', 'puerta'] as const)
    .map((cat) => ({ cat, tipos: serie.tipos.filter((t) => t.categoria === cat) }))
    .filter((g) => g.tipos.length > 0);

  return (
    <section>
      <h2 className="paso-titulo">
        <span className="paso-num">2</span> Elige el tipo · {serie.nombre}
      </h2>
      {grupos.map((g) => (
        <div key={g.cat}>
          <h3 className="grupo-titulo">{g.cat === 'ventana' ? 'Ventanas' : 'Puertas'}</h3>
          <div className="grid-cards">
            {g.tipos.map((t) => (
              <button key={t.id} className="card card-tipo" onClick={() => onElegir(t.id)}>
                <span className="card-icono">
                  <IconoProducto icono={t.icono} />
                </span>
                <span className="card-titulo">{t.nombre}</span>
                <span className="card-desc">{t.descripcion}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
