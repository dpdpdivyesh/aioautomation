"""Build the static site. Only the files selected here go into the Pages artifact."""
from html import escape
from pathlib import Path
from urllib.parse import quote
from zipfile import ZipFile
from xml.etree import ElementTree
import re
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
START, END = "<!-- AIO-JOBS-START -->", "<!-- AIO-JOBS-END -->"
PLUS = '<svg width="22" height="22" class="icon i-plus" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M12 5v14"/></svg>'
LIMIT = 10 * 1024 * 1024


def read_word(path):
    with ZipFile(path) as archive:
        info = archive.getinfo("word/document.xml")
        if info.file_size > LIMIT:
            raise ValueError("Word document too large")
        xml = archive.read(info)
    if b"<!DOCTYPE" in xml.upper():
        raise ValueError("Unsupported XML")
    doc = ElementTree.fromstring(xml)
    paragraphs = []
    for p in doc.iterfind(".//{*}p"):
        line = []
        for node in p.iter():
            tag = node.tag.split("}")[-1]
            if tag == "t":
                line.append(node.text or "")
            if tag in ("br", "cr"):
                line.append("\n")
            if tag == "tab":
                line.append("\t")
        paragraphs.append("".join(line))
    return "\n".join(paragraphs)


def read_job(path):
    ext = path.suffix.lower()
    if path.stat().st_size > LIMIT:
        raise ValueError("Maximum job file size is 10 MiB")
    if ext == ".docx":
        body = read_word(path)
    elif ext == ".doc":
        result = subprocess.run(["antiword", "-m", "UTF-8.txt", "-w", "0", str(path.resolve())],
                                capture_output=True, check=True, timeout=20)
        body = result.stdout.decode("utf-8")
    else:
        data = path.read_bytes()
        if data.startswith((b"\xff\xfe", b"\xfe\xff")):
            body = data.decode("utf-16")
        else:
            try:
                body = data.decode("utf-8-sig")
            except UnicodeDecodeError:
                body = data.decode("cp1252")
    body = body.replace("\r\n", "\n").replace("\r", "\n").strip()
    if not body or "\x00" in body or len(body) > 100000:
        raise ValueError("Use a readable job description between 1 and 100,000 characters")
    return body


def job_description(body):
    """Render a plain list of duties as a list, preserving other job descriptions."""
    lines = [line.strip() for line in body.splitlines() if line.strip()]
    if lines and all(line.startswith(("- ", "• ")) for line in lines):
        duties = "".join(f"<li>{escape(line[2:].strip())}</li>" for line in lines)
        return f'<ul class="job-description">{duties}</ul>'
    return f'<p class="job-description">{escape(body)}</p>'


def vacancies(folder):
    if not folder.exists():
        return ""
    if folder.is_symlink() or not folder.is_dir():
        raise ValueError("job must be a directory")
    items = []
    for path in sorted(folder.iterdir(), key=lambda file: file.name.casefold()):
        if path.is_symlink() or not path.is_file() or path.name.startswith((".", "~$")):
            continue
        if path.suffix.lower() not in (".txt", ".doc", ".docx"):
            continue
        title = " ".join(path.stem.replace("_", " ").split())
        if not title:
            raise ValueError("Give the file a job title")
        if title.islower():
            title = title.title()
        try:
            body = read_job(path)
        except Exception as exc:
            raise ValueError(f"Could not read {path.name}. Re-save as Word .docx or UTF-8 .txt.") from exc
        subject = quote("Job application – " + title, safe="")
        label = escape(title)
        first, _, description = body.partition("\n")
        # An optional opening count stays visible when the job is collapsed.
        if description.strip() and re.fullmatch(r"[1-9][0-9]* openings?", first.strip(), re.I):
            count = int(first.split()[0])
            unit = "opening" if count == 1 else "openings"
            label = f'<span class="job-title">{label} <small>{count} {unit}</small></span>'
            body = description.strip()
        items.append(f'<details class="job-row"><summary>{label}{PLUS}</summary>'
                     f'{job_description(body)}'
                     f'<a class="btn primary" href="mailto:info@aioautomation.in?subject={subject}">'
                     'Apply by email</a></details>')
    print(f"Published openings: {len(items)}")
    return "\n".join(items)


def build(root=ROOT):
    page = (root / "careers.html").read_text(encoding="utf-8")
    if page.count(START) != 1 or page.count(END) != 1:
        raise ValueError("Restore the opening markers in careers.html")
    rows = vacancies(root / "job")
    if rows:
        page = page.split(START)[0] + rows + page.split(END)[1]
    dest = root / "_site"
    if dest.is_symlink():
        raise ValueError("Unexpected output path")
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir()
    for file in [*root.glob("*.html"), *(root / name for name in
                 ("aio-logo.png", "aio-icon.png", "robots.txt", "sitemap.xml", "CNAME"))]:
        shutil.copyfile(file, dest / file.name)
    shutil.copytree(root / "assets", dest / "assets")
    (dest / "careers.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build()

