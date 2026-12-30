// Maps Supabase Auth error messages (English) to friendly Portuguese.
// Falls back to a generic message so raw internal errors never reach
// the user.
export function translateAuthError(message: string): string {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "E-mail ou senha incorretos. Confira os dados e tente novamente.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Seu e-mail ainda não foi confirmado. Abra o link que enviamos ou peça um novo abaixo.";
  }
  if (normalized.includes("user already registered")) {
    return "Este e-mail já tem uma conta. Use a aba Entrar ou recupere sua senha.";
  }
  if (normalized.includes("password should be at least")) {
    return "A senha deve ter pelo menos 8 caracteres.";
  }
  if (normalized.includes("unable to validate email address") || normalized.includes("invalid email")) {
    return "Este endereço de e-mail não parece válido.";
  }
  if (normalized.includes("email rate limit") || normalized.includes("rate limit")) {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  }
  if (normalized.includes("token has expired") || normalized.includes("otp_expired")) {
    return "Este link expirou. Peça um novo e-mail de confirmação ou de recuperação de senha.";
  }
  if (normalized.includes("same password") || normalized.includes("should be different")) {
    return "A nova senha precisa ser diferente da atual.";
  }
  if (normalized.includes("session") && normalized.includes("missing")) {
    return "Sua sessão expirou. Entre novamente para continuar.";
  }
  if (normalized.includes("missing supabase environment")) {
    return "O serviço está temporariamente indisponível. Tente novamente em alguns minutos.";
  }

  return "Não foi possível concluir. Tente novamente em alguns instantes.";
}
