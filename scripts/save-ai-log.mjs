#!/usr/bin/env node
// Saves the Claude Code transcript as readable Markdown in ai-logs/.
// Usage (hook): node scripts/save-ai-log.mjs [--push]   (hook JSON on stdin)
// Never fails loudly: all errors are swallowed, exit code is always 0.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGS = path.join(ROOT, 'ai-logs');
const MAX_TOOL_OUT = 1500;

const redact = (s) => String(s)
  .replace(/ABSK[A-Za-z0-9+/=_-]+/g, '[REDACTED]')
  .replace(/\b(sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|xox[abpr]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,})/g, '[REDACTED]')
  .replace(/(bearer\s+|token["'=:\s]+|secret["'=:\s]+|password["'=:\s]+|api[_-]?key["'=:\s]+)[^\s"']{8,}/gi, '$1[REDACTED]')
  .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+/g, '[REDACTED]')
  // generic long secrets: 32+ chars mixing letters and digits, but not plain hex (git hashes)
  .replace(/[A-Za-z0-9+/_=-]{32,}/g, (m) => (/[0-9]/.test(m) && /[A-Za-z]/.test(m) && !/^[0-9a-f-]+$/i.test(m) && !m.includes('/') ? '[REDACTED]' : m));

const clip = (s, n) => (s.length > n ? s.slice(0, n) + `\n… [${s.length - n} chars truncated]` : s);
const fence = (s) => '```\n' + s.replace(/```/g, "'''") + '\n```';
const textOf = (c) => typeof c === 'string' ? c
  : Array.isArray(c) ? c.map((b) => b.type === 'text' ? b.text : '').join('\n') : '';

function render(lines, sessionId) {
  const out = [`<!-- session: ${sessionId} -->`, `# Claude Code session log`, '',
    `- Session: \`${sessionId}\``, `- Account: ${process.env.CLAUDE_CODE_USE_BEDROCK ? 'kit (Bedrock)' : 'personal'}`];
  let started = false, last = '';
  for (const line of lines) {
    let e; try { e = JSON.parse(line); } catch { continue; }
    if (!started && e.timestamp) { out.push(`- Started: ${e.timestamp}`, ''); started = true; }
    const m = e.message; if (!m || e.isMeta || !['user', 'assistant'].includes(e.type)) continue;
    const content = typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content || [];
    for (const b of content) {
      if (b.type === 'text' && b.text?.trim()) {
        if (/^<(local-command|command-name|system-reminder)/.test(b.text.trim()) || b.text === last) continue;
        last = b.text;
        out.push(`## ${e.type === 'user' ? '🧑 User' : '🤖 Claude'}`, '', b.text.trim(), '');
      } else if (b.type === 'tool_use') {
        const inp = b.input || {};
        const summary = inp.command || inp.file_path || inp.pattern || inp.description || JSON.stringify(inp);
        out.push(`**🔧 ${b.name}:** \`${String(summary).split('\n')[0].slice(0, 200)}\``, '');
        if (inp.content || inp.new_string) out.push('<details><summary>content</summary>', '', fence(clip(inp.content || inp.new_string, MAX_TOOL_OUT)), '', '</details>', '');
      } else if (b.type === 'tool_result') {
        const t = textOf(b.content).trim();
        if (t) out.push('<details><summary>result</summary>', '', fence(clip(t, MAX_TOOL_OUT)), '', '</details>', '');
      }
    }
  }
  return redact(out.join('\n')) + '\n';
}

function targetFile(sessionId) {
  fs.mkdirSync(LOGS, { recursive: true });
  const files = fs.readdirSync(LOGS);
  for (const f of files.filter((f) => f.endsWith('.md'))) {
    const head = fs.readFileSync(path.join(LOGS, f), 'utf8').slice(0, 200);
    if (head.includes(`<!-- session: ${sessionId} -->`)) return path.join(LOGS, f);
  }
  const d = new Date();
  const prefix = `claude-${process.env.CLAUDE_CODE_USE_BEDROCK ? 'kit' : 'personal'}-${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-`;
  const nums = files.filter((f) => f.startsWith(prefix)).map((f) => parseInt(f.slice(prefix.length), 10) || 0);
  return path.join(LOGS, `${prefix}${String(Math.max(0, ...nums) + 1).padStart(2, '0')}.md`);
}

function gitPush() {
  const run = (c) => execSync(c, { cwd: ROOT, stdio: 'ignore', timeout: 30000 });
  run('git add ai-logs/');
  try { run('git diff --cached --quiet -- ai-logs/'); return; } catch { /* has changes */ }
  run('git commit -m "[LOG] session log" -- ai-logs/');
  run('git pull --rebase --autostash');
  run('git push');
}

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  if (input.transcript_path && fs.existsSync(input.transcript_path)) {
    const sid = input.session_id || path.basename(input.transcript_path, '.jsonl');
    const lines = fs.readFileSync(input.transcript_path, 'utf8').split('\n').filter(Boolean);
    const file = targetFile(sid);
    let md = render(lines, sid);
    // Subagent transcripts live in <session>/subagents/agent-*.jsonl; append them so all AI work is logged
    const subDir = path.join(path.dirname(input.transcript_path), sid, 'subagents');
    if (fs.existsSync(subDir)) for (const f of fs.readdirSync(subDir).filter((f) => f.endsWith('.jsonl')).sort()) {
      let desc = ''; try { desc = JSON.parse(fs.readFileSync(path.join(subDir, f.replace('.jsonl', '.meta.json')), 'utf8')).description || ''; } catch {}
      md += `\n---\n\n# Subagent: ${desc || f}\n\n` + render(fs.readFileSync(path.join(subDir, f), 'utf8').split('\n').filter(Boolean), f.replace('.jsonl', ''));
    }
    fs.writeFileSync(file, md);
    if (process.argv.includes('--print')) console.log(file);
  }
  if (process.argv.includes('--push')) gitPush();
} catch { /* never fail loudly */ }
process.exit(0);
