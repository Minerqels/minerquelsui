import { LogOut, Menu, LoaderCircle } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { useState } from "react";
import { moduleDefinitions } from "../../data/navigation";
import { useAuth } from "../../features/auth/AuthContext";
import { getAuthErrorMessage } from "../../features/auth/authErrors";

interface TopbarProps {
  onMenuClick: () => void;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const activeModule = moduleDefinitions.find((module) => module.path === location.pathname);
  const isDashboard = location.pathname === "/";
  const title = isDashboard ? "Resumen" : activeModule?.title ?? "Página no encontrada";
  const eyebrow = isDashboard ? "GENERAL" : activeModule?.eyebrow ?? "MINERQEL'S";
  const subtitle = isDashboard
    ? "Una vista general de la operación de tu pastelería."
    : activeModule?.description ?? "Regresa al resumen para continuar.";
  const accountEmail = user?.email ?? "Cuenta autorizada";
  const accountInitial = accountEmail.charAt(0).toUpperCase();

  async function handleSignOut() {
    setSignOutError(null);
    setIsSigningOut(true);
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      setSignOutError(getAuthErrorMessage(error));
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="mobile-menu-button" onClick={onMenuClick} aria-label="Abrir menú">
          <Menu size={21} />
        </button>
        <div className="topbar-heading">
          <span className="topbar-eyebrow">{eyebrow}</span>
          <h1 className="topbar-title">{title}</h1>
          <p className="topbar-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        <div className="topbar-account">
          <div className="account-avatar" aria-hidden="true">{accountInitial}</div>
          <div className="account-copy">
            <span className="account-name">Propietaria</span>
            <span className="account-role" title={accountEmail}>{accountEmail}</span>
          </div>
        </div>
        <button className="logout-button" type="button" onClick={handleSignOut} disabled={isSigningOut}>
          {isSigningOut ? <LoaderCircle className="auth-spinner" size={16} /> : <LogOut size={16} />}
          <span>{isSigningOut ? "Saliendo" : "Salir"}</span>
        </button>
      </div>
      {signOutError && <p className="topbar-error" role="alert">{signOutError}</p>}
    </header>
  );
}
