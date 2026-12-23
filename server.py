#!/usr/bin/env python3
"""
Standalone server for Hogwarts Starry Moonlit Dorm + Miss Malfoy R2 Digital Human.
Serves Vite dist/ + /assets/ + /api/config + /api/r2/open + /api/r2/close + /api/r2/touch on port 8790.
"""
import json
import os
import threading
import time
import urllib.error
import urllib.request
import uuid
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
ASSETS = ROOT / "assets"
META = ROOT / "character_meta.json"
HOST = "https://app-api.pixverse.ai"
PORT = int(os.environ.get("PORT", "8792"))
IDLE_TIMEOUT_S = int(os.environ.get("IDLE_TIMEOUT_S", "45"))
API_KEY = os.environ.get("PIXVERSE_API_KEY", "").strip()

STATE = {
    "db_session_id": None,
    "session_id": None,
    "opened_at": 0.0,
    "last_touch": 0.0,
}
LOCK = threading.Lock()


def log(*a):
    print(time.strftime("[%H:%M:%S]"), *a, flush=True)


def preset_id():
    return int(json.loads(META.read_text())["preset_id"])


def pv(method, path, body=None, timeout=25):
    if not API_KEY:
        raise RuntimeError("PIXVERSE_API_KEY is not set in server environment")
    url = HOST + path
    headers = {
        "API-KEY": API_KEY,
        "Ai-trace-id": str(uuid.uuid4()),
        "Accept": "application/json",
    }
    data = None
    if body is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode("utf-8", "replace")
            return json.loads(raw)
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "replace")
        try:
            return json.loads(raw)
        except Exception:
            raise RuntimeError(f"HTTP {e.code} on {path}: {raw[:300]}")


def close_current(reason="manual"):
    db_id = STATE.get("db_session_id")
    if not db_id:
        return {"closed": False, "reason": "none"}
    log(f"closing R2 db_session_id={db_id} reason={reason}")
    try:
        res = pv("POST", "/openapi/v2/video/realtime/session/close", {"db_session_id": int(db_id)})
    except Exception as e:
        res = {"error": str(e)}
    STATE["db_session_id"] = None
    STATE["session_id"] = None
    STATE["opened_at"] = 0.0
    STATE["last_touch"] = 0.0
    return {"closed": True, "db_session_id": db_id, "resp": res}


def open_session():
    if STATE["db_session_id"]:
        close_current("reopen")
    pid = preset_id()
    log(f"creating R2 reservation preset_id={pid}")
    r1 = pv("POST", "/openapi/v2/video/realtime/reservation/create", {"preset_id": pid})
    if r1.get("ErrCode") not in (0, None):
        raise RuntimeError(f"reservation/create ErrCode={r1.get('ErrCode')} {r1.get('ErrMsg')}")
    resp1 = r1.get("Resp") or {}
    res_id = resp1.get("reservation_id")
    if not res_id:
        raise RuntimeError(f"reservation/create missing reservation_id: {r1}")

    status = resp1.get("status", "")
    deadline = time.time() + 35
    while status not in ("READY", "SUCCEEDED", "SUCCESS") and time.time() < deadline:
        time.sleep(1.5)
        r_poll = pv("GET", f"/openapi/v2/video/realtime/reservation/status?reservation_id={res_id}")
        rp = r_poll.get("Resp") or {}
        status = rp.get("status", "")
        if status in ("FAILED", "EXPIRED", "CANCELLED"):
            raise RuntimeError(f"reservation {res_id} ended in {status}: {r_poll}")

    r2 = pv("POST", "/openapi/v2/video/realtime/session/create", {"reservation_id": res_id, "preset_id": pid})
    if r2.get("ErrCode") not in (0, None):
        raise RuntimeError(f"session/create ErrCode={r2.get('ErrCode')} {r2.get('ErrMsg')}")
    s = r2.get("Resp") or {}
    db_id = s.get("db_session_id")
    STATE["db_session_id"] = db_id
    STATE["session_id"] = s.get("session_id")
    STATE["opened_at"] = time.time()
    STATE["last_touch"] = time.time()
    return {
        "db_session_id": db_id,
        "session_id": s.get("session_id"),
        "agora_app_id": s.get("agora_app_id"),
        "agora_channel": s.get("agora_channel"),
        "agora_token": s.get("agora_token"),
        "agora_uid": s.get("agora_uid"),
    }


def watchdog():
    while True:
        time.sleep(5)
        with LOCK:
            if STATE["db_session_id"] and (time.time() - STATE["last_touch"]) > IDLE_TIMEOUT_S + 15:
                close_current("watchdog")


class H(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        log(self.address_string(), fmt % args)

    def _json(self, code, obj):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _body(self):
        n = int(self.headers.get("Content-Length", "0") or 0)
        if n <= 0:
            return {}
        try:
            return json.loads(self.rfile.read(n).decode("utf-8"))
        except Exception:
            return {}

    def translate_path(self, path):
        p = urlparse(path).path
        if p.startswith("/assets/idle_") or p in ("/assets/loop_anchor.png", "/assets/anchor.png"):
            rel = p[len("/assets/"):].lstrip("/")
            return str(ASSETS / rel)
        rel = p.lstrip("/") or "index.html"
        cand = DIST / rel
        if cand.exists():
            return str(cand)
        return str(DIST / "index.html")

    def do_GET(self):
        p = urlparse(self.path).path
        if p == "/api/config":
            meta = json.loads(META.read_text())
            clips = [f"/assets/idle_{i:02d}.mp4" for i in range(1, 9)]
            tiers = ["accent", "accent", "accent", "accent", "calm", "calm", "calm", "calm"]
            return self._json(200, {
                "name": meta.get("dialog_bot_name", "马尔福大小姐"),
                "preset_id": meta["preset_id"],
                "idle_clips": clips,
                "idle_tiers": tiers,
                "calm_probability": 0.75,
                "idle_timeout_s": IDLE_TIMEOUT_S,
            })
        return super().do_GET()

    def do_POST(self):
        p = urlparse(self.path).path
        body = self._body()
        if p == "/api/r2/open":
            with LOCK:
                try:
                    return self._json(200, {"ok": True, **open_session()})
                except Exception as e:
                    close_current("open failed")
                    log("open failed:", e)
                    return self._json(502, {"ok": False, "error": str(e)})
        if p == "/api/r2/close":
            with LOCK:
                want = body.get("db_session_id")
                cur = STATE.get("db_session_id")
                if want and cur and int(want) != int(cur):
                    try:
                        r = pv("POST", "/openapi/v2/video/realtime/session/close", {"db_session_id": int(want)})
                        return self._json(200, {"ok": True, "stale": True, "ErrCode": r.get("ErrCode")})
                    except Exception as e:
                        return self._json(200, {"ok": False, "error": str(e)})
                return self._json(200, {"ok": True, **close_current(body.get("reason", "client"))})
        if p == "/api/r2/touch":
            STATE["last_touch"] = time.time()
            return self._json(200, {"ok": True})
        self.send_error(404)


def main():
    threading.Thread(target=watchdog, daemon=True).start()
    srv = ThreadingHTTPServer(("0.0.0.0", PORT), H)
    log(f"serving http://127.0.0.1:{PORT}/  preset_id={preset_id()}")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        with LOCK:
            close_current("server shutdown")


if __name__ == "__main__":
    main()
