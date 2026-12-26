"""A/B test: a Thai coding session in Claude Code, with and without OpenNative.

Four sessions, each a small project with a list of prompts:
  session       JavaScript, 7 prompts. The skill was tuned on this one.
  session-2     Python, 6 prompts. Written after the skill was finished.
  session-long  Python, 30 prompts, to see what happens as the conversation grows.
  session-ask   the same project, 9 prompts that are nearly all questions, plans and Thai text to write.
The interpreter's rule about length was tuned on replies from the first three. session-2 also exists in Korean and
Vietnamese: --language ko or vi.

Four arms:
  baseline     no plugin
  brief        no plugin, only the instruction people would try first: answer briefly
  opennative   the skill's rules, as they load where the interpreter can't run
  interpreter  Claude replies in English and a small model translates. Its cost is in the total
Every arm makes one short call first, so no run pays for filling an empty prompt cache.
Every run gets a fresh folder and a fresh session with your own settings switched off. A script, not a
model, decides whether the work is correct. Tokens and cost are what Claude Code reports, in total and for
each prompt.

    python benchmarks/ab.py --session session-2 --runs 5    # real usage: 20 sessions, about 5 minutes
"""
import argparse, concurrent.futures as cf, datetime, json, os, pathlib, re, shutil, statistics as st
import subprocess, sys, tempfile, time

HERE = pathlib.Path(__file__).resolve().parent
BRIEF = "ตอบสั้นๆ กระชับ เป็นภาษาไทย"
THAI = re.compile(r"[\u0E00-\u0E7F]")
LETTERS = {"th": THAI, "ko": re.compile(r"[\uAC00-\uD7A3]"), "vi": re.compile(r"[^\W\d_]")}
CODE = re.compile(r"```.*?```|`[^`\n]*`", re.S)
FILES = {"session-ask": "session-long"}  # a session without a project of its own
USAGE = {"input": "inputTokens", "cache_write": "cacheCreationInputTokens", "cache_read": "cacheReadInputTokens", "output": "outputTokens"}
LOCAL_PATH = re.compile(r"(?:[A-Za-z]:[\\/]|/)(?:Users|home|tmp|var|private)[\\/](?:[^\s`'\")\]]*[\\/])?")
ARMS = ["baseline", "brief", "opennative", "interpreter"]


def command(arm, a):
    cmd = [shutil.which("claude"), "-p", "--model", a.model, "--verbose",
           "--input-format", "stream-json", "--output-format", "stream-json", "--include-partial-messages",
           "--setting-sources", "", "--strict-mcp-config", "--no-session-persistence",
           "--permission-mode", "acceptEdits",
           "--allowedTools", "Bash(node *)", "Bash(python *)", "Bash(cd *)", "Bash(ls *)", "Bash(cat *)",
           "PowerShell(node *)", "PowerShell(python *)"]
    if arm in ("opennative", "interpreter"):
        cmd += ["--plugin-dir", a.plugin_dir]
    if arm == "brief":
        cmd += ["--append-system-prompt", BRIEF]
    # The second one is a marker that a session with its own interpreter on would pass down to these.
    return cmd, {**os.environ, "OPENNATIVE_HEADLESS": "1" if arm == "interpreter" else "", "OPENNATIVE_INTERPRETER": ""}


def warm(arm, a):
    cmd, env = command(arm, a)
    message = {"type": "user", "message": {"role": "user", "content": "สวัสดี"}}
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        subprocess.run(cmd, input=json.dumps(message).encode() + b"\n", cwd=tmp, env=env, capture_output=True, timeout=120)


