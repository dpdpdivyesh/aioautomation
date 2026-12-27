"""Build the static site. Only the files selected here go into the Pages artifact."""
from html import escape
from pathlib import Path
from urllib.parse import quote, urlencode, urlsplit
from zipfile import ZipFile
from xml.etree import ElementTree
import json
import re
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
START, END = "<!-- AIO-JOBS-START -->", "<!-- AIO-JOBS-END -->"
PLUS = '<svg width="22" height="22" class="icon i-plus" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M12 5v14"/></svg>'
LIMIT = 10 * 1024 * 1024


def plain_text(path):
    """Accept common text encodings produced by Windows editors."""
    data = path.read_bytes()
    if data.startswith((b"\xff\xfe", b"\xfe\xff")):
        return data.decode("utf-16")
    try:
        return data.decode("utf-8-sig")
    except UnicodeDecodeError:
        return data.decode("cp1252")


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
        body = plain_text(path)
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


PIN = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10c0 5.7-8 12-8 12S4 15.7 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
ROUTE = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M10.6 2.6a2 2 0 0 1 2.8 0l8 8a2 2 0 0 1 0 2.8l-8 8a2 2 0 0 1-2.8 0l-8-8a2 2 0 0 1 0-2.8zM9 15v-4h7m-3-3 3 3-3 3"/></svg>'
EXTERNAL = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg>'


def google_link(value):
    """Only support Google listing and Maps links as optional external links."""
    try:
        url = urlsplit(value)
    except ValueError:
        return False
    if url.scheme != "https" or re.search(r'[\s<>"\\]', value):
        return False
    host = url.netloc.lower()
    if host in {"share.google", "maps.app.goo.gl", "maps.google.com", "maps.google.co.in"}:
        return bool(url.path.strip("/") or url.query)
    if host == "goo.gl":
        return url.path.startswith("/maps/")
    return (host in {"www.google.com", "google.com", "www.google.co.in", "google.co.in"}
            and url.path.split("/")[1:2] == ["maps"])


def offices(folder):
    if not folder.exists():
        return
    if folder.is_symlink() or not folder.is_dir():
        raise ValueError("location must be a directory")
    for path in sorted(folder.iterdir(), key=lambda p: (p.name.casefold(), p.name)):
        if (path.suffix.lower() != ".txt" or path.name.startswith((".", "~"))
                or path.is_symlink() or not path.is_file()):
            continue
        if path.stat().st_size > LIMIT:
            raise ValueError(f"Address file too large: {path.name}")
        title = " ".join(path.stem.replace("_", " ").split())
        lines, link = [], ""
        for row in plain_text(path).splitlines():
            row = row.strip()
            if not row:
                continue
            if google_link(row):
                link = row
            elif re.match(r"^(?:[\w+.-]+://|javascript:|data:|mailto:)", row, re.I):
                print(f"Ignoring unsupported map link in {path.name}")
            else:
                lines.append(row)
        if title and (lines or link):
            yield title, lines, link


def office_entry(title, lines, link):
    """Generate the public address and matching search data from the same text."""
    label = escape(title)
    place = {"@type": "Place", "name": "AIO Automation – " + title}
    block = f'<article class="office-entry"><h2>{PIN}{label}</h2>'
    buttons = []
    if lines:
        address = ", ".join(line.rstrip(",") for line in lines)
        city, _, state = (s.strip() for s in title.partition(","))
        destination = address
        for part in (city, state):
            if part and part.casefold() not in destination.casefold():
                destination += ", " + part
        maps = "https://www.google.com/maps/"
        directions = maps + "dir/?" + urlencode({"api": 1, "destination": destination})
        place["hasMap"] = maps + "search/?" + urlencode({"api": 1, "query": destination})
        place["address"] = destination
        block += '<address>' + '<br>'.join(escape(line) for line in lines) + '</address>'
        buttons.append(f'<a class="btn primary" href="{escape(directions)}" target="_blank" '
                       f'rel="noopener noreferrer" aria-label="Get directions to {label}">{ROUTE}Get directions</a>')
    if link:
        place["sameAs"] = link
        style = "text-link" if lines else "btn primary"
        buttons.append(f'<a class="{style}" href="{escape(link)}" target="_blank" '
                       f'rel="noopener noreferrer" aria-label="View on Google – {label}">View on Google{EXTERNAL}</a>')
    block += '<div class="office-links">' + ''.join(buttons) + '</div></article>'
    return block, place


def location_page(root):
    page = (root / "locations.html").read_text(encoding="utf-8")
    start, end = "<!-- AIO-LOCATIONS-START -->", "<!-- AIO-LOCATIONS-END -->"
    if page.count(start) != 1 or page.count(end) != 1 or page.index(start) > page.index(end):
        raise ValueError("Restore the directory markers in locations.html")
    entries = [office_entry(*item) for item in offices(root / "location")]
    print(f"Published offices: {len(entries)}")
    if not entries:
        return page
    blocks, places = zip(*entries)
    prefix, suffix = page.split(start)[0], page.split(end)[1]
    schema = re.search(r'<script type="application/ld\+json">(.*?)</script>', prefix, re.S)
    data = json.loads(schema.group(1))
    org = next(item for item in data["@graph"] if item["@type"] == "Organization")
    org["location"] = places
    # A filename or address must never be able to close the JSON-LD script tag.
    encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    prefix = prefix[:schema.start(1)] + encoded + prefix[schema.end(1):]
    return prefix + "\n    ".join(blocks) + suffix


def build(root=ROOT):
    page = (root / "careers.html").read_text(encoding="utf-8")
    if page.count(START) != 1 or page.count(END) != 1:
        raise ValueError("Restore the opening markers in careers.html")
    rows = vacancies(root / "job")
    if rows:
        page = page.split(START)[0] + rows + page.split(END)[1]
    directory = location_page(root)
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
    (dest / "locations.html").write_text(directory, encoding="utf-8")


if __name__ == "__main__":
    build()

