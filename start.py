import http.server, webbrowser, os
from pathlib import Path
os.chdir(Path(__file__).resolve().parent/'assets')
class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map={'.js':'application/javascript','.wasm':'application/wasm'}
with http.server.ThreadingHTTPServer(('127.0.0.1',49327), Handler) as server:
    url='http://127.0.0.1:%s/index.html'%server.server_port
    print(url)
    webbrowser.open(url)
    server.serve_forever()
