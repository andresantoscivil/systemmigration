import { headers } from "next/headers";
import { connection } from "next/server";
import { MonitorApp } from "@/components/MonitorApp";
import { loadState } from "@/lib/state";

export async function LiveMap({
  initialSystem,
}: {
  initialSystem?: "igsystem" | "content-pipeline";
}) {
  await connection();
  const payload = await loadState(await headers());
  return <MonitorApp initial={payload} initialSystem={initialSystem} />;
}