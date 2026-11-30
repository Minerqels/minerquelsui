import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, CakeSlice, CheckCircle2, KeyRound, LoaderCircle, LockKeyhole } from "lucide-react";
import { useAuth } from "../features/auth/AuthContext";
import { getAuthErrorMessage } from "../features/auth/authErrors";
import AuthLoadingScreen from "../components/layout/AuthLoadingScreen";

export default function UpdatePasswordPage() {
  const { user, isLoading, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (isLoading) return <AuthLoadingScreen message="Verificando el enlace de recuperación..." />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage("Utiliza al menos 8 caracteres para tu nueva contraseña.");
      return;
    }

    if (password !== confirmation) {
      setErrorMessage("Las contraseñas no coinciden.");
      return;
    }

    setIsSubmitting(true);
    try {
      await updatePassword(password);
      setUpdated(true);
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

        {updated ? (
          <div className="auth-success-state" aria-live="polite">
            <div className="auth-success-icon"><CheckCircle2 size={27} /></div>
            <span className="auth-eyebrow">CONTRASEÑA ACTUALIZADA</span>
            <h1>Tu acceso está listo.</h1>
            <p>La contraseña se actualizó correctamente. Ya puedes continuar al panel administrativo.</p>
            <button className="auth-submit" type="button" onClick={() => navigate("/", { replace: true })}>Ir al panel</button>
          </div>
        ) : !user ? (
          <div className="auth-success-state">
            <div className="auth-success-icon auth-success-icon--neutral"><KeyRound size={26} /></div>
            <span className="auth-eyebrow">ENLACE NO DISPONIBLE</span>
            <h1>Solicita un nuevo enlace.</h1>
            <p>Para cambiar la contraseña, abre el enlace de recuperación que recibiste por correo. Puede haber caducado o ya haber sido utilizado.</p>
            <Link className="auth-submit auth-submit--link" to="/recuperar-contrasena">Solicitar otro enlace</Link>
          </div>
        ) : (
          <>
            <div className="auth-heading">
              <span className="auth-eyebrow">SEGURIDAD DE LA CUENTA</span>
              <h1>Crea una contraseña nueva.</h1>
              <p>Estás actualizando el acceso de <strong>{user.email}</strong>.</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="auth-label" htmlFor="new-password">Nueva contraseña</label>
              <div className="auth-input-wrap">
                <LockKeyhole size={18} aria-hidden="true" />
                <input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required disabled={isSubmitting} />
              </div>

              <label className="auth-label" htmlFor="confirm-password">Confirmar contraseña</label>
              <div className="auth-input-wrap">
                <LockKeyhole size={18} aria-hidden="true" />
                <input id="confirm-password" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} minLength={8} required disabled={isSubmitting} />
              </div>

              {errorMessage && <p className="auth-alert auth-alert--error" role="alert">{errorMessage}</p>}

              <button className="auth-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting && <LoaderCircle className="auth-spinner" size={18} />}
                {isSubmitting ? "Actualizando..." : "Guardar nueva contraseña"}
              </button>
            </form>
          </>
        )}

        {!updated && <Link className="auth-back-link" to="/login"><ArrowLeft size={16} /> Volver al inicio de sesión</Link>}
      </section>
      <p className="auth-page-footer">MINERQEL'S · ADMINISTRACIÓN DE PASTELERÍA</p>
    </main>
  );
}
