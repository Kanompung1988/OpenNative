<p align="center">
  <a href="#install"><img src="assets/banner.png" alt="OpenNative. Your language, fewer tokens. The same rule is 49 tokens in Thai and 18 in English on Claude." width="100%"></a>
</p>

<h3 align="center">Keep prompting in your own language.</h3>

<p align="center">
  The same text costs more tokens in most languages than in English. OpenNative keeps the replies in yours,<br>
  makes them shorter, and can turn your CLAUDE.md into an English build the agent reads.
</p>

<p align="center">
  <a href="#install"><img alt="Install in 2 lines" src="https://img.shields.io/badge/install-2%20lines-D2461A?style=for-the-badge"></a>
  <a href="README.th.md"><img alt="อ่านภาษาไทย" src="https://img.shields.io/badge/README-in%20Thai-257DE0?style=for-the-badge"></a>
</p>

<p align="center">
  <img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/Kanompung1988/OpenNative/test.yml?branch=main&style=flat-square&label=tests&color=2f8f5b">
  <img alt="Languages detected: 11" src="https://img.shields.io/badge/auto--detects-11%20languages-257DE0?style=flat-square">
  <img alt="Dependencies: none" src="https://img.shields.io/badge/dependencies-0-257DE0?style=flat-square">
  <img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude%20Code-plugin-D2461A?style=flat-square">
  <img alt="Agent skill" src="https://img.shields.io/badge/agent-skill-D2461A?style=flat-square">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-45566A?style=flat-square">
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> &nbsp;·&nbsp;
  <a href="#see-the-difference"><b>See the difference</b></a> &nbsp;·&nbsp;
  <a href="#what-it-does"><b>What it does</b></a> &nbsp;·&nbsp;
  <a href="#results"><b>Results</b></a> &nbsp;·&nbsp;
  <a href="#the-token-tax"><b>Token tax</b></a> &nbsp;·&nbsp;
  <a href="#how-it-works"><b>How it works</b></a> &nbsp;·&nbsp;
  <a href="#questions"><b>Questions</b></a>
</p>

> [!NOTE]
> **What to expect.** In our two Thai test sessions on Claude Opus, cost fell 13% and 15%, and the finished code passed the same checks. It pays off over a conversation: for a single short prompt, the skill's own rules can cost more than they save. [All results and limits](#results)

---

## Install

**Claude Code**

```
/plugin marketplace add Kanompung1988/OpenNative
/plugin install opennative@opennative
```

That's all. Write a prompt in your language and it switches itself on. Sessions in English never load it.

**Codex, Cursor and other agents**

```bash
npx skills add Kanompung1988/OpenNative
```

