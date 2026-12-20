/// <reference types="jest" />

import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { loadUpdated } from '../../lib/loadUpdated';

const gitIdent = ['-c', 'user.name=test', '-c', 'user.email=test@example.com'];

function git(cwd: string, args: string[], env?: Record<string, string>): string {
  return execFileSync('git', [...gitIdent, ...args], {
    cwd,
    encoding: 'utf8',
    env: env ? { ...process.env, ...env } : process.env,
  });
}

function writePost(repo: string, name: string, body: string): void {
  const dir = path.join(repo, 'node/app/src/posts');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), body);
}

function withoutVercelGitEnv<T>(fn: () => T): T {
  const saved = {
    owner: process.env.VERCEL_GIT_REPO_OWNER,
    slug: process.env.VERCEL_GIT_REPO_SLUG,
    vercel: process.env.VERCEL,
  };
  delete process.env.VERCEL_GIT_REPO_OWNER;
  delete process.env.VERCEL_GIT_REPO_SLUG;
  delete process.env.VERCEL;
  try {
    return fn();
  } finally {
    if (saved.owner === undefined) delete process.env.VERCEL_GIT_REPO_OWNER;
    else process.env.VERCEL_GIT_REPO_OWNER = saved.owner;
    if (saved.slug === undefined) delete process.env.VERCEL_GIT_REPO_SLUG;
    else process.env.VERCEL_GIT_REPO_SLUG = saved.slug;
    if (saved.vercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = saved.vercel;
  }
}

it('浅い clone では境界コミット日を未変更記事に付けない', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'load-updated-'));
  const full = path.join(root, 'full');
  const shallow = path.join(root, 'shallow');
  fs.mkdirSync(full);

  try {
    git(full, ['init', '-b', 'main']);
    writePost(full, 'old.md', 'old\n');
    git(full, ['add', '.']);
    git(full, ['commit', '-m', 'add old'], {
      GIT_AUTHOR_DATE: '2022-08-28T20:25:32+09:00',
      GIT_COMMITTER_DATE: '2022-08-28T20:25:32+09:00',
    });
    const oldIso = git(full, ['log', '-1', '--format=%cI']).trim();

    fs.writeFileSync(path.join(full, 'README.md'), 'one\n');
    git(full, ['add', '.']);
    git(full, ['commit', '-m', 'unrelated 1'], {
      GIT_AUTHOR_DATE: '2026-06-13T17:20:11+09:00',
      GIT_COMMITTER_DATE: '2026-06-13T17:20:11+09:00',
    });
    const boundaryIso = git(full, ['log', '-1', '--format=%cI']).trim();

    writePost(full, 'recent.md', 'recent\n');
    git(full, ['add', '.']);
    git(full, ['commit', '-m', 'add recent'], {
      GIT_AUTHOR_DATE: '2026-11-01T18:12:03+09:00',
      GIT_COMMITTER_DATE: '2026-11-01T18:12:03+09:00',
    });
    const recentIso = git(full, ['log', '-1', '--format=%cI']).trim();

    git(root, ['clone', '--depth=2', `file://${full}`, shallow]);
    expect(git(shallow, ['rev-parse', '--is-shallow-repository']).trim()).toBe(
      'true',
    );

    const grafted = git(shallow, [
      'log',
      '--format=%cI',
      '--name-only',
      '--',
      'node/app/src/posts',
    ]);
    expect(grafted).toContain(boundaryIso);
    expect(grafted).toContain('old.md');

    git(shallow, ['remote', 'remove', 'origin']);

    const dates = withoutVercelGitEnv(() => loadUpdated(shallow));
    expect(dates.get('recent.md')).toBe(recentIso);
    expect(dates.get('old.md')).toBeUndefined();
    expect(dates.get('old.md')).not.toBe(boundaryIso);

    const fullDates = loadUpdated(full);
    expect(fullDates.get('old.md')).toBe(oldIso);
    expect(fullDates.get('recent.md')).toBe(recentIso);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

it('浅い clone でも origin があれば本当の最終変更日が付く', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'load-updated-deep-'));
  const full = path.join(root, 'full');
  const shallow = path.join(root, 'shallow');
  fs.mkdirSync(full);

  try {
    git(full, ['init', '-b', 'main']);
    writePost(full, 'old.md', 'old\n');
    git(full, ['add', '.']);
    git(full, ['commit', '-m', 'add old'], {
      GIT_AUTHOR_DATE: '2021-08-17T17:55:21+09:00',
      GIT_COMMITTER_DATE: '2021-08-17T17:55:21+09:00',
    });
    const oldIso = git(full, ['log', '-1', '--format=%cI']).trim();

    fs.writeFileSync(path.join(full, 'README.md'), 'one\n');
    git(full, ['add', '.']);
    git(full, ['commit', '-m', 'unrelated'], {
      GIT_AUTHOR_DATE: '2026-06-13T17:20:11+09:00',
      GIT_COMMITTER_DATE: '2026-06-13T17:20:11+09:00',
    });

    writePost(full, 'recent.md', 'recent\n');
    git(full, ['add', '.']);
    git(full, ['commit', '-m', 'add recent'], {
      GIT_AUTHOR_DATE: '2026-11-01T18:12:03+09:00',
      GIT_COMMITTER_DATE: '2026-11-01T18:12:03+09:00',
    });
    const recentIso = git(full, ['log', '-1', '--format=%cI']).trim();

    git(root, ['clone', '--depth=2', `file://${full}`, shallow]);
    expect(git(shallow, ['rev-parse', '--is-shallow-repository']).trim()).toBe(
      'true',
    );

    const dates = loadUpdated(shallow);
    expect(dates.get('old.md')).toBe(oldIso);
    expect(dates.get('recent.md')).toBe(recentIso);
    expect(git(shallow, ['rev-parse', '--is-shallow-repository']).trim()).toBe(
      'false',
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
