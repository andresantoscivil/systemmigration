import { LiveMap } from "@/components/LiveMap";
import { MonitorMapShell } from "@/components/MonitorMapShell";

export default function Page() {
  return (
    <MonitorMapShell>
      <LiveMap />
    </MonitorMapShell>
  );
}