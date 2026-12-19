import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const POSTS_PATH = 'node/app/src/posts';

const gitOpts = (repoRoot: string) => ({
  cwd: repoRoot,
  encoding: 'utf8' as const,
  stdio: ['ignore', 'pipe', 'ignore'] as ['ignore', 'pipe', 'ignore'],
  maxBuffer: 10 * 1024 * 1024,
  timeout: 60_000,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
});

function git(repoRoot: string, args: string[]): string {
  return execFileSync('git', args, gitOpts(repoRoot));
}

function historyRemote(repoRoot: string): string | null {
  try {
    const url = git(repoRoot, ['remote', 'get-url', 'origin']).trim();
    if (url) return url;
  } catch {
    // Vercel clone has no remotes
  }
  const owner = process.env.VERCEL_GIT_REPO_OWNER;
  const slug = process.env.VERCEL_GIT_REPO_SLUG;
  if (owner && slug) return `https://github.com/${owner}/${slug}.git`;
  if (process.env.VERCEL) return 'https://github.com/keitaroooo/techblog.git';
  return null;
}

function deepenIfShallow(repoRoot: string): void {
  try {
    if (
      git(repoRoot, ['rev-parse', '--is-shallow-repository']).trim() !== 'true'
    ) {
      return;
    }
    // shortcut: Vercel clones --depth=10 with no origin; fetch --unshallow without a URL exits 0 and stays shallow. Boundary dates are dropped below if this still fails.
    const remote = historyRemote(repoRoot);
    if (!remote) return;
    git(repoRoot, ['fetch', '--unshallow', '--quiet', remote]);
  } catch {
    // keep going; shallow-boundary dates are untrustworthy
  }
}

function shallowCommits(repoRoot: string): Set<string> {
  const out = new Set<string>();
  try {
    if (
      git(repoRoot, ['rev-parse', '--is-shallow-repository']).trim() !== 'true'
    ) {
      return out;
    }
    const rel = git(repoRoot, ['rev-parse', '--git-path', 'shallow']).trim();
    const file = path.isAbsolute(rel) ? rel : path.join(repoRoot, rel);
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      const sha = line.trim();
      if (sha) out.add(sha);
    }
  } catch {
    // not a git checkout
  }
  return out;
}

export function loadUpdated(repoRoot: string): Map<string, string> {
  const map = new Map<string, string>();
  try {
    deepenIfShallow(repoRoot);
    const boundary = shallowCommits(repoRoot);
    const log = git(repoRoot, [
      'log',
      '--format=%H %cI',
      '--name-only',
      '--',
      POSTS_PATH,
    ]);
    let sha: string | null = null;
    let iso: string | null = null;
    for (const line of log.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const header = /^([0-9a-f]{40}) (\d{4}-\d{2}-\d{2}T\S+)$/.exec(trimmed);
      if (header) {
        sha = header[1];
        iso = header[2];
        continue;
      }
      const base = path.basename(trimmed);
      if (!base.endsWith('.md') || !iso || !sha || map.has(base)) continue;
      // Grafted boundary commits list every file; that day is not a real last change.
      if (boundary.has(sha)) continue;
      map.set(base, iso);
    }
  } catch {
    return map;
  }
  return map;
}
