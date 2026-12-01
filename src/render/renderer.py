import yaml
import requests
import urllib.parse

from abc import ABC, abstractmethod
from enum import Enum
from types import SimpleNamespace
from bs4 import BeautifulSoup
from .yaml_parser import YamlParser


class Renderer(ABC):
    @abstractmethod
    def render(self, src: SimpleNamespace) -> None:
        pass


class LatexRenderer(Renderer):
    def __init__(self, dest: str):
        self._dest = dest

    def _preamble(self) -> str:
        return r"""
\documentclass[9pt]{extarticle}
\pagestyle{empty}

\usepackage[hidelinks]{hyperref}
\usepackage[none]{hyphenat}
\raggedright
\usepackage[top=0.28in, bottom=0.28in, left=0.35in, right=0.35in]{geometry}
\usepackage[sfdefault]{carlito}
\usepackage{setspace}
\setstretch{0.92}
\usepackage{scalefnt}
\usepackage{enumitem}
\setlist[itemize]{topsep=1.5pt, itemsep=0.8pt, parsep=0pt, partopsep=0pt, leftmargin=1.2em}

\newcommand{\resumesection}[1]{\vspace{3pt}\noindent\underline{\makebox[\textwidth][l]{\scalefont{1.08}\textbf{#1}}}\vspace{1.5pt}}

\begin{document}
\fontsize{9.3pt}{11.2pt}\selectfont
"""
    
    @staticmethod
    def _escape_latex(text: str) -> str:
        if not text:
            return ""
        for char in ['&', '%', '$', '_', '#']:
            text = text.replace(char, f"\\{char}")
        return text

    def _info(self, src: SimpleNamespace) -> str:
        result_list = [
            r"\begin{center}",
            r"{\Huge \textbf{" + self._escape_latex(src.name) + r"}} \\ [0.5em]",
        ]
        contact_items = []
        if getattr(src.info, "email", None):
            contact_items.append(r"\small \href{mailto:" + src.info.email + r"}{" + src.info.email + r"}")
        if getattr(src.info, "phone", None):
            contact_items.append(r"\small " + src.info.phone)
        if getattr(src.info, "website", None):
            contact_items.append(r"\small Website: \href{https://www." + src.info.website + r"}{" + src.info.website + r"}")
        if getattr(src.info, "linkedin", None):
            contact_items.append(r"\small LinkedIn: \href{https://www.linkedin.com/in/" + src.info.linkedin + r"}{" + src.info.linkedin + r"}")
        if getattr(src.info, "github", None):
            contact_items.append(r"\small GitHub: \href{https://www.github.com/" + src.info.github + r"}{" + src.info.github + r"}")
        if getattr(src.info, "hugging_face", None):
            contact_items.append(r"\small Hugging Face: \href{https://www.huggingface.co/" + src.info.hugging_face + r"}{" + src.info.hugging_face + r"}")
        if getattr(src.info, "miscellaneous", None):
            for miscellany in src.info.miscellaneous:
                contact_items.append(r"\small " + self._escape_latex(miscellany))

        separator = r" {\textbar }" + "\n"
        result_list.append(separator.join(contact_items))
        result_list.append(r"\end{center}")
        return '\n'.join(result_list)

    def _education(self, src: SimpleNamespace) -> str:
        courses = [self._escape_latex(c) for c in getattr(src.education, "courses", [])]
        result_list = [
            r"\resumesection{EDUCATION}",
            r"\textbf{" + self._escape_latex(src.education.university) + r"} \hfill " + self._escape_latex(src.education.location) + r"\\",
            r"\textit{" + self._escape_latex(src.education.degree) + r"} \hfill \textit{" + f"{src.education.start} - {src.education.end}" + r"}",
            r"\begin{itemize}",
            r"\item \textbf{GPA:} " + str(src.education.gpa),
            r"\item \textbf{Relevant Coursework:} " + ', '.join(courses),
        ]
        if hasattr(src.education, "awards") and src.education.awards:
            awards = [self._escape_latex(a) for a in src.education.awards]
            result_list.append(r"\item \textbf{Awards:} " + ', '.join(awards))
        result_list.append(r"\end{itemize}")
        return '\n'.join(result_list)

    def _experience(self, src: SimpleNamespace) -> str:
        result_list = [
            r"\resumesection{WORK EXPERIENCE}",
        ]
        for experience in src.experience:
            company = self._escape_latex(getattr(experience, "company", "") or "")
            location = self._escape_latex(getattr(experience, "location", "") or "")
            title = self._escape_latex(getattr(experience, "title", "") or "")
            start = getattr(experience, "start", "") or ""
            end = getattr(experience, "end", "") or ""
            result_list += [
                r"\noindent\textbf{" + company + r"} \hfill " + location + r"\\",
                r"\textit{" + title + r"} \hfill \textit{" + f"{start} - {end}" + r"}",
                r"\begin{itemize}",
                *[r"\item " + self._escape_latex(bullet) for bullet in getattr(experience, "bullets", [])],
                r"\end{itemize}",
            ]
        return '\n'.join(result_list)

    def _extracurriculars(self, src: SimpleNamespace) -> str:
        result_list = [
            r"\resumesection{EXTRACURRICULARS}",
        ]
        for extracurricular in src.extracurriculars:
            title = self._escape_latex(getattr(extracurricular, "title", "") or "")
            start = getattr(extracurricular, "start", "") or ""
            end = getattr(extracurricular, "end", "") or ""
            result_list += [
                r"\noindent\textbf{" + title + r"} \hfill \textit{" + f"{start} - {end}" + r"}",
                r"\begin{itemize}",
                *[r"\item " + self._escape_latex(bullet) for bullet in getattr(extracurricular, "bullets", [])],
                r"\end{itemize}",
            ]
        return '\n'.join(result_list)
    
    def _skills_hobbies(self, src: SimpleNamespace) -> str:
        result_list = [
            r"\resumesection{SKILLS \& HOBBIES}",
            r"\begin{itemize}",
        ]
        if hasattr(src, "skills"):
            if getattr(src.skills, "languages", None):
                result_list.append(r"\item \textbf{Programming Languages:} " + ', '.join([self._escape_latex(s) for s in src.skills.languages]))
            if getattr(src.skills, "frameworks", None):
                result_list.append(r"\item \textbf{Frameworks:} " + ', '.join([self._escape_latex(s) for s in src.skills.frameworks]))
            if getattr(src.skills, "tools", None):
                result_list.append(r"\item \textbf{Tools:} " + ', '.join([self._escape_latex(s) for s in src.skills.tools]))
            if getattr(src.skills, "certifications", None):
                result_list.append(r"\item \textbf{Certifications:} " + ', '.join([self._escape_latex(s) for s in src.skills.certifications]))
        if getattr(src, "certifications", None):
            result_list.append(r"\item \textbf{Certifications:} " + ', '.join([self._escape_latex(s) for s in src.certifications]))
        if getattr(src, "hobbies", None):
            result_list.append(r"\item \textbf{Hobbies:} " + ', '.join([self._escape_latex(s) for s in src.hobbies]))
        result_list.append(r"\end{itemize}")
        return '\n'.join(result_list)

    def render(self, src: SimpleNamespace) -> None:
        with open(self._dest, 'w') as f:
            f.write(self._preamble())
            f.write(self._info(src) + '\n')
            f.write(self._education(src) + '\n')
            f.write(self._experience(src) + '\n')
            f.write(self._extracurriculars(src) + '\n')
            f.write(self._skills_hobbies(src) + '\n')
            f.write(r"\end{document}")

