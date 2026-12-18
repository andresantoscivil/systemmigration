"""Generate hive-monitor.ico and HiveMonitor.lnk for the Windows zip."""

from __future__ import annotations

from pathlib import Path

import pylnk3
from PIL import Image, ImageDraw

POWERSHELL = r"C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
ICON_NAME = "hive-monitor.ico"
LNK_NAME = "HiveMonitor.lnk"


def write_icon(path: Path) -> None:
    """Simple brand: green and red status dots."""
    sizes = (16, 32, 48, 64, 128, 256)
    images = []
    for size in sizes:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        dot = max(4, size // 4)
        gap = max(2, size // 12)
        y0 = (size - dot) // 2
        x0 = (size - (2 * dot + gap)) // 2
        draw.ellipse((x0, y0, x0 + dot, y0 + dot), fill="#22C55E")
        x1 = x0 + dot + gap
        draw.ellipse((x1, y0, x1 + dot, y0 + dot), fill="#EF4444")
        images.append(img)
    images[0].save(
        path,
        format="ICO",
        sizes=[(s, s) for s in sizes],
        append_images=images[1:],
    )


def write_shortcut(path: Path, *, icon_name: str = ICON_NAME) -> None:
    """Shortcut without work_dir '.' (breaks on Windows); args use %~dp0 via batch-style in PS."""
    # PowerShell does not expand %~dp0; use path relative to shortcut folder by omitting broken work_dir.
    args = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -STA -File "HiveMonitor.ps1"'
    pylnk3.for_file(
        POWERSHELL,
        str(path),
        arguments=args,
        description="Hive Monitor",
        icon_file=icon_name,
        icon_index=0,
    )


def ensure_assets(widget_dir: Path) -> tuple[Path, Path]:
    widget_dir = widget_dir.resolve()
    ico = widget_dir / ICON_NAME
    lnk = widget_dir / LNK_NAME
    write_icon(ico)
    write_shortcut(lnk, icon_name=ICON_NAME)
    return ico, lnk


if __name__ == "__main__":
    import sys

    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent
    ico, lnk = ensure_assets(root)
    print(f"Wrote {ico.name} and {lnk.name} in {root}")