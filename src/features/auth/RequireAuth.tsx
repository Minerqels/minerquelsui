import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./AuthContext";
import AuthLoadingScreen from "../../components/layout/AuthLoadingScreen";

export default function RequireAuth() {
  const { session, isLoading } = useAuth();
  const location = useLocation();
  const ownerUserId = import.meta.env.VITE_OWNER_USER_ID?.trim();

  if (isLoading) return <AuthLoadingScreen />;

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // This client-side check improves the experience, but database security is
  // enforced independently by the owner-specific RLS policies.
  if (!ownerUserId || session.user.id.toLowerCase() !== ownerUserId.toLowerCase()) {
    return <Navigate to="/acceso-denegado" replace />;
  }

  return <Outlet />;
}
