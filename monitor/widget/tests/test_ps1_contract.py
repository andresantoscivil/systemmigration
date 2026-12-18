"""Guards so Windows PowerShell 5.1 can parse HiveMonitor.ps1."""

from __future__ import annotations

import re
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PS1 = ROOT / "HiveMonitor.ps1"
PUBLIC = ROOT.parent / "dashboard" / "public" / "janelinha"
LNK = "HiveMonitor.lnk"
VBS = "Iniciar-HiveMonitor.vbs"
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
        self.assertEqual(offenders, [])

    def test_zip_contains_same_ps1(self):
        zpath = PUBLIC / "hive-janelinha.zip"
        self.assertTrue(zpath.is_file(), zpath)
        with zipfile.ZipFile(zpath) as zf:
            raw = zf.read("HiveMonitor.ps1")
        src = PS1.read_text(encoding="utf-8").replace("\r\n", "\n")
        self.assertEqual(_utf8_text(raw), src)

    def test_zip_has_launchers_icon_no_space_lnk(self):
        zpath = PUBLIC / "hive-janelinha.zip"
        with zipfile.ZipFile(zpath) as zf:
            names = set(zf.namelist())
            vbs_raw = zf.read(VBS)
        self.assertIn(LNK, names)
        self.assertIn(VBS, names)
        self.assertIn(ICO, names)
        self.assertNotIn("Hive Monitor.lnk", names)
        self.assertNotIn("Abrir-Janelinha.vbs", names)
        self.assertFalse(vbs_raw.startswith(b"\xef\xbb\xbf"))

    def test_public_copy_matches_source(self):
        public_ps1 = (PUBLIC / "HiveMonitor.ps1").read_bytes()
        src = PS1.read_text(encoding="utf-8").replace("\r\n", "\n")
        self.assertEqual(_utf8_text(public_ps1), src)

    def test_zip_has_utf8_bom_and_crlf(self):
        zpath = PUBLIC / "hive-janelinha.zip"
        with zipfile.ZipFile(zpath) as zf:
            raw = zf.read("HiveMonitor.ps1")
        self.assertTrue(raw.startswith(b"\xef\xbb\xbf"))
        self.assertIn(b"\r\n", raw)

    def test_vbs_creates_shortcut_with_icon(self):
        vbs = (ROOT / VBS).read_text(encoding="utf-8")
        self.assertIn("CreateShortcut", vbs)
        self.assertIn("IconLocation", vbs)
        self.assertIn("WindowStyle Hidden", vbs)

    def test_zip_has_system_urls_json(self):
        zpath = PUBLIC / "hive-janelinha.zip"
        with zipfile.ZipFile(zpath) as zf:
            raw = zf.read("system-urls.json").decode("utf-8")
        self.assertIn("?system=igsystem", raw)
        self.assertIn("?system=content-pipeline", raw)

    def test_ps1_dark_strip_and_badges(self):
        text = PS1.read_text(encoding="utf-8")
        self.assertIn("IgCountBadge", text)
        self.assertIn("#F0161618", text)
        self.assertIn("SetCurrentProcessExplicitAppUserModelID", text)
        self.assertNotIn("DropShadowEffect Color=\"White\"", text)

    def test_ps1_hover_summary_popup_no_messagebox(self):
        text = PS1.read_text(encoding="utf-8")
        self.assertIn("SummaryPopup", text)
        self.assertIn("Show-RowSummary", text)
        self.assertIn("Add_MouseEnter", text)
        self.assertNotIn("Show-ProblemPopup", text)
        self.assertNotIn("MessageBox]::Show($text, $Title", text)


if __name__ == "__main__":
    unittest.main()