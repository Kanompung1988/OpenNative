"""A/B test: one Thai coding session in Claude Code, with and without OpenNative.

The session is seven prompts in a small project (session/prompts.txt): questions, bug fixes, a feature
and a summary. Every run gets a fresh folder and a fresh session with your own settings switched off.
A script, not a model, decides whether the work is correct. Tokens and cost are what Claude Code reports.

    python benchmarks/ab.py --model opus --runs 5       # real usage: 10 sessions, about 5 minutes
"""
import argparse, concurrent.futures as cf, datetime, json, os, pathlib, re, shutil, statistics as st
import subprocess, sys, tempfile, time

HERE = pathlib.Path(__file__).resolve().parent
SESSION = HERE / "session"
PROMPTS = [p.strip() for p in (SESSION / "prompts.txt").read_text("utf-8").split("\n---\n")]
THAI = re.compile(r"[\u0E00-\u0E7F]")
LOCAL_PATH = re.compile(r"(?:[A-Za-z]:[\\/]|/)(?:Users|home|tmp|var|private)[\\/](?:[^\s`'\")\]]*[\\/])?")
ARMS = ["baseline", "opennative"]


def run(job):
    arm, model, i = job
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        tmp = pathlib.Path(tmp)
        work = tmp / "app"
        shutil.copytree(SESSION / "files", work)
        cmd = [shutil.which("claude"), "-p", "--model", model, "--verbose",
               "--input-format", "stream-json", "--output-format", "stream-json",
               "--setting-sources", "", "--strict-mcp-config", "--no-session-persistence",
               "--permission-mode", "acceptEdits",
               "--allowedTools", "Bash(node *)", "Bash(cd *)", "Bash(ls *)", "Bash(cat *)", "PowerShell(node *)"]
        if arm == "opennative":
            cmd += ["--plugin-dir", str(HERE.parent)]
        started = time.time()
        turns, thai_hidden = [], 0
        with open(tmp / "stderr.txt", "wb") as err:
            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=err, cwd=work)
            for prompt in PROMPTS:
                message = {"type": "user", "message": {"role": "user", "content": prompt}}
                proc.stdin.write(json.dumps(message).encode() + b"\n")
                proc.stdin.flush()
                for line in proc.stdout:
                    e = json.loads(line)
                    if e["type"] == "assistant":
                        for b in e["message"]["content"]:
                            if b["type"] == "tool_use":
                                thai_hidden += len(THAI.findall(json.dumps(b["input"], ensure_ascii=False)))
                    if e["type"] == "result":
                        turns.append(e)
                        break
            proc.stdin.close()
            proc.wait(timeout=60)
        if len(turns) != len(PROMPTS):
            raise RuntimeError(f"{arm} run {i} ended after {len(turns)} prompts: {(tmp / 'stderr.txt').read_text('utf-8', 'replace')[-500:]}")
        # Results are published, so keep local paths out of them.
        replies = [LOCAL_PATH.sub("<temp>/", t.get("result") or "") for t in turns]
        (tmp / "replies.json").write_text(json.dumps(replies), "utf-8")
        checks = subprocess.run(["node", str(SESSION / "check.mjs"), str(tmp / "replies.json")], cwd=work,
                                capture_output=True, timeout=60).stdout.decode("utf-8").splitlines()
    used = lambda k: sum(t["usage"][k] for t in turns)
    return {
        "arm": arm, "run": i,
        "passed": sum(c.startswith("ok ") for c in checks), "checks": len(checks),
        "failures": [c for c in checks if not c.startswith("ok ")],
        "cost_usd": round(turns[-1]["total_cost_usd"], 4),
        "output_tokens": used("output_tokens"),
        "input_tokens": used("input_tokens") + used("cache_creation_input_tokens") + used("cache_read_input_tokens"),
        "reply_thai_chars": sum(len(THAI.findall(r)) for r in replies),
        "tool_thai_chars": thai_hidden,
        "seconds": round(time.time() - started, 1),
        "replies": replies,
    }


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", default="opus")
    ap.add_argument("--runs", type=int, default=5)
    ap.add_argument("--jobs", type=int, default=8)
    ap.add_argument("--out", default="")
    a = ap.parse_args()
    with cf.ThreadPoolExecutor(a.jobs) as ex:
        rows = list(ex.map(run, [(arm, a.model, i) for i in range(a.runs) for arm in ARMS]))

    keys = ["cost_usd", "output_tokens", "input_tokens", "reply_thai_chars", "tool_thai_chars", "seconds"]
    pick = lambda arm, k: [r[k] for r in rows if r["arm"] == arm]
    summary = {arm: {"checks_passed": sum(pick(arm, "passed")), "checks": sum(pick(arm, "checks")),
                     **{k: {"mean": round(st.mean(pick(arm, k)), 4), "min": min(pick(arm, k)), "max": max(pick(arm, k))}
                        for k in keys}} for arm in ARMS}
    print(f"{a.model}, {a.runs} sessions per arm, {len(PROMPTS)} prompts each\n")
    print(f"{'mean per session':20}{'baseline':>24}{'opennative':>24}{'change':>9}")
    print(f"{'checks passed':20}" + "".join(f"{summary[x]['checks_passed']}/{summary[x]['checks']}".rjust(24) for x in ARMS))
    for k in keys:
        cells = [f"{s['mean']:,.4g} ({s['min']:,.4g}-{s['max']:,.4g})" for s in (summary[x][k] for x in ARMS)]
        b, o = (summary[x][k]["mean"] for x in ARMS)
        print(f"{k:20}{cells[0]:>24}{cells[1]:>24}{(o - b) / b if b else 0:>+9.0%}")
    for r in rows:
        for f in r["failures"]:
            print(r["arm"], r["run"], f)
    if a.out:
        os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
        pathlib.Path(a.out).write_text(json.dumps({"date": datetime.date.today().isoformat(), "model": a.model,
            "runs": a.runs, "summary": summary, "rows": rows}, ensure_ascii=False, indent=1) + "\n", "utf-8")


if __name__ == "__main__":
    main()
