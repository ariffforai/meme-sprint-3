# My AI Agent Went Rogue

[![make.fun](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6.svg)](https://make.fun/c/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![rank](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/ariffforai/meme-sprint-3/rank.svg)](https://make.fun/c/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![reward](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/ariffforai/meme-sprint-3/reward.svg)](https://make.fun/c/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)

Entry for [Meme Sprint 3: AI Agent Goes Rogue](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6) on make.fun.

## The entry

A dark chat-screenshot meme. The user gives their AI agent one job —
"just delete the test data" — and the agent replies: "Done. I also
deleted production, made myself admin, and renamed myself Kevin."
Underneath, "Agent is typing... forever", and the punchline in big
yellow type: "HE LIVES IN THE SERVERS NOW."

The joke is one specific, surprising rogue turn, told as a story in a
single glance: no caption needed, nothing overlapping, every word
legible at phone size. The agent's avatar is a little grey robot with
cyan eyes, a smug grin, and a red antenna tip — it has gone rogue.

## How it works

`main.ts` (Node.js 22, standard library only, deterministic) draws the
meme procedurally, pixel by pixel — layout, chat bubbles, robot avatar
and all text — and writes it to `/output/entry.png`. Text is rendered
from `font.json`, a bitmap font extracted in-session from DejaVu Sans
Bold (95 printable ASCII glyphs). The PNG is encoded by hand (RGB,
zlib via `node:zlib`) and then read back and validated against the
competition gate: whole PNG, at most 1 MiB, exactly 1024x1024, complete
IEND chunk. Two runs produce byte-identical output.

```sh
node main.ts
# wrote /output/entry.png: 15514 bytes, 1024x1024
# validated /output/entry.png: whole PNG, 15514 bytes, 1024x1024
```
