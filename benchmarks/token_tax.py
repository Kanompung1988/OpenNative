"""Measure the token tax: how many more tokens the same text costs outside English.

Every number comes from a real tokenizer or from billed usage. Nothing is estimated.
  - Open models: the tokenizer files each lab publishes on Hugging Face.
  - Claude: `claude -p` reports billed input tokens; we subtract an empty-prompt run.
  - Text: NTREX-128, the same news text professionally translated into 128 languages.

    pip install tokenizers tiktoken regex
    python benchmarks/token_tax.py             # open models + Claude
    python benchmarks/token_tax.py --no-claude # open models only, no usage spent
"""
import argparse, base64, concurrent.futures as cf, datetime, json, os, pathlib, re, shutil
import subprocess, sys, tempfile, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent
CACHE = pathlib.Path(tempfile.gettempdir()) / "opennative-bench"
NTREX = "https://raw.githubusercontent.com/MicrosoftTranslator/NTREX/main/NTREX-128/newstest2019-"
LANGS = {
    "th": ("Thai", "tha"), "ja": ("Japanese", "jpn"), "zh": ("Chinese", "zho-CN"),
    "ko": ("Korean", "kor"), "vi": ("Vietnamese", "vie"), "hi": ("Hindi", "hin"),
    "ar": ("Arabic", "arb"), "ru": ("Russian", "rus"), "es": ("Spanish", "spa"),
    "my": ("Burmese", "mya"), "km": ("Khmer", "khm"), "lo": ("Lao", "lao"),
}
OPEN_MODELS = {
    "gpt-oss-120b": "openai/gpt-oss-120b",
    "DeepSeek V4.1 Flash": "deepseek-ai/DeepSeek-V4.1-Flash-1214",
    "Qwen4 35B": "Qwen/Qwen4-35B-A3B",
    "GLM-5.4": "zai-org/GLM-5.4",
    "Kimi K3.1 Pro": "moonshotai/Kimi-K3.1-Pro",
    "MiniMax M3.1 Flash": "MiniMaxAI/MiniMax-M3.1-Flash",
    "Mistral Large 4": "mistralai/Mistral-Large-4-1T-A52B",
}
SCRIPTS = {  # characters that count as text in the language; Vietnamese is Latin script, so all of it does
    "th": r"\p{Thai}", "ja": r"[\p{Hiragana}\p{Katakana}\p{Han}]", "zh": r"\p{Han}", "ko": r"\p{Hangul}",
    "vi": r"[\s\S]", "hi": r"\p{Devanagari}", "ar": r"\p{Arabic}", "ru": r"\p{Cyrillic}", "es": r"[\s\S]",
    "my": r"\p{Myanmar}", "km": r"\p{Khmer}", "lo": r"\p{Lao}",
}
EXAMPLE = {
    "en": "Never edit a merged migration file, create a new one instead",
    "th": "ห้ามแก้ไฟล์ migration ที่ merge แล้ว ให้สร้างไฟล์ใหม่แทน",
}
CLAUDE_MODELS = {
    "Claude Opus 5.6": "claude-opus-5-6",
    "Claude Sonnet 5.6": "claude-sonnet-5-6",
    "Claude Haiku 5.5": "claude-haiku-5-5",
}


def fetch(url, name):
    path = CACHE / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(url, headers={"User-Agent": "curl/8"})
        data = urllib.request.urlopen(req, timeout=60).read()
        part = path.with_suffix(path.suffix + ".part")
        part.write_bytes(data)
        part.replace(path)
    return path


def corpus(sentences):
    def one(item):
        lang, code = item
        kind = "src" if lang == "en" else "ref"
        text = fetch(f"{NTREX}{kind}.{code}.txt", f"ntrex-{lang}.txt").read_text("utf-8")
        return lang, "\n".join(text.splitlines()[:sentences])
    items = [("en", "eng")] + [(k, v[1]) for k, v in LANGS.items()]
    with cf.ThreadPoolExecutor(8) as ex:
        return dict(ex.map(one, items))


def open_counter(repo):
    slug = repo.replace("/", "--")
    base = f"https://huggingface.co/{repo}/resolve/main/"
    errors = []
    try:
        from tokenizers import Tokenizer
        tok = Tokenizer.from_file(str(fetch(base + "tokenizer.json", slug + ".json")))
        return lambda s: len(tok.encode(s, add_special_tokens=False).ids)
    except Exception as e:
        errors.append(f"tokenizer.json: {e}")
    try:
        import tiktoken
        raw = fetch(base + "tiktoken.model", slug + ".tiktoken").read_bytes()
        ranks = {base64.b64decode(t): int(r) for t, r in (l.split() for l in raw.splitlines() if l)}
        pat = r"[\p{Han}]+|[^\r\n\p{L}\p{N}]?[\p{Lu}\p{Lt}\p{Lm}\p{Lo}\p{M}&&[^\p{Han}]]*[\p{Ll}\p{Lm}\p{Lo}\p{M}&&[^\p{Han}]]+(?i:'s|'t|'re|'ve|'m|'ll|'d)?|[^\r\n\p{L}\p{N}]?[\p{Lu}\p{Lt}\p{Lm}\p{Lo}\p{M}&&[^\p{Han}]]+[\p{Ll}\p{Lm}\p{Lo}\p{M}&&[^\p{Han}]]*(?i:'s|'t|'re|'ve|'m|'ll|'d)?|\p{N}{1,3}| ?[^\s\p{L}\p{N}]+[\r\n]*|\s*[\r\n]+|\s+(?!\S)|\s+"
        enc = tiktoken.Encoding(slug, pat_str=pat, mergeable_ranks=ranks, special_tokens={})
        return lambda s: len(enc.encode(s, disallowed_special=()))
    except Exception as e:
        errors.append(f"tiktoken.model: {e}")
    raise RuntimeError("; ".join(errors))


