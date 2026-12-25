import errno
import http.server
import webbrowser
from urllib.request import Request, urlopen
from http.client import HTTPException
from functools import partial
from pathlib import Path

ASSETS = Path(__file__).resolve().parent / 'assets'
HOST = '127.0.0.1'
PORT = 49327


def latest_rates():
    body = (b'<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/">'
            b'<s:Body><ExchangeRatesLatest xmlns="http://www.cba.am/"/>'
            b'</s:Body></s:Envelope>')
    request = Request('https://api.cba.am/exchangerates.asmx', data=body, headers={
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': '"http://www.cba.am/ExchangeRatesLatest"',
    })
    with urlopen(request, timeout=8) as response:
        return response.read(256 * 1024)


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {'.js': 'application/javascript', '.wasm': 'application/wasm'}

    def do_GET(self):
        if self.path == '/cba/latest':
            try:
                xml = latest_rates()
            except (OSError, HTTPException):
                self.send_error(502)
                return
            self.send_response(200)
            self.send_header('Content-Type', 'application/xml; charset=utf-8')
            self.send_header('Content-Length', str(len(xml)))
            self.end_headers()
            self.wfile.write(xml)
            return
        # Never reuse an older script after the local files are replaced.
        if self.path.split('?', 1)[0].endswith(('.html', '.js', '.py', '.css')):
            del self.headers['If-Modified-Since']
            del self.headers['If-None-Match']
        super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def main():
    handler = partial(Handler, directory=str(ASSETS))
    try:
        server = http.server.ThreadingHTTPServer((HOST, PORT), handler)
    except OSError as exc:
        if exc.errno != errno.EADDRINUSE and getattr(exc, 'winerror', None) != 10048:
            raise
        server = http.server.ThreadingHTTPServer((HOST, 0), handler)
    with server:
        url = f'http://{HOST}:{server.server_port}/index.html'
        print(f'Math | {ASSETS}\n{url}', flush=True)
        webbrowser.open(url)
        server.serve_forever()


if __name__ == '__main__':
    main()
