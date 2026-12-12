import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Identifiant de la version du site actuellement en ligne (comparé à celui chargé dans l'appareil). */
export function GET() {
  return NextResponse.json({ build: process.env.NEXT_PUBLIC_BUILD_ID ?? "" }, { headers: { "Cache-Control": "no-store" } });
}
