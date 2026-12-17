import { connection } from "next/server";
import { loadState } from "@/lib/state";

const REVALIDATE_SEC = 60;

export async function GET(request: Request) {
  await connection();
  const payload = await loadState(request);
  return Response.json(payload, {
    headers: {
      "Cache-Control": `public, max-age=${REVALIDATE_SEC}, stale-while-revalidate=120`,
    },
  });
}