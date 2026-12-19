"""An intake folder: the files it holds, each typed and checked on the laptop before anything is
sent (phase 7, package P12; spec FR-78 to FR-81, SC-16; tasks T149 to T152).

`sdd-cloud intake <folder>` takes every file in a folder and its subfolders. Each file is typed by
its first bytes as well as its name, so a renamed file cannot slip through: a program named
`screen.png` is still a program. Accepted kinds are text, picture, pdf, word, powerpoint and excel
(FR-79). Every other file is refused with its reason, and so is a folder over the size limits
(Q24). The caller sends nothing when anything is refused.

Hidden files (a name starting with ".", such as macOS's .DS_Store) are left out and listed, so the
start pack still accounts for every file (SC-16).
"""
from __future__ import annotations

import os
import zipfile
from dataclasses import dataclass, field
from pathlib import Path

MAX_FILE_BYTES = 25 * 1024 * 1024    # Q24 (the owner, 19 Dec 2026: "Approve with proposals")
MAX_TOTAL_BYTES = 200 * 1024 * 1024  # Q24
MEGABYTE = 1024 * 1024
FOLDER = "(the folder)"   # the name a refusal of the whole folder is listed under

TEXT_SUFFIXES = {".md", ".markdown", ".txt", ".yaml", ".yml", ".json", ".csv", ".html", ".htm", ".css"}
PICTURE_SUFFIXES = {".png": "png", ".jpg": "jpeg", ".jpeg": "jpeg", ".webp": "webp", ".svg": "svg"}
OFFICE_SUFFIXES = {".docx": "word", ".pptx": "powerpoint", ".xlsx": "excel"}
MACRO_SUFFIXES = {".docm", ".dotm", ".xlsm", ".xltm", ".xlam", ".pptm", ".potm", ".ppsm"}
OLDER_OFFICE_SUFFIXES = {".doc", ".dot", ".xls", ".xlt", ".ppt", ".pot", ".pps"}
ARCHIVE_SUFFIXES = {".zip", ".7z", ".rar", ".tar", ".gz", ".tgz", ".bz2", ".xz"}
PROGRAM_SUFFIXES = {".exe", ".dll", ".so", ".dylib", ".bin", ".sh", ".bash", ".zsh", ".bat", ".cmd", ".ps1",
                    ".jar", ".msi", ".com", ".app", ".py", ".js", ".mjs"}

# Each Office kind's main part inside its package, and its name in messages.
OFFICE_MAIN_PARTS = {"word/document.xml": "word", "ppt/presentation.xml": "powerpoint", "xl/workbook.xml": "excel"}
OFFICE_NAMES = {"word": "Word", "powerpoint": "PowerPoint", "excel": "Excel"}

OLE_MAGIC = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"   # an older Office file, or a password-protected new one
MACHO_MAGIC = {b"\xfe\xed\xfa\xce", b"\xfe\xed\xfa\xcf", b"\xce\xfa\xed\xfe", b"\xcf\xfa\xed\xfe", b"\xca\xfe\xba\xbe"}
ARCHIVE_MAGIC = (b"\x1f\x8b", b"7z\xbc\xaf\x27\x1c", b"Rar!\x1a\x07", b"BZh", b"\xfd7zXZ\x00")

PROGRAM = "a program: it is not sent"
ARCHIVE = "an archive: unpack it and send its files instead"
MACROS = "a macro-enabled Office file: save it as .docx, .xlsx or .pptx without macros"
OLDER_OFFICE = "an older Office format (Q23: B): save it as .docx, .xlsx or .pptx"


@dataclass(frozen=True)
class IntakeFile:
    path: Path   # where it is on the laptop
    name: str    # its path inside the folder, with "/" between folders
    kind: str    # text, picture, pdf, word, powerpoint or excel
    size: int


@dataclass(frozen=True)
class Refusal:
    name: str
    reason: str


@dataclass
class Walk:
    files: list[IntakeFile] = field(default_factory=list)
    refused: list[Refusal] = field(default_factory=list)
    left_out: list[str] = field(default_factory=list)   # hidden files, not sent


def walk(folder: Path) -> Walk:
    """Every file in `folder` and its subfolders, typed, or refused with its reason (FR-78, FR-79)."""
    result, considered = Walk(), 0
    for path, name in folder_entries(Path(folder)):
        if any(part.startswith(".") for part in name.split("/")):
            result.left_out.append(name)
            continue
        if path.is_symlink():
            result.refused.append(Refusal(name, "a link: send the file itself"))
            continue
        size = path.stat().st_size
        considered += size
        kind, reason = classify(path, size)
        if reason:
            result.refused.append(Refusal(name, reason))
        else:
            result.files.append(IntakeFile(path, name, kind, size))
    result.refused.extend(folder_refusals(result, considered))
    return result


def folder_entries(folder: Path) -> list[tuple[Path, str]]:
    """Each file and each link under `folder`, sorted by its name inside the folder. Links to
    folders are listed too, never followed."""
    entries = []
    for top, folders, files in os.walk(folder, followlinks=False):
        linked = [name for name in folders if os.path.islink(os.path.join(top, name))]
        for name in files + linked:
            path = Path(top) / name
            entries.append((path, path.relative_to(folder).as_posix()))
    return sorted(entries, key=lambda entry: entry[1])


def folder_refusals(result: Walk, considered: int) -> list[Refusal]:
    if not result.files and not result.refused:
        return [Refusal(FOLDER, "it holds no files to send")]
    if considered > MAX_TOTAL_BYTES:
        return [Refusal(FOLDER, f"it holds {considered // MEGABYTE} MB in all; "
                                f"the limit is {MAX_TOTAL_BYTES // MEGABYTE} MB")]
    return []


def classify(path: Path, size: int) -> tuple[str | None, str | None]:
    """(kind, None) for an accepted file, or (None, reason) for a refused one."""
    if size > MAX_FILE_BYTES:
        return None, f"it is over {MAX_FILE_BYTES // MEGABYTE} MB ({size // MEGABYTE} MB)"
    suffix = path.suffix.lower()
    found = what_the_bytes_say(path)
    refusal = refused_by_name_or_bytes(suffix, found)
    if refusal:
        return None, refusal
    if suffix in OFFICE_SUFFIXES:
        return office_kind(path, suffix, found)
    if suffix == ".pdf":
        return pdf_kind(path, found)
    if suffix in PICTURE_SUFFIXES:
        return picture_kind(path, suffix, found)
    if suffix in TEXT_SUFFIXES:
        return text_kind(path, found)
    return None, f"not an accepted type ({suffix or 'no extension'})"


def refused_by_name_or_bytes(suffix: str, found: str | None) -> str | None:
    """The refusals that hold whatever else the file is: programs, macros, older Office formats and
    archives. A zip whose name is not an Office file's is an archive."""
    if found == "program" or suffix in PROGRAM_SUFFIXES:
        return PROGRAM
    if suffix in MACRO_SUFFIXES:
        return MACROS
    if suffix in OLDER_OFFICE_SUFFIXES:
        return OLDER_OFFICE
    if suffix in ARCHIVE_SUFFIXES or found == "archive" or (found == "zip" and suffix not in OFFICE_SUFFIXES):
        return ARCHIVE
    return None


def what_the_bytes_say(path: Path) -> str | None:
    """The kind a file's first bytes show, or None when they show no known binary kind."""
    with path.open("rb") as handle:
        head = handle.read(512)
    if head.startswith(b"%PDF-"):
        return "pdf"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if head.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "webp"
    if head.startswith((b"PK\x03\x04", b"PK\x05\x06")):
        return "zip"
    if head.startswith(OLE_MAGIC):
        return "ole"
    if head.startswith((b"MZ", b"\x7fELF", b"#!")) or head[:4] in MACHO_MAGIC:
        return "program"
    if head.startswith(ARCHIVE_MAGIC) or head[257:262] == b"ustar":
        return "archive"
    return None


def office_kind(path: Path, suffix: str, found: str | None) -> tuple[str | None, str | None]:
    expected = OFFICE_SUFFIXES[suffix]
    if found == "ole":
        return None, f"password-protected, or an older Office file renamed: remove the password, or save it again as {suffix}"
    if found != "zip":
        return None, f"its contents are not a {OFFICE_NAMES[expected]} file"
    with zipfile.ZipFile(path) as package:
        names = set(package.namelist())
    if any(name.endswith("vbaProject.bin") for name in names):
        return None, f"it holds macros, as {MACROS}"
    actual = next((kind for part, kind in OFFICE_MAIN_PARTS.items() if part in names), None)
    if actual is None:
        return None, ARCHIVE
    if actual != expected:
        return None, f"it is a {OFFICE_NAMES[actual]} file, not what its name says ({suffix})"
    return actual, None


def pdf_kind(path: Path, found: str | None) -> tuple[str | None, str | None]:
    if found != "pdf":
        return None, "its contents are not a PDF"
    if b"/Encrypt" in path.read_bytes():
        return None, "password-protected: remove the password and send it again"
    return "pdf", None


def picture_kind(path: Path, suffix: str, found: str | None) -> tuple[str | None, str | None]:
    expected = PICTURE_SUFFIXES[suffix]
    if expected == "svg":
        text = utf8_text(path)
        return ("picture", None) if text is not None and "<svg" in text else (None, "its contents are not an SVG picture")
    if found != expected:
        return None, f"its contents are not a {expected.upper()} picture"
    return "picture", None


def text_kind(path: Path, found: str | None) -> tuple[str | None, str | None]:
    if found is not None:
        return None, f"not text: its contents are {found.upper() if found != 'zip' else 'an archive'}"
    if utf8_text(path) is None:
        return None, "not text: it is not UTF-8 text"
    return "text", None


def utf8_text(path: Path) -> str | None:
    """The file as UTF-8 text, or None when it is not text (it fails to decode, or holds a NUL)."""
    try:
        text = path.read_bytes().decode("utf-8")
    except UnicodeDecodeError:
        return None
    return None if "\x00" in text else text
