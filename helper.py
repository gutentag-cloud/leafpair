"""Optional loopback bridge for Leafpair. Python 3.9+ and curl."""
import json, os, re, subprocess, urllib.request
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ORIGIN = 'https://gutentag-cloud.github.io'

class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = {}

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta' and 'property' in a:
            self.tags[a['property']] = a.get('content', '')

class Bridge(BaseHTTPRequestHandler):
    def respond(self, value, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', ORIGIN)
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(json.dumps(value).encode())

    def allowed(self):
        return self.headers.get('Origin') == ORIGIN and self.headers.get('Host') == '127.0.0.1:8765'

    def do_OPTIONS(self):
        self.respond({}, 200 if self.allowed() else 403)

    def do_GET(self):
        m = re.fullmatch(r'/\?isbn=([0-9]{9}[0-9Xx]|97[89][0-9]{10})', self.path)
        if not self.allowed() or not m:
            return self.respond({}, 403)
        isbn = m[1]
        try:
            html = subprocess.check_output(['curl', '-fsSL', '--proto', '=https', '-m', '11',
                                            'https://book.douban.com/isbn/' + isbn + '/'])
            parser = Metadata()
            parser.feed(html.decode())
            t = parser.tags
            self.respond(dict(title=t['og:title'], author=t.get('book:author'),
                              isbn=t['book:isbn'], cover=t.get('og:image'), source='豆瓣'))
        except Exception:
            self.respond({}, 502)

    def do_POST(self):
        if not self.allowed() or self.path != '/':
            return self.respond({}, 403)
        try:
            size = int(self.headers['Content-Length'])
            if not 0 < size <= 6000000:
                return self.respond({}, 413)
            image = self.rfile.read(size).decode('ascii')
            model = os.getenv('LEAFPAIR_MODEL', 'qwen2.5vl:3b')
            if 'cloud' in model.lower():
                return self.respond({}, 400)
            body = dict(model=model, images=[image], stream=False, format='json',
                        prompt='Read the book title in its original language. Return JSON {"title":"..."}. Use empty string if uncertain.')
            with urllib.request.urlopen('http://127.0.0.1:11434/api/generate',
                                        json.dumps(body).encode(), timeout=55) as r:
                self.respond(dict(title=json.loads(json.load(r)['response'])['title']))
        except Exception:
            self.respond({}, 502)

if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 8765), Bridge).serve_forever()
