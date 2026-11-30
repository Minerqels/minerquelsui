import { ArrowLeft, ArrowRight, CheckCircle2, Construction } from "lucide-react";
import { Link } from "react-router";
import PageIntro from "../components/ui/PageIntro";
import type { ModuleDefinition } from "../data/navigation";

interface ModulePageProps {
  module: ModuleDefinition;
}

export default function ModulePage({ module }: ModulePageProps) {
  const Icon = module.icon;

  return (
    <div className="module-page">
      <PageIntro eyebrow={module.eyebrow} title={module.title} description={module.description} />

      <section className="module-overview-card">
        <div className="module-overview-icon"><Icon size={25} strokeWidth={1.7} /></div>
        <div className="module-overview-copy">
          <span className="module-status"><Construction size={14} /> ESTRUCTURA PREPARADA</span>
          <h3>Este espacio será para {module.title.toLowerCase()}.</h3>
          <p>{module.intro}</p>
        </div>
      </section>

      <section className="module-details-card">
        <div className="module-details-heading">
          <div>
            <span className="section-eyebrow">ALCANCE DEL MÓDULO</span>
            <h2 className="section-title">Lo que podrás administrar</h2>
          </div>
          <span className="module-details-count">{module.capabilities.length} funciones previstas</span>
        </div>
        <div className="module-capabilities">
          {module.capabilities.map((capability) => (
            <div className="module-capability" key={capability}>
              <CheckCircle2 size={18} />
              <span>{capability}</span>
            </div>
          ))}
        </div>
        <div className="module-details-footer">
          <span>La conexión con Supabase y las operaciones CRUD se desarrollarán en su etapa correspondiente.</span>
          <Link to="/" className="text-link"><ArrowLeft size={15} /> Volver al resumen</Link>
        </div>
      </section>

      <div className="module-next-step">
        <span className="module-next-icon"><ArrowRight size={17} /></span>
        <p><strong>Etapa 2 · Estructura visual</strong><br />La navegación y el espacio de este módulo ya están listos para recibir su funcionalidad.</p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="not-found-card">
      <span className="section-eyebrow">ERROR 404</span>
      <h2 className="page-title">No encontramos esta sección.</h2>
      <p className="page-description">La dirección que abriste no corresponde a un módulo disponible.</p>
      <Link to="/" className="button button--primary">Ir al resumen <ArrowRight size={16} /></Link>
    </div>
  );
}
