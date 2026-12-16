# Map perf

Software-rendered (headless Chrome); FPS is unreliable. Flags: calls > 300, tris > 300k.

| scene | draw calls | tris (incl. shadow pass) | tris (no shadows) | fps | anchors | nav | colliders | flag |
|---|---|---|---|---|---|---|---|---|
| airport | 205 | 468,572 | 234,365 | 60 | 21 | 4 | 48 | TRIS |
| yaowarat | 351 | 42,590 | 22,622 | 60 | 27 | 23 | 62 | CALLS |
| river | 212 | 14,542 | 7,506 | 60 | 15 | 9 | 50 |  |
| hospital | 174 | 15,930 | 8,278 | 60 | 22 | 17 | 75 |  |

## Console errors/warnings

none
