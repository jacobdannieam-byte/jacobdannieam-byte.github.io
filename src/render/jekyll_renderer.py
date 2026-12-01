from types import SimpleNamespace
import urllib.parse
import requests
from bs4 import BeautifulSoup

from .renderer import Renderer


class JekyllRenderer(Renderer):
    def __init__(self, dest: str):
        self._dest = dest
        self._order_index = 1

    def _make_preamble(self, title: str, permalink: str) -> str:
        result = f"""---
layout: page
title: {title}
permalink: {permalink}
menu: true
order: {self._order_index}
---
"""
        self._order_index += 1
        return result

    @staticmethod
    def _safe_liquid_attr(value: object) -> str:
        """Avoid unescaped single quotes inside single-quoted Liquid include attributes."""
        return str(value or "").replace("'", "’")

    def _experience(self, src: SimpleNamespace, dest: str) -> None:
        result_list = []

        with open(f"{dest}/rendered_experience.md", 'w', encoding='utf-8') as md:
            md.write(self._make_preamble("Work Experience", "/experience/"))
            for i, experience in enumerate(getattr(src, "experience", []) or []):
                result_list += [
                    "{% capture experience_" + str(i) + " %}",
                    *[f"- {bullet}" for bullet in getattr(experience, "bullets", [])],
                    "{% endcapture %}",
                    "{% include experience-listing.html "
                    + f"title='{self._safe_liquid_attr(experience.title)}' "
                    + f"company='{self._safe_liquid_attr(experience.company)}' "
                    + f"location='{self._safe_liquid_attr(experience.location)}' "
                    + f"start='{self._safe_liquid_attr(experience.start)}' "
                    + f"end='{self._safe_liquid_attr(experience.end)}' "
                    + f"bullets=experience_{i} "
                    + " %}",
                ]
            md.write('\n'.join(result_list))

    def _get_opengraph_url(self, url: str | None, fallback_text: str) -> str:
        if url:
            try:
                html = requests.get(url, timeout=5).text
                soup = BeautifulSoup(html, 'html.parser')
                og_tag = soup.find("meta", property="og:image")
                if og_tag and og_tag.get("content"):
                    return og_tag["content"]
            except requests.RequestException:
                pass
        placehold_params = {"text": fallback_text}
        return f"https://placehold.co/400x400?{urllib.parse.urlencode(placehold_params)}"

    def _projects(self, src: SimpleNamespace, dest: str) -> None:
        items = getattr(src, "projects", None) or getattr(src, "extracurriculars", None) or []
        page_title = "Projects" if getattr(src, "projects", None) else "Projects & Extracurriculars"
        columns = ["left_column", "right_column"]
        column_index = 0

        with open(f"{dest}/rendered_projects.md", 'w', encoding='utf-8') as md:
            md.write(self._make_preamble(page_title, "/projects/"))

            for project in items:
                text_column = f"{columns[column_index % 2]}_{column_index}"
                image_column = f"{columns[(column_index + 1) % 2]}_{column_index}"
                url = getattr(project, "url", None)
                heading = f"### [{project.title}]({url})" if url else f"### {project.title}"
                result_list = [
                    heading,
                    "{% capture " + text_column + " %}",
                    f"*{project.start} - {project.end}*",
                    *[f"- {bullet}" for bullet in getattr(project, "bullets", [])],
                    "{% endcapture %}",
                    "{% capture " + image_column + " %}",
                    f"![{project.title}]({self._get_opengraph_url(url, project.title)})",
                    "{% endcapture %}",
                    "{% include two-column.html col1=" + f"left_column_{column_index}" + " col2=" + f"right_column_{column_index}" + " %}",
                    "<hr />",
                ]
                md.write('\n'.join(result_list) + '\n\n')
                column_index += 1

    def _skills_certifications(self, src: SimpleNamespace, dest: str) -> None:
        result_list = []

        with open(f"{dest}/rendered_skills_certifications.md", 'w', encoding='utf-8') as md:
            md.write(self._make_preamble("Skills & Hobbies", "/skills-certifications/"))
            skills = getattr(src, "skills", None)
            if skills:
                for category, items in skills.__dict__.items():
                    if not items:
                        continue
                    title = category.replace("_", " ").title().replace("Ai ", "AI ")
                    result_list += [
                        "{% capture " + category + "_list %}",
                        *[f"- {item}" for item in items],
                        "{% endcapture %}",
                        "{% include dropdown-list.html "
                        + f"title='{self._safe_liquid_attr(title)}' "
                        + f"content={category}_list "
                        + "short=true"
                        + " %}",
                    ]
            certifications = getattr(src, "certifications", None)
            if certifications:
                result_list += [
                    "{% capture certifications_list %}",
                    *[f"- {certification}" for certification in certifications],
                    "{% endcapture %}",
                    "{% include dropdown-list.html title='Certifications' content=certifications_list %}",
                ]
            hobbies = getattr(src, "hobbies", None)
            if hobbies:
                result_list += [
                    "{% capture hobbies_list %}",
                    *[f"- {hobby}" for hobby in hobbies],
                    "{% endcapture %}",
                    "{% include dropdown-list.html title='Hobbies' content=hobbies_list short=true %}",
                ]
            md.write('\n'.join(result_list) + '\n\n')

    def render(self, src: SimpleNamespace) -> None:
        self._experience(src, self._dest)
        self._projects(src, self._dest)
        self._skills_certifications(src, self._dest)
