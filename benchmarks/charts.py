"""Draw the README images from benchmarks/results/*.json, so no number in a picture is typed by hand.

    python benchmarks/charts.py

It also writes social.svg and icon.svg. Render those two to PNG with a browser: assets/social.png is
1280x640 and .claude-plugin/icon.png is 512x512.
"""
import json, pathlib
from html import escape

ROOT = pathlib.Path(__file__).resolve().parent.parent
RESULTS = ROOT / "benchmarks" / "results"
FONT = "font-family=\"-apple-system,'Segoe UI','Noto Sans Thai','Leelawadee UI','Helvetica Neue',Arial,sans-serif\""
THEMES = {
    "light": dict(bg="#ffffff", ink="#191919", dim="#666666", line="#e4e4e4", a="#257de0", b="#f47230"),
    "dark": dict(bg="#0d1117", ink="#efefef", dim="#9c9c9c", line="#30363d", a="#338ced", b="#e76624"),
}


def text(x, y, s, size, fill, weight=400, anchor="start"):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{escape(s)}</text>'


def svg(w, h, body, t, title, radius=12):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" '
            f'aria-label="{escape(title, quote=True)}" {FONT}><title>{escape(title)}</title>'
            f'<rect width="{w}" height="{h}" rx="{radius}" fill="{t["bg"]}"/>' + "".join(body) + "</svg>\n")


def blocks(x, y, n, fill, pitch=21, size=17):
    return "".join(f'<rect x="{x + i * pitch}" y="{y}" width="{size}" height="{size}" rx="4" fill="{fill}"/>' for i in range(n))


def sentence_rows(tax, t, x, y):
    ex = tax["example"]
    out = []
    for lang, name, color, dy in (("en", "English", t["a"], 0), ("th", "ไทย", t["b"], 104)):
        n = ex[lang]["tokens"]
        out += [text(x, y + dy, ex[lang]["text"], 19, t["ink"]),
                blocks(x, y + dy + 16, n, color),
                text(x, y + dy + 57, f"{name}: {n} tokens", 15, t["dim"])]
    return out


def hero(tax, t):
    ratio = tax["example"]["th"]["tokens"] / tax["example"]["en"]["tokens"]
    body = [text(56, 76, f"Same rule. Same meaning. {ratio:.1f}x the tokens.", 34, t["ink"], 700), *sentence_rows(tax, t, 56, 136)]
    return svg(1140, 326, body, t, f"The same rule is {tax['example']['en']['tokens']} tokens in English and {tax['example']['th']['tokens']} in Thai on Claude")


def stats(ab, t, x, y, step):
    s = ab["summary"]
    change = lambda k: s["opennative"][k]["mean"] / s["baseline"][k]["mean"] - 1
    pct = lambda v: f"{'−' if v < 0 else '+'}{abs(v):.0%}"
    cells = [(pct(change("cost_usd")), "cost"), (pct(change("output_tokens")), "output tokens"), (pct(change("seconds")), "time"),
             (f"{s['opennative']['checks_passed']}/{s['opennative']['checks']}", "checks passed, same as without")]
    return [text(x + i * step, y, big, 46, t["ink"], 700) + text(x + i * step, y + 30, small, 16, t["dim"]) for i, (big, small) in enumerate(cells)]


def result(ab, t):
    return svg(1140, 150, stats(ab, t, 56, 78, 255), t, "OpenNative on Claude Opus: change in cost, output tokens and time, and checks passed")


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


def social(tax, ab, t):
    ratio = tax["example"]["th"]["tokens"] / tax["example"]["en"]["tokens"]
    body = [text(76, 96, "OpenNative", 30, t["b"], 700),
            text(76, 164, f"Same rule. Same meaning. {ratio:.1f}x the tokens.", 44, t["ink"], 700), *sentence_rows(tax, t, 76, 232),
            f'<line x1="76" x2="1204" y1="440" y2="440" stroke="{t["line"]}"/>', *stats(ab, t, 76, 520, 275),
            text(76, 600, f"A 7-prompt Thai coding session in Claude Code on Opus, mean of {ab['runs']} runs with and {ab['runs']} without", 17, t["dim"])]
    return svg(1280, 640, body, t, "OpenNative", radius=0)


def icon(t):
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#0d1117"/>'
            + "".join(f'<rect x="{96 + c * 84}" y="{112 + r * 84}" width="68" height="68" rx="16" fill="{t["b"]}"/>' for r in range(2) for c in range(4))
            + "".join(f'<rect x="{96 + c * 84}" y="332" width="68" height="68" rx="16" fill="{t["a"]}"/>' for c in range(3)) + "</svg>\n")


def main():
    tax = json.loads((RESULTS / "token-tax.json").read_text("utf-8"))
    ab = json.loads((RESULTS / "session-opus.json").read_text("utf-8"))
    out = ROOT / "assets"
    out.mkdir(exist_ok=True)
    for name, t in THEMES.items():
        for kind, body in (("hero", hero(tax, t)), ("result", result(ab, t)), ("languages", languages(tax, t))):
            (out / f"{kind}-{name}.svg").write_text(body, "utf-8", newline="\n")
    (out / "social.svg").write_text(social(tax, ab, THEMES["dark"]), "utf-8", newline="\n")
    (out / "icon.svg").write_text(icon(THEMES["dark"]), "utf-8", newline="\n")
    print("wrote", ", ".join(sorted(p.name for p in out.iterdir())))


if __name__ == "__main__":
    main()
