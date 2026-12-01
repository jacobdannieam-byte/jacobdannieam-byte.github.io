import argparse
import logging
from pathlib import Path

from . import yaml_parser
from .latex_renderer import LatexRenderer

logger = logging.getLogger(__name__)


def _get_project_root() -> Path:
    cwd = Path.cwd()
    if (cwd / "data.yaml").exists():
        return cwd
    for parent in cwd.parents:
        if (parent / "data.yaml").exists():
            return parent
    return Path(__file__).resolve().parents[2]


def main() -> None:
    logging.basicConfig(level=logging.INFO)
    arg_parser = argparse.ArgumentParser(description="Render LaTeX resume from YAML data.")
    arg_parser.add_argument(
        "--resume-view",
        "-r",
        type=str,
        default="resume.view.yaml",
        help="Path to the resume view YAML file.",
    )
    arg_parser.add_argument(
        "--mode",
        "-m",
        type=str,
        choices=["r"],
        default="r",
        help="Render mode ('r' for LaTeX resume).",
    )
    args = arg_parser.parse_args()

    root = _get_project_root()
    parser = yaml_parser.YamlParser(str(root / "data.yaml"))

    logger.info("Starting resume rendering process...")
    resume_data = parser.load(str(root / args.resume_view))
    build_resume = root / ".build" / "resume"
    build_resume.mkdir(parents=True, exist_ok=True)
    latex_renderer = LatexRenderer(str(build_resume / "resume.tex"))
    latex_renderer.render(resume_data)
    logger.info("Resume rendering process completed successfully.")
