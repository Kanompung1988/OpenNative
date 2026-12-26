"""Where the saving in an A/B result comes from, and how it grows prompt by prompt.

    python benchmarks/split.py benchmarks/results/session-long-opus-interpreter.json
"""
import argparse, json, pathlib, statistics as st, sys

# US dollars per million tokens for Claude Opus 5.6 and Sonnet 5.6. Claude Code keeps the conversation in the one-hour cache.
PRICES = {
    "opus": {"input": 4, "cache_write": 8, "cache_read": .2, "output": 20},
    "sonnet": {"input": 2, "cache_write": 4, "cache_read": .1, "output": 10},
}


def split(rows, prices=PRICES["opus"]):
    """The mean dollars per prompt, by kind."""
    out = []
    for prompt in zip(*(r["by_prompt"] for r in rows)):
        mean = lambda k: st.mean(p[k] for p in prompt)
        out.append({**{k: mean(k) * usd / 1e6 for k, usd in prices.items()}, "translation": mean("translation_usd"), "claude_usd": mean("claude_usd")})
    return out


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("result")
    ap.add_argument("--every", type=int, default=5, help="show every this many prompts")
    a = ap.parse_args()
    d = json.loads(pathlib.Path(a.result).read_text("utf-8"))
    prices = PRICES[d["model"]]
    arms = {arm: split([r for r in d["rows"] if r["arm"] == arm], prices) for arm in d["summary"]}
    for arm, prompts in arms.items():
        priced, billed = (sum(sum(p[k] for k in keys) for p in prompts) for keys in (prices, ["claude_usd"]))
        print(f"{arm}: ${billed:.4f} for Claude, ${priced:.4f} from the price list ({priced / billed - 1:+.1%})")
    base, *others = arms
    for arm in others:
        print(f"\n{arm} against {base}: US cents saved so far\n{'prompts':>8}{'output':>9}{'history':>9}{'translation':>13}{'total':>8}{'of the cost':>13}")
        for n in sorted({*range(a.every, len(arms[arm]) + 1, a.every), len(arms[arm])}):
            saved = lambda *keys: 100 * sum(arms[base][i][k] - arms[arm][i][k] for i in range(n) for k in keys)
            total = saved("claude_usd", "translation")
            spent = 100 * sum(arms[base][i][k] for i in range(n) for k in ("claude_usd", "translation"))
            print(f"{n:>8}{saved('output'):>9.1f}{saved('input', 'cache_write', 'cache_read'):>9.1f}{saved('translation'):>13.1f}{total:>8.1f}{total / spent:>13.0%}")


if __name__ == "__main__":
    main()
