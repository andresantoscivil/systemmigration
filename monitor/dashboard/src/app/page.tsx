import { LiveMap } from "@/components/LiveMap";
import { MonitorMapShell } from "@/components/MonitorMapShell";

function parseSystemId(raw: string | undefined): "igsystem" | "content-pipeline" | undefined {
  if (raw === "igsystem" || raw === "content-pipeline") return raw;
  return undefined;
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ system?: string }>;
}) {
  const initialSystem = parseSystemId((await searchParams).system);
  return (
    <MonitorMapShell>
      <LiveMap initialSystem={initialSystem} />
    </MonitorMapShell>
  );
}