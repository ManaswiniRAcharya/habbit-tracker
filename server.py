#!/usr/bin/env python3
"""Local server for GrowthPulse 2027 Habit & Growth Tracker (stdlib only)."""

import json
import os
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PORT = 8000
CONFIG_PATH = BASE_DIR / "config.json"
CACHE_PATH = BASE_DIR / "news_cache.json"
CACHE_LOCK = threading.Lock()

BLOCKED_FILES = {"config.json", "news_cache.json", "server.py", "start.bat", "start.sh"}
MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
}


def load_config() -> dict:
    defaults = {
        "newsdata_api_key": "",
        "gemini_api_key": "",
        "gemini_model": "gemini-2.5-flash",
    }
    if not CONFIG_PATH.exists():
        return defaults
    try:
        data = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            defaults.update({k: str(v).strip() for k, v in data.items() if v is not None})
    except Exception:
        pass
    return defaults


def current_tracker_day() -> str:
    """Day key starting at 3:00 AM local time."""
    now = datetime.now().astimezone()
    shifted = now.timestamp() - (3 * 3600)
    return datetime.fromtimestamp(shifted, tz=now.tzinfo).strftime("%Y-%m-%d")


def http_get_json(url: str, timeout: int = 20) -> dict:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "GrowthPulse2027/1.0", "Accept": "application/json"},
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return json.loads(raw)


def fetch_newsdata_articles(api_key: str) -> list:
    """Fetch English headlines from NewsData.io API v2 for technology, India, world, science."""
    articles_by_url = {}

    queries = [
        ("tech_sci_world", {
            "apikey": api_key,
            "language": "en",
            "category": "technology,science,world",
        }),
        ("india", {
            "apikey": api_key,
            "language": "en",
            "country": "in",
        }),
    ]

    errors = []
    for label, params in queries:
        qs = urllib.parse.urlencode(params)
        url = f"https://newsdata.io/api/2/news?{qs}"
        try:
            payload = http_get_json(url, timeout=20)
            if payload.get("status") != "success":
                msg = payload.get("message") or payload.get("results", {}).get("message") or f"NewsData status={payload.get('status')}"
                errors.append(f"{label}: {msg}")
                continue
            results = payload.get("results") or []
            for item in results:
                if not isinstance(item, dict):
                    continue
                link = (item.get("link") or item.get("url") or "").strip()
                title = (item.get("title") or "").strip()
                if not title:
                    continue
                key = link or title
                if key in articles_by_url:
                    continue
                cats = item.get("category") or []
                if isinstance(cats, str):
                    cats = [cats]
                topic = "india" if label == "india" else (cats[0].lower() if cats else "world")
                if topic not in {"technology", "india", "world", "science"}:
                    topic = "india" if label == "india" else "world"

                source_obj = item.get("source")
                if isinstance(source_obj, dict):
                    source_name = source_obj.get("name") or source_obj.get("id") or "NewsData.io"
                else:
                    source_name = item.get("source_name") or item.get("source_id") or "NewsData.io"

                desc = (item.get("description") or item.get("meta_description") or item.get("content") or "").strip()
                pub_date = (item.get("published_at") or item.get("pubDate") or "").strip()

                articles_by_url[key] = {
                    "id": item.get("article_id") or item.get("id") or key,
                    "title": title,
                    "description": desc[:600],
                    "topic": topic,
                    "source": source_name,
                    "published_at": pub_date,
                    "url": link,
                }
        except urllib.error.HTTPError as e:
            errors.append(f"{label}: HTTP {e.code}")
        except Exception as e:
            errors.append(f"{label}: {e}")

    articles = list(articles_by_url.values())[:16]
    if not articles and errors:
        raise RuntimeError("; ".join(errors))
    return articles


def explain_articles_with_gemini(articles: list, api_key: str, model: str) -> dict:
    """Explain each article strictly from provided text using Gemini API."""
    if not api_key or not articles:
        return {}

    compact = []
    for idx, art in enumerate(articles):
        compact.append({
            "index": idx,
            "title": art["title"],
            "source": art["source"],
            "date": art["published_at"],
            "text": art["description"] or art["title"],
        })

    prompt = (
        "You are a helpful tutor explaining news in VERY SIMPLE English for a student.\n"
        "STRICT RULE: Use ONLY the facts present in each item's title and text below. "
        "Never invent facts, numbers, names, or causes.\n"
        "For each item, return a JSON object mapping string index to:\n"
        "{\n"
        '  "what_happened": "1-2 simple sentences from the text only",\n'
        '  "why_it_matters": "1 simple sentence grounded in the text (or say why readers track this topic without inventing facts)",\n'
        '  "words": [\n'
        '    {"word": "difficult_word_1", "meaning": "simple meaning"},\n'
        '    {"word": "difficult_word_2", "meaning": "simple meaning"}\n'
        "  ]\n"
        "}\n"
        "Return ONLY valid JSON.\n\n"
        f"Articles: {json.dumps(compact, ensure_ascii=False)}"
    )

    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key={urllib.parse.quote(api_key)}"
    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.2,
            "responseMimeType": "application/json",
        },
    }

    req = urllib.request.Request(
        endpoint,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=35) as resp:
        raw = json.loads(resp.read().decode("utf-8", errors="replace"))

    candidates = raw.get("candidates") or []
    if not candidates:
        raise RuntimeError("Gemini returned no candidates.")
    parts = (candidates[0].get("content") or {}).get("parts") or []
    text = "".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
    if text.startswith("```"):
        lines = text.splitlines()
        text = "\n".join(line for line in lines if not line.strip().startswith("```")).strip()
    parsed = json.loads(text)
    if not isinstance(parsed, dict):
        raise RuntimeError("Gemini explanation JSON was not an object.")
    return parsed


