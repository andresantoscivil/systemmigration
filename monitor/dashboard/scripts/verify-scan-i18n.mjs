const { SCAN_EXACT_PT, translateScanText } = await import("../src/lib/translate-scan.ts");

let failed = 0;
for (const pt of Object.keys(SCAN_EXACT_PT)) {
  const en = translateScanText(pt, "en");
  if (en === pt) {
    console.error("Missing EN for exact phrase:", pt);
    failed += 1;
  }
}

const samples = [
  "3 falhas e 1 atenção.",
  "A run #42 está travada: sem sinal de vida há 12 min.",
  "Pipeline API respondendo.",
];
for (const s of samples) {
  const en = translateScanText(s, "en");
  if (en === s) {
    console.error("Pattern did not translate:", s);
    failed += 1;
  }
}

if (failed) {
  process.exit(1);
}
console.log(`OK: ${Object.keys(SCAN_EXACT_PT).length} exact phrases + pattern samples`);