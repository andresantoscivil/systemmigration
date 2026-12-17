import { connection } from "next/server";
import { loadState } from "@/lib/state";

export async function GET() {
  await connection();
  const payload = await loadState();
  return Response.json(payload, { headers: { "Cache-Control": "no-store" } });
}
