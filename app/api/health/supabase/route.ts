import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("noirx_connection_check");

    if (error) {
      return NextResponse.json(
        { connected: false, message: "Supabase respondeu, mas a verificação falhou.", error: error.message },
        { status: 503 }
      );
    }

    return NextResponse.json({ connected: true, project: data?.project ?? "NOIRX" });
  } catch {
    return NextResponse.json(
      { connected: false, message: "Configure as variáveis do Supabase para testar a conexão." },
      { status: 503 }
    );
  }
}
