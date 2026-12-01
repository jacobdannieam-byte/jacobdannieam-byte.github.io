from pathlib import Path
from . import yaml_parser
from . import renderer

import logging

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
    root = _get_project_root()
    parser = yaml_parser.YamlParser(str(root / "data.yaml"))

    logger.info("Starting resume rendering process...")
    resume_data = parser.load(str(root / "resume.view.yaml"))
    logger.info(resume_data)
    dist_dir = root / "dist" / "resume"
    dist_dir.mkdir(parents=True, exist_ok=True)
    latex_renderer = renderer.LatexRenderer(str(dist_dir / "resume.tex"))
    latex_renderer.render(resume_data)
    logger.info("Resume rendering process completed successfully.")
'''
    logger.info("Starting Jekyll site render process...")
    jekyll_data = parser.load("site.view.yaml")
    logger.info(jekyll_data)
    jekyll_renderer = renderer.JekyllRenderer("dist/site")
    jekyll_renderer.render(jekyll_data)
    logger.info("Jekyll site render process completed successfully.")
'''