import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { CakeSlice, Eye, EyeOff, LockKeyhole, Mail, LoaderCircle, ArrowRight } from "lucide-react";
import { useAuth } from "../features/auth/AuthContext";
import { getAuthErrorMessage } from "../features/auth/authErrors";

interface LoginLocationState {
  from?: {
    pathname?: string;
    search?: string;
    hash?: string;
  };
}

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LoginLocationState | null;
  const destination = state?.from
    ? `${state.from.pathname ?? "/"}${state.from.search ?? ""}${state.from.hash ?? ""}`
    : "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await signIn(email, password);
      navigate(destination, { replace: true });
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-screen">
      <div className="auth-decoration auth-decoration--one" />
      <div className="auth-decoration auth-decoration--two" />

      <section className="auth-card" aria-labelledby="login-title">
        <div className="auth-brand">
          <div className="auth-brand-mark"><CakeSlice size={27} strokeWidth={1.7} /></div>
          <div>
            <p className="auth-brand-name">Minerqel's</p>
            <p className="auth-brand-caption">DESSERT SHOP</p>
          </div>
        </div>

        <div className="auth-heading">
          <span className="auth-eyebrow">PANEL ADMINISTRATIVO</span>
          <h1 id="login-title">Qué gusto tenerte de vuelta.</h1>
          <p>Inicia sesión para administrar tu pastelería.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-label" htmlFor="login-email">Correo electrónico</label>
          <div className="auth-input-wrap">
            <Mail size={18} aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              placeholder="tu-correo@ejemplo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="auth-label-row">
            <label className="auth-label" htmlFor="login-password">Contraseña</label>
            <Link className="auth-inline-link" to="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link>
          </div>
          <div className="auth-input-wrap">
            <LockKeyhole size={18} aria-hidden="true" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Ingresa tu contraseña"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={isSubmitting}
            />
            <button
              className="auth-input-action"
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {errorMessage && <p className="auth-alert auth-alert--error" role="alert">{errorMessage}</p>}

          <button className="auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? <LoaderCircle className="auth-spinner" size={18} /> : null}
            {isSubmitting ? "Iniciando sesión..." : "Iniciar sesión"}
            {!isSubmitting && <ArrowRight size={17} />}
          </button>
        </form>

        <div className="auth-card-footer">
          <span className="auth-footer-dot" />
          Acceso privado para la administración de Minerqel's
        </div>
      </section>

      <p className="auth-page-footer">MINERQEL'S · ADMINISTRACIÓN DE PASTELERÍA</p>
    </main>
  );
}
