import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ArrowLeft, CakeSlice, CheckCircle2, LoaderCircle, Mail } from "lucide-react";
import { useAuth } from "../features/auth/AuthContext";
import { getAuthErrorMessage } from "../features/auth/authErrors";

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card auth-card--compact">
        <div className="auth-brand">
          <div className="auth-brand-mark"><CakeSlice size={27} strokeWidth={1.7} /></div>
          <div><p className="auth-brand-name">Minerqel's</p><p className="auth-brand-caption">DESSERT SHOP</p></div>
        </div>

        {sent ? (
          <div className="auth-success-state" aria-live="polite">
            <div className="auth-success-icon"><CheckCircle2 size={27} /></div>
            <span className="auth-eyebrow">SOLICITUD PROCESADA</span>
            <h1>Revisa tu correo.</h1>
            <p>Si existe una cuenta asociada a esa dirección, recibirás un enlace para restablecer tu contraseña.</p>
            <p className="auth-destination-email">{email}</p>
            <Link className="auth-submit auth-submit--link" to="/login">Volver al inicio de sesión</Link>
          </div>
        ) : (
          <>
            <div className="auth-heading">
              <span className="auth-eyebrow">RECUPERACIÓN DE CUENTA</span>
              <h1>Recupera tu acceso.</h1>
              <p>Escribe el correo de tu cuenta. Te enviaremos un enlace para crear una contraseña nueva.</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="auth-label" htmlFor="recovery-email">Correo electrónico</label>
              <div className="auth-input-wrap">
                <Mail size={18} aria-hidden="true" />
                <input
                  id="recovery-email"
                  type="email"
                  autoComplete="email"
                  placeholder="tu-correo@ejemplo.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>

              {errorMessage && <p className="auth-alert auth-alert--error" role="alert">{errorMessage}</p>}

              <button className="auth-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting && <LoaderCircle className="auth-spinner" size={18} />}
                {isSubmitting ? "Enviando enlace..." : "Enviar enlace de recuperación"}
              </button>
            </form>

            <Link className="auth-back-link" to="/login"><ArrowLeft size={16} /> Regresar al inicio de sesión</Link>
          </>
        )}
      </section>
      <p className="auth-page-footer">MINERQEL'S · ADMINISTRACIÓN DE PASTELERÍA</p>
    </main>
  );
}
