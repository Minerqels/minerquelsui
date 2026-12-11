import type { FormEvent, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { X, LoaderCircle, AlertCircle, CheckCircle2, Info } from "lucide-react";
import PageIntro from "./PageIntro";

export function WorkspaceHeader(props: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="workspace-heading-row">
      <div><PageIntro eyebrow={props.eyebrow} title={props.title} description={props.description} /></div>
      {props.action ? <div className="workspace-heading-action">{props.action}</div> : null}
    </div>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`workspace-panel ${className}`}>{children}</section>;
}

export function PanelTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="workspace-panel-heading">
      <div><h2>{title}</h2>{description ? <p>{description}</p> : null}</div>
      {action ? <div>{action}</div> : null}
    </div>
  );
}

export function Modal({ title, subtitle, onClose, children, wide = false }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="workspace-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`workspace-modal ${wide ? "workspace-modal--wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="workspace-modal-header">
          <div><h2>{title}</h2>{subtitle ? <p>{subtitle}</p> : null}</div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Cerrar"><X size={19} /></button>
        </header>
        {children}
      </section>
    </div>
  );
}

export function FormActions({ onCancel, submitLabel = "Guardar", busy = false, disabled = false }: { onCancel: () => void; submitLabel?: string; busy?: boolean; disabled?: boolean }) {
  return (
    <div className="workspace-form-actions">
      <button className="button button--secondary" type="button" onClick={onCancel} disabled={busy}>Cancelar</button>
      <button className="button button--primary" type="submit" disabled={busy || disabled}>
        {busy ? <LoaderCircle className="auth-spinner" size={16} /> : null}{busy ? "Guardando…" : submitLabel}
      </button>
    </div>
  );
}

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={`workspace-field ${className}`}><span>{label}</span>{children}{hint ? <small>{hint}</small> : null}</label>;
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`workspace-input ${props.className ?? ""}`} />;
}

export function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`workspace-input ${props.className ?? ""}`} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`workspace-input workspace-textarea ${props.className ?? ""}`} />;
}

export function Notice({ kind = "info", children }: { kind?: "info" | "success" | "error" | "warning"; children: ReactNode }) {
  const Icon = kind === "success" ? CheckCircle2 : kind === "error" ? AlertCircle : Info;
  return <div className={`workspace-notice workspace-notice--${kind}`} role={kind === "error" ? "alert" : "status"}><Icon size={17} /><span>{children}</span></div>;
}

export function LoadingState({ label = "Cargando información…" }: { label?: string }) {
  return <div className="workspace-loading"><LoaderCircle className="auth-spinner" size={20} /><span>{label}</span></div>;
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return <div className="workspace-empty"><span className="workspace-empty-mark"><Info size={20} /></span><strong>{title}</strong><p>{description}</p></div>;
}

export function DataTable({ children, minWidth = 720 }: { children: ReactNode; minWidth?: number }) {
  return <div className="workspace-table-wrap"><table className="workspace-table" style={{ minWidth }}>{children}</table></div>;
}

export function SearchBox({ value, onChange, placeholder = "Buscar…" }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <input className="workspace-search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} />;
}

export function StatusPill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "red" | "blue" }) {
  return <span className={`workspace-pill workspace-pill--${tone}`}>{children}</span>;
}

export function preventSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); }
