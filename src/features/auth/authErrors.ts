export function getAuthErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "El correo o la contraseña no son correctos.";
  }

  if (normalized.includes("email not confirmed")) {
    return "La cuenta todavía no tiene el correo confirmado. Revisa la configuración del usuario en Supabase.";
  }

  if (normalized.includes("too many requests") || normalized.includes("rate limit")) {
    return "Se realizaron demasiados intentos. Espera un momento y vuelve a intentarlo.";
  }

  if (normalized.includes("password should be at least")) {
    return "La contraseña no cumple con la longitud mínima configurada en Supabase.";
  }

  if (normalized.includes("fetch") || normalized.includes("network")) {
    return "No fue posible conectar con Supabase. Revisa tu conexión y las credenciales del proyecto.";
  }

  return message || "Ocurrió un error inesperado. Inténtalo nuevamente.";
}
