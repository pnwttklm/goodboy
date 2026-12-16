# Lessons

- **Gate pushes on the secret check.** Chain with `&&`, never `;`, so a failed check stops the
  push. Headless `stream-json` logs embed base64 screenshots, which randomly contain "ABSK", so a
  generic `ABSK[A-Za-z0-9+/=]{20,}` grep gives false positives. Check for the team token's
  actual prefix instead (first ~16 chars, kept local, never written to the repo).
