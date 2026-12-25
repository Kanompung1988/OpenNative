<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
    <img src="assets/hero-light.svg" width="900" alt="On Claude, the same rule is 18 tokens in English and 49 tokens in Thai.">
  </picture>
</p>

<h1 align="center">OpenNative</h1>

<p align="center">
  <b>Keep prompting in your own language. Stop paying extra for it where you don't read.</b><br>
  An agent skill for Claude Code, Codex, Cursor and others.
</p>

<p align="center">
  <a href="https://github.com/Kanompung1988/OpenNative/actions/workflows/test.yml"><img src="https://github.com/Kanompung1988/OpenNative/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-257de0" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/dependencies-0-257de0" alt="No dependencies">
</p>

<p align="center"><b>English</b> · <a href="README.th.md">ภาษาไทย</a></p>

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

There is no automatic start here: the agent picks the skill up when it fits, or you call it by name.

## Does it work?

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/result-dark.svg">
    <img src="assets/result-light.svg" width="900" alt="On Claude Opus: 26% lower cost, 23% fewer output tokens, 18% less time, 40 of 40 checks passed.">
  </picture>
</p>

We ran the same Thai coding session in Claude Code with and without OpenNative: seven prompts, with
questions, two bug fixes, a validation task, a feature and a summary. A script checked the finished code.

| Mean per session, 5 runs each | Opus 5.6 without | Opus 5.6 with | Change | Haiku 5.5 change |
|---|--:|--:|--:|--:|
| Cost | $0.72 | $0.54 | **−26%** | −5% |
| Output tokens | 13,020 | 10,080 | **−23%** | −11% |
| Thai characters in replies | 5,551 | 3,887 | **−30%** | −21% |
| Time | 118 s | 98 s | **−18%** | −9% |
| Checks passed | 40/40 | 40/40 | same | same |

What these numbers don't show:

- **It pays off over a conversation.** For a single short prompt, the skill's own rules (423 tokens) can
  cost more than they save.
- **Most of the saving comes from shorter replies**, with warnings and open questions kept. We didn't
  compare it with simply asking for short answers.
- It is one small project, in Thai, on two models. Your numbers will differ, and [you can run it
  yourself](#measure-it-yourself).

## What it does

### 1. Works in English, replies in your language

Plans, notes and subagent prompts are written in English. You still get replies in your language, with
the result first. Identifiers, paths, error messages and UI text stay exactly as you wrote them, so a
button that must say `"ยืนยันรับเงิน"` still says it.

### 2. `/opennative compile`: your CLAUDE.md, in English for the agent

CLAUDE.md is loaded into every session. If it isn't in English, you pay the difference every time.

| | You edit | The agent reads |
|---|---|---|
| File | [`CLAUDE.th.md`](examples/compile/CLAUDE.th.md) | [`CLAUDE.md`](examples/compile/CLAUDE.md) |
| Size on Claude | 1,195 tokens | **682 tokens (−43%)** |

A script refuses the English version if any code, path, number or URL is missing from it. When you
change the source later, OpenNative tells you at the start of the next session. It works on AGENTS.md
and rules files too.

### 3. `/opennative tax`: see where your tokens go

Reads your own Claude Code history from the last 30 days and shows how much went to non-English text:
your prompts, the replies, hidden work and the files the agent read. It runs on your machine and sends
nothing anywhere.

### All commands

| Command | |
|---|---|
| `/opennative` | Turn it on yourself, for example in Spanish or French, which it doesn't detect |
| `/opennative off` | Turn it off for this session |
| `/opennative compile [file]` | Build an English CLAUDE.md, AGENTS.md or rules file |
| `/opennative tax` | Show the token tax in your own sessions |

## The token tax

Tokenizers split some languages into many more pieces than English, and you pay for each piece. This is
the same professionally translated text, counted by the models themselves:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/languages-dark.svg">
    <img src="assets/languages-light.svg" width="900" alt="Tokens compared with English on Claude: Burmese 5.09x, Lao 3.70x, Khmer 3.27x, Thai 2.73x, Hindi 2.29x, Arabic 1.90x, Vietnamese 1.89x, Korean 1.62x, Russian 1.41x, Spanish 1.41x, Chinese 1.23x, Japanese 1.21x.">
  </picture>
</p>

It depends on the model as much as on the language:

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

Claude Opus 5.6, Sonnet 5.6 and Haiku 5.5 gave the same counts. Data for all 12 languages is in
[`token-tax.json`](benchmarks/results/token-tax.json).

## Questions

**Why not translate my prompt before it is sent?**<br>
A Claude Code hook can add to a prompt but not replace it, and by the time a skill is read, your prompt
has already been counted. Prompts are also the small part: in our test session they held 800 Thai
characters, and the replies held 5,551. So OpenNative works on the replies, and on files that load every
session.

**Is it worth it for Chinese or Japanese?**<br>
Less so on Claude, where they cost about 1.2x. You still get the shorter replies.

**Will my UI text turn into English?**<br>
No. Text that ships in your product stays in its language. The benchmark checks this with exact Thai
error messages.

**What does it add to my context?**<br>
About 420 tokens, once per session, and only after your first non-English prompt. It loads again if the
conversation is compacted. The skill's short description is always listed, as with any skill.

## Measure it yourself

```bash
npm test                                      # needs only Node 20 or later
pip install tokenizers tiktoken regex
python benchmarks/token_tax.py                # token counts per language and model
python benchmarks/ab.py --model opus --runs 5 # the A/B test: 10 real sessions on your plan
```

The numbers and charts on this page come from [`benchmarks/results`](benchmarks/results), including
the full replies from both sides.

## Contributing

Useful things to send: results from an A/B run in your language, a rule that got lost in `compile`, or a
language it should detect. [Open an issue](https://github.com/Kanompung1988/OpenNative/issues) or a pull
request. The whole skill is one [SKILL.md](skills/opennative/SKILL.md) and one
[script](skills/opennative/scripts/opennative.mjs).

## License

[MIT](LICENSE). Test text for the token counts: [NTREX-128](https://github.com/MicrosoftTranslator/NTREX)
by Microsoft, downloaded when you run the benchmark.
