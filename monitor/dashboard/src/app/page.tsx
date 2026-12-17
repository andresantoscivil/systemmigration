import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { MonitorApp } from "@/components/MonitorApp";
import { loadState } from "@/lib/state";

async function LiveMap() {
  await connection();
  const payload = await loadState(await headers());
  return <MonitorApp initial={payload} />;
}

function Loading() {
  return (
    <div className="flex h-dvh items-center justify-center bg-[#070a12] text-sm text-slate-500">
      Carregando o mapa…
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <LiveMap />
    </Suspense>
  );
}
