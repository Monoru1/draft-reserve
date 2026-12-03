"""Build the zero-dependency demo package and restrictive hosting headers."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import json
import re

base = Path(__file__).parent
dest = base / "dist"
dest.mkdir(exist_ok=True)
template = (base / "cockpit.template.html").read_text(encoding="utf-8")
script = (base / "cockpit.js").read_text(encoding="utf-8")
names = json.loads((base / "champions.json").read_text(encoding="utf-8"))
catalog = "const championCatalog = " + json.dumps(names).replace("<", "\\u003c") + ";\n"
script = catalog + script + "\n" + (base / "champion-picker.js").read_text(encoding="utf-8")
html = template.replace("/*INLINE*/", script)
assert html != template and html.count("<script>") == 1
style = re.search(r"<style>(.*?)</style>", html, re.DOTALL).group(1)
def digest(s):
    return "'sha256-" + b64encode(sha256(s.encode("utf-8")).digest()).decode() + "'"
(dest / "index.html").write_text(html, encoding="utf-8")
(dest / "_headers").write_text(
    "/*\n"
    "  Content-Security-Policy: default-src 'none'; script-src " + digest(script) +
    "; style-src " + digest(style) +
    "; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\n"
    "  X-Content-Type-Options: nosniff\n"
    "  Referrer-Policy: no-referrer\n"
    "  Permissions-Policy: camera=(), microphone=(), geolocation=()\n",
    encoding="utf-8",
)
print("Static demo built: index.html + _headers")
