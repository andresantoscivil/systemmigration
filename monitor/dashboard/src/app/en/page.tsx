import { LiveMap } from "@/components/LiveMap";
import { MonitorMapShell } from "@/components/MonitorMapShell";

export default function EnglishMapPage() {
  return (
    <MonitorMapShell routeLocale="en">
      <LiveMap />
    </MonitorMapShell>
  );
}