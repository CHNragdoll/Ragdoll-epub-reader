from __future__ import annotations

import json
import io
import hashlib
import html
import mimetypes
import re
import sqlite3
import shutil
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from uuid import uuid4
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "reader.db"
FRONTEND_DIR = BASE_DIR / "frontend"
BOOKS_DIR = BASE_DIR / ".books"
DEFAULT_LIBRARY_DIR = BOOKS_DIR / "library"
LIBRARY_CONFIG_PATH = BOOKS_DIR / "library_config.json"
DEFAULT_LOCAL_EPUB = BASE_DIR / "books" / "mao.epub"
LIBRARY_BOOKS_DIRNAME = "books"
LIBRARY_UPLOADS_DIRNAME = "uploads"
LIBRARY_SHARED_ASSETS_DIRNAME = "assets_shared"


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    BOOKS_DIR.mkdir(parents=True, exist_ok=True)
    conn = get_conn()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS annotations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id TEXT NOT NULL,
            source_type TEXT NOT NULL DEFAULT 'book',
            source_id TEXT NOT NULL DEFAULT '',
            cfi_range TEXT NOT NULL,
            quote TEXT NOT NULL,
            note TEXT DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            deleted_at TEXT
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS annotation_versions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            annotation_id INTEGER NOT NULL,
            version_no INTEGER NOT NULL,
            operation TEXT NOT NULL,
            changed_fields TEXT,
            snapshot_json TEXT NOT NULL,
            changed_at TEXT NOT NULL,
            FOREIGN KEY(annotation_id) REFERENCES annotations(id)
        )
        """
    )

    cur.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_annotations_book ON annotations(book_id)
        """
    )

    cur.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_versions_annotation ON annotation_versions(annotation_id)
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS annotation_comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            annotation_id INTEGER NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY(annotation_id) REFERENCES annotations(id)
        )
        """
    )

    cur.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_comments_annotation ON annotation_comments(annotation_id)
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS annotation_comment_versions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            comment_id INTEGER NOT NULL,
            version_no INTEGER NOT NULL,
            operation TEXT NOT NULL,
            content TEXT NOT NULL,
            changed_at TEXT NOT NULL,
            FOREIGN KEY(comment_id) REFERENCES annotation_comments(id)
        )
        """
    )

    cur.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_comment_versions_comment ON annotation_comment_versions(comment_id)
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS reading_progress (
            book_id TEXT PRIMARY KEY,
            chapter_index INTEGER NOT NULL DEFAULT 0,
            scroll_ratio REAL NOT NULL DEFAULT 0.0,
            updated_at TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS book_identity (
            content_hash TEXT PRIMARY KEY,
            book_id TEXT NOT NULL,
            last_title TEXT,
            last_source_path TEXT,
            updated_at TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_book_identity_book_id ON book_identity(book_id)
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS user_profile (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            display_name TEXT NOT NULL,
            avatar_emoji TEXT NOT NULL,
            avatar_type TEXT NOT NULL DEFAULT 'emoji',
            avatar_value TEXT NOT NULL DEFAULT '🐱',
            updated_at TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS library_book_storage (
            book_id TEXT PRIMARY KEY,
            source_path TEXT NOT NULL,
            library_book_dir TEXT NOT NULL,
            library_epub_path TEXT NOT NULL,
            content_dir TEXT NOT NULL,
            record_js_path TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS uploaded_assets (
            sha1 TEXT PRIMARY KEY,
            stored_name TEXT NOT NULL,
            storage_path TEXT NOT NULL,
            media_type TEXT NOT NULL,
            size_bytes INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS uploaded_asset_refs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sha1 TEXT NOT NULL,
            book_id TEXT,
            original_name TEXT,
            created_at TEXT NOT NULL,
            FOREIGN KEY(sha1) REFERENCES uploaded_assets(sha1)
        )
        """
    )

    cur.execute("CREATE INDEX IF NOT EXISTS idx_uploaded_asset_refs_sha1 ON uploaded_asset_refs(sha1)")
    cur.execute("CREATE INDEX IF NOT EXISTS idx_uploaded_asset_refs_book ON uploaded_asset_refs(book_id)")

    user_profile_cols = {
        str(r["name"]): True
        for r in cur.execute("PRAGMA table_info(user_profile)").fetchall()
    }
    if "avatar_type" not in user_profile_cols:
        cur.execute("ALTER TABLE user_profile ADD COLUMN avatar_type TEXT NOT NULL DEFAULT 'emoji'")
    if "avatar_value" not in user_profile_cols:
        cur.execute("ALTER TABLE user_profile ADD COLUMN avatar_value TEXT NOT NULL DEFAULT '🐱'")
        cur.execute(
            """
            UPDATE user_profile
            SET avatar_value = COALESCE(NULLIF(TRIM(avatar_emoji), ''), '🐱')
            """
        )

    row = cur.execute("SELECT id FROM user_profile WHERE id = 1").fetchone()
    if not row:
        cur.execute(
            """
            INSERT INTO user_profile (id, display_name, avatar_emoji, avatar_type, avatar_value, updated_at)
            VALUES (1, ?, ?, ?, ?, ?)
            """,
            ("Ragdoll", "🐱", "emoji", "🐱", utc_now_iso()),
        )

    cols = {
        str(r["name"]): True
        for r in cur.execute("PRAGMA table_info(reading_progress)").fetchall()
    }
    if "scroll_ratio" not in cols:
        cur.execute("ALTER TABLE reading_progress ADD COLUMN scroll_ratio REAL NOT NULL DEFAULT 0.0")

    annotation_cols = {
        str(r["name"]): True
        for r in cur.execute("PRAGMA table_info(annotations)").fetchall()
    }
    if "source_type" not in annotation_cols:
        cur.execute("ALTER TABLE annotations ADD COLUMN source_type TEXT NOT NULL DEFAULT 'book'")
    if "source_id" not in annotation_cols:
        cur.execute("ALTER TABLE annotations ADD COLUMN source_id TEXT NOT NULL DEFAULT ''")
    cur.execute(
        """
        UPDATE annotations
        SET source_type = COALESCE(NULLIF(TRIM(source_type), ''), 'book'),
            source_id = CASE
                WHEN COALESCE(NULLIF(TRIM(source_id), ''), '') <> '' THEN TRIM(source_id)
                ELSE book_id
            END
        """
    )
    cur.execute(
        "CREATE INDEX IF NOT EXISTS idx_annotations_source ON annotations(source_type, source_id)"
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS notebooks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id TEXT NOT NULL,
            name TEXT NOT NULL,
            markdown TEXT NOT NULL DEFAULT '',
            content_json TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            deleted_at TEXT
        )
        """
    )
    cur.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_notebooks_book ON notebooks(book_id)
        """
    )
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS notebook_versions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            notebook_id INTEGER NOT NULL,
            version_no INTEGER NOT NULL,
            operation TEXT NOT NULL,
            changed_fields TEXT,
            snapshot_json TEXT NOT NULL,
            changed_at TEXT NOT NULL,
            FOREIGN KEY(notebook_id) REFERENCES notebooks(id)
        )
        """
    )
    cur.execute(
        """
        CREATE INDEX IF NOT EXISTS idx_notebook_versions_notebook ON notebook_versions(notebook_id)
        """
    )
    notebook_cols = {
        str(r["name"]): True
        for r in cur.execute("PRAGMA table_info(notebooks)").fetchall()
    }
    if "content_json" not in notebook_cols:
        cur.execute("ALTER TABLE notebooks ADD COLUMN content_json TEXT")

    conn.commit()
    conn.close()


class AnnotationCreate(BaseModel):
    book_id: str = Field(min_length=1)
    source_type: str | None = None
    source_id: str | None = None
    cfi_range: str = Field(min_length=1)
    quote: str = Field(min_length=1)
    note: str = ""


class AnnotationUpdate(BaseModel):
    cfi_range: str | None = None
    quote: str | None = None
    note: str | None = None


class AnnotationOut(BaseModel):
    id: int
    book_id: str
    source_type: str
    source_id: str
    cfi_range: str
    quote: str
    note: str
    created_at: str
    updated_at: str


class AnnotationVersionOut(BaseModel):
    id: int
    annotation_id: int
    version_no: int
    operation: str
    changed_fields: list[str]
    snapshot: dict[str, Any]
    changed_at: str


class OpenBookOut(BaseModel):
    content_id: str
    content_url: str
    book_id: str
    display_name: str


class LibraryConfigOut(BaseModel):
    library_dir: str


class LibraryConfigIn(BaseModel):
    library_dir: str = Field(min_length=1)


class LibraryBookOut(BaseModel):
    book_id: str
    display_name: str
    title: str | None = None
    author: str | None = None
    cover_path: str | None = None
    cover_url: str | None = None
    source_path: str
    normalized_epub_path: str
    added_at: str
    updated_at: str
    last_opened_at: str | None = None


class LibraryBookUpdateIn(BaseModel):
    title: str | None = Field(default=None, min_length=1)
    author: str | None = None


class ImportBookIn(BaseModel):
    path: str = Field(min_length=1)


class NotebookCreateIn(BaseModel):
    book_id: str = Field(min_length=1)
    name: str = Field(min_length=1, max_length=80)
    markdown: str = ""
    content_json: dict[str, Any] | None = None


class NotebookUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    markdown: str | None = None
    content_json: dict[str, Any] | None = None


class NotebookOut(BaseModel):
    id: int
    book_id: str
    name: str
    markdown: str
    content_json: dict[str, Any] | None = None
    created_at: str
    updated_at: str


class OpenBookIn(BaseModel):
    book_id: str = Field(min_length=1)


class ReadingProgressOut(BaseModel):
    book_id: str
    chapter_index: int
    scroll_ratio: float = 0.0
    updated_at: str


class ReadingProgressIn(BaseModel):
    chapter_index: int = Field(ge=0)
    scroll_ratio: float = Field(default=0.0, ge=0.0, le=1.0)


class UserProfileOut(BaseModel):
    display_name: str
    avatar_type: str
    avatar_value: str
    updated_at: str


class UserProfileIn(BaseModel):
    display_name: str = Field(min_length=1, max_length=40)
    avatar_type: str = Field(min_length=1, max_length=20)
    avatar_value: str = Field(min_length=1, max_length=200000)


class UploadAssetOut(BaseModel):
    name: str
    url: str
    media_type: str


class BookRecordOut(BaseModel):
    book_id: str
    display_name: str
    title: str
    author: str | None = None
    source_path: str
    library_book_dir: str
    library_epub_path: str
    content_dir: str
    record_js_path: str
    assets: list[dict[str, Any]] = Field(default_factory=list)
    updated_at: str


class CommentCreate(BaseModel):
    content: str = Field(min_length=1)


class CommentUpdate(BaseModel):
    content: str = Field(min_length=1)


class CommentOut(BaseModel):
    id: int
    annotation_id: int
    content: str
    created_at: str
    updated_at: str


class CommentVersionOut(BaseModel):
    id: int
    comment_id: int
    version_no: int
    operation: str
    content: str
    changed_at: str


class ChapterOut(BaseModel):
    index: int
    title: str
    path: str
    url: str


class TocNodeOut(BaseModel):
    title: str
    path: str | None = None
    fragment: str | None = None
    chapter_index: int | None = None
    children: list["TocNodeOut"] = Field(default_factory=list)


class BookManifestOut(BaseModel):
    content_id: str
    display_name: str
    chapters: list[ChapterOut]
    toc_tree: list[TocNodeOut] = Field(default_factory=list)


class PageHistoryItemOut(BaseModel):
    changed_at: str
    annotation_id: int
    version_no: int
    operation: str
    changed_fields: list[str]
    quote: str
    note: str
    comment_added: str | None = None
    comment_edited_from: str | None = None
    comment_edited_to: str | None = None
    comment_deleted: str | None = None


TocNodeOut.model_rebuild()


def get_library_root() -> Path:
    if LIBRARY_CONFIG_PATH.exists():
        try:
            raw = json.loads(LIBRARY_CONFIG_PATH.read_text(encoding="utf-8"))
            path_str = str(raw.get("library_dir", "")).strip()
            if path_str:
                return Path(path_str).expanduser().resolve()
        except Exception:
            pass
    return DEFAULT_LIBRARY_DIR.resolve()


def get_library_index_path() -> Path:
    return get_library_root() / "index.json"


def get_library_books_root() -> Path:
    return get_library_root() / LIBRARY_BOOKS_DIRNAME


def get_library_shared_assets_root() -> Path:
    return get_library_root() / LIBRARY_SHARED_ASSETS_DIRNAME


def book_folder_paths(book_id: str) -> tuple[Path, Path, Path, Path]:
    book_dir = get_library_books_root() / book_id
    epub_path = book_dir / "book.epub"
    content_dir = book_dir / "content"
    record_js_path = book_dir / "record.js"
    return book_dir, epub_path, content_dir, record_js_path


def upsert_library_book_storage(
    book_id: str,
    source_path: str,
    book_dir: Path,
    epub_path: Path,
    content_dir: Path,
    record_js_path: Path,
) -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO library_book_storage (
            book_id, source_path, library_book_dir, library_epub_path, content_dir, record_js_path, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(book_id) DO UPDATE SET
            source_path = excluded.source_path,
            library_book_dir = excluded.library_book_dir,
            library_epub_path = excluded.library_epub_path,
            content_dir = excluded.content_dir,
            record_js_path = excluded.record_js_path,
            updated_at = excluded.updated_at
        """,
        (
            book_id,
            source_path,
            str(book_dir),
            str(epub_path),
            str(content_dir),
            str(record_js_path),
            utc_now_iso(),
        ),
    )
    conn.commit()
    conn.close()


def delete_library_book_storage(book_id: str) -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("DELETE FROM library_book_storage WHERE book_id = ?", (book_id,))
    conn.commit()
    conn.close()


def list_asset_refs_for_book(book_id: str) -> list[dict[str, Any]]:
    conn = get_conn()
    cur = conn.cursor()
    rows = cur.execute(
        """
        SELECT r.sha1, r.original_name, r.created_at, a.stored_name, a.storage_path, a.media_type
        FROM uploaded_asset_refs r
        JOIN uploaded_assets a ON a.sha1 = r.sha1
        WHERE r.book_id = ?
        ORDER BY r.id ASC
        """,
        (book_id,),
    ).fetchall()
    conn.close()
    return [dict(x) for x in rows]


def write_book_record_js(
    book_id: str,
    source_path: str,
    display_name: str,
    title: str | None,
    author: str | None,
    book_dir: Path,
    epub_path: Path,
    content_dir: Path,
    record_js_path: Path,
) -> None:
    assets = list_asset_refs_for_book(book_id)
    payload = {
        "book_id": book_id,
        "display_name": display_name,
        "title": title or display_name,
        "author": author or "",
        "source_path": source_path,
        "library_book_dir": str(book_dir),
        "library_epub_path": str(epub_path),
        "content_dir": str(content_dir),
        "assets": assets,
        "updated_at": utc_now_iso(),
    }
    record_js_path.parent.mkdir(parents=True, exist_ok=True)
    record_js_path.write_text(
        "window.__EPUB_BOOK_RECORD__ = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )


def save_library_root(path: Path) -> None:
    BOOKS_DIR.mkdir(parents=True, exist_ok=True)
    LIBRARY_CONFIG_PATH.write_text(
        json.dumps({"library_dir": str(path.resolve())}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def preload_library_manifests() -> None:
    root = get_library_root()
    root.mkdir(parents=True, exist_ok=True)
    get_library_books_root().mkdir(parents=True, exist_ok=True)
    get_library_shared_assets_root().mkdir(parents=True, exist_ok=True)
    for row in load_library_index():
        book_id = str(row.get("book_id", "")).strip()
        if not book_id:
            continue
        epub_path, extract_dir = book_storage_paths(book_id)
        if not epub_path.exists() or not extract_dir.exists():
            continue
        try:
            BOOK_MANIFESTS[book_id] = build_book_manifest(
                book_id,
                str(row.get("display_name") or epub_path.name),
                extract_dir,
            )
        except Exception:
            continue


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    preload_library_manifests()
    yield


app = FastAPI(title="EPUB Reader API", version="0.1.0", lifespan=lifespan)
BOOK_MANIFESTS: dict[str, BookManifestOut] = {}

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def disable_frontend_cache(request: Request, call_next):
    response = await call_next(request)
    path = request.url.path or ""
    if path == "/" or path.startswith("/assets/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response


def load_library_index() -> list[dict[str, Any]]:
    idx_path = get_library_index_path()
    if not idx_path.exists():
        return []
    try:
        data = json.loads(idx_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return []
    if not isinstance(data, list):
        return []
    return [x for x in data if isinstance(x, dict)]


def save_library_index(rows: list[dict[str, Any]]) -> None:
    root = get_library_root()
    root.mkdir(parents=True, exist_ok=True)
    get_library_index_path().write_text(
        json.dumps(rows, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def canonical_title_key(title: str) -> str:
    return str(title or "").strip().casefold()


def ensure_unique_title(base_title: str, rows: list[dict[str, Any]], skip_book_id: str | None = None) -> str:
    base = str(base_title or "").strip() or "未命名书籍"
    existing = {
        canonical_title_key(str(r.get("title") or r.get("display_name") or ""))
        for r in rows
        if str(r.get("book_id", "")) != str(skip_book_id or "")
    }
    if canonical_title_key(base) not in existing:
        return base
    i = 1
    while True:
        candidate = f"{base}-{i}"
        if canonical_title_key(candidate) not in existing:
            return candidate
        i += 1


def find_book_id_by_hash(content_hash: str) -> str | None:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute(
        "SELECT book_id FROM book_identity WHERE content_hash = ?",
        (content_hash,),
    ).fetchone()
    conn.close()
    if not row:
        return None
    return str(row["book_id"] or "").strip() or None


def find_deleted_book_id_by_source(source_path: str, active_book_ids: set[str]) -> str | None:
    source = str(source_path or "").strip()
    if not source:
        return None
    conn = get_conn()
    cur = conn.cursor()
    rows = cur.execute(
        """
        SELECT book_id
        FROM book_identity
        WHERE last_source_path = ?
        ORDER BY updated_at DESC
        """,
        (source,),
    ).fetchall()
    conn.close()
    for row in rows:
        bid = str(row["book_id"] or "").strip()
        if bid and bid not in active_book_ids:
            return bid
    return None


def find_deleted_book_id_by_title(title: str, active_book_ids: set[str]) -> str | None:
    title_key = canonical_title_key(title)
    if not title_key:
        return None
    conn = get_conn()
    cur = conn.cursor()
    rows = cur.execute(
        """
        SELECT book_id
        FROM book_identity
        WHERE lower(trim(coalesce(last_title, ''))) = ?
        ORDER BY updated_at DESC
        """,
        (title_key,),
    ).fetchall()
    conn.close()
    for row in rows:
        bid = str(row["book_id"] or "").strip()
        if bid and bid not in active_book_ids:
            return bid
    return None


def upsert_book_identity(content_hash: str, book_id: str, title: str, source_path: str) -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO book_identity (content_hash, book_id, last_title, last_source_path, updated_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(content_hash)
        DO UPDATE SET
            book_id = excluded.book_id,
            last_title = excluded.last_title,
            last_source_path = excluded.last_source_path,
            updated_at = excluded.updated_at
        """,
        (content_hash, book_id, title, source_path, utc_now_iso()),
    )
    conn.commit()
    conn.close()


def book_storage_paths(book_id: str) -> tuple[Path, Path]:
    # v2 layout: <library>/books/<book_id>/{book.epub,content}
    _, new_epub, new_content, _ = book_folder_paths(book_id)
    if new_epub.exists() and new_content.exists():
        return new_epub, new_content

    # v1 layout (legacy): <library>/<book_id>.epub + <library>/<book_id>/
    library_dir = get_library_root()
    old_epub = library_dir / f"{book_id}.epub"
    old_extract = library_dir / book_id
    if old_epub.exists() and old_extract.exists():
        return old_epub, old_extract

    # v0 layout fallback.
    return BOOKS_DIR / f"{book_id}.epub", BOOKS_DIR / book_id


def ensure_manifest_loaded(book_id: str) -> BookManifestOut:
    cached = BOOK_MANIFESTS.get(book_id)
    if cached:
        return cached
    epub_path, extract_dir = book_storage_paths(book_id)
    if not epub_path.exists() or not extract_dir.exists():
        raise HTTPException(status_code=404, detail="Book not found")
    title = epub_path.name
    for row in load_library_index():
        if row.get("book_id") == book_id:
            title = str(row.get("display_name") or title)
            break
    manifest = build_book_manifest(book_id, title, extract_dir)
    BOOK_MANIFESTS[book_id] = manifest
    return manifest


def register_book_in_library(path: Path) -> tuple[dict[str, Any], bool]:
    epub_bytes = read_or_package_local_epub(path)
    path_str = str(path.resolve())
    return register_book_blob(epub_bytes, path.name, path_str)


def register_book_blob(epub_bytes: bytes, display_name: str, source_key: str) -> tuple[dict[str, Any], bool]:
    normalized = normalize_zip_to_epub(epub_bytes) if is_epub_archive(epub_bytes) else None
    epub_bytes = normalized or epub_bytes
    if not is_epub_archive(epub_bytes):
        extracted = extract_epub_from_zip(epub_bytes)
        if extracted:
            inner, inner_name = extracted
            epub_bytes = inner
            if inner_name:
                display_name = inner_name
    if not is_epub_archive(epub_bytes):
        raise HTTPException(status_code=400, detail="Uploaded content is not a valid EPUB")

    content_hash = hashlib.sha1(epub_bytes).hexdigest()
    now = utc_now_iso()

    rows = load_library_index()
    active_book_ids = {
        str(x.get("book_id", "")).strip()
        for x in rows
        if str(x.get("book_id", "")).strip()
    }
    existing_by_source = next((x for x in rows if str(x.get("source_path", "")) == source_key), None)
    existing_by_hash_id = find_book_id_by_hash(content_hash)
    existing_by_hash = (
        next((x for x in rows if str(x.get("book_id", "")) == str(existing_by_hash_id)), None)
        if existing_by_hash_id
        else None
    )
    title_hint = fallback_title_from_name(display_name)
    deleted_by_source_id = find_deleted_book_id_by_source(source_key, active_book_ids)
    deleted_by_title_id = find_deleted_book_id_by_title(title_hint, active_book_ids)
    existing = existing_by_source or existing_by_hash

    if existing:
        book_id = str(existing["book_id"])
        added_at = str(existing.get("added_at") or now)
        created = False
    elif existing_by_hash_id:
        # Book was deleted before. Reuse old book_id so history/annotations can recover.
        book_id = str(existing_by_hash_id)
        added_at = now
        created = True
    elif deleted_by_source_id:
        # Hash may change after repackaging; source key still lets us reconnect to deleted history.
        book_id = str(deleted_by_source_id)
        added_at = now
        created = True
    elif deleted_by_title_id:
        # Last fallback: reuse recently deleted book id with the same title.
        book_id = str(deleted_by_title_id)
        added_at = now
        created = True
    else:
        book_id = uuid4().hex
        added_at = now
        created = True

    library_dir = get_library_root()
    library_dir.mkdir(parents=True, exist_ok=True)
    book_dir, epub_path, extract_dir, record_js_path = book_folder_paths(book_id)
    book_dir.mkdir(parents=True, exist_ok=True)
    (book_dir / "assets").mkdir(parents=True, exist_ok=True)
    epub_path.write_bytes(epub_bytes)
    if extract_dir.exists():
        for p in sorted(extract_dir.rglob("*"), reverse=True):
            if p.is_file() or p.is_symlink():
                p.unlink()
            elif p.is_dir():
                p.rmdir()
        if extract_dir.exists():
            extract_dir.rmdir()
    extract_dir.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(epub_bytes), "r") as zf:
        zf.extractall(extract_dir)

    meta = extract_book_meta(extract_dir, display_name)
    base_title = str(meta.get("title") or fallback_title_from_name(display_name))
    if existing and existing.get("title"):
        base_title = str(existing.get("title") or base_title)
    final_title = ensure_unique_title(base_title, rows, skip_book_id=book_id)
    manifest = build_book_manifest(book_id, final_title, extract_dir)
    BOOK_MANIFESTS[book_id] = manifest

    row = {
        "book_id": book_id,
        "display_name": final_title,
        "title": final_title,
        "author": meta.get("author"),
        "cover_path": meta.get("cover_path"),
        "source_path": source_key,
        "content_hash": content_hash,
        "library_book_dir": str(book_dir),
        "normalized_epub_path": str(epub_path),
        "added_at": added_at,
        "updated_at": now,
        "last_opened_at": None if created else (existing.get("last_opened_at") if existing else None),
    }

    next_rows = [x for x in rows if str(x.get("book_id", "")) != book_id]
    next_rows.append(row)
    next_rows.sort(key=lambda x: str(x.get("updated_at", "")), reverse=True)
    save_library_index(next_rows)
    upsert_book_identity(content_hash, book_id, final_title, source_key)
    upsert_library_book_storage(book_id, source_key, book_dir, epub_path, extract_dir, record_js_path)
    write_book_record_js(
        book_id=book_id,
        source_path=source_key,
        display_name=final_title,
        title=final_title,
        author=meta.get("author"),
        book_dir=book_dir,
        epub_path=epub_path,
        content_dir=extract_dir,
        record_js_path=record_js_path,
    )
    return row, created


def touch_book_opened(book_id: str) -> None:
    rows = load_library_index()
    now = utc_now_iso()
    changed = False
    for row in rows:
        if str(row.get("book_id", "")) == book_id:
            row["last_opened_at"] = now
            changed = True
            break
    if changed:
        save_library_index(rows)


def row_to_annotation(row: sqlite3.Row) -> AnnotationOut:
    source_type = str(row["source_type"] or "").strip() or "book"
    source_id = str(row["source_id"] or "").strip() or str(row["book_id"] or "")
    return AnnotationOut(
        id=row["id"],
        book_id=row["book_id"],
        source_type=source_type,
        source_id=source_id,
        cfi_range=row["cfi_range"],
        quote=row["quote"],
        note=row["note"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def annotation_source_or_default(
    book_id: str,
    source_type: str | None = None,
    source_id: str | None = None,
) -> tuple[str, str]:
    st = str(source_type or "").strip().lower() or "book"
    sid = str(source_id or "").strip()
    if not sid:
        sid = book_id
    return st, sid


def annotation_snapshot_from_row(row: sqlite3.Row | dict[str, Any]) -> dict[str, Any]:
    def pick(key: str, default: Any = None) -> Any:
        if isinstance(row, dict):
            return row.get(key, default)
        keys = row.keys() if hasattr(row, "keys") else []
        if key in keys:
            return row[key]
        return default

    book_id = str(row["book_id"])
    source_type = str(pick("source_type") or "").strip() or "book"
    source_id = str(pick("source_id") or "").strip() or book_id
    return {
        "book_id": book_id,
        "source_type": source_type,
        "source_id": source_id,
        "cfi_range": row["cfi_range"],
        "quote": row["quote"],
        "note": row["note"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def markdown_inline_to_html(text: str) -> str:
    out = html.escape(text)
    out = re.sub(r"`([^`]+)`", r"<code>\1</code>", out)
    out = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", out)
    out = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", out)
    out = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r'<a href="\2" target="_blank" rel="noreferrer noopener">\1</a>', out)
    return out


def markdown_to_html_doc(markdown: str, title: str) -> str:
    lines = str(markdown or "").splitlines()
    html_lines: list[str] = []
    in_code = False
    code_lang = ""
    for raw in lines:
        line = raw.rstrip("\n")
        if line.strip().startswith("```"):
            if not in_code:
                in_code = True
                code_lang = line.strip()[3:].strip()
                class_attr = f' class="lang-{html.escape(code_lang)}"' if code_lang else ""
                html_lines.append(f"<pre><code{class_attr}>")
            else:
                in_code = False
                code_lang = ""
                html_lines.append("</code></pre>")
            continue
        if in_code:
            html_lines.append(html.escape(line))
            continue
        stripped = line.strip()
        if not stripped:
            html_lines.append("<p></p>")
            continue
        heading = re.match(r"^(#{1,6})\s+(.+)$", stripped)
        if heading:
            level = min(6, len(heading.group(1)))
            content = markdown_inline_to_html(heading.group(2).strip())
            html_lines.append(f"<h{level}>{content}</h{level}>")
            continue
        item = re.match(r"^[-*]\s+(.+)$", stripped)
        if item:
            content = markdown_inline_to_html(item.group(1).strip())
            html_lines.append(f"<li>{content}</li>")
            continue
        html_lines.append(f"<p>{markdown_inline_to_html(stripped)}</p>")
    if in_code:
        html_lines.append("</code></pre>")
    body_html = "\n".join(html_lines)
    body_html = re.sub(r"(?:<li>.*?</li>\s*)+", lambda m: f"<ul>{m.group(0)}</ul>", body_html, flags=re.S)
    safe_title = html.escape(title or "Notebook")
    return f"""<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{safe_title}</title>
    <style>
      html, body {{ margin: 0; padding: 14px; color: #2f2f2b; background: #fff; font-family: "PingFang SC", "Noto Sans CJK SC", sans-serif; }}
      pre {{ background: #f6f6f4; border: 1px solid #e6e6e2; border-radius: 8px; padding: 10px; overflow: auto; }}
      code {{ font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }}
      h1, h2, h3, h4, h5, h6 {{ line-height: 1.3; }}
      p {{ line-height: 1.8; margin: 0 0 0.9em; }}
      ul {{ margin: 0 0 0.9em 1.4em; padding: 0; }}
      a {{ color: #245bb2; }}
    </style>
  </head>
  <body>
{body_html}
  </body>
</html>"""


def row_to_notebook(row: sqlite3.Row) -> NotebookOut:
    parsed_json: dict[str, Any] | None = None
    raw_json = row["content_json"] if "content_json" in row.keys() else None
    if raw_json:
        try:
            loaded = json.loads(str(raw_json))
            if isinstance(loaded, dict):
                parsed_json = loaded
        except Exception:
            parsed_json = None
    return NotebookOut(
        id=int(row["id"]),
        book_id=str(row["book_id"]),
        name=str(row["name"]),
        markdown=str(row["markdown"] or ""),
        content_json=parsed_json,
        created_at=str(row["created_at"]),
        updated_at=str(row["updated_at"]),
    )


def row_to_comment(row: sqlite3.Row) -> CommentOut:
    return CommentOut(
        id=row["id"],
        annotation_id=row["annotation_id"],
        content=row["content"],
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


def write_version(
    cur: sqlite3.Cursor,
    annotation_id: int,
    operation: str,
    changed_fields: list[str],
    snapshot: dict[str, Any],
) -> None:
    next_version_row = cur.execute(
        "SELECT COALESCE(MAX(version_no), 0) + 1 AS next_no FROM annotation_versions WHERE annotation_id = ?",
        (annotation_id,),
    ).fetchone()
    next_version_no = int(next_version_row["next_no"])

    cur.execute(
        """
        INSERT INTO annotation_versions (
            annotation_id, version_no, operation, changed_fields, snapshot_json, changed_at
        ) VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            annotation_id,
            next_version_no,
            operation,
            json.dumps(changed_fields, ensure_ascii=True),
            json.dumps(snapshot, ensure_ascii=True),
            utc_now_iso(),
        ),
    )


def write_comment_version(
    cur: sqlite3.Cursor,
    comment_id: int,
    operation: str,
    content: str,
) -> None:
    next_version_row = cur.execute(
        """
        SELECT COALESCE(MAX(version_no), 0) + 1 AS next_no
        FROM annotation_comment_versions
        WHERE comment_id = ?
        """,
        (comment_id,),
    ).fetchone()
    next_version_no = int(next_version_row["next_no"])
    cur.execute(
        """
        INSERT INTO annotation_comment_versions (
            comment_id, version_no, operation, content, changed_at
        ) VALUES (?, ?, ?, ?, ?)
        """,
        (comment_id, next_version_no, operation, content, utc_now_iso()),
    )


def write_notebook_version(
    cur: sqlite3.Cursor,
    notebook_id: int,
    operation: str,
    changed_fields: list[str],
    snapshot: dict[str, Any],
) -> None:
    next_version_row = cur.execute(
        """
        SELECT COALESCE(MAX(version_no), 0) + 1 AS next_no
        FROM notebook_versions
        WHERE notebook_id = ?
        """,
        (notebook_id,),
    ).fetchone()
    next_version_no = int(next_version_row["next_no"])
    cur.execute(
        """
        INSERT INTO notebook_versions (
            notebook_id, version_no, operation, changed_fields, snapshot_json, changed_at
        ) VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            notebook_id,
            next_version_no,
            operation,
            json.dumps(changed_fields, ensure_ascii=True),
            json.dumps(snapshot, ensure_ascii=True),
            utc_now_iso(),
        ),
    )


def is_epub_archive(data: bytes) -> bool:
    try:
        with zipfile.ZipFile(io.BytesIO(data), "r") as zf:
            names = [n for n in zf.namelist() if not n.endswith("/")]
            if "META-INF/container.xml" in names:
                return True
            return any(n.endswith("/META-INF/container.xml") for n in names)
    except zipfile.BadZipFile:
        return False


def extract_epub_from_zip(data: bytes) -> tuple[bytes, str] | None:
    try:
        with zipfile.ZipFile(io.BytesIO(data), "r") as zf:
            names = [n for n in zf.namelist() if not n.endswith("/")]
            for name in names:
                if name.lower().endswith(".epub"):
                    return zf.read(name), Path(name).name
    except zipfile.BadZipFile:
        return None
    return None


def normalize_zip_to_epub(data: bytes) -> bytes | None:
    """
    Accepts zip variants that are epub-like (including top-level wrapper folders),
    and normalizes them into a single valid epub archive payload.
    """
    try:
        with zipfile.ZipFile(io.BytesIO(data), "r") as zf:
            file_names = [n for n in zf.namelist() if not n.endswith("/")]

            # Already looks like epub structure at root.
            if "META-INF/container.xml" in file_names:
                return data

            # Try wrapper folder: <root>/META-INF/container.xml
            wrapped = [n for n in file_names if n.endswith("/META-INF/container.xml")]
            if not wrapped:
                return None

            root_prefix = wrapped[0][: -len("/META-INF/container.xml")]
            if not root_prefix:
                return None

            prefix = f"{root_prefix}/"
            members = [n for n in file_names if n.startswith(prefix)]
            if not members:
                return None

            remapped: dict[str, bytes] = {}
            for name in members:
                remapped[name[len(prefix):]] = zf.read(name)

            if "META-INF/container.xml" not in remapped:
                return None

            out = io.BytesIO()
            with zipfile.ZipFile(out, "w") as out_zip:
                # EPUB best practice: mimetype first and uncompressed.
                if "mimetype" in remapped:
                    out_zip.writestr(
                        "mimetype",
                        remapped.pop("mimetype"),
                        compress_type=zipfile.ZIP_STORED,
                    )
                for rel_name, blob in remapped.items():
                    out_zip.writestr(rel_name, blob, compress_type=zipfile.ZIP_DEFLATED)
            return out.getvalue()
    except zipfile.BadZipFile:
        return None


def package_epub_directory(dir_path: Path) -> bytes:
    if not dir_path.exists() or not dir_path.is_dir():
        raise HTTPException(status_code=404, detail="Local EPUB directory not found")

    mimetype_file = dir_path / "mimetype"
    container_file = dir_path / "META-INF" / "container.xml"
    if not mimetype_file.exists() or not container_file.exists():
        raise HTTPException(status_code=400, detail="Invalid EPUB directory structure")

    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as zf:
        # EPUB requires mimetype first and uncompressed for best compatibility.
        zf.writestr("mimetype", mimetype_file.read_bytes(), compress_type=zipfile.ZIP_STORED)
        for p in dir_path.rglob("*"):
            if not p.is_file():
                continue
            rel = p.relative_to(dir_path).as_posix()
            if rel == "mimetype":
                continue
            zf.writestr(rel, p.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    return out.getvalue()


def read_or_package_local_epub(path: Path) -> bytes:
    if not path.exists():
        raise HTTPException(status_code=404, detail="Local EPUB path not found")
    if path.is_dir():
        return package_epub_directory(path)

    data = path.read_bytes()
    if is_epub_archive(data):
        normalized = normalize_zip_to_epub(data)
        return normalized or data

    extracted = extract_epub_from_zip(data)
    if extracted:
        inner, _ = extracted
        return inner
    return data


def normalize_rel_path(path: str) -> str:
    cleaned = path.replace("\\", "/")
    parts: list[str] = []
    for seg in cleaned.split("/"):
        if seg in ("", "."):
            continue
        if seg == "..":
            if parts:
                parts.pop()
            continue
        parts.append(seg)
    return "/".join(parts)


def fallback_title_from_name(name: str) -> str:
    v = Path(name).name.strip()
    lower = v.lower()
    changed = True
    while changed:
        changed = False
        if lower.endswith(".epub"):
            v = v[: -len(".epub")]
            lower = v.lower()
            changed = True
        if lower.endswith(".zip"):
            v = v[: -len(".zip")]
            lower = v.lower()
            changed = True
    v = v.strip().strip(".").strip()
    return v or "未命名书籍"


def parse_opf_context(extract_dir: Path) -> tuple[ET.Element, Path, dict[str, dict[str, str]]]:
    container_xml = extract_dir / "META-INF" / "container.xml"
    if not container_xml.exists():
        raise HTTPException(status_code=400, detail="Invalid EPUB: missing container.xml")
    container_root = ET.fromstring(container_xml.read_bytes())
    rootfile_node = container_root.find(".//{*}rootfile")
    if rootfile_node is None:
        raise HTTPException(status_code=400, detail="Invalid EPUB: missing rootfile")
    opf_rel = normalize_rel_path(rootfile_node.attrib.get("full-path", ""))
    if not opf_rel:
        raise HTTPException(status_code=400, detail="Invalid EPUB: empty rootfile path")
    opf_path = (extract_dir / opf_rel).resolve()
    if not opf_path.exists():
        raise HTTPException(status_code=400, detail="Invalid EPUB: OPF not found")
    opf_root = ET.fromstring(opf_path.read_bytes())
    opf_dir = Path(opf_rel).parent
    manifest_items: dict[str, dict[str, str]] = {}
    for item in opf_root.findall(".//{*}manifest/{*}item"):
        manifest_items[item.attrib.get("id", "")] = {
            "href": item.attrib.get("href", ""),
            "media_type": item.attrib.get("media-type", ""),
            "properties": item.attrib.get("properties", ""),
        }
    return opf_root, opf_dir, manifest_items


def extract_book_meta(extract_dir: Path, fallback_name: str) -> dict[str, str | None]:
    title = None
    author = None
    cover_rel = None
    try:
        opf_root, opf_dir, manifest_items = parse_opf_context(extract_dir)
        title_node = opf_root.find(".//{*}metadata/{*}title")
        author_node = opf_root.find(".//{*}metadata/{*}creator")
        title = (title_node.text or "").strip() if title_node is not None else None
        author = (author_node.text or "").strip() if author_node is not None else None

        cover_id = None
        for meta in opf_root.findall(".//{*}metadata/{*}meta"):
            if (meta.attrib.get("name") or "").strip().lower() == "cover":
                cover_id = (meta.attrib.get("content") or "").strip()
                if cover_id:
                    break
        if cover_id and cover_id in manifest_items:
            href = manifest_items[cover_id].get("href", "")
            if href:
                cover_rel = normalize_rel_path((opf_dir / href).as_posix())
        if not cover_rel:
            for item in manifest_items.values():
                props = (item.get("properties") or "").split()
                if "cover-image" in props:
                    href = item.get("href", "")
                    if href:
                        cover_rel = normalize_rel_path((opf_dir / href).as_posix())
                        break
        if not cover_rel:
            for item in manifest_items.values():
                href = item.get("href", "")
                media = (item.get("media_type") or "").lower()
                if "image" not in media:
                    continue
                if "cover" in href.lower():
                    cover_rel = normalize_rel_path((opf_dir / href).as_posix())
                    break
    except Exception:
        pass

    final_title = title or fallback_title_from_name(fallback_name)
    return {
        "title": final_title,
        "author": author or None,
        "cover_path": cover_rel or None,
    }


def build_book_manifest(content_id: str, display_name: str, extract_dir: Path) -> BookManifestOut:
    opf_root, opf_dir, manifest_items = parse_opf_context(extract_dir)

    nav_map: dict[str, str] = {}
    nav_tree_raw: list[dict[str, Any]] = []

    def parse_nav_points(nodes: list[ET.Element]) -> list[dict[str, Any]]:
        parsed: list[dict[str, Any]] = []
        for nav_point in nodes:
            src_node = nav_point.find("./{*}content")
            text_node = nav_point.find("./{*}navLabel/{*}text")
            label = (text_node.text or "").strip() if text_node is not None else ""
            src = ""
            fragment = ""
            if src_node is not None:
                src_raw = src_node.attrib.get("src", "")
                path_part, frag_part = (src_raw.split("#", 1) + [""])[:2]
                src = normalize_rel_path((opf_dir / path_part).as_posix())
                fragment = frag_part.strip()
            children = parse_nav_points(nav_point.findall("./{*}navPoint"))
            if label:
                parsed.append(
                    {
                        "title": label,
                        "path": src or None,
                        "fragment": fragment or None,
                        "children": children,
                    }
                )
                if src:
                    nav_map[src] = label
            else:
                parsed.extend(children)
        return parsed

    for item in manifest_items.values():
        href = item.get("href", "")
        media = item.get("media_type", "")
        if media != "application/x-dtbncx+xml":
            continue
        ncx_rel = normalize_rel_path((opf_dir / href).as_posix())
        ncx_path = extract_dir / ncx_rel
        if not ncx_path.exists():
            continue
        try:
            ncx_root = ET.fromstring(ncx_path.read_bytes())
        except ET.ParseError:
            continue
        parsed_tree = parse_nav_points(ncx_root.findall(".//{*}navMap/{*}navPoint"))
        if parsed_tree:
            nav_tree_raw = parsed_tree

    chapters: list[ChapterOut] = []
    idx = 0
    for itemref in opf_root.findall(".//{*}spine/{*}itemref"):
        idref = itemref.attrib.get("idref", "")
        item = manifest_items.get(idref)
        if not item:
            continue
        href = item.get("href", "")
        media_type = item.get("media_type", "")
        if "xhtml" not in media_type and "html" not in media_type:
            continue
        rel = normalize_rel_path((opf_dir / href).as_posix())
        title = nav_map.get(rel) or Path(rel).stem
        chapters.append(
            ChapterOut(
                index=idx,
                title=title,
                path=rel,
                url=f"/api/books/{content_id}/resource/{rel}",
            )
        )
        idx += 1

    if not chapters:
        raise HTTPException(status_code=400, detail="No readable chapters found in EPUB")

    rel_to_idx: dict[str, int] = {chapter.path: chapter.index for chapter in chapters}

    def finalize_toc(nodes: list[dict[str, Any]]) -> list[TocNodeOut]:
        out: list[TocNodeOut] = []
        for node in nodes:
            rel = node.get("path")
            title = (node.get("title") or "").strip()
            if not title:
                continue
            children = finalize_toc(node.get("children") or [])
            out.append(
                TocNodeOut(
                    title=title,
                    path=rel,
                    fragment=(node.get("fragment") or None),
                    chapter_index=rel_to_idx.get(rel) if rel else None,
                    children=children,
                )
            )
        return out

    return BookManifestOut(
        content_id=content_id,
        display_name=display_name,
        chapters=chapters,
        toc_tree=finalize_toc(nav_tree_raw),
    )


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/library/config", response_model=LibraryConfigOut)
def get_library_config() -> LibraryConfigOut:
    return LibraryConfigOut(library_dir=str(get_library_root()))


@app.get("/api/profile", response_model=UserProfileOut)
def get_profile() -> UserProfileOut:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute(
        "SELECT display_name, avatar_type, avatar_value, updated_at FROM user_profile WHERE id = 1"
    ).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=500, detail="User profile missing")
    return UserProfileOut(
        display_name=str(row["display_name"]),
        avatar_type=str(row["avatar_type"] or "emoji"),
        avatar_value=str(row["avatar_value"] or "🐱"),
        updated_at=str(row["updated_at"]),
    )


@app.put("/api/profile", response_model=UserProfileOut)
def save_profile(payload: UserProfileIn) -> UserProfileOut:
    display_name = payload.display_name.strip()
    avatar_type = payload.avatar_type.strip().lower()
    avatar_value = payload.avatar_value.strip()
    if not display_name:
        raise HTTPException(status_code=400, detail="display_name is required")
    if avatar_type not in {"emoji", "url"}:
        raise HTTPException(status_code=400, detail="avatar_type must be emoji or url")
    if not avatar_value:
        raise HTTPException(status_code=400, detail="avatar_value is required")
    if avatar_type == "url":
        ok_prefix = (
            avatar_value.startswith("http://")
            or avatar_value.startswith("https://")
            or avatar_value.startswith("data:image/")
        )
        if not ok_prefix:
            raise HTTPException(status_code=400, detail="avatar url must be http(s) or data:image")
    now = utc_now_iso()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        UPDATE user_profile
        SET display_name = ?, avatar_emoji = ?, avatar_type = ?, avatar_value = ?, updated_at = ?
        WHERE id = 1
        """,
        (display_name, avatar_value, avatar_type, avatar_value, now),
    )
    if cur.rowcount == 0:
        cur.execute(
            """
            INSERT INTO user_profile (id, display_name, avatar_emoji, avatar_type, avatar_value, updated_at)
            VALUES (1, ?, ?, ?, ?, ?)
            """,
            (display_name, avatar_value, avatar_type, avatar_value, now),
        )
    conn.commit()
    conn.close()
    return UserProfileOut(
        display_name=display_name,
        avatar_type=avatar_type,
        avatar_value=avatar_value,
        updated_at=now,
    )


@app.post("/api/library/config", response_model=LibraryConfigOut)
def set_library_config(payload: LibraryConfigIn) -> LibraryConfigOut:
    new_root = Path(payload.library_dir).expanduser().resolve()
    new_root.mkdir(parents=True, exist_ok=True)
    (new_root / LIBRARY_BOOKS_DIRNAME).mkdir(parents=True, exist_ok=True)
    (new_root / LIBRARY_SHARED_ASSETS_DIRNAME).mkdir(parents=True, exist_ok=True)
    save_library_root(new_root)
    BOOK_MANIFESTS.clear()
    preload_library_manifests()
    return LibraryConfigOut(library_dir=str(new_root))


@app.get("/api/library/books", response_model=list[LibraryBookOut])
def list_library_books() -> list[LibraryBookOut]:
    rows = load_library_index()
    changed = False
    output: list[LibraryBookOut] = []
    for row in rows:
        try:
            book_id = str(row.get("book_id", ""))
            cover_path = row.get("cover_path")
            title = row.get("title")
            author = row.get("author")
            content_hash = str(row.get("content_hash", "")).strip()
            if not title:
                _, extract_dir = book_storage_paths(book_id)
                if extract_dir.exists():
                    meta = extract_book_meta(extract_dir, str(row.get("display_name", "")))
                    row["title"] = meta.get("title")
                    row["display_name"] = meta.get("title") or row.get("display_name") or "未命名书籍"
                    row["author"] = meta.get("author")
                    row["cover_path"] = meta.get("cover_path")
                    title = row.get("title")
                    author = row.get("author")
                    cover_path = row.get("cover_path")
                    changed = True
            if not content_hash:
                epub_path, _ = book_storage_paths(book_id)
                if epub_path.exists():
                    try:
                        content_hash = hashlib.sha1(epub_path.read_bytes()).hexdigest()
                        row["content_hash"] = content_hash
                        changed = True
                    except Exception:
                        content_hash = ""
            if content_hash:
                upsert_book_identity(
                    content_hash,
                    book_id,
                    str(row.get("title") or row.get("display_name") or "未命名书籍"),
                    str(row.get("source_path") or ""),
                )
            output.append(
                LibraryBookOut(
                    book_id=book_id,
                    display_name=str(row.get("display_name", "") or title or "未命名书籍"),
                    title=str(title) if title else None,
                    author=str(author) if author else None,
                    cover_path=str(cover_path) if cover_path else None,
                    cover_url=(f"/api/books/{book_id}/resource/{cover_path}" if cover_path else None),
                    source_path=str(row.get("source_path", "")),
                    normalized_epub_path=str(row.get("normalized_epub_path", "")),
                    added_at=str(row.get("added_at", "")),
                    updated_at=str(row.get("updated_at", "")),
                    last_opened_at=row.get("last_opened_at"),
                )
            )
        except Exception:
            continue
    if changed:
        save_library_index(rows)
    return output


@app.patch("/api/library/books/{book_id}", response_model=LibraryBookOut)
def update_library_book(book_id: str, payload: LibraryBookUpdateIn) -> LibraryBookOut:
    rows = load_library_index()
    target = next((r for r in rows if str(r.get("book_id", "")) == book_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Book not found")

    if payload.title is not None:
        title = payload.title.strip()
        if title:
            safe_title = ensure_unique_title(title, rows, skip_book_id=book_id)
            target["title"] = safe_title
            target["display_name"] = safe_title
    if payload.author is not None:
        author = payload.author.strip()
        target["author"] = author or None
    target["updated_at"] = utc_now_iso()
    save_library_index(rows)
    if target.get("content_hash"):
        upsert_book_identity(
            str(target.get("content_hash")),
            book_id,
            str(target.get("title") or target.get("display_name") or "未命名书籍"),
            str(target.get("source_path") or ""),
        )
    book_dir, epub_path, content_dir, record_js_path = book_folder_paths(book_id)
    upsert_library_book_storage(
        book_id,
        str(target.get("source_path") or ""),
        book_dir,
        epub_path,
        content_dir,
        record_js_path,
    )
    write_book_record_js(
        book_id=book_id,
        source_path=str(target.get("source_path") or ""),
        display_name=str(target.get("display_name") or target.get("title") or "未命名书籍"),
        title=str(target.get("title") or "") or None,
        author=str(target.get("author") or "") or None,
        book_dir=book_dir,
        epub_path=epub_path,
        content_dir=content_dir,
        record_js_path=record_js_path,
    )
    cached = BOOK_MANIFESTS.get(book_id)
    if cached and target.get("display_name"):
        cached.display_name = str(target.get("display_name"))

    cover_path = target.get("cover_path")
    return LibraryBookOut(
        book_id=book_id,
        display_name=str(target.get("display_name", "") or target.get("title") or "未命名书籍"),
        title=str(target.get("title")) if target.get("title") else None,
        author=str(target.get("author")) if target.get("author") else None,
        cover_path=str(cover_path) if cover_path else None,
        cover_url=(f"/api/books/{book_id}/resource/{cover_path}" if cover_path else None),
        source_path=str(target.get("source_path", "")),
        normalized_epub_path=str(target.get("normalized_epub_path", "")),
        added_at=str(target.get("added_at", "")),
        updated_at=str(target.get("updated_at", "")),
        last_opened_at=target.get("last_opened_at"),
    )


@app.get("/api/library/books/{book_id}/record", response_model=BookRecordOut)
def get_library_book_record(book_id: str) -> BookRecordOut:
    rows = load_library_index()
    row = next((r for r in rows if str(r.get("book_id", "")) == book_id), None)
    if not row:
        raise HTTPException(status_code=404, detail="Book not found")

    book_dir, epub_path, content_dir, record_js_path = book_folder_paths(book_id)
    source_path = str(row.get("source_path") or "")
    display_name = str(row.get("display_name") or row.get("title") or "未命名书籍")
    title = str(row.get("title") or display_name)
    author = str(row.get("author") or "").strip() or None

    write_book_record_js(
        book_id=book_id,
        source_path=source_path,
        display_name=display_name,
        title=title,
        author=author,
        book_dir=book_dir,
        epub_path=epub_path,
        content_dir=content_dir,
        record_js_path=record_js_path,
    )
    assets = list_asset_refs_for_book(book_id)
    return BookRecordOut(
        book_id=book_id,
        display_name=display_name,
        title=title,
        author=author,
        source_path=source_path,
        library_book_dir=str(book_dir),
        library_epub_path=str(epub_path),
        content_dir=str(content_dir),
        record_js_path=str(record_js_path),
        assets=assets,
        updated_at=utc_now_iso(),
    )


@app.delete("/api/library/books/{book_id}")
def delete_library_book(book_id: str) -> dict[str, str]:
    rows = load_library_index()
    before = len(rows)
    target = next((r for r in rows if str(r.get("book_id", "")) == book_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Book not found")
    rows = [r for r in rows if str(r.get("book_id", "")) != book_id]
    if len(rows) == before:
        raise HTTPException(status_code=404, detail="Book not found")
    save_library_index(rows)

    if target.get("content_hash"):
        upsert_book_identity(
            str(target.get("content_hash")),
            book_id,
            str(target.get("title") or target.get("display_name") or "未命名书籍"),
            str(target.get("source_path") or ""),
        )

    # Remove both new and legacy layouts safely.
    new_book_dir, new_epub, new_content, _ = book_folder_paths(book_id)
    if new_book_dir.exists():
        shutil.rmtree(new_book_dir, ignore_errors=True)
    if new_epub.exists():
        try:
            new_epub.unlink()
        except Exception:
            pass
    if new_content.exists():
        shutil.rmtree(new_content, ignore_errors=True)

    epub_path, extract_dir = book_storage_paths(book_id)
    if epub_path.exists():
        try:
            epub_path.unlink()
        except Exception:
            pass
    if extract_dir.exists():
        shutil.rmtree(extract_dir, ignore_errors=True)
    delete_library_book_storage(book_id)
    BOOK_MANIFESTS.pop(book_id, None)

    conn = get_conn()
    cur = conn.cursor()
    cur.execute("DELETE FROM reading_progress WHERE book_id = ?", (book_id,))
    conn.commit()
    conn.close()
    return {"status": "deleted"}


@app.post("/api/library/books/{book_id}/reveal")
def reveal_library_book_in_finder(book_id: str) -> dict[str, str]:
    rows = load_library_index()
    target = next((r for r in rows if str(r.get("book_id", "")) == book_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Book not found")
    path = Path(str(target.get("normalized_epub_path", "")))
    if not path.exists():
        path, _ = book_storage_paths(book_id)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Book file not found")
    try:
        subprocess.run(["open", "-R", str(path)], check=False)
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Reveal failed: {err}") from err
    return {"status": "ok", "path": str(path)}


@app.post("/api/library/import", response_model=OpenBookOut, status_code=201)
def import_library_book(payload: ImportBookIn) -> OpenBookOut:
    target = Path(payload.path).expanduser()
    row, _ = register_book_in_library(target)
    book_id = str(row["book_id"])
    touch_book_opened(book_id)
    return OpenBookOut(
        content_id=book_id,
        content_url=f"/api/books/{book_id}/content",
        book_id=book_id,
        display_name=str(row["display_name"]),
    )


@app.post("/api/library/import-file", response_model=OpenBookOut, status_code=201)
async def import_library_file(file: UploadFile = File(...)) -> OpenBookOut:
    blob = await file.read()
    if not blob:
        raise HTTPException(status_code=400, detail="Empty upload")
    digest = hashlib.sha1(blob).hexdigest()
    source_key = f"upload-file:{digest}"
    row, _ = register_book_blob(blob, file.filename or "uploaded.epub", source_key)
    book_id = str(row["book_id"])
    touch_book_opened(book_id)
    return OpenBookOut(
        content_id=book_id,
        content_url=f"/api/books/{book_id}/content",
        book_id=book_id,
        display_name=str(row["display_name"]),
    )


@app.post("/api/library/import-folder", response_model=OpenBookOut, status_code=201)
async def import_library_folder(
    files: list[UploadFile] = File(...),
    folder_name: str = Form("imported-folder"),
) -> OpenBookOut:
    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded")
    temp_id = f"_upload_{uuid4().hex}"
    temp_dir = BOOKS_DIR / temp_id
    temp_dir.mkdir(parents=True, exist_ok=True)
    try:
        for f in files:
            rel = normalize_rel_path(f.filename or "")
            if not rel:
                continue
            out_path = (temp_dir / rel).resolve()
            if not str(out_path).startswith(str(temp_dir.resolve())):
                continue
            out_path.parent.mkdir(parents=True, exist_ok=True)
            out_path.write_bytes(await f.read())
        package_root = temp_dir
        if not (temp_dir / "mimetype").exists():
            children = [p for p in temp_dir.iterdir() if p.is_dir()]
            if len(children) == 1 and (children[0] / "mimetype").exists():
                package_root = children[0]
        epub_blob = package_epub_directory(package_root)
        digest = hashlib.sha1(epub_blob).hexdigest()
        source_key = f"upload-dir:{digest}"
        row, _ = register_book_blob(epub_blob, f"{folder_name}.epub", source_key)
    finally:
        if temp_dir.exists():
            shutil.rmtree(temp_dir, ignore_errors=True)

    book_id = str(row["book_id"])
    touch_book_opened(book_id)
    return OpenBookOut(
        content_id=book_id,
        content_url=f"/api/books/{book_id}/content",
        book_id=book_id,
        display_name=str(row["display_name"]),
    )


def upsert_uploaded_asset(
    *,
    sha1: str,
    stored_name: str,
    storage_path: Path,
    media_type: str,
    size_bytes: int,
) -> None:
    now = utc_now_iso()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO uploaded_assets (sha1, stored_name, storage_path, media_type, size_bytes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(sha1) DO UPDATE SET
            stored_name = excluded.stored_name,
            storage_path = excluded.storage_path,
            media_type = excluded.media_type,
            size_bytes = excluded.size_bytes,
            updated_at = excluded.updated_at
        """,
        (sha1, stored_name, str(storage_path), media_type, size_bytes, now, now),
    )
    conn.commit()
    conn.close()


def append_uploaded_asset_ref(sha1: str, book_id: str | None, original_name: str) -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO uploaded_asset_refs (sha1, book_id, original_name, created_at)
        VALUES (?, ?, ?, ?)
        """,
        (sha1, book_id, original_name, utc_now_iso()),
    )
    conn.commit()
    conn.close()


def find_uploaded_asset_by_sha1(sha1: str) -> dict[str, Any] | None:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT * FROM uploaded_assets WHERE sha1 = ?", (sha1,)).fetchone()
    conn.close()
    return dict(row) if row else None


def find_uploaded_asset_by_name(stored_name: str) -> dict[str, Any] | None:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT * FROM uploaded_assets WHERE stored_name = ?", (stored_name,)).fetchone()
    conn.close()
    return dict(row) if row else None


@app.post("/api/uploads/asset", response_model=UploadAssetOut, status_code=201)
async def upload_asset(
    file: UploadFile = File(...),
    book_id: str | None = Form(None),
) -> UploadAssetOut:
    raw_name = Path(file.filename or "file.bin").name
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Empty upload asset")
    digest = hashlib.sha1(data).hexdigest()
    existed = find_uploaded_asset_by_sha1(digest)
    if existed:
        stored_name = str(existed["stored_name"])
        media_type = str(existed.get("media_type") or file.content_type or "application/octet-stream")
        append_uploaded_asset_ref(digest, (book_id or None), raw_name)
        if book_id:
            rows = load_library_index()
            row = next((r for r in rows if str(r.get("book_id", "")) == str(book_id)), None)
            if row:
                bdir, bepub, bcontent, brecord = book_folder_paths(str(book_id))
                write_book_record_js(
                    book_id=str(book_id),
                    source_path=str(row.get("source_path") or ""),
                    display_name=str(row.get("display_name") or row.get("title") or "未命名书籍"),
                    title=str(row.get("title") or "") or None,
                    author=str(row.get("author") or "") or None,
                    book_dir=bdir,
                    epub_path=bepub,
                    content_dir=bcontent,
                    record_js_path=brecord,
                )
        return UploadAssetOut(name=stored_name, url=f"/api/assets/{stored_name}", media_type=media_type)

    suffix = Path(raw_name).suffix
    if not suffix:
        mt = (file.content_type or "").lower()
        ext = mimetypes.guess_extension(mt or "") or ""
        suffix = ext if ext.startswith(".") else ""
    name = f"{digest}{suffix}"
    assets_root = get_library_shared_assets_root()
    assets_root.mkdir(parents=True, exist_ok=True)
    out = (assets_root / name).resolve()
    base = assets_root.resolve()
    if not str(out).startswith(str(base)):
        raise HTTPException(status_code=400, detail="Invalid file path")
    if not out.exists():
        out.write_bytes(data)
    media_type = file.content_type or (mimetypes.guess_type(name)[0] or "application/octet-stream")
    upsert_uploaded_asset(
        sha1=digest,
        stored_name=name,
        storage_path=out,
        media_type=media_type,
        size_bytes=len(data),
    )
    append_uploaded_asset_ref(digest, (book_id or None), raw_name)
    if book_id:
        rows = load_library_index()
        row = next((r for r in rows if str(r.get("book_id", "")) == str(book_id)), None)
        if row:
            bdir, bepub, bcontent, brecord = book_folder_paths(str(book_id))
            write_book_record_js(
                book_id=str(book_id),
                source_path=str(row.get("source_path") or ""),
                display_name=str(row.get("display_name") or row.get("title") or "未命名书籍"),
                title=str(row.get("title") or "") or None,
                author=str(row.get("author") or "") or None,
                book_dir=bdir,
                epub_path=bepub,
                content_dir=bcontent,
                record_js_path=brecord,
            )
    return UploadAssetOut(name=name, url=f"/api/assets/{name}", media_type=media_type)


@app.post("/api/books/open", response_model=OpenBookOut)
def open_book(payload: OpenBookIn) -> OpenBookOut:
    manifest = ensure_manifest_loaded(payload.book_id)
    touch_book_opened(payload.book_id)
    return OpenBookOut(
        content_id=payload.book_id,
        content_url=f"/api/books/{payload.book_id}/content",
        book_id=payload.book_id,
        display_name=manifest.display_name,
    )


@app.post("/api/books/open-local", response_model=OpenBookOut)
def open_local_book(path: str | None = None) -> OpenBookOut:
    target = Path(path).expanduser() if path else DEFAULT_LOCAL_EPUB
    row, _ = register_book_in_library(target)
    book_id = str(row["book_id"])
    touch_book_opened(book_id)
    return OpenBookOut(
        content_id=book_id,
        content_url=f"/api/books/{book_id}/content",
        book_id=book_id,
        display_name=str(row["display_name"]),
    )


@app.get("/api/notebooks", response_model=list[NotebookOut])
def list_notebooks(book_id: str = Query(..., min_length=1)) -> list[NotebookOut]:
    conn = get_conn()
    cur = conn.cursor()
    rows = cur.execute(
        """
        SELECT * FROM notebooks
        WHERE book_id = ? AND deleted_at IS NULL
        ORDER BY updated_at DESC, id DESC
        """,
        (book_id,),
    ).fetchall()
    conn.close()
    return [row_to_notebook(r) for r in rows]


@app.post("/api/notebooks", response_model=NotebookOut, status_code=201)
def create_notebook(payload: NotebookCreateIn) -> NotebookOut:
    now = utc_now_iso()
    name = payload.name.strip() or "未命名笔记本"
    content_json_raw = json.dumps(payload.content_json, ensure_ascii=False) if payload.content_json is not None else None
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO notebooks (book_id, name, markdown, content_json, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (payload.book_id, name, payload.markdown or "", content_json_raw, now, now),
    )
    nid = int(cur.lastrowid)
    snapshot = {
        "book_id": payload.book_id,
        "source_type": "notebook",
        "source_id": str(nid),
        "cfi_range": "chapter:0",
        "quote": f"笔记本：{name}",
        "note": payload.markdown or "",
        "notebook_name": name,
        "notebook_markdown": payload.markdown or "",
        "notebook_content_json": payload.content_json if payload.content_json is not None else None,
        "created_at": now,
        "updated_at": now,
    }
    changed_fields = ["notebook_name", "notebook_markdown"]
    if payload.content_json is not None:
        changed_fields.append("notebook_content_json")
    write_notebook_version(cur, nid, "create", changed_fields, snapshot)
    row = cur.execute("SELECT * FROM notebooks WHERE id = ?", (nid,)).fetchone()
    conn.commit()
    conn.close()
    return row_to_notebook(row)


@app.patch("/api/notebooks/{notebook_id}", response_model=NotebookOut)
def update_notebook(notebook_id: int, payload: NotebookUpdateIn) -> NotebookOut:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute(
        "SELECT * FROM notebooks WHERE id = ? AND deleted_at IS NULL",
        (notebook_id,),
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Notebook not found")
    updates: dict[str, Any] = {}
    fields_set = payload.model_fields_set if hasattr(payload, "model_fields_set") else set()
    if payload.name is not None:
        name = payload.name.strip()
        if name:
            updates["name"] = name
    if payload.markdown is not None:
        updates["markdown"] = payload.markdown
    if "content_json" in fields_set:
        updates["content_json"] = (
            json.dumps(payload.content_json, ensure_ascii=False)
            if payload.content_json is not None
            else None
        )
    if not updates:
        conn.close()
        return row_to_notebook(row)
    changed_fields: list[str] = []
    if "name" in updates and str(updates["name"]) != str(row["name"]):
        changed_fields.append("notebook_name")
    if "markdown" in updates and str(updates["markdown"]) != str(row["markdown"] or ""):
        changed_fields.append("notebook_markdown")
    if "content_json" in updates and str(updates["content_json"] or "") != str(row["content_json"] or ""):
        changed_fields.append("notebook_content_json")
    updates["updated_at"] = utc_now_iso()
    set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
    values = list(updates.values()) + [notebook_id]
    cur.execute(f"UPDATE notebooks SET {set_clause} WHERE id = ?", values)
    row2 = cur.execute("SELECT * FROM notebooks WHERE id = ?", (notebook_id,)).fetchone()
    row2_content_json = None
    if row2["content_json"]:
        try:
            parsed = json.loads(str(row2["content_json"]))
            if isinstance(parsed, dict):
                row2_content_json = parsed
        except Exception:
            row2_content_json = None
    snapshot = {
        "book_id": str(row2["book_id"]),
        "source_type": "notebook",
        "source_id": str(notebook_id),
        "cfi_range": "chapter:0",
        "quote": f"笔记本：{str(row2['name'])}",
        "note": str(row2["markdown"] or ""),
        "notebook_name": str(row2["name"]),
        "notebook_markdown": str(row2["markdown"] or ""),
        "notebook_content_json": row2_content_json,
        "created_at": str(row2["created_at"]),
        "updated_at": str(row2["updated_at"]),
    }
    write_notebook_version(cur, notebook_id, "update", changed_fields or ["notebook_markdown"], snapshot)
    conn.commit()
    conn.close()
    return row_to_notebook(row2)


@app.delete("/api/notebooks/{notebook_id}")
def delete_notebook(notebook_id: int) -> dict[str, str]:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute(
        "SELECT * FROM notebooks WHERE id = ? AND deleted_at IS NULL",
        (notebook_id,),
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Notebook not found")
    now = utc_now_iso()
    cur.execute(
        "UPDATE notebooks SET deleted_at = ?, updated_at = ? WHERE id = ?",
        (now, now, notebook_id),
    )
    row_content_json = None
    if row["content_json"]:
        try:
            parsed = json.loads(str(row["content_json"]))
            if isinstance(parsed, dict):
                row_content_json = parsed
        except Exception:
            row_content_json = None
    snapshot = {
        "book_id": str(row["book_id"]),
        "source_type": "notebook",
        "source_id": str(notebook_id),
        "cfi_range": "chapter:0",
        "quote": f"笔记本：{str(row['name'])}",
        "note": str(row["markdown"] or ""),
        "notebook_name": str(row["name"]),
        "notebook_markdown": str(row["markdown"] or ""),
        "notebook_content_json": row_content_json,
        "created_at": str(row["created_at"]),
        "updated_at": now,
        "deleted_at": now,
    }
    write_notebook_version(cur, notebook_id, "delete", ["deleted_at"], snapshot)
    conn.commit()
    conn.close()
    return {"status": "deleted"}


@app.get("/api/notebooks/{notebook_id}/manifest", response_model=BookManifestOut)
def get_notebook_manifest(notebook_id: int) -> BookManifestOut:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute(
        "SELECT * FROM notebooks WHERE id = ? AND deleted_at IS NULL",
        (notebook_id,),
    ).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Notebook not found")
    nid = int(row["id"])
    return BookManifestOut(
        content_id=f"notebook-{nid}",
        display_name=str(row["name"]),
        chapters=[
            ChapterOut(
                index=0,
                title="Markdown",
                path="markdown.md",
                url=f"/api/notebooks/{nid}/content",
            )
        ],
        toc_tree=[],
    )


@app.get("/api/notebooks/{notebook_id}/content", response_class=HTMLResponse)
def get_notebook_content(notebook_id: int) -> str:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute(
        "SELECT * FROM notebooks WHERE id = ? AND deleted_at IS NULL",
        (notebook_id,),
    ).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Notebook not found")
    html_doc = markdown_to_html_doc(str(row["markdown"] or ""), str(row["name"] or "笔记本"))
    return html_doc


@app.get("/api/books/{book_id}/progress", response_model=ReadingProgressOut)
def get_reading_progress(book_id: str) -> ReadingProgressOut:
    ensure_manifest_loaded(book_id)
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute(
        "SELECT * FROM reading_progress WHERE book_id = ?",
        (book_id,),
    ).fetchone()
    conn.close()
    if not row:
        return ReadingProgressOut(book_id=book_id, chapter_index=0, scroll_ratio=0.0, updated_at=utc_now_iso())
    return ReadingProgressOut(
        book_id=book_id,
        chapter_index=int(row["chapter_index"] or 0),
        scroll_ratio=float(row["scroll_ratio"] or 0.0),
        updated_at=row["updated_at"],
    )


@app.put("/api/books/{book_id}/progress", response_model=ReadingProgressOut)
def set_reading_progress(book_id: str, payload: ReadingProgressIn) -> ReadingProgressOut:
    manifest = ensure_manifest_loaded(book_id)
    max_idx = max(0, len(manifest.chapters) - 1)
    chapter_index = max(0, min(payload.chapter_index, max_idx))
    scroll_ratio = max(0.0, min(float(payload.scroll_ratio), 1.0))
    now = utc_now_iso()

    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO reading_progress (book_id, chapter_index, scroll_ratio, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(book_id) DO UPDATE SET
            chapter_index = excluded.chapter_index,
            scroll_ratio = excluded.scroll_ratio,
            updated_at = excluded.updated_at
        """,
        (book_id, chapter_index, scroll_ratio, now),
    )
    conn.commit()
    conn.close()
    return ReadingProgressOut(book_id=book_id, chapter_index=chapter_index, scroll_ratio=scroll_ratio, updated_at=now)


@app.get("/api/books/{content_id}/content")
def get_book_content(content_id: str) -> FileResponse:
    path, _ = book_storage_paths(content_id)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Book not found")
    return FileResponse(str(path), media_type="application/epub+zip", filename=f"{content_id}.epub")


@app.get("/api/books/{content_id}/manifest", response_model=BookManifestOut)
def get_book_manifest(content_id: str) -> BookManifestOut:
    return ensure_manifest_loaded(content_id)


@app.get("/api/books/{content_id}/resource/{resource_path:path}")
def get_book_resource(content_id: str, resource_path: str) -> FileResponse:
    _, storage_dir = book_storage_paths(content_id)
    base_dir = storage_dir.resolve()
    if not base_dir.exists():
        raise HTTPException(status_code=404, detail="Book resources not found")

    rel = normalize_rel_path(resource_path)
    file_path = (base_dir / rel).resolve()
    if not str(file_path).startswith(str(base_dir)):
        raise HTTPException(status_code=400, detail="Invalid resource path")
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Resource not found")

    media_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
    return FileResponse(str(file_path), media_type=media_type)


@app.get("/api/uploads/{file_name:path}")
def get_uploaded_asset(file_name: str) -> FileResponse:
    # Backward-compatible legacy route.
    rel = normalize_rel_path(file_name)
    path = (get_library_shared_assets_root() / rel).resolve()
    base = get_library_shared_assets_root().resolve()
    if not str(path).startswith(str(base)):
        raise HTTPException(status_code=400, detail="Invalid upload path")
    if not path.exists() or not path.is_file():
        raise HTTPException(status_code=404, detail="Upload not found")
    media_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return FileResponse(str(path), media_type=media_type)


@app.get("/api/assets/{file_name:path}")
def get_asset(file_name: str) -> FileResponse:
    rel = normalize_rel_path(file_name)
    row = find_uploaded_asset_by_name(rel)
    if row:
        path = Path(str(row.get("storage_path") or "")).resolve()
        media_type = str(row.get("media_type") or mimetypes.guess_type(path.name)[0] or "application/octet-stream")
    else:
        path = (get_library_shared_assets_root() / rel).resolve()
        media_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    base = get_library_root().resolve()
    if not str(path).startswith(str(base)):
        raise HTTPException(status_code=400, detail="Invalid upload path")
    if not path.exists() or not path.is_file():
        raise HTTPException(status_code=404, detail="Upload not found")
    return FileResponse(str(path), media_type=media_type)


@app.get("/api/annotations", response_model=list[AnnotationOut])
def list_annotations(
    book_id: str = Query(..., min_length=1),
    source_type: str | None = Query(default=None),
    source_id: str | None = Query(default=None),
) -> list[AnnotationOut]:
    st, sid = annotation_source_or_default(book_id, source_type, source_id)
    conn = get_conn()
    cur = conn.cursor()
    rows = cur.execute(
        """
        SELECT * FROM annotations
        WHERE book_id = ? AND source_type = ? AND source_id = ? AND deleted_at IS NULL
        ORDER BY updated_at DESC
        """,
        (book_id, st, sid),
    ).fetchall()
    conn.close()
    return [row_to_annotation(r) for r in rows]


@app.post("/api/annotations", response_model=AnnotationOut, status_code=201)
def create_annotation(payload: AnnotationCreate) -> AnnotationOut:
    now = utc_now_iso()
    source_type, source_id = annotation_source_or_default(payload.book_id, payload.source_type, payload.source_id)
    conn = get_conn()
    cur = conn.cursor()

    cur.execute(
        """
        INSERT INTO annotations (book_id, source_type, source_id, cfi_range, quote, note, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            payload.book_id,
            source_type,
            source_id,
            payload.cfi_range,
            payload.quote,
            payload.note,
            now,
            now,
        ),
    )
    annotation_id = int(cur.lastrowid)

    snapshot = {
        "book_id": payload.book_id,
        "source_type": source_type,
        "source_id": source_id,
        "cfi_range": payload.cfi_range,
        "quote": payload.quote,
        "note": payload.note,
        "created_at": now,
        "updated_at": now,
    }
    write_version(
        cur,
        annotation_id,
        "create",
        ["book_id", "source_type", "source_id", "cfi_range", "quote", "note"],
        snapshot,
    )

    conn.commit()

    row = cur.execute("SELECT * FROM annotations WHERE id = ?", (annotation_id,)).fetchone()
    conn.close()
    return row_to_annotation(row)


@app.patch("/api/annotations/{annotation_id}", response_model=AnnotationOut)
def update_annotation(annotation_id: int, payload: AnnotationUpdate) -> AnnotationOut:
    conn = get_conn()
    cur = conn.cursor()

    row = cur.execute(
        "SELECT * FROM annotations WHERE id = ? AND deleted_at IS NULL",
        (annotation_id,),
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Annotation not found")

    current = dict(row)
    updates: dict[str, Any] = {}
    changed_fields: list[str] = []

    for field in ["cfi_range", "quote", "note"]:
        incoming = getattr(payload, field)
        if incoming is not None and incoming != current[field]:
            updates[field] = incoming
            changed_fields.append(field)

    if not updates:
        conn.close()
        return row_to_annotation(row)

    updates["updated_at"] = utc_now_iso()

    set_clause = ", ".join(f"{k} = ?" for k in updates.keys())
    values = list(updates.values()) + [annotation_id]

    cur.execute(f"UPDATE annotations SET {set_clause} WHERE id = ?", values)

    new_row = cur.execute("SELECT * FROM annotations WHERE id = ?", (annotation_id,)).fetchone()
    snapshot = annotation_snapshot_from_row(new_row)

    write_version(cur, annotation_id, "update", changed_fields, snapshot)

    conn.commit()
    conn.close()
    return row_to_annotation(new_row)


@app.delete("/api/annotations/{annotation_id}")
def delete_annotation(annotation_id: int) -> dict[str, str]:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute(
        "SELECT * FROM annotations WHERE id = ? AND deleted_at IS NULL",
        (annotation_id,),
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Annotation not found")

    deleted_at = utc_now_iso()
    cur.execute(
        "UPDATE annotations SET deleted_at = ?, updated_at = ? WHERE id = ?",
        (deleted_at, deleted_at, annotation_id),
    )
    cur.execute("DELETE FROM annotation_comments WHERE annotation_id = ?", (annotation_id,))

    snapshot = annotation_snapshot_from_row(row)
    snapshot["updated_at"] = deleted_at
    snapshot["deleted_at"] = deleted_at
    write_version(cur, annotation_id, "delete", ["deleted_at"], snapshot)

    conn.commit()
    conn.close()
    return {"status": "deleted"}


@app.get("/api/annotations/{annotation_id}/comments", response_model=list[CommentOut])
def list_comments(annotation_id: int) -> list[CommentOut]:
    conn = get_conn()
    cur = conn.cursor()
    exists = cur.execute(
        "SELECT id FROM annotations WHERE id = ? AND deleted_at IS NULL",
        (annotation_id,),
    ).fetchone()
    if not exists:
        conn.close()
        raise HTTPException(status_code=404, detail="Annotation not found")

    rows = cur.execute(
        """
        SELECT * FROM annotation_comments
        WHERE annotation_id = ?
        ORDER BY created_at ASC
        """,
        (annotation_id,),
    ).fetchall()
    conn.close()
    return [row_to_comment(r) for r in rows]


@app.post("/api/annotations/{annotation_id}/comments", response_model=CommentOut, status_code=201)
def create_comment(annotation_id: int, payload: CommentCreate) -> CommentOut:
    conn = get_conn()
    cur = conn.cursor()
    annotation = cur.execute(
        "SELECT * FROM annotations WHERE id = ? AND deleted_at IS NULL",
        (annotation_id,),
    ).fetchone()
    if not annotation:
        conn.close()
        raise HTTPException(status_code=404, detail="Annotation not found")

    now = utc_now_iso()
    cur.execute(
        """
        INSERT INTO annotation_comments (annotation_id, content, created_at, updated_at)
        VALUES (?, ?, ?, ?)
        """,
        (annotation_id, payload.content, now, now),
    )
    comment_id = int(cur.lastrowid)
    write_comment_version(cur, comment_id, "create", payload.content)
    cur.execute("UPDATE annotations SET updated_at = ? WHERE id = ?", (now, annotation_id))

    updated = cur.execute("SELECT * FROM annotations WHERE id = ?", (annotation_id,)).fetchone()
    snapshot = annotation_snapshot_from_row(updated)
    snapshot["comment_added"] = payload.content
    write_version(cur, annotation_id, "update", ["comment_added"], snapshot)

    row = cur.execute(
        "SELECT * FROM annotation_comments WHERE id = ?",
        (comment_id,),
    ).fetchone()
    conn.commit()
    conn.close()
    return row_to_comment(row)


@app.patch("/api/comments/{comment_id}", response_model=CommentOut)
def update_comment(comment_id: int, payload: CommentUpdate) -> CommentOut:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT * FROM annotation_comments WHERE id = ?", (comment_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Comment not found")

    existing_versions = cur.execute(
        "SELECT COUNT(1) AS c FROM annotation_comment_versions WHERE comment_id = ?",
        (comment_id,),
    ).fetchone()
    if int(existing_versions["c"]) == 0:
        # Backfill legacy comments created before comment-version tracking.
        write_comment_version(cur, comment_id, "create", row["content"])

    now = utc_now_iso()
    cur.execute(
        "UPDATE annotation_comments SET content = ?, updated_at = ? WHERE id = ?",
        (payload.content, now, comment_id),
    )
    write_comment_version(cur, comment_id, "update", payload.content)
    cur.execute("UPDATE annotations SET updated_at = ? WHERE id = ?", (now, row["annotation_id"]))

    updated = cur.execute("SELECT * FROM annotations WHERE id = ?", (row["annotation_id"],)).fetchone()
    snapshot = annotation_snapshot_from_row(updated)
    snapshot["comment_edited_from"] = row["content"]
    snapshot["comment_edited_to"] = payload.content
    write_version(cur, row["annotation_id"], "update", ["comment_edited_from", "comment_edited_to"], snapshot)

    new_row = cur.execute("SELECT * FROM annotation_comments WHERE id = ?", (comment_id,)).fetchone()
    conn.commit()
    conn.close()
    return row_to_comment(new_row)


@app.delete("/api/comments/{comment_id}")
def delete_comment(comment_id: int) -> dict[str, str]:
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT * FROM annotation_comments WHERE id = ?", (comment_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Comment not found")

    existing_versions = cur.execute(
        "SELECT COUNT(1) AS c FROM annotation_comment_versions WHERE comment_id = ?",
        (comment_id,),
    ).fetchone()
    if int(existing_versions["c"]) == 0:
        write_comment_version(cur, comment_id, "create", row["content"])

    now = utc_now_iso()
    write_comment_version(cur, comment_id, "delete", row["content"])
    cur.execute("DELETE FROM annotation_comments WHERE id = ?", (comment_id,))
    cur.execute("UPDATE annotations SET updated_at = ? WHERE id = ?", (now, row["annotation_id"]))

    updated = cur.execute("SELECT * FROM annotations WHERE id = ?", (row["annotation_id"],)).fetchone()
    snapshot = annotation_snapshot_from_row(updated)
    snapshot["comment_deleted"] = row["content"]
    write_version(cur, row["annotation_id"], "update", ["comment_deleted"], snapshot)

    conn.commit()
    conn.close()
    return {"status": "deleted"}


@app.get("/api/comments/{comment_id}/history", response_model=list[CommentVersionOut])
def get_comment_history(comment_id: int) -> list[CommentVersionOut]:
    conn = get_conn()
    cur = conn.cursor()
    rows = cur.execute(
        """
        SELECT * FROM annotation_comment_versions
        WHERE comment_id = ?
        ORDER BY version_no DESC
        """,
        (comment_id,),
    ).fetchall()
    if not rows:
        comment = cur.execute(
            "SELECT * FROM annotation_comments WHERE id = ?",
            (comment_id,),
        ).fetchone()
        conn.close()
        if not comment:
            raise HTTPException(status_code=404, detail="Comment history not found")
        return [
            CommentVersionOut(
                id=0,
                comment_id=comment_id,
                version_no=1,
                operation="create",
                content=comment["content"],
                changed_at=comment["created_at"],
            )
        ]
    conn.close()
    return [
        CommentVersionOut(
            id=r["id"],
            comment_id=r["comment_id"],
            version_no=r["version_no"],
            operation=r["operation"],
            content=r["content"],
            changed_at=r["changed_at"],
        )
        for r in rows
    ]


@app.get("/api/page-history", response_model=list[PageHistoryItemOut])
def get_page_history(
    book_id: str = Query(..., min_length=1),
    locator: str = Query(..., min_length=1),
    source_type: str | None = Query(default=None),
    source_id: str | None = Query(default=None),
) -> list[PageHistoryItemOut]:
    st, sid = annotation_source_or_default(book_id, source_type, source_id)
    conn = get_conn()
    cur = conn.cursor()
    ann_rows = cur.execute(
        """
        SELECT * FROM annotation_versions
        ORDER BY changed_at DESC
        """
    ).fetchall()
    output: list[PageHistoryItemOut] = []
    for r in ann_rows:
        snapshot = json.loads(r["snapshot_json"])
        if snapshot.get("book_id") != book_id:
            continue
        snapshot_st = str(snapshot.get("source_type") or "book")
        snapshot_sid = str(snapshot.get("source_id") or snapshot.get("book_id") or "")
        if snapshot_st != st or snapshot_sid != sid:
            continue
        if snapshot.get("cfi_range") != locator:
            continue
        output.append(
            PageHistoryItemOut(
                changed_at=r["changed_at"],
                annotation_id=r["annotation_id"],
                version_no=r["version_no"],
                operation=r["operation"],
                changed_fields=json.loads(r["changed_fields"] or "[]"),
                quote=snapshot.get("quote", ""),
                note=snapshot.get("note", ""),
                comment_added=snapshot.get("comment_added"),
                comment_edited_from=snapshot.get("comment_edited_from"),
                comment_edited_to=snapshot.get("comment_edited_to"),
                comment_deleted=snapshot.get("comment_deleted"),
            )
        )
    if st == "notebook" and sid:
        try:
            nid = int(str(sid))
        except ValueError:
            nid = -1
        if nid > 0:
            nb_rows = cur.execute(
                """
                SELECT * FROM notebook_versions
                WHERE notebook_id = ?
                ORDER BY changed_at DESC
                """,
                (nid,),
            ).fetchall()
            for r in nb_rows:
                snapshot = json.loads(r["snapshot_json"])
                if snapshot.get("book_id") != book_id:
                    continue
                if snapshot.get("cfi_range") != locator:
                    continue
                output.append(
                    PageHistoryItemOut(
                        changed_at=r["changed_at"],
                        annotation_id=int(r["notebook_id"]),
                        version_no=r["version_no"],
                        operation=r["operation"],
                        changed_fields=json.loads(r["changed_fields"] or "[]"),
                        quote=snapshot.get("quote", ""),
                        note=snapshot.get("note", ""),
                        comment_added=None,
                        comment_edited_from=None,
                        comment_edited_to=None,
                        comment_deleted=None,
                    )
                )
    conn.close()
    output.sort(key=lambda x: str(x.changed_at), reverse=True)
    return output


@app.get("/api/annotations/{annotation_id}/history", response_model=list[AnnotationVersionOut])
def get_history(annotation_id: int) -> list[AnnotationVersionOut]:
    conn = get_conn()
    cur = conn.cursor()

    exists = cur.execute("SELECT id FROM annotations WHERE id = ?", (annotation_id,)).fetchone()
    if not exists:
        conn.close()
        raise HTTPException(status_code=404, detail="Annotation not found")

    rows = cur.execute(
        """
        SELECT * FROM annotation_versions
        WHERE annotation_id = ?
        ORDER BY version_no DESC
        """,
        (annotation_id,),
    ).fetchall()

    conn.close()

    output: list[AnnotationVersionOut] = []
    for r in rows:
        output.append(
            AnnotationVersionOut(
                id=r["id"],
                annotation_id=r["annotation_id"],
                version_no=r["version_no"],
                operation=r["operation"],
                changed_fields=json.loads(r["changed_fields"] or "[]"),
                snapshot=json.loads(r["snapshot_json"]),
                changed_at=r["changed_at"],
            )
        )
    return output


if FRONTEND_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIR)), name="assets")


@app.get("/")
def index() -> FileResponse:
    index_path = FRONTEND_DIR / "index.html"
    if not index_path.exists():
        raise HTTPException(status_code=404, detail="Frontend not found")
    return FileResponse(str(index_path))


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("backend.main:app", host="127.0.0.1", port=8004, reload=True)
