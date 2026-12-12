"""Assemble the offline simulation from checked-in data, shaders and source modules."""
import json
from pathlib import Path

SRC = Path(__file__).resolve().parent
OUTPUT = SRC.parent / "outputs" / "Horizon.html"


def read(name):
    return (SRC / name).read_text(encoding="utf-8-sig")


def inject(source, marker, text):
    if source.count(marker) != 1:
        raise ValueError(f"Expected one {marker!r} marker")
    return source.replace(marker, text)


def build():
    # Keep the original MIT notice. The bundled UMD file starts with a legacy
    # distribution warning on its own line. The remaining code is the library.
    vendor = "vendor/three/"
    warning, library = read(vendor + "build/three.min.js").split("\n", 1)
    if not warning.startswith("console.warn("):
        raise ValueError("Check the Three.js bundle format before upgrading it")
    prelude = "/*\n" + read(vendor + "LICENSE") + "*/;\nvoid " + library + ";\n"

    noise = read("noise.glsl")
    shaders = {
        "skyShader": inject(read("sky.frag"), "/*noise*/", noise),
        "weatherShader": inject(read("weather.frag"), "/*noise*/", noise),
        "starsShader": read("stars.frag"),
        "traceShader": inject(read("trace.frag"), "/*rays*/", read("rays.glsl")),
    }
    shader_code = ", ".join(name + "=" + json.dumps(text) for name, text in shaders.items())
    modules = [
        "(()=>{",
        read("physics.js"),
        read("mesh.js"),
        read("optics.js"),
        "const " + shader_code + ";",
        inject(read("render.js"), "/*spacing*/", read("spacing.js")),
    ]
    for module in ("hud", "hangar", "score", "performance", "convergence", "ui", "main"):
        modules.append(read(module + ".js"))
    modules.append("})();")
    script = prelude + "\n".join(modules)
    html = inject(read("index.html"), "<!--code-->", "<script>\n" + script + "\n</script>")
    html = inject(html, "/*style*/", read("style.css"))
    # The recorded benchmark identifies this file by the hash of its CRLF bytes.
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_bytes(html.replace("\n", "\r\n").encode("utf-8"))
    print(f"Built {OUTPUT.name} ({OUTPUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    build()
