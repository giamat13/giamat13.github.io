"""Local editor for the automatic tags: python tools/review.py
Runs only on this computer. Changes reach the site only when committed and pushed, so only people with repo access can change it."""
import json, sys, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
PORT = 8765


def repo(path):
    root = Path(path or HERE.parent).expanduser()
    if not (root / "projects.json").is_file() or not (root / "categories.json").is_file():
        raise ValueError("Not the site's folder (projects.json / categories.json are missing)")
    return root


def read(file):
    return json.loads(file.read_text(encoding="utf-8"))


def write(file, data, indent):
    file.write_text(json.dumps(data, ensure_ascii=False, indent=indent) + "\n", encoding="utf-8")


def save(root, change):
    config, projects = read(root / "categories.json"), read(root / "projects.json")
    name = change["name"]
    project = next(p for p in projects if p["name"] == name)

    def member(key, value):
        names = [n for n in config.get(key, []) if n != name]
        config[key] = names + [name] if value else names

    # manual marks are stored as differences from the automatic result, so detection keeps working
    add, remove = config.setdefault("add", {}), config.setdefault("remove", {})

    def put(store, cats):
        if cats:
            store[name] = cats
        else:
            store.pop(name, None)

    plus, minus = add.get(name, []), remove.get(name, [])
    cats = [c for c in project.get("categories", []) if c != "other" or "other" in plus]
    if "category" in change:
        c = change["category"]
        if c in cats or (c == "other" and project.get("categories") == ["other"]):
            cats = [x for x in cats if x != c]
            if c in plus:
                plus = [x for x in plus if x != c]
            else:
                minus = minus + [c]
        else:
            cats = cats + [c]
            if c in minus:
                minus = [x for x in minus if x != c]
            else:
                plus = plus + [c]
    if change.get("auto"):
        cats = [c for c in cats if c not in plus] + minus
        plus, minus = [], []
    if "category" in change or change.get("auto"):
        put(add, plus)
        put(remove, minus)
        project["categories"] = cats or ["other"]
    if "multiplayer" in change:
        project["multiplayer"] = change["multiplayer"]
        member("multiplayer", change["multiplayer"])
        member("notMultiplayer", not change["multiplayer"])
    if "featured" in change:
        project["featured"] = change["featured"]
        member("featured", change["featured"])
    write(root / "categories.json", config, 2)
    write(root / "projects.json", projects, 1)


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body, kind="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def handle_api(self):
        # other web pages open in the browser must not be able to call this
        if self.headers.get("Host") not in (f"127.0.0.1:{PORT}", f"localhost:{PORT}"):
            return self.reply(403, {"error": "forbidden"})
        if self.command == "GET" and self.path == "/":
            return self.reply(200, (HERE / "review.html").read_bytes(), "text/html")
        if self.command != "POST" or self.headers.get("X-Review") != "1":
            return self.reply(404, {"error": "not found"})
        try:
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            root = repo(body.get("path"))
            if self.path == "/save":
                save(root, body["change"])
            similar = root / "similar.json"
            self.reply(200, {"root": str(root), "projects": read(root / "projects.json"), "config": read(root / "categories.json"),
                             "similar": read(similar) if similar.is_file() else {}})
        except (ValueError, KeyError, StopIteration, OSError) as e:
            self.reply(400, {"error": str(e)})

    do_GET = do_POST = handle_api

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"http://127.0.0.1:{PORT}  (Ctrl+C to stop)")
    if "--no-browser" not in sys.argv:
        webbrowser.open(f"http://127.0.0.1:{PORT}")
    server.serve_forever()
