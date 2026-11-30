import { Navigate } from "react-router";
import type { ReactNode } from "react";
import { useAuth } from "./AuthContext";
import AuthLoadingScreen from "../../components/layout/AuthLoadingScreen";

interface GuestOnlyRouteProps {
  children: ReactNode;
}

export default function GuestOnlyRoute({ children }: GuestOnlyRouteProps) {
  const { session, isLoading } = useAuth();
  const ownerUserId = import.meta.env.VITE_OWNER_USER_ID?.trim();

  if (isLoading) return <AuthLoadingScreen />;

  if (session) {
    const isOwner = Boolean(
      ownerUserId && session.user.id.toLowerCase() === ownerUserId.toLowerCase(),
    );
    return <Navigate to={isOwner ? "/" : "/acceso-denegado"} replace />;
  }

  return <>{children}</>;
}