def read_cache() -> dict | None:
    if not CACHE_PATH.exists():
        return None
    try:
        return json.loads(CACHE_PATH.read_text(encoding="utf-8"))
    except Exception:
        return None


def write_cache(payload: dict) -> None:
    CACHE_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")


def refresh_news_payload(force: bool = False) -> dict:
    day_key = current_tracker_day()
    with CACHE_LOCK:
        cached = read_cache()
        if not force and cached and cached.get("day_key") == day_key and cached.get("articles"):
            out = dict(cached)
            out["from_cache"] = True
            return out

        cfg = load_config()
        news_key = cfg.get("newsdata_api_key", "")
        gemini_key = cfg.get("gemini_api_key", "")
        gemini_model = cfg.get("gemini_model") or "gemini-2.5-flash"

        if not news_key:
            fallback_articles = (cached or {}).get("articles") or []
            return {
                "ok": False,
                "day_key": day_key,
                "fetched_at": datetime.now(timezone.utc).isoformat(),
                "error": "NewsData.io API key is missing in config.json. Add your free key and click Refresh.",
                "ai_error": None,
                "articles": fallback_articles,
                "from_cache": bool(fallback_articles),
            }

        try:
            articles = fetch_newsdata_articles(news_key)
        except Exception as e:
            fallback_articles = (cached or {}).get("articles") or []
            return {
                "ok": False,
                "day_key": day_key,
                "fetched_at": datetime.now(timezone.utc).isoformat(),
                "error": f"Could not fetch NewsData.io headlines: {e}",
                "ai_error": None,
                "articles": fallback_articles,
                "from_cache": bool(fallback_articles),
            }

        ai_error = None
        explanations = {}
        if gemini_key:
            try:
                explanations = explain_articles_with_gemini(articles, gemini_key, gemini_model)
            except Exception as e:
                ai_error = f"Gemini explanation failed (showing plain headlines): {e}"
        else:
            ai_error = "Gemini API key is missing in config.json (showing plain headlines)."

        enriched = []
        for idx, art in enumerate(articles):
            exp = explanations.get(str(idx)) or explanations.get(idx) or {}
            words = exp.get("words") if isinstance(exp.get("words"), list) else []
            clean_words = []
            for w in words[:2]:
                if isinstance(w, dict) and w.get("word") and w.get("meaning"):
                    clean_words.append({"word": str(w["word"]), "meaning": str(w["meaning"])})
            enriched.append({
                **art,
                "explanation": {
                    "what_happened": str(exp.get("what_happened") or art["description"] or art["title"]),
                    "why_it_matters": str(exp.get("why_it_matters") or "See the original article for more context."),
                    "words": clean_words,
                },
            })

        payload = {
            "ok": True,
            "day_key": day_key,
            "fetched_at": datetime.now(timezone.utc).isoformat(),
            "error": None,
            "ai_error": ai_error,
            "articles": enriched,
            "from_cache": False,
        }
        write_cache(payload)
        return payload


class TrackerHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def log_message(self, format, *args):
        sys.stderr.write(f"[GrowthPulse] {self.address_string()} - {format % args}\n")

    def _send_json(self, status_code: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _is_blocked_path(self, url_path: str) -> bool:
        clean = urllib.parse.unquote(url_path.split("?", 1)[0]).lstrip("/")
        if not clean:
            return False
        parts = Path(clean).parts
        if any(p.startswith(".") for p in parts):
            return True
        if clean.lower() in BLOCKED_FILES or Path(clean).name.lower() in BLOCKED_FILES:
            return True
        return False

    def do_GET(self) -> None:
        parsed_path = self.path.split("?", 1)[0]
        if parsed_path == "/api/health":
            cfg = load_config()
            self._send_json(200, {
                "ok": True,
                "port": PORT,
                "has_news_key": bool(cfg.get("newsdata_api_key")),
                "has_gemini_key": bool(cfg.get("gemini_api_key")),
                "gemini_model": cfg.get("gemini_model") or "gemini-2.5-flash",
                "tracker_day": current_tracker_day(),
            })
            return

        if parsed_path == "/api/news":
            payload = refresh_news_payload(force=False)
            self._send_json(200, payload)
            return

        if self._is_blocked_path(self.path):
            self._send_json(403, {"ok": False, "error": "Access denied."})
            return

        if parsed_path == "/":
            self.path = "/index.html"

        super().do_GET()

    def do_POST(self) -> None:
        parsed_path = self.path.split("?", 1)[0]
        if parsed_path == "/api/news/refresh":
            payload = refresh_news_payload(force=True)
            self._send_json(200, payload)
            return
        self._send_json(404, {"ok": False, "error": "Not found."})

    def guess_type(self, path):
        ext = Path(path).suffix.lower()
        if ext in MIME_TYPES:
            return MIME_TYPES[ext]
        return super().guess_type(path)


def main() -> None:
    os.chdir(BASE_DIR)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), TrackerHandler)
    print(f"GrowthPulse 2027 running at http://127.0.0.1:{PORT}")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
