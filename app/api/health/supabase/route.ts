import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("noirx_connection_check");

    if (error) {
      // Do not expose internal error details on a public endpoint.
      return NextResponse.json(
        { connected: false, message: "A verificação de conexão falhou." },
        { status: 503 }
      );
    }

    return NextResponse.json({ connected: true, project: data?.project ?? "NOIRX" });
  } catch {
    return NextResponse.json(
      { connected: false, message: "A verificação de conexão falhou." },
      { status: 503 }
    );
  }
}
