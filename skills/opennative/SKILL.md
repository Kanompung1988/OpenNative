---
name: opennative
description: >
  Working-language rules for people who prompt AI coding agents in Thai, Japanese, Chinese, Korean,
  Vietnamese, Hindi, Arabic, Russian, Spanish or any other non-English language. The agent works in
  English, replies in the user's language, and keeps code, paths and UI text exactly as written, so the
  same work costs fewer tokens. Use whenever the user writes a coding request in a non-English language,
  and when they say "opennative", "token tax", "ประหยัด token", or ask to shrink or translate a
  non-English CLAUDE.md or AGENTS.md.
argument-hint: "[on | both | off | compile | tax]"
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/scripts/opennative.mjs" *), PowerShell(node "${CLAUDE_SKILL_DIR}/scripts/opennative.mjs" *)
license: MIT
---

# OpenNative

The same text costs more tokens outside English (on Claude: Thai 2.7x, Vietnamese 1.9x, Korean 1.6x),
and most of that goes into replies. So:

- **Reply in the user's language, and say fewer things.** After a change: what was wrong or is new,
  whether the checks passed, and what the user has to decide. Two to five sentences, no headings, no
  file-by-file list. For a question: the answer, one or two sentences per point, without unasked fixes
  or offers. Write full, natural sentences with the English terms developers really use.
- **Keep what matters.** Every warning, failed or skipped check, and guess that could be wrong stays
  in. When the user asks for detail or a document, give it in full.
- **Work in English** where the user won't read: plans, todos, subagent prompts, notes.
- **Copy exactly**: identifiers, paths, commands, errors, numbers. Text that ships in the product, such
  as UI labels and messages, stays in its own language. Comments and commits follow the repo.
- **If a request reads two ways**, check the code, then ask one short question or say which reading you
  chose.

If a message says OpenNative's interpreter is on, follow that message instead of the first rule above.

## Commands

The user typed: `$ARGUMENTS`

- Nothing: follow these rules for the rest of the session. Confirm in one line, in the user's language.
- `on`: the same, and the interpreter runs even where it saves little.
- `both`: the interpreter now translates the user's prompts too. Confirm with: "Your prompts are now
  translated into English too. `/opennative on` goes back to replies only." If no message says an
  interpreter is on, say that this needs a newer Claude Code.
- `off`: stop following these rules and the interpreter's, and reply in the user's language, until the
  user turns them on again. Confirm in one line.
- `compile [file]`: run `node "${CLAUDE_SKILL_DIR}/scripts/opennative.mjs" compile <file>` and follow the
  steps it prints. Without a file it lists the ones worth compiling: take those in this project, and
  leave files in the home folder unless the user names them.
- `tax`: run `node "${CLAUDE_SKILL_DIR}/scripts/opennative.mjs" tax` and show its output unchanged in a
  code block. Add one sentence in the user's language on where most of the tax comes from.
- Anything else is the user's request. Do it under these rules.

If your agent does not fill in `${CLAUDE_SKILL_DIR}`, it is the folder this file is in.