'''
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

    def _experience(self, src: SimpleNamespace, dest: str) -> None:
        result_list = []

        with open(f"{dest}/rendered_experience.md", 'w') as md:
            md.write(self._make_preamble("Work Experience", "/experience/"))
            for experience in src.experience:
                result_list += [
                    f"### {experience.title} at {experience.company}",
                    f"*{experience.location}*, {experience.start} - {experience.end}",
                    *[f"- {bullet}" for bullet in experience.bullets]
                ]
            md.write('\n'.join(result_list) + '\n\n')

    def _get_opengraph_url(self, url: str) -> str:
        html = requests.get(url).text
        soup = BeautifulSoup(html, 'html.parser')
        og_tag = soup.find("meta", property="og:image")
        if og_tag and og_tag.get("content"):
            return og_tag["content"]
        placehold_params = {"text": url}
        return f"https://placehold.co/400x400?{urllib.parse.urlencode(placehold_params)}"

    def _projects(self, src: SimpleNamespace, dest: str) -> None:
        result_list = []
        columns = ["left_column", "right_column"]
        column_index = 0

        with open(f"{dest}/rendered_projects.md", 'w') as md:
            md.write(self._make_preamble("Projects", "/projects/"))

            for project in src.projects:
                text_column = f"{columns[column_index % 2]}_{column_index}"
                image_column = f"{columns[(column_index + 1) % 2]}_{column_index}"
                result_list = [
                    f"### [{project.title}]({project.url})",
                    "{% capture " + text_column + " %}",
                    f"*{project.start} - {project.end}*",
                    *[f"- {bullet}" for bullet in project.bullets],
                    "{% endcapture %}"
                    "{% capture " + image_column + " %}",
                    f"![{project.title}]({self._get_opengraph_url(project.url)})",
                    "{% endcapture %}",
                    "{% include two-column.html col1=" + f"left_column_{column_index}" + " col2=" + f"right_column_{column_index}" + " %}",
                    "<hr />"
                ]
                md.write('\n'.join(result_list) + '\n\n')
                column_index += 1

    def _skills_certifications(self, src: SimpleNamespace, dest: str) -> None:
        result_list = []

        with open(f"{dest}/rendered_skills_certifications.md", 'w') as md:
            md.write(self._make_preamble("Skills & Certifications", "/skills-certifications/"))
            for category, items in src.skills.__dict__.items():
                result_list += [
                    "{% capture " + category + "_list %}",
                    *[f"- {item}" for item in items],
                    "{% endcapture %}",
                    "{% include dropdown-list.html title=\"" + category.title() + f"\" content={category}_list" + " %}"
                ]
            result_list += [
                "{% capture certifications_list %}",
                *[f"- {certification}" for certification in src.certifications],
                "{% endcapture %}",
                "{% include dropdown-list.html title=\"Certifications\" content=certifications_list %}"
            ]
            md.write('\n'.join(result_list) + '\n\n')

    def render(self, src: SimpleNamespace) -> None:
        self._experience(src, self._dest)
        self._projects(src, self._dest)
        self._skills_certifications(src, self._dest)
'''