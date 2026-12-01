import argparse
import logging
from pathlib import Path

from . import yaml_parser
from .latex_renderer import LatexRenderer
from .jekyll_renderer import JekyllRenderer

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
    arg_parser = argparse.ArgumentParser(description="Render resume and Jekyll site from YAML data.")
    arg_parser.add_argument("--resume-view", "-r", type=str, default="resume.view.yaml", help="Path to the resume view YAML file.")
    arg_parser.add_argument("--mode", "-m", type=str, choices=['r', 's', 'rs', 'sr'], default="rs", help="Mode of operation: 'r' for resume only, 's' for site only, 'rs' or 'sr' for both.")
    args = arg_parser.parse_args()

    root = _get_project_root()
    parser = yaml_parser.YamlParser(str(root / "data.yaml"))

    if 'r' in args.mode:
        logger.info("Starting resume rendering process...")
        resume_data = parser.load(str(root / args.resume_view))
        dist_resume = root / "dist" / "resume"
        dist_resume.mkdir(parents=True, exist_ok=True)
        latex_renderer = LatexRenderer(str(dist_resume / "resume.tex"))
        latex_renderer.render(resume_data)
        logger.info("Resume rendering process completed successfully.")
    else:
        logger.info("Skipping resume rendering process.")

    if 's' in args.mode:
        logger.info("Starting Jekyll site render process...")
        jekyll_data = parser.load(str(root / "site.view.yaml"))
        dist_site = root / "dist" / "site"
        dist_site.mkdir(parents=True, exist_ok=True)
        jekyll_renderer = JekyllRenderer(str(dist_site))
        jekyll_renderer.render(jekyll_data)
        logger.info("Jekyll site render process completed successfully.")
    else:
        logger.info("Skipping Jekyll site rendering process.")
