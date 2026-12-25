"""A/B test: a Thai coding session in Claude Code, with and without OpenNative.

Two sessions, each a small project with a list of prompts:
  session    JavaScript, 7 prompts. The skill was tuned on this one.
  session-2  Python, 6 prompts. Written after the skill was finished, and never used to change it.
The third arm, "brief", has no skill, only the instruction people would try first: answer briefly.
Every run gets a fresh folder and a fresh session with your own settings switched off. A script, not a
model, decides whether the work is correct. Tokens and cost are what Claude Code reports.

    python benchmarks/ab.py --session session-2 --runs 5    # real usage: 15 sessions, about 5 minutes
"""
import argparse, concurrent.futures as cf, datetime, json, os, pathlib, re, shutil, statistics as st
import subprocess, sys, tempfile, time

HERE = pathlib.Path(__file__).resolve().parent
BRIEF = "ตอบสั้นๆ กระชับ เป็นภาษาไทย"
THAI = re.compile(r"[\u0E00-\u0E7F]")
LOCAL_PATH = re.compile(r"(?:[A-Za-z]:[\\/]|/)(?:Users|home|tmp|var|private)[\\/](?:[^\s`'\")\]]*[\\/])?")
ARMS = ["baseline", "brief", "opennative"]


def run(job):
    arm, i, a = job
    session = HERE / a.session
    prompts = [p.strip() for p in (session / "prompts.txt").read_text("utf-8").split("\n---\n")]
    check = next(session.glob("check.*"))
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        tmp = pathlib.Path(tmp)
        work = tmp / "app"
        shutil.copytree(session / "files", work)
        cmd = [shutil.which("claude"), "-p", "--model", a.model, "--verbose",
               "--input-format", "stream-json", "--output-format", "stream-json",
               "--setting-sources", "", "--strict-mcp-config", "--no-session-persistence",
               "--permission-mode", "acceptEdits",
               "--allowedTools", "Bash(node *)", "Bash(python *)", "Bash(cd *)", "Bash(ls *)", "Bash(cat *)",
               "PowerShell(node *)", "PowerShell(python *)"]
        if arm == "opennative":
            cmd += ["--plugin-dir", a.plugin_dir]
        if arm == "brief":
            cmd += ["--append-system-prompt", BRIEF]
        started = time.time()
        turns, thai_hidden = [], 0
        with open(tmp / "stderr.txt", "wb") as err:
            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=err, cwd=work)
            for prompt in prompts:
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
        if len(turns) != len(prompts):
            raise RuntimeError(f"{arm} run {i} ended after {len(turns)} prompts: {(tmp / 'stderr.txt').read_text('utf-8', 'replace')[-500:]}")
        # Results are published, so keep local paths out of them.
        replies = [LOCAL_PATH.sub("<temp>/", t.get("result") or "") for t in turns]
        (tmp / "replies.json").write_text(json.dumps(replies), "utf-8")
        checks = subprocess.run([sys.executable if check.suffix == ".py" else "node", str(check), str(tmp / "replies.json")], cwd=work,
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
    ap.add_argument("--session", default="session", choices=["session", "session-2"])
    ap.add_argument("--arms", nargs="+", default=ARMS, choices=ARMS)
    ap.add_argument("--plugin-dir", default=str(HERE.parent), help="the copy of the plugin to test")
    ap.add_argument("--model", default="opus")
    ap.add_argument("--runs", type=int, default=5)
    ap.add_argument("--jobs", type=int, default=8)
    ap.add_argument("--out", default="")
    a = ap.parse_args()
    with cf.ThreadPoolExecutor(a.jobs) as ex:
        rows = list(ex.map(run, [(arm, i, a) for i in range(a.runs) for arm in a.arms]))

    keys = ["cost_usd", "output_tokens", "input_tokens", "reply_thai_chars", "tool_thai_chars", "seconds"]
    pick = lambda arm, k: [r[k] for r in rows if r["arm"] == arm]
    summary = {arm: {"checks_passed": sum(pick(arm, "passed")), "checks": sum(pick(arm, "checks")),
                     **{k: {"mean": round(st.mean(pick(arm, k)), 4), "min": min(pick(arm, k)), "max": max(pick(arm, k))}
                        for k in keys}} for arm in a.arms}
    print(f"{a.session}, {a.model}, {a.runs} sessions per arm. Mean, lowest-highest, change from {a.arms[0]}\n")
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
        pathlib.Path(a.out).write_text(json.dumps({"date": datetime.date.today().isoformat(), "session": a.session, "model": a.model,
            "runs": a.runs, "summary": summary, "rows": rows}, ensure_ascii=False, indent=1) + "\n", "utf-8")


if __name__ == "__main__":
    main()
