# Compile {{build}} from {{language}} to English

This file is loaded into every session, and again into many subagents, so its language is a cost the
user pays all day. `{{source}}` now holds the original and is the file they edit from now on.
`{{build}}` becomes its English build.

1. Read `{{source}}`, then write the English version to `{{build}}`.
   - One rule in, one rule out, in the same order and under the same headings. It is a translation, so
     don't merge, drop, soften or improve rules. "Must not" stays "never", not "avoid".
   - Copy code blocks, inline code, paths, commands, URLs, names and numbers exactly.
   - Keep the original language where the exact words matter, such as a UI string or a phrase the agent
     must recognise or produce.
   - If the source does not name a reply language, add `Reply to the user in {{language}}.` as the first
     rule. The file being in {{language}} used to imply it, and the English build no longer does.
2. Run `{{cli}} seal "{{source}}" "{{build}}"`. It fails if a literal from the source is missing. Fix the
   build and run it again, and leave the source as it is.
3. Compare the two rule by rule. The script checks literals, not meaning, so look for a lost "not", a
   lost condition ("only when", "except") or a changed scope. If you fix something, seal again.
4. Tell the user, in {{language}}: the tokens before and after that `seal` printed, that `{{source}}` is
   the file to edit from now on, and any rule whose meaning you were unsure of. Leave committing to them.
