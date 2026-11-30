import { CakeSlice, LoaderCircle } from "lucide-react";

interface AuthLoadingScreenProps {
  message?: string;
}

export default function AuthLoadingScreen({
  message = "Comprobando tu sesión...",
}: AuthLoadingScreenProps) {
  return (
    <main className="auth-screen">
      <section className="auth-loading-card" aria-live="polite">
        <div className="auth-brand-mark"><CakeSlice size={25} /></div>
        <LoaderCircle className="auth-spinner" size={23} />
        <p>{message}</p>
      </section>
    </main>
  );
}
