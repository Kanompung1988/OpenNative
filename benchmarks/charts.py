"""Draw the README charts from benchmarks/results/*.json, so no number in a picture is typed by hand.

    python benchmarks/charts.py

It also writes icon.svg, the source of .claude-plugin/icon.png (512x512). The other README pictures come
from assets/src/render.mjs.
"""
import json, pathlib
from html import escape
from itertools import accumulate

from split import split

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


def change(before, after):
    share = round(100 * (after / before - 1))
    return f"{'−' if share < 0 else '+' if share else ''}{abs(share)}%"


def result(ab, t):
    """Each measure as its change, over a pair of bars: without the plugin, then with it."""
    s, cols = ab["summary"], []
    for key, label, show in (("cost_usd", "Cost, translation included", lambda v: f"${v:.2f}"), ("output_tokens", "Tokens Claude writes", lambda v: f"{round(v, -1):,.0f}"),
                             ("reply_thai_chars", "Thai characters you read", lambda v: f"{round(v, -1):,.0f}")):
        cols.append((label, s["baseline"][key]["mean"], s["interpreter"][key]["mean"], show))
    body = []
    for i, (label, before, after, show) in enumerate(cols):
        x, full = 40 + i * 364, 230
        body += [text(x, 40, label, 17, t["dim"], 600), text(x - 2, 96, change(before, after), 50, t["ink"], 700)]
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


def growth(ab, t):
    """What a session has cost after each prompt, without the plugin and with it."""
    total = lambda arm: [0, *accumulate(p["claude_usd"] + p["translation"] for p in split([r for r in ab["rows"] if r["arm"] == arm]))]
    before, after = total("baseline"), total("interpreter")
    n, left, right, top, bottom = len(before) - 1, 92, 900, 96, 372
    step = .5
    high = step * -(-before[-1] // step)
    X, Y = lambda i: left + (right - left) * i / n, lambda v: bottom - (bottom - top) * v / high
    body = [text(40, 44, f"What one session has cost after each of {n} prompts", 21, t["ink"], 700), text(40, 70, f"Claude Opus 5.6, mean of {ab['runs']} sessions on each side, translation included", 14, t["dim"])]
    for k in range(round(high / step) + 1):
        body += [f'<line x1="{left}" x2="{right}" y1="{Y(k * step):.1f}" y2="{Y(k * step):.1f}" stroke="{t["line"]}"/>', text(left - 12, round(Y(k * step) + 5, 1), f"${k * step:.2f}", 14, t["dim"], anchor="end")]
    line = lambda v: "M" + "L".join(f"{X(i):.1f} {Y(y):.1f}" for i, y in enumerate(v))
    saved = {i: 1 - after[i] / before[i] for i in range(10, n + 1, 10)}
    for i, share in saved.items():
        body += [f'<line x1="{X(i):.1f}" x2="{X(i):.1f}" y1="{Y(before[i]) + 7:.1f}" y2="{Y(after[i]) - 7:.1f}" stroke="{t["dim"]}" stroke-width="1.5" stroke-dasharray="3 3"/>',
                 text(round(X(i), 1), bottom + 24, f"{i} prompts", 14, t["dim"], anchor="middle"),
                 text(round(X(i), 1), bottom + 46, f"−{share:.0%}", 17, t["ink"], 700, anchor="middle")]
    for v, stroke, name in ((before, t["dim"], "Without OpenNative"), (after, t["b"], "With OpenNative")):
        body += [f'<path d="{line(v)}" fill="none" stroke="{stroke}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>',
                 *(f'<circle cx="{X(i):.1f}" cy="{Y(v[i]):.1f}" r="4.5" fill="{stroke}" stroke="{t["bg"]}" stroke-width="2"/>' for i in saved),
                 text(right + 16, round(Y(v[-1]) - 2, 1), f"${v[-1]:.2f}", 22, t["ink"], 700), text(right + 16, round(Y(v[-1]) + 18, 1), name, 15, t["dim"])]
    title = "; ".join(f"after {i} prompts ${before[i]:.2f} without and ${after[i]:.2f} with, {share:.0%} less" for i, share in saved.items())
    return svg(1140, bottom + 68, body, t, f"Cost of a session as it grows: {title}")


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
    long = json.loads((RESULTS / "session-long-opus-interpreter.json").read_text("utf-8"))
    out = ROOT / "assets"
    out.mkdir(exist_ok=True)
    for name, t in THEMES.items():
        for kind, body in (("result", result(long, t)), ("growth", growth(long, t)), ("languages", languages(tax, t))):
            (out / f"{kind}-{name}.svg").write_text(body, "utf-8", newline="\n")
    (out / "icon.svg").write_text(icon(THEMES["dark"]), "utf-8", newline="\n")
    print("wrote", ", ".join(sorted(p.name for p in out.iterdir())))


if __name__ == "__main__":
    main()
