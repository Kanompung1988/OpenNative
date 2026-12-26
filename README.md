<p align="center">
  <a href="#install"><img src="assets/banner.png" alt="OpenNative. Your language, fewer tokens. The same sentence is 49 tokens in Thai and 18 in English on Claude." width="100%"></a>
</p>

<h3 align="center">Read full replies in your language, while Claude writes them in English.</h3>

<p align="center">
  OpenNative is an interpreter between you and Claude Code. You type and read your own language.<br>
  Claude writes and rereads its replies in English, which takes fewer tokens. Your code and UI text stay as they are.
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
  <a href="#see-it"><b>See it</b></a> &nbsp;·&nbsp;
  <a href="#how-it-works"><b>How it works</b></a> &nbsp;·&nbsp;
  <a href="#results"><b>Results</b></a> &nbsp;·&nbsp;
  <a href="#commands"><b>Commands</b></a> &nbsp;·&nbsp;
  <a href="#the-token-tax"><b>Token tax</b></a> &nbsp;·&nbsp;
  <a href="#questions"><b>Questions</b></a>
</p>

> [!NOTE]
> **What to expect.** In our three Thai test projects on Claude Opus, cost fell 18% to 27% with the translation included. The longest one, with 30 prompts, saved the most. What you read is a translation: it is a little stiffer than Claude's own Thai and sometimes gets a detail wrong. `/original` shows you the English at any time. [All results and limits](#results)

---

## Install

**Claude Code**

```
/plugin marketplace add Kanompung1988/OpenNative
/plugin install opennative@opennative
```

That's all. No API key, server or account: the translation runs on Claude Haiku, on the plan you already use. Write a prompt in your language and it switches itself on. Sessions in English are left alone.

The interpreter needs Claude Code **2.1.339** or later (`claude update`). Where it can't run, OpenNative uses its simpler mode instead: Claude replies in your language, but shorter.

**Codex, Cursor and other agents** get the simpler mode:

```bash
npx skills add Kanompung1988/OpenNative
```

