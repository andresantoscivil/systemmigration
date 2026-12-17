import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoadingMap } from "@/components/LoadingMap";
import { MonitorApp } from "@/components/MonitorApp";
import { LocaleProvider } from "@/lib/locale-context";
import { loadState } from "@/lib/state";

async function LiveMap() {
  await connection();
  const payload = await loadState(await headers());
  return <MonitorApp initial={payload} />;
}

export default function Page() {
  return (
    <LocaleProvider>
      <Suspense fallback={<LoadingMap />}>
        <LiveMap />
      </Suspense>
    </LocaleProvider>
  );
}
