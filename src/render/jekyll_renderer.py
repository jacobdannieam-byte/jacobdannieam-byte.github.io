import html
import os
import textwrap
from types import SimpleNamespace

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

    def _write_project_placeholder_svg(
        self, dest: str, index: int, title: str, date_range: str
    ) -> str:
        """Write an aerospace-themed SVG placeholder card and return its site-relative path."""
        placeholders_dir = os.path.join(dest, "rendered_placeholders")
        os.makedirs(placeholders_dir, exist_ok=True)

        wrapped_lines = textwrap.wrap(str(title).strip(), width=28)[:3] or ["Project"]
        line_height = 24
        start_y = 136 - ((len(wrapped_lines) - 1) * line_height) / 2
        title_tspans = "\n".join(
            f'    <tspan x="200" y="{start_y + i * line_height:.1f}">{html.escape(line, quote=True)}</tspan>'
            for i, line in enumerate(wrapped_lines)
        )
        safe_aria_title = html.escape(str(title).strip(), quote=True)
        safe_date = html.escape(str(date_range).strip(), quote=True)
        badge_num = f"PLACEHOLDER // {index + 1:02d}"

        svg_content = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="400" height="260" role="img" aria-label="{safe_aria_title}">
  <defs>
    <linearGradient id="bgGrad-{index}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#121418"/>
      <stop offset="100%" stop-color="#0A0B0D"/>
    </linearGradient>
    <linearGradient id="accentGrad-{index}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#E85D04"/>
      <stop offset="100%" stop-color="#38BDF8"/>
    </linearGradient>
    <pattern id="techGrid-{index}" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="400" height="260" rx="12" fill="url(#bgGrad-{index})"/>
  <rect width="400" height="260" rx="12" fill="url(#techGrid-{index})"/>
  <rect x="1" y="1" width="398" height="258" rx="11" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>

  <text x="20" y="30" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="10" letter-spacing="1.6" fill="#38BDF8">{badge_num}</text>
  <circle cx="376" cy="26" r="4" fill="#E85D04"/>
  <line x1="20" y1="44" x2="380" y2="44" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>

  <circle cx="200" cy="130" r="54" fill="none" stroke="rgba(56,189,248,0.14)" stroke-width="1.2" stroke-dasharray="4 4"/>
  <circle cx="200" cy="130" r="42" fill="rgba(15,23,42,0.45)" stroke="url(#accentGrad-{index})" stroke-width="1.2" stroke-opacity="0.35"/>
  <path d="M 142 152 Q 200 100 258 108" fill="none" stroke="rgba(232,93,4,0.22)" stroke-width="1.4"/>

  <text text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="17" font-weight="700" fill="#F3F4F6">
{title_tspans}
  </text>

  <line x1="20" y1="214" x2="380" y2="214" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
  <text x="20" y="236" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="10" letter-spacing="1" fill="#9CA3AF">WINDOW</text>
  <text x="380" y="236" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="10.5" fill="#38BDF8">{safe_date}</text>
</svg>
"""
        filename = f"project_{index}.svg"
        with open(os.path.join(placeholders_dir, filename), "w", encoding="utf-8") as svg_file:
            svg_file.write(svg_content)
        return f"/rendered_placeholders/{filename}"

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
                custom_image = getattr(project, "image", None)
                if custom_image:
                    custom_str = str(custom_image)
                    if custom_str.startswith(("http://", "https://")):
                        image_src = custom_str
                    else:
                        image_src = "{{ site.baseurl }}" + (custom_str if custom_str.startswith("/") else f"/{custom_str}")
                else:
                    date_range = f"{project.start} - {project.end}"
                    rel_svg_path = self._write_project_placeholder_svg(
                        dest, column_index, str(project.title), date_range
                    )
                    image_src = "{{ site.baseurl }}" + rel_svg_path
                alt_text = str(project.title).replace("[", "(").replace("]", ")")
                result_list = [
                    heading,
                    "{% capture " + text_column + " %}",
                    f"*{project.start} - {project.end}*",
                    *[f"- {bullet}" for bullet in getattr(project, "bullets", [])],
                    "{% endcapture %}",
                    "{% capture " + image_column + " %}",
                    f'![{alt_text}]({image_src}){{: style="width: 100%; max-width: 360px; height: auto; border-radius: 12px;"}}',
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
