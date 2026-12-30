import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles email links that carry a token_hash (confirmation, recovery,
// email change). Unlike the PKCE `code` flow, this works even when the
// link is opened in a different browser or app than the one used to
// sign up — which is how most people open email on their phone.
//
// Supabase email templates should link here, e.g.:
// {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/conta
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type") as EmailOtpType | null;
  const requestedNext = request.nextUrl.searchParams.get("next") ?? "/conta";
  const next =
    requestedNext.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/conta";

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error) {
      return NextResponse.redirect(new URL(next, request.url));
    }
  }

  return NextResponse.redirect(new URL("/entrar?erro=confirmacao", request.url));
}
