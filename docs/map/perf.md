# Map perf

Software-rendered (headless Chrome); FPS is unreliable. Flags: calls > 300, tris > 300k.

| scene | draw calls | triangles | fps | anchors | nav | colliders | flag |
|---|---|---|---|---|---|---|---|
| airport | 145 | 468,572 | 60 | 21 | 4 | 48 | TRIS |
| yaowarat | 136 | 41,414 | 60 | 27 | 10 | 56 |  |
| river | 127 | 14,758 | 60 | 15 | 9 | 29 |  |
| hospital | 50 | 15,930 | 60 | 22 | 17 | 58 |  |
