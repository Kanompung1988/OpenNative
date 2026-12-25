"""Draw the README charts from benchmarks/results/*.json, so no number in a picture is typed by hand.

    python benchmarks/charts.py

It also writes icon.svg, the source of .claude-plugin/icon.png (512x512). The other README pictures come
from assets/src/render.mjs.
"""
import json, pathlib
from html import escape

ROOT = pathlib.Path(__file__).resolve().parent.parent
RESULTS = ROOT / "benchmarks" / "results"
FONT = "font-family=\"-apple-system,'Segoe UI','Noto Sans Thai','Leelawadee UI','Helvetica Neue',Arial,sans-serif\""
THEMES = {
    "light": dict(bg="#ffffff", ink="#191919", dim="#666666", line="#e4e4e4", muted="#c9c5bf", a="#257de0", b="#f47230"),
    "dark": dict(bg="#0d1117", ink="#efefef", dim="#9c9c9c", line="#30363d", muted="#4a505a", a="#338ced", b="#e76624"),
}


def text(x, y, s, size, fill, weight=400, anchor="start"):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{escape(s)}</text>'


def svg(w, h, body, t, title, radius=12):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" '
            f'aria-label="{escape(title, quote=True)}" {FONT}><title>{escape(title)}</title>'
            f'<rect width="{w}" height="{h}" rx="{radius}" fill="{t["bg"]}"/>' + "".join(body) + "</svg>\n")


def result(ab, t):
    """Each measure as its change, over a pair of bars: without the plugin, then with it."""
    s, cols = ab["summary"], []
    for key, label, show in (("cost_usd", "Cost, translation included", lambda v: f"${v:.2f}"), ("output_tokens", "Tokens Claude writes", lambda v: f"{round(v, -1):,.0f}"),
                             ("reply_thai_chars", "Thai characters you read", lambda v: f"{round(v, -1):,.0f}")):
        cols.append((label, s["baseline"][key]["mean"], s["interpreter"][key]["mean"], show))
    body = []
    for i, (label, before, after, show) in enumerate(cols):
        x, full = 40 + i * 364, 230
        body += [text(x, 40, label, 17, t["dim"], 600), text(x - 2, 96, f"{'−' if after < before else '+'}{abs(1 - after / before):.0%}", 50, t["ink"], 700)]
        for y, v, fill, ink in ((124, before, t["muted"], t["dim"]), (156, after, t["b"], t["ink"])):
            w = full * v / max(before, after)
            body += [f'<path d="M{x} {y}h{w - 5:.1f}a5 5 0 0 1 5 5v12a5 5 0 0 1 -5 5h-{w - 5:.1f}z" fill="{fill}"/>', text(x + w + 10, y + 17, show(v), 16, ink, 600)]
    y = 216
    for x, name, fill in ((40, "Without OpenNative", t["muted"]), (222, "With OpenNative", t["b"])):
        body += [f'<rect x="{x}" y="{y - 11}" width="13" height="13" rx="3" fill="{fill}"/>', text(x + 21, y, name, 15, t["dim"])]
    passed = lambda arm: f"{s[arm]['checks_passed']}/{s[arm]['checks']}"
    body.append(text(1100, y, f"Checks passed: {passed('baseline')} without, {passed('interpreter')} with", 15, t["dim"], anchor="end"))
    title = ", ".join(f"{l} {show(b)} without and {show(a)} with" for l, b, a, show in cols)
    return svg(1140, 240, body, t, f"OpenNative on Claude Opus, mean of {ab['runs']} runs: {title}")


def languages(tax, t):
    model = "Claude Opus 5.6"
    rows = sorted(((tax["languages"][k], v) for k, v in tax["tax"][model].items()), key=lambda r: -r[1])
    left, top, pitch, scale = 160, 104, 32, 880 / rows[0][1]
    bottom = top + pitch * len(rows)
    body = [text(40, 44, "Tokens for the same text, compared with English", 21, t["ink"], 700),
            text(40, 70, f"{model}, {tax['corpus']}", 14, t["dim"])]
    for i, (name, v) in enumerate(rows):
        y, w = top + i * pitch, v * scale
        body += [text(left - 14, y + 15, name, 15, t["ink"], anchor="end"),
                 f'<path d="M{left} {y}h{w - 4:.1f}a4 4 0 0 1 4 4v12a4 4 0 0 1 -4 4h-{w - 4:.1f}z" fill="{t["a"]}"/>',
                 text(left + w + 9, y + 15, f"{v:.2f}x", 15, t["ink"], 600)]
    x = left + scale
    body += [f'<line x1="{left}" x2="{left}" y1="{top - 6}" y2="{bottom}" stroke="{t["line"]}"/>',
             f'<line x1="{x:.1f}" x2="{x:.1f}" y1="{top - 6}" y2="{bottom}" stroke="{t["dim"]}" stroke-width="1.5" stroke-dasharray="6 4"/>',
             text(round(x, 1), bottom + 20, "English = 1x", 14, t["dim"], anchor="middle")]
    return svg(1140, bottom + 40, body, t, "Token tax by language on Claude: " + ", ".join(f"{n} {v}x" for n, v in rows))


def icon(t):
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#0d1117"/>'
            + "".join(f'<rect x="{96 + c * 84}" y="{112 + r * 84}" width="68" height="68" rx="16" fill="{t["b"]}"/>' for r in range(2) for c in range(4))
            + "".join(f'<rect x="{96 + c * 84}" y="332" width="68" height="68" rx="16" fill="{t["a"]}"/>' for c in range(3)) + "</svg>\n")


def main():
    tax = json.loads((RESULTS / "token-tax.json").read_text("utf-8"))
    ab = json.loads((RESULTS / "session-2-opus-interpreter.json").read_text("utf-8"))
    out = ROOT / "assets"
    out.mkdir(exist_ok=True)
    for name, t in THEMES.items():
        for kind, body in (("result", result(ab, t)), ("languages", languages(tax, t))):
            (out / f"{kind}-{name}.svg").write_text(body, "utf-8", newline="\n")
    (out / "icon.svg").write_text(icon(THEMES["dark"]), "utf-8", newline="\n")
    print("wrote", ", ".join(sorted(p.name for p in out.iterdir())))


if __name__ == "__main__":
    main()