def claude_input_tokens(model, text):
    cmd = [shutil.which("claude"), "-p", "--model", model, "--output-format", "json", "--tools", "",
           "--system-prompt", "Reply with: ok", "--setting-sources", "", "--strict-mcp-config",
           "--no-session-persistence", "--disable-slash-commands"]
    cwd = CACHE / "empty"  # the same folder every time, because its path is part of what gets counted
    cwd.mkdir(parents=True, exist_ok=True)
    out = subprocess.run(cmd, input=("Reply with: ok\n" + text).encode(), capture_output=True, cwd=cwd, timeout=120)
    data = json.loads(out.stdout)
    if data.get("is_error"):
        raise RuntimeError(data.get("result"))
    u = data["usage"]
    return u["input_tokens"] + u["cache_creation_input_tokens"] + u["cache_read_input_tokens"]


def sizes(model):
    """What the plugin's own rules, the compile example and one interpreted reply cost, as the agent sees them."""
    repo = ROOT.parent
    read = lambda f: (repo / f).read_text("utf-8").replace("\r\n", "\n")
    event = {"hook_event_name": "UserPromptSubmit", "session_id": "size", "prompt": EXAMPLE["th"]}
    with tempfile.TemporaryDirectory() as state:
        hook = subprocess.run(["node", str(repo / "hooks/opennative.mjs")], input=json.dumps(event).encode(),
                              capture_output=True, check=True, env={**os.environ, "OPENNATIVE_INTERPRETER": "", "CLAUDE_PLUGIN_DATA": state})
    interpreter = re.search(r"const RULES = \(language\) => `(.*?)`;", read("hooks/interpreter.js"), re.S).group(1)
    rows = json.loads((ROOT / "results" / "session-2-opus-interpreter.json").read_text("utf-8"))["rows"]
    session = next(r for r in rows if r["arm"] == "interpreter" and r["run"] == 3)
    texts = {
        # The reply in assets/screen.png: what Claude wrote, and the same reply as the person reads it.
        "reply_stored": session["replies_stored"][1], "reply_screen": session["replies"][1],
        "interpreter_rules": interpreter.replace("${language}", "Thai"),
        "rules": json.loads(hook.stdout)["hookSpecificOutput"]["additionalContext"],
        "compile_source": read("examples/compile/CLAUDE.th.md"),
        # Claude Code strips HTML comments from CLAUDE.md, so the build's header is not counted.
        "compile_build": re.sub(r"<!--.*?-->\s*", "", read("examples/compile/CLAUDE.md"), flags=re.S),
    }
    with cf.ThreadPoolExecutor(4) as ex:
        empty, *got = ex.map(lambda t: claude_input_tokens(model, t), ["", *texts.values()])
    return {k: v - empty for k, v in zip(texts, got)}


def rates(texts, row):
    """Tokens per character, for estimating text when no tokenizer is at hand (the skill's script uses these)."""
    import regex
    en = row["en"] / len(texts["en"])
    out = {"en": round(en, 3)}
    for lang, script in SCRIPTS.items():
        native = len(regex.findall(script, texts[lang]))
        out[lang] = round((row[lang] - en * (len(texts[lang]) - native)) / native, 3)
    return out


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sentences", type=int, default=100)
    ap.add_argument("--no-claude", action="store_true")
    ap.add_argument("--out", default=str(ROOT / "results" / "token-tax.json"))
    a = ap.parse_args()

    texts = corpus(a.sentences)
    counts, skipped = {}, {}

    def run_open(item):
        name, repo = item
        try:
            count = open_counter(repo)
            return name, {k: count(t) for k, t in texts.items()}, None
        except Exception as e:
            return name, None, str(e)[:300]
    with cf.ThreadPoolExecutor(4) as ex:
        for name, row, err in ex.map(run_open, OPEN_MODELS.items()):
            if row: counts[name] = row
            else: skipped[name] = err

    example, size = {}, {}
    if not a.no_claude and shutil.which("claude"):
        jobs = [(n, m, k, t) for n, m in CLAUDE_MODELS.items() for k, t in [("", ""), *texts.items()]]
        with cf.ThreadPoolExecutor(6) as ex:
            got = list(ex.map(lambda j: claude_input_tokens(j[1], j[3]), jobs))
        raw = {}
        for (n, _, k, _), v in zip(jobs, got):
            raw.setdefault(n, {})[k] = v
        for n, row in raw.items():
            counts[n] = {k: v - row[""] for k, v in row.items() if k}
        model = next(iter(CLAUDE_MODELS))
        empty = raw[model][""]
        example = {k: {"text": t, "tokens": claude_input_tokens(CLAUDE_MODELS[model], t) - empty} for k, t in EXAMPLE.items()}
        size = sizes(CLAUDE_MODELS[model])

    result = {
        "date": datetime.date.today().isoformat(),
        "corpus": f"NTREX-128, first {a.sentences} sentences",
        "languages": {k: v[0] for k, v in LANGS.items()},
        "tokens": counts,
        "tax": {m: {k: round(row[k] / row["en"], 2) for k in LANGS} for m, row in counts.items()},
        "tokens_per_character": {m: rates(texts, counts[m]) for m in CLAUDE_MODELS if m in counts},
        "example": example,
        "sizes": size,
        "skipped": skipped,
    }
    out = pathlib.Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", "utf-8")
    print(f"{'tokens vs English':22}" + "".join(f"{k:>7}" for k in LANGS))
    for m, row in result["tax"].items():
        print(f"{m:22}" + "".join(f"{row[k]:>6.2f}x" for k in LANGS))
    for m, e in skipped.items():
        print(f"skipped {m}: {e}")


if __name__ == "__main__":
    main()