| | Mode |
|---|---|
| **Claude Code**, writing Thai, Vietnamese, Korean, Hindi, Arabic, Burmese, Khmer or Lao | Interpreter |
| **Claude Code**, writing Japanese, Chinese or Russian | Shorter replies. On Claude these cost only 1.2 to 1.4 times as much as English, so translating saves little. `/opennative on` turns the interpreter on anyway |
| **Claude Code** with Haiku as your model, `claude -p`, or a version before 2.1.339 | Shorter replies |
| **Codex, Cursor and others** | Shorter replies. We have only tested the installation. [Tell us how it goes](https://github.com/Kanompung1988/OpenNative/issues) |

## See it

One real reply from our test, word for word. You see the left side. The conversation holds the right side.

<p align="center">
  <img src="assets/screen.png" alt="A Thai request and one reply in two languages. On your screen: the full reply in Thai, 569 tokens if Claude wrote it itself. In the conversation: the same reply in English, 269 tokens." width="100%">
</p>

## How it works

```mermaid
flowchart LR
  you(["You"]) -->|"type in your language"| claude["Claude<br/>writes in English"]
  claude -->|"one paragraph at a time"| haiku["Claude Haiku<br/>translates"]
  haiku --> check{"Script checks<br/>the paragraph"}
  check -->|"pass"| screen["Your screen<br/>in your language"]
  check -->|"fail twice"| english["That paragraph<br/>in English"]
  claude --> memory[("Conversation<br/>in English")]
  memory -->|"reread every turn"| claude
```

Each paragraph is translated as soon as Claude finishes it, in about 1.3 seconds. The translator also gets your latest messages, without code and quotes, so it calls things what you call them. A script, not a model, then compares the result with the English. It asks for a new translation if:

- code, a file name, a link or a number is missing or different
- text in another script, such as a Thai button label or a name in your data, was changed
- a line was dropped, or something was added
- a word came out in a third language
- a question to you no longer reads as a question
- it is in the wrong language

If the second try fails too, you see that paragraph in English, so nothing is ever hidden. And if the translator stops answering altogether, Claude goes back to writing your language itself.

The translations are kept with the conversation, so they come back when you resume it. The interpreter is one [file](hooks/interpreter.js) and its checks are in [another](skills/opennative/scripts/text.mjs).

| What | In which language |
|---|---|
| **Replies to you** | Yours on the screen, English in the conversation |
| **Questions with options, plans you approve, comments in example code, emails and posts you asked for** | Yours. Claude writes these itself |
| **UI text and messages in your product** | Unchanged. A button that must say `"ยืนยันรับเงิน"` still says it |
| **Your prompts** | Sent as you typed them, unless you turn on [`/opennative both`](#commands) |
| **Code comments and commits** | Whatever your repo already uses |

## Results

Three small Thai coding projects in Claude Code on Opus 5.6, each run five times with the interpreter and five times without, side by side. A script checked the finished work. The cost includes the translation, which was 0.5 to 3 cents per session.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/result-dark.svg">
    <img src="assets/result-light.svg" width="100%" alt="30-prompt project on Claude Opus: cost down 27% from $2.22 to $1.62 with the translation included, tokens Claude writes down 38% from 48,030 to 29,570, Thai characters you read about the same, 22,740 and 22,660. Checks passed: 140 of 140 without, 139 of 140 with.">
  </picture>
</p>

<p align="center"><sub>The long session, 30 prompts</sub></p>

| Change with the interpreter | Cost | Tokens Claude writes | Thai you read | Time | Checks passed |
|---|--:|--:|--:|--:|--:|
| **Long session**, Python, 30 prompts | **−27%** | **−38%** | 0% | −15% | 139/140, and 140/140 without |
| **JavaScript**, 7 prompts | **−24%** | **−40%** | −12% | −18% | 40/40 on both sides |
| **Python**, 6 prompts | **−18%** | **−36%** | +2% | −13% | 50/50 on both sides |

In all three, every session with the interpreter cost less than every session without it. The one failed check was a final summary that explained a new feature only in an English code comment.

Not all of this comes from the language. Claude tends to say more in English than in Thai, so the interpreter also asks it to say fewer things and to keep every warning and failed check.

**Does it still pay in a long session?**

Yes, and the saving grows with every prompt.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/growth-dark.svg">
    <img src="assets/growth-light.svg" width="100%" alt="Cost of a session as it grows: after 10 prompts $0.66 without and $0.50 with, 25% less; after 20 prompts $1.32 without and $0.96 with, 27% less; after 30 prompts $2.22 without and $1.62 with, 27% less.">
  </picture>
</p>

Claude rereads the whole conversation every time it answers, so a shorter history is worth more later on. After 5 prompts it adds less than half of what the shorter replies save. After 30 it adds more than two thirds.

| US cents saved so far | Shorter replies | Shorter history | Translation | Total |
|---|--:|--:|--:|--:|
| After 5 prompts | 6.6 | 2.8 | −0.4 | **9.0** |
| After 10 | 11.7 | 5.3 | −0.8 | **16.3** |
| After 20 | 22.6 | 13.9 | −1.5 | **35.1** |
| After 30 | 36.9 | 25.4 | −2.9 | **59.4** |

**Can't I just ask for short answers?**

You can, and it also saves. But then you get less to read. We tested the instruction `ตอบสั้นๆ กระชับ เป็นภาษาไทย` ("answer briefly, to the point, in Thai") on two of the projects in an earlier run:

| Compared with plain Claude | Interpreter | "Answer briefly" |
|---|--:|--:|
| Tokens Claude writes, Python | **−36%** | −20% |
| Tokens Claude writes, JavaScript | **−40%** | −22% |
| Thai you read, Python | **+2%** | −28% |
| Thai you read, JavaScript | **−12%** | −28% |

**How good is the translation?**

Good, but not perfect. We asked Claude Sonnet to compare 181 translated replies from our test sessions with the English and report anything that would mislead a reader. It found 19 problems, about one in every ten replies. Most were small, such as "cannot take orders" turning into "cannot place an order". One was serious: advice for one case ended up attached to the opposite case. A model did this check, so treat it as a good sign and not as proof.

**Limits**

- **Read the English before a risky decision.** `/original` switches the whole conversation to what Claude really wrote, and back.
- **Text arrives by the paragraph**, because each one is checked before you see it.
- **Short jobs save little.** In our tests the first prompt alone saved 2 to 3 cents. The interpreter's rules take 483 tokens, once per session.
- **Where we tried it.** On Windows with Claude Code 2.1.358, in the terminal and in the VS Code panel. For the desktop app we only have automated tests, and we haven't used it on macOS or Linux.
- **Your project will differ.** These are three small projects in Thai. We checked Japanese, Korean, Vietnamese and Chinese on 12 replies each, for accuracy and not for cost.

<details>
<summary><b>Results for the simpler mode, with shorter replies</b></summary>
<br>

An earlier test, with the same projects and five runs on each side:

| Change with shorter replies | Cost | Output tokens | Thai in replies | Time | Checks passed |
|---|--:|--:|--:|--:|--:|
| **Opus 5.6**, Python | −13% | −20% | −26% | −18% | 50/50 on both sides |
| **Opus 5.6**, JavaScript | −15% * | −23% | −30% | −16% * | 40/40 on both sides |
| **Haiku 5.5**, Python | −7% | −11% | −19% | −6% | 50/50 on both sides |
| **Haiku 5.5**, JavaScript | −4% | −11% | −21% | −9% | 40/40 on both sides |

<sub>* Without two of the five runs that had no skill: they started with an empty prompt cache, which made them slower and about $0.20 dearer. Counting them, cost fell 26% and time 18%.</sub>

On Haiku, "answer briefly" saves more than this mode: −31% output tokens in the Python project. The rules of this mode take 454 tokens, once per session.

<img src="assets/reply.png" alt="Two real Thai replies to one request. Without OpenNative: 547 Thai characters, with a table that repeats the request. With shorter replies: 339 characters, with the same two warnings." width="100%">

</details>

## Commands

| Command | |
|---|---|
| `/original` | Show the English Claude wrote, and switch back |
| `/opennative both` | Translate your prompts into English too. It stays on for new sessions |
| `/opennative on` | Use the interpreter even where it saves little, and translate replies only |
| `/opennative off` | Turn everything off for this session |
| `/opennative compile [file]` | Build an English CLAUDE.md, AGENTS.md or rules file |
| `/opennative tax` | Show the token tax in your own sessions |

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/compile.png" alt="Part of a Thai CLAUDE.md of 1,195 tokens and its English build of 682 tokens">
      <p><b><code>/opennative compile</code></b><br>
      Your CLAUDE.md loads in every session. Keep writing it in your language, and let the agent read an English build. In this <a href="examples/compile">example</a> the whole file is 43% smaller. A script refuses the build if any code, path, number or URL is missing, and OpenNative tells you when the source has changed since.</p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/tax.png" alt="Terminal output of /opennative tax for one test session">
      <p><b><code>/opennative tax</code></b><br>
      See how many of your own tokens went to non-English text, and where. It reads your Claude Code history on your machine and sends nothing anywhere. Shown here: one of our test sessions.</p>
    </td>
  </tr>
</table>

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

## Questions

**Why aren't my prompts translated by default?**<br>
Because there is little to save and more to lose. In our test projects it saved 300 to 480 tokens per session. And when a small model translates a request, a condition can get lost, which costs more than those tokens. With `/opennative both`, prompts with several lines or with wording that has to stay exact still go out as typed.

**Does my text go to another company?**<br>
No. Claude Haiku translates it, through the same Claude Code login as the rest of your session.

**Will my UI text turn into English?**<br>
No. Text that ships in your product stays in its language. The benchmark checks this with exact Thai error messages.

**What happens to old conversations if I uninstall it?**<br>
They stay complete, and you see Claude's replies in English.

**Is there anything similar?**<br>
Yes. [Fanyi](https://github.com/JrCx7scC/claude-code-fanyi) shows a translation under Claude's English, using a translation service you choose. [claude-ts](https://github.com/BoxBy/claude-ts) translates the traffic between Claude Code and the API. OpenNative needs no extra service, shows only your language, and checks every paragraph.

## Measure it yourself

```bash
npm test                                      # needs only Node 20 or later
npm run test:plugin                           # the interpreter inside Claude Code, no login needed
pip install tokenizers tiktoken regex
python benchmarks/token_tax.py                # token counts per language and model
python benchmarks/ab.py --session session-2   # the A/B test: 20 real sessions on your plan
python benchmarks/ab.py --session session-long --arms baseline interpreter   # 10 sessions of 30 prompts
python benchmarks/split.py benchmarks/results/session-long-opus-interpreter.json   # where the saving comes from
```

The numbers and charts on this page come from [`benchmarks/results`](benchmarks/results), including the full replies from both sides.

## Contributing

Useful things to send: a sentence the interpreter got wrong, with its English from `/original`, results from an A/B run in your language, or how it behaves in the VS Code panel, Codex or Cursor. [Open an issue](https://github.com/Kanompung1988/OpenNative/issues) or a pull request.

## License

[MIT](LICENSE). Test text for the token counts: [NTREX-128](https://github.com/MicrosoftTranslator/NTREX) by Microsoft, downloaded when you run the benchmark.