| | Claude Code | Codex, Cursor and others |
|---|---|---|
| **Starts by itself** | Yes, on your first prompt in one of 11 languages | When the agent finds it fits, or when you call it by name |
| **Commands** | `/opennative`, `off`, `compile`, `tax` | Ask for them in words. `tax` reads Claude Code history only |
| **Tested** | Real sessions, results below | Installation only. [Tell us how it goes](https://github.com/Kanompung1988/OpenNative/issues) |

## See the difference

The same request in the same project, on Claude Opus. These are the median replies from our test, word for word.

<p align="center">
  <img src="assets/reply.png" alt="Two real Thai replies to one request. Without OpenNative: 547 Thai characters, with a table that repeats the request. With OpenNative: 339 characters, with the same two warnings." width="100%">
</p>

The table that repeated the request is gone. The two warnings, about phone numbers with dashes and the loose email check, are still there.

## What it does

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/compile.png" alt="Part of a Thai CLAUDE.md of 1,195 tokens and its English build of 682 tokens">
      <p><b><code>/opennative compile</code></b><br>
      Your CLAUDE.md loads in every session. Keep writing it in your language, and let the agent read an English build. In this <a href="examples/compile">example</a> the whole file is 43% smaller.</p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/tax.png" alt="Terminal output of /opennative tax for one test session">
      <p><b><code>/opennative tax</code></b><br>
      See how many of your own tokens went to non-English text, and where. It reads your Claude Code history on your machine and sends nothing anywhere. Shown here: one of our test sessions.</p>
    </td>
  </tr>
</table>

| What | In which language |
|---|---|
| **Replies to you** | Yours, with the result first |
| **Plans, notes, subagent prompts** | English |
| **UI text and messages in your product** | Unchanged. A button that must say `"ยืนยันรับเงิน"` still says it |
| **Names, paths, commands, errors, numbers** | Copied exactly |
| **Code comments and commits** | Whatever your repo already uses |

`compile` is checked by a script: it refuses the English build if any code, path, number or URL is missing. When you change the source later, OpenNative tells you at the start of the next session. AGENTS.md and rules files work too.

| Command | |
|---|---|
| `/opennative` | Turn it on yourself, for example in Spanish or French, which it doesn't detect |
| `/opennative off` | Turn it off for this session |
| `/opennative compile [file]` | Build an English CLAUDE.md, AGENTS.md or rules file |
| `/opennative tax` | Show the token tax in your own sessions |

## Results

Two Thai coding sessions in Claude Code, each run five times with OpenNative and five times without. One is a JavaScript project with 7 prompts, which we also used while writing the skill. The other is a Python project with 6 prompts, written afterwards and never used to change it. A script checked the finished code.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/result-dark.svg">
    <img src="assets/result-light.svg" width="100%" alt="Python session on Claude Opus: cost down 13% from $0.54 to $0.47, output tokens down 20% from 11,660 to 9,300, time down 18% from 94 to 77 seconds. Checks passed: 50 of 50 on both sides.">
  </picture>
</p>

<p align="center"><sub>The Python session on Claude Opus 5.6</sub></p>

| Change with OpenNative | Cost | Output tokens | Thai in replies | Time | Checks passed |
|---|--:|--:|--:|--:|--:|
| **Opus 5.6**, Python | **−13%** | **−20%** | **−26%** | **−18%** | 50/50 on both sides |
| **Opus 5.6**, JavaScript | **−15%** * | **−23%** | **−30%** | **−16%** * | 40/40 on both sides |
| **Haiku 5.5**, Python | −7% | −11% | −19% | −6% | 50/50 on both sides |
| **Haiku 5.5**, JavaScript | −4% | −11% | −21% | −9% | 40/40 on both sides |

<sub>* Without two of the five runs that had no skill: they started with an empty prompt cache, which made them slower and about $0.20 dearer. Counting them, cost fell 26% and time 18%. An earlier version of this page showed those figures.</sub>

Almost all of the saving comes from shorter replies. Claude already did its work in English: without the skill, its tool calls held 102 to 240 Thai characters per session, against more than 5,000 in the replies.

On Opus, every run with OpenNative cost less and wrote fewer tokens than every run without it, in both sessions.

**Can't I just ask for short answers?**

You can, and it saves as much. We tested a one-line instruction, `ตอบสั้นๆ กระชับ เป็นภาษาไทย` ("answer briefly, to the point, in Thai"). It passed the same checks. On the JavaScript project we ran it later the same day, not side by side:

| Fewer output tokens | OpenNative | "Answer briefly" |
|---|--:|--:|
| Opus 5.6, Python | −20% | −20% |
| Opus 5.6, JavaScript | −23% | −22% |
| Haiku 5.5, Python | −11% | **−31%** |

What OpenNative adds is the rest: it switches itself on, and it comes with `compile` and `tax`. It also holds back less when you want detail. Asked on Opus for a step-by-step lesson, it wrote 1,386 Thai characters. The one-line instruction gave 1,191, and Claude alone 1,524.

**What these numbers don't show**

- **Short jobs.** The rules take 423 tokens once per session. For a single short prompt that can cost more than it saves.
- **Your project.** These are two small projects, in Thai, on two models. You can [run them yourself](#measure-it-yourself).

## The token tax

Tokenizers split most languages into more pieces than English, and you pay for each piece. This is the same professionally translated text, counted by the models themselves.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/languages-dark.svg">
    <img src="assets/languages-light.svg" width="100%" alt="Tokens compared with English on Claude: Burmese 5.09x, Lao 3.70x, Khmer 3.27x, Thai 2.73x, Hindi 2.29x, Arabic 1.90x, Vietnamese 1.89x, Korean 1.62x, Russian 1.41x, Spanish 1.41x, Chinese 1.23x, Japanese 1.21x.">
  </picture>
</p>

<details>
<summary><b>It depends on the model too: compare 8 of them</b></summary>
<br>

| Tokens vs English | Thai | Vietnamese | Korean | Hindi | Japanese | Chinese |
|---|--:|--:|--:|--:|--:|--:|
| Claude | 2.73x | 1.89x | 1.62x | 2.29x | 1.21x | 1.23x |
| MiniMax M3.1 Flash | 4.73x | 2.82x | 1.30x | 3.10x | 1.02x | 1.00x |
| GLM-5.4 | 4.12x | 1.46x | 1.92x | 4.51x | 1.41x | 1.06x |
| Kimi K3.1 Pro | 3.50x | 2.83x | 1.99x | 2.95x | 1.53x | 0.98x |
| Mistral Large 4 | 2.34x | 1.40x | 1.38x | 1.66x | 1.50x | 1.29x |
| gpt-oss-120b | 1.96x | 1.49x | 1.47x | 1.64x | 1.55x | 1.32x |
| DeepSeek V4.1 Flash | 1.84x | 2.15x | 1.67x | 2.96x | 1.35x | 1.04x |
| Qwen4 35B | 1.25x | 1.32x | 1.21x | 2.09x | 1.19x | 1.01x |

Claude Opus 5.6, Sonnet 5.6 and Haiku 5.5 gave the same counts. Data for all 12 languages is in [`token-tax.json`](benchmarks/results/token-tax.json).

</details>

## How it works

```mermaid
flowchart LR
  P["Your prompt<br/>in your language"] --> H{"Hook: one of<br/>11 languages?"}
  H -->|no| Z["Loads nothing"]
  H -->|"yes, first time"| R["Adds the rules<br/>423 tokens, once"]
  R --> W["Agent works<br/>in English"]
  S["CLAUDE.th.md<br/>you edit this"] -->|"/opennative compile"| B["CLAUDE.md<br/>in English"]
  B --> W
  W --> C["Your code<br/>names and UI text unchanged"]
  W --> A["Short reply<br/>in your language"]
```

The skill is one [SKILL.md](skills/opennative/SKILL.md) and one [script](skills/opennative/scripts/opennative.mjs), with a small [hook](hooks/opennative.mjs) that switches it on. There is no server and no account.

## Questions

**Why not translate my prompt before it is sent?**<br>
Prompts are the small part: in our test session they held 800 Thai characters, and the replies held 5,551. So OpenNative works on the replies, and on files that load every session.

**Is it worth it for Chinese or Japanese?**<br>
Less so on Claude, where they cost about 1.2x. You still get the shorter replies.

**Will my UI text turn into English?**<br>
No. Text that ships in your product stays in its language. The benchmark checks this with exact Thai error messages.

**What does it add to my context?**<br>
423 tokens, once per session, and only after your first non-English prompt. It loads again if the conversation is compacted. The skill's short description is always listed, as with any skill.

## Measure it yourself

```bash
npm test                                      # needs only Node 20 or later
pip install tokenizers tiktoken regex
python benchmarks/token_tax.py                # token counts per language and model
python benchmarks/ab.py --session session-2   # the A/B test: 15 real sessions on your plan
```

The numbers and charts on this page come from [`benchmarks/results`](benchmarks/results), including the full replies from both sides.

## Contributing

Useful things to send: results from an A/B run in your language, a rule that got lost in `compile`, a language it should detect, or how it behaves in Codex or Cursor. [Open an issue](https://github.com/Kanompung1988/OpenNative/issues) or a pull request.

## License

[MIT](LICENSE). Test text for the token counts: [NTREX-128](https://github.com/MicrosoftTranslator/NTREX) by Microsoft, downloaded when you run the benchmark.
