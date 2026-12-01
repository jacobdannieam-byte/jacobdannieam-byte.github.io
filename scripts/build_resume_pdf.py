"""Build Dannie_Jacob_Resume.pdf from data.yaml via LaTeXRenderer and pdflatex."""

from __future__ import annotations

import glob
import os
import shutil
import subprocess
import sys
from pathlib import Path


def _find_pdflatex() -> str:
    found = shutil.which("pdflatex")
    if found:
        return found
    for pattern in (
        r"C:\texlive\*\bin\windows\pdflatex.exe",
        r"C:\Users\*\AppData\Local\Programs\MiKTeX\miktex\bin\x64\pdflatex.exe",
    ):
        matches = sorted(glob.glob(pattern), reverse=True)
        if matches:
            return matches[0]
    raise FileNotFoundError(
        "pdflatex executable not found on PATH or in standard TeX Live / MiKTeX locations."
    )


def main() -> None:
    root = Path(__file__).resolve().parents[1]
    build_dir = root / ".build" / "resume"
    build_dir.mkdir(parents=True, exist_ok=True)
    tex_path = build_dir / "resume.tex"
    pdf_build_path = build_dir / "resume.pdf"
    public_pdf_path = root / "public" / "assets" / "Dannie_Jacob_Resume.pdf"
    public_pdf_path.parent.mkdir(parents=True, exist_ok=True)

    # Ensure src/ is importable and run the Python LaTeX renderer directly
    sys.path.insert(0, str(root / "src"))
    from render import main as render_main  # noqa: E402

    prev_argv = sys.argv
    prev_cwd = os.getcwd()
    try:
        os.chdir(root)
        sys.argv = ["render", "-m", "r"]
        render_main()
    finally:
        sys.argv = prev_argv
        os.chdir(prev_cwd)

    if not tex_path.exists():
        raise FileNotFoundError(f"Expected generated TeX file at {tex_path}")

    pdflatex = _find_pdflatex()
    cmd = [
        pdflatex,
        "-interaction=nonstopmode",
        "-halt-on-error",
        f"-output-directory={build_dir}",
        str(tex_path),
    ]
    result = subprocess.run(cmd, cwd=root, capture_output=True, text=True)
    if result.returncode != 0 or not pdf_build_path.exists():
        print(result.stdout)
        print(result.stderr, file=sys.stderr)
        raise RuntimeError(f"pdflatex failed with exit code {result.returncode}")

    shutil.copy2(pdf_build_path, public_pdf_path)
    header = public_pdf_path.read_bytes()[:5]
    if header != b"%PDF-":
        raise ValueError(f"Generated resume PDF is invalid (header={header!r})")

    print(
        f"Built {public_pdf_path.relative_to(root)} ({public_pdf_path.stat().st_size} bytes)"
    )


if __name__ == "__main__":
    main()
