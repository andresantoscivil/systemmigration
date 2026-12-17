"""Guards so Windows PowerShell 5.1 can parse HiveMonitor.ps1."""

from __future__ import annotations

import re
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PS1 = ROOT / "HiveMonitor.ps1"
PUBLIC = ROOT.parent / "dashboard" / "public" / "janelinha"
LNK = "Hive Monitor.lnk"
ICO = "hive-monitor.ico"
USING_LINE = re.compile(r"^[ \t]*using\b", re.IGNORECASE)


def _utf8_text(data: bytes) -> str:
    if data.startswith(b"\xef\xbb\xbf"):
        data = data[3:]
    return data.replace(b"\r\n", b"\n").decode("utf-8")


class Ps1ContractTests(unittest.TestCase):
    def test_no_parse_time_using_directive(self):
        offenders = []
        for i, line in enumerate(PS1.read_text(encoding="utf-8").splitlines(), 1):
            if USING_LINE.match(line):
                offenders.append(f"{i}: {line.strip()}")
        self.assertEqual(
            offenders,
            [],
            "Windows PowerShell 5.1 treats line-start 'using' as a directive "
            "even inside a here-string (MissingUsingStatementDirective)",
        )

    def test_zip_contains_same_ps1(self):
        zpath = PUBLIC / "hive-janelinha.zip"
        self.assertTrue(zpath.is_file(), zpath)
        with zipfile.ZipFile(zpath) as zf:
            raw = zf.read("HiveMonitor.ps1")
        src = PS1.read_text(encoding="utf-8").replace("\r\n", "\n")
        self.assertEqual(_utf8_text(raw), src)

    def test_public_copy_matches_source(self):
        public_ps1 = (PUBLIC / "HiveMonitor.ps1").read_bytes()
        src = PS1.read_text(encoding="utf-8").replace("\r\n", "\n")
        self.assertEqual(_utf8_text(public_ps1), src)

    def test_zip_has_utf8_bom_and_crlf(self):
        zpath = PUBLIC / "hive-janelinha.zip"
        with zipfile.ZipFile(zpath) as zf:
            raw = zf.read("HiveMonitor.ps1")
        self.assertTrue(raw.startswith(b"\xef\xbb\xbf"), "UTF-8 BOM required for Windows PowerShell 5.1")
        self.assertIn(b"\r\n", raw)
        self.assertNotIn(b"\n", raw.replace(b"\r\n", b""))

    def test_zip_uses_shortcut_not_vbs(self):
        zpath = PUBLIC / "hive-janelinha.zip"
        with zipfile.ZipFile(zpath) as zf:
            names = set(zf.namelist())
        self.assertIn(LNK, names)
        self.assertIn(ICO, names)
        self.assertNotIn("Abrir-Janelinha.vbs", names)
        self.assertNotIn("Abrir-Janelinha.cmd", names)

    def test_shortcut_launcher_args(self):
        args = (ROOT / "package_assets.py").read_text(encoding="utf-8")
        self.assertIn("WindowStyle Hidden", args)
        self.assertIn("-STA -File", args)

    def test_ps1_show_in_taskbar_and_startup_ui(self):
        text = PS1.read_text(encoding="utf-8")
        self.assertIn('ShowInTaskbar="True"', text)
        self.assertIn("Iniciando", text)
        self.assertIn("#01FFFFFF", text)


if __name__ == "__main__":
    unittest.main()