"""Rebuilds index.html from src/. Run: python3 build.py"""
import json, pathlib
src = pathlib.Path(__file__).parent / "src"
levels = json.loads((src / "levels.json").read_text())
out = (src / "shell.html").read_text() + "<script>\nconst LEVELS=" + json.dumps(levels, separators=(",", ":")) + ";\n" + (src / "logic.js").read_text() + "</script>\n</body>\n</html>\n"
(pathlib.Path(__file__).parent / "index.html").write_text(out)
print("index.html written,", len(out), "bytes,", len(levels), "levels")
