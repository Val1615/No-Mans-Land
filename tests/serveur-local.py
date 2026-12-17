"""Lancer avec python tests/serveur-local.py, puis ouvrir http://127.0.0.1:8177/."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os

class Site(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js':'text/javascript', '.mjs':'text/javascript'}
    def send_head(self):
        target = Path(self.translate_path(self.path)).resolve()
        if not target.is_relative_to(Path.cwd()) or any(p.startswith('.') for p in target.relative_to(Path.cwd()).parts):
            self.send_error(404)
            return
        return super().send_head()

if __name__ == '__main__':
    os.chdir(Path(__file__).resolve().parents[1])
    ThreadingHTTPServer.request_queue_size = 128
    ThreadingHTTPServer(('127.0.0.1',8177),Site).serve_forever()
