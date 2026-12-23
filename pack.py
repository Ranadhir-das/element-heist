from pathlib import Path
import re

p = Path("dist")
index_path = p / "index.html"
if not index_path.exists():
    raise SystemExit("dist/index.html missing; run `npm run build` first.")

css_files = sorted(p.glob("assets/*.css"))
js_files = sorted(p.glob("assets/*.js"))
if not css_files or not js_files:
    raise SystemExit("Built CSS/JS assets missing under dist/assets/.")

s = index_path.read_text(encoding="utf-8")
s = re.sub(r"<script\b[^>]*>.*?</script>", "", s, flags=re.DOTALL | re.IGNORECASE)
css = "\n".join(f.read_text(encoding="utf-8") for f in css_files)
s = re.sub(
    r'<link\b[^>]*rel=["\']?stylesheet["\']?[^>]*>',
    lambda _m: "<style>" + css + "</style>",
    s,
    count=1,
    flags=re.IGNORECASE,
)
s = re.sub(
    r'<link\b[^>]*rel=["\']?(?:stylesheet|modulepreload)["\']?[^>]*>',
    "",
    s,
    flags=re.IGNORECASE,
)

js = "\n".join(f.read_text(encoding="utf-8") for f in js_files)
js = re.sub(r"</script", r"<\\/script", js, flags=re.IGNORECASE)
notices = Path("Notices.txt").read_text(encoding="utf-8").replace("--", "- -")

out = s.replace(
    "</body>",
    "<script type=\"module\">"
    + js
    + "</script><!-- Third party notices\n"
    + notices
    + "-->\n</body>",
)
Path("ElementHeist.html").write_text(out, encoding="utf-8")
print(f"Wrote ElementHeist.html ({len(out):,} chars)")
