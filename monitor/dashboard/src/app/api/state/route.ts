import { connection } from "next/server";
import { loadState } from "@/lib/state";

const REVALIDATE_SEC = 60;

export async function GET(request: Request) {
  await connection();
  const payload = await loadState(request);
  return Response.json(payload, {
    headers: {
      "Cache-Control": "private, no-store",
      Vary: "x-cursor-identity-v2, x-cursor-identity, Cookie",
    },
  });
}