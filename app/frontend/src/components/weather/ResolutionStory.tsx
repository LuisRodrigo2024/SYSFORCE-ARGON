import { ArrowRight, Cpu } from 'lucide-react';
import { Link } from 'react-router-dom';

export function ResolutionStory() {
  return (
    <section className="resolution-panel" aria-labelledby="resolution-title">
      <div className="resolution-intro">
        <p className="eyebrow">EL APORTE DE LA IA</p>
        <h2 id="resolution-title">
          El territorio tiene detalles.
          <br />
          El pronóstico también debería.
        </h2>
        <p>
          El modelo transforma la grilla GFS en información de mayor resolución espacial para
          analizar cada etapa del recorrido.
        </p>
        <Link to="/laboratorio" className="text-link">
          Conocer el modelo <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <div className="resolution-visual">
        <div className="resolution-flow">
          <div>
            <div className="resolution-grid grid-coarse" aria-hidden="true" />
            <strong>≈ 27 km</strong>
            <span>Pronóstico GFS</span>
          </div>
          <div className="model-step">
            <Cpu size={25} aria-hidden="true" />
            <span>Modelo IA</span>
            <ArrowRight size={20} aria-hidden="true" />
          </div>
          <div>
            <div className="resolution-grid grid-fine" aria-hidden="true" />
            <strong>≈ 3 km</strong>
            <span>Salida del modelo</span>
          </div>
        </div>
        <p className="visual-caption">
          Esquema ilustrativo · Mayor resolución no garantiza mayor precisión.
        </p>
      </div>
    </section>
  );
}