def run(job):
    arm, i, a = job
    session = HERE / a.session
    other = "" if a.language == "th" else f".{a.language}"
    prompts = [p.strip() for p in (session / f"prompts{other}.txt").read_text("utf-8").split("\n---\n")]
    check = next(session.glob("check.*"))
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        tmp = pathlib.Path(tmp)
        work = tmp / "app"
        shutil.copytree(HERE / FILES.get(a.session, a.session) / "files", work, ignore=shutil.ignore_patterns("__pycache__"))
        if other:
            for file in [f for f in work.rglob("*") if f.is_file()]:
                text = file.read_text("utf-8")
                for thai, native in a.words["files"].items():
                    text = text.replace(thai, native)
                file.write_text(text, "utf-8", newline="\n")
        cmd, env = command(arm, a)
        started = time.time()
        turns, shown, thai_hidden, plugins = [], [], 0, []
        with open(tmp / "stderr.txt", "wb") as err:
            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=err, cwd=work, env=env)
            for prompt in prompts:
                message = {"type": "user", "message": {"role": "user", "content": prompt}}
                proc.stdin.write(json.dumps(message).encode() + b"\n")
                proc.stdin.flush()
                text = ""  # what the screen shows of the latest message, which the interpreter has translated
                for line in proc.stdout:
                    e = json.loads(line)
                    if e["type"] == "system" and e.get("subtype") == "init":
                        plugins = [x["name"] for x in e.get("plugins", [])]
                    if e["type"] == "stream_event" and not e.get("parent_tool_use_id"):
                        if e["event"]["type"] == "message_start":
                            text = ""
                        text += e["event"].get("delta", {}).get("text") or ""
                    if e["type"] == "assistant":
                        for b in e["message"]["content"]:
                            if b["type"] == "tool_use":
                                thai_hidden += len(THAI.findall(json.dumps(b["input"], ensure_ascii=False)))
                    if e["type"] == "result":
                        turns.append(e)
                        shown.append(text or e.get("result") or "")
                        break
            proc.stdin.close()
            proc.wait(timeout=60)
        if len(turns) != len(prompts):
            raise RuntimeError(f"{arm} run {i} ended after {len(turns)} prompts: {(tmp / 'stderr.txt').read_text('utf-8', 'replace')[-500:]}")
        if ("opennative" in plugins) != (arm in ("opennative", "interpreter")):
            raise RuntimeError(f"{arm} run {i} had these plugins: {plugins}")
        # Results are published, so keep local paths out of them.
        replies = [LOCAL_PATH.sub("<temp>/", t) for t in shown]
        (tmp / "replies.json").write_text(json.dumps(replies), "utf-8")
        checks = subprocess.run([sys.executable if check.suffix == ".py" else "node", str(check), str(tmp / "replies.json"), a.language], cwd=work,
                                capture_output=True, timeout=60).stdout.decode("utf-8").splitlines()
        if a.keep:
            shutil.copytree(work, pathlib.Path(a.keep) / f"{arm}-{i}", dirs_exist_ok=True)
    used = lambda k: sum(t["usage"][k] for t in turns)
    main = next((m for m in turns[0]["modelUsage"] if a.model in m), "")
    others = sum(u["costUSD"] for m, u in turns[-1]["modelUsage"].items() if m != main)
    # Claude Code reports running totals, so what one prompt cost is the difference.
    totals = [{**{k: t["modelUsage"].get(main, {}).get(name, 0) for k, name in USAGE.items()},
               "claude_usd": t["modelUsage"].get(main, {}).get("costUSD", 0),
               "translation_usd": sum(u["costUSD"] for m, u in t["modelUsage"].items() if m != main)} for t in turns]
    by_prompt = [{**{k: round(now[k] - before.get(k, 0), 6) for k in now}, "requests": t["num_turns"]}
                 for t, now, before in zip(turns, totals, [{}, *totals])]
    return {
        "arm": arm, "run": i,
        "passed": sum(c.startswith("ok ") for c in checks), "checks": len(checks),
        "failures": [c for c in checks if not c.startswith("ok ")],
        "cost_usd": round(turns[-1]["total_cost_usd"], 4),
        "other_models_usd": round(others, 4),
        "output_tokens": used("output_tokens"),
        "input_tokens": used("input_tokens") + used("cache_creation_input_tokens") + used("cache_read_input_tokens"),
        "cache_write_first": turns[0]["usage"]["cache_creation_input_tokens"],
        a.read: sum(len(LETTERS[a.language].findall(r if a.language == "th" else CODE.sub("", r))) for r in replies),
        "tool_thai_chars": thai_hidden,
        "seconds": round(time.time() - started, 1),
        "by_prompt": by_prompt,
        "replies": replies,
        **({"replies_stored": [LOCAL_PATH.sub("<temp>/", t.get("result") or "") for t in turns]} if arm == "interpreter" else {}),
    }


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--session", default="session", choices=["session", "session-2", "session-long", "session-ask"])
    ap.add_argument("--language", default="th", choices=list(LETTERS), help="th, or a language session-2 has prompts in")
    ap.add_argument("--arms", nargs="+", default=ARMS, choices=ARMS)
    ap.add_argument("--plugin-dir", default=str(HERE.parent), help="the copy of the plugin to test")
    ap.add_argument("--model", default="opus")
    ap.add_argument("--runs", type=int, default=5)
    ap.add_argument("--jobs", type=int, default=8)
    ap.add_argument("--out", default="")
    ap.add_argument("--keep", default="", help="a folder to copy the finished projects to")
    a = ap.parse_args()
    a.words = {"name": "thai"} if a.language == "th" else json.loads((HERE / a.session / "languages.json").read_text("utf-8"))[a.language]
    a.read = f"reply_{a.words['name']}_chars"
    with cf.ThreadPoolExecutor(a.jobs) as ex:
        list(ex.map(lambda arm: warm(arm, a), a.arms))
        rows = list(ex.map(run, [(arm, i, a) for i in range(a.runs) for arm in a.arms]))

    keys = ["cost_usd", "output_tokens", "input_tokens", a.read, "tool_thai_chars", "seconds"]
    pick = lambda arm, k: [r[k] for r in rows if r["arm"] == arm]
    summary = {arm: {"checks_passed": sum(pick(arm, "passed")), "checks": sum(pick(arm, "checks")),
                     **{k: {"mean": round(st.mean(pick(arm, k)), 4), "min": min(pick(arm, k)), "max": max(pick(arm, k))}
                        for k in keys}} for arm in a.arms}
    print(f"{a.session}, {a.language}, {a.model}, {a.runs} sessions per arm. Mean, lowest-highest, change from {a.arms[0]}\n")
    print(f"{'':18}" + "".join(f"{x:>32}" for x in a.arms))
    print(f"{'checks passed':18}" + "".join(f"{summary[x]['checks_passed']}/{summary[x]['checks']}".rjust(32) for x in a.arms))
    for k in keys:
        base = summary[a.arms[0]][k]["mean"]
        cell = lambda s: f"{s['mean']:,.4g} ({s['min']:,.4g}-{s['max']:,.4g}) {(s['mean'] / base - 1) if base else 0:+.0%}"
        print(f"{k:18}" + "".join(f"{cell(summary[x][k]):>32}" for x in a.arms))
    for r in rows:
        for f in r["failures"]:
            print(r["arm"], r["run"], f)
    if a.out:
        os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
        pathlib.Path(a.out).write_text(json.dumps({"date": datetime.date.today().isoformat(), "session": a.session, "language": a.language, "model": a.model,
            "runs": a.runs, "summary": summary, "rows": rows}, ensure_ascii=False, indent=1) + "\n", "utf-8")


if __name__ == "__main__":
    main()
