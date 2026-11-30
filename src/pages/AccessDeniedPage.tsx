import { Link } from "react-router";
import { ShieldAlert, CakeSlice } from "lucide-react";
import { useAuth } from "../features/auth/AuthContext";

export default function AccessDeniedPage() {
  const { signOut } = useAuth();

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      console.error("No fue posible cerrar la sesión:", error);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card auth-card--compact auth-denied-card">
        <div className="auth-brand">
          <div className="auth-brand-mark"><CakeSlice size={27} /></div>
          <div><p className="auth-brand-name">Minerqel's</p><p className="auth-brand-caption">DESSERT SHOP</p></div>
        </div>
        <div className="auth-success-state">
          <div className="auth-success-icon auth-success-icon--error"><ShieldAlert size={27} /></div>
          <span className="auth-eyebrow">ACCESO RESTRINGIDO</span>
          <h1>Esta cuenta no tiene autorización.</h1>
          <p>El panel está reservado para la cuenta propietaria configurada en esta instalación. Si crees que se trata de un error, contacta al administrador del sistema.</p>
          <button className="auth-submit" type="button" onClick={handleSignOut}>Cerrar sesión</button>
          <Link className="auth-back-link" to="/login">Volver al inicio de sesión</Link>
        </div>
      </section>
      <p className="auth-page-footer">MINERQEL'S · ADMINISTRACIÓN DE PASTELERÍA</p>
    </main>
  );
}
