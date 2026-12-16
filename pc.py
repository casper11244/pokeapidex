"""Vista de escritorio con SQLite local. Ejecutar con python3 pc.py."""
import errno
import http.client
import json
import sqlite3
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from contextlib import closing

root = Path(__file__).resolve().parent
assets = root / "app/src/main/assets"
database = root / "build/campo-pc.db"
database.parent.mkdir(exist_ok=True)
host = "127.0.0.1"

with closing(sqlite3.connect(database)) as db:
    db.executescript("""
        CREATE TABLE IF NOT EXISTS pokemon(
            id INTEGER PRIMARY KEY, nombre TEXT, imagen TEXT, tipo1 TEXT, tipo2 TEXT,
            peso REAL, altura REAL, exp INTEGER, consulta INTEGER,
            favorito INTEGER DEFAULT 0, marca INTEGER, bateria INTEGER);
        CREATE TABLE IF NOT EXISTS historial(id INTEGER REFERENCES pokemon(id), fecha INTEGER);
    """)


def execute(db, operation, *args):
    now = int(time.time() * 1000)
    if operation == "rows":
        mode, identifier = args
        if mode == "saved":
            rows = db.execute("SELECT id,tipo1,tipo2,favorito FROM pokemon ORDER BY id")
        elif mode == "history":
            rows = db.execute("SELECT * FROM historial ORDER BY rowid DESC LIMIT 100")
        else:
            rows = db.execute("SELECT * FROM pokemon WHERE id=?", (identifier,))
        return [dict(row) for row in rows]
    if operation == "save":
        record = json.loads(args[0])
        record["consulta"] = now
        db.execute("""INSERT OR IGNORE INTO pokemon
            (id,nombre,imagen,tipo1,tipo2,peso,altura,exp,consulta)
            VALUES(:id,:nombre,:imagen,:tipo1,:tipo2,:peso,:altura,:exp,:consulta)""", record)
    elif operation == "mark":
        identifier, add = args
        db.execute("UPDATE pokemon SET favorito=?,marca=? WHERE id=?",
                   (add, now if add else None, identifier))
    elif operation == "clear":
        db.execute("DELETE FROM historial")
    elif operation == "visit":
        identifier = args[0]
        db.execute("UPDATE pokemon SET consulta=? WHERE id=?", (now, identifier))
        last = db.execute("SELECT * FROM historial ORDER BY rowid DESC LIMIT 1").fetchone()
        if not last or last["id"] != identifier or now - last["fecha"] >= 10000:
            db.execute("INSERT INTO historial VALUES(?,?)", (identifier, now))
    else:
        raise ValueError()
    return True


class Desktop(BaseHTTPRequestHandler):
    def reply(self, content, mime):
        data = content.encode()
        self.send_response(200)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/":
            html = (assets / "index.html").read_text()
            html = html.replace("connect-src ", "connect-src 'self' ")
            html = html.replace('<script src="app.js">',
                                '<script src="pc.js"></script><script src="app.js">')
            self.reply(html, "text/html")
        elif self.path in ("/app.js", "/names.js", "/pc.js"):
            folder = root if self.path == "/pc.js" else assets
            self.reply((folder / self.path[1:]).read_text(), "text/javascript")
        else:
            self.send_error(404)

    def do_POST(self):
        if self.path != "/db" or self.headers.get("Origin") != f"http://{host}:{self.server.server_port}":
            return self.send_error(403)
        try:
            size = int(self.headers["Content-Length"])
            if not 0 < size <= 5000000:
                return self.send_error(413)
            request = json.loads(self.rfile.read(size))
            with closing(sqlite3.connect(database)) as db, db:
                db.row_factory = sqlite3.Row
                result = execute(db, *request)
            self.reply(json.dumps(result), "application/json")
        except (ValueError, TypeError, IndexError, sqlite3.Error):
            self.send_error(400)


def running_dex(port):
    connection = http.client.HTTPConnection(host, port, timeout=1)
    try:
        connection.request("GET", "/pc.js")
        response = connection.getresponse()
        script = (root / "pc.js").read_bytes()
        return response.status == 200 and response.read(len(script) + 1) == script
    except (OSError, http.client.HTTPException):
        return False
    finally:
        connection.close()


def main():
    for port in range(8765, 8786):
        url = f"http://{host}:{port}"
        try:
            server = ThreadingHTTPServer((host, port), Desktop)
        except OSError as error:
            if error.errno != errno.EADDRINUSE:
                raise
            if running_dex(port):
                print("La Pokédex ya está abierta en", url, flush=True)
                webbrowser.open(url)
                return
            continue
        with server:
            print("Pokédex disponible en", url, "· Ctrl+C para cerrar", flush=True)
            webbrowser.open(url)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
        return
    print("Los puertos locales del 8765 al 8785 están ocupados.")


if __name__ == "__main__":
    main()
