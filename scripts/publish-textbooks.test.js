import { describe, expect, it } from 'vitest';
import { stat } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';

import {
  assertOnlyTextbookChanges,
  findWorkflowRun,
  formatCapturedOutput,
  getRepositoryRoot,
  parseGitStatus,
  WORKFLOW_FILE,
} from './publish-textbooks.mjs';

describe('textbook publishing automation', () => {
  it('waits for the private-repository server deployment workflow', () => {
    expect(WORKFLOW_FILE).toBe('deploy-server.yml');
  });

  it('parses null-delimited Git status without breaking Chinese or spaced paths', () => {
    const changes = parseGitStatus(
      ' M textbooks/常见汉字1000.txt\0?? textbooks/小学 生字.txt\0',
    );

    expect(changes).toEqual([
      { status: ' M', path: 'textbooks/常见汉字1000.txt' },
      { status: '??', path: 'textbooks/小学 生字.txt' },
    ]);
  });

  it('preserves porcelain status whitespace when requested', () => {
    const status = ' M textbooks/常见汉字1000.txt\0';

    expect(formatCapturedOutput(status, true)).toBe(status);
    expect(formatCapturedOutput('  main\n')).toBe('main');
  });

  it('accepts only textbook changes and rejects unrelated or empty worktrees', () => {
    expect(
      assertOnlyTextbookChanges(' M textbooks/常见汉字1000.txt\0?? textbooks/启蒙.txt\0'),
    ).toHaveLength(2);
    expect(() => assertOnlyTextbookChanges(' M src/app.js\0')).toThrow(/课本目录外/);
    expect(() => assertOnlyTextbookChanges('?? textbooks/分级/一年级.txt\0')).toThrow(
      /课本目录外/,
    );
    expect(() => assertOnlyTextbookChanges('?? textbooks/大写.TXT\0')).toThrow(/课本目录外/);
    expect(() => assertOnlyTextbookChanges('')).toThrow(/没有需要发布的课本改动/);
  });

  it('selects the workflow run for the pushed commit only', () => {
    const run = findWorkflowRun(
      [
        { databaseId: 12, headSha: 'older', status: 'completed' },
        { databaseId: 34, headSha: 'current', status: 'queued' },
      ],
      'current',
    );

    expect(run).toMatchObject({ databaseId: 34, status: 'queued' });
    expect(findWorkflowRun([], 'current')).toBeNull();
  });

  it('resolves the repository root as a native absolute path', async () => {
    const repositoryRoot = getRepositoryRoot();

    expect(isAbsolute(repositoryRoot)).toBe(true);
    expect((await stat(join(repositoryRoot, 'package.json'))).isFile()).toBe(true);
  });
});
