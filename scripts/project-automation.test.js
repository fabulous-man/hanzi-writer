import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

describe('project textbook automation configuration', () => {
  it('exposes validation and publishing commands through npm', async () => {
    const packageJson = JSON.parse(
      await readFile(new URL('../package.json', import.meta.url), 'utf8'),
    );

    expect(packageJson.scripts['textbooks:validate']).toBe(
      'node scripts/validate-textbooks.mjs',
    );
    expect(packageJson.scripts['textbooks:publish']).toBe(
      'node scripts/publish-textbooks.mjs',
    );
  });

  it('validates textbooks in the GitHub Pages workflow', async () => {
    const workflow = await readFile(
      new URL('../.github/workflows/deploy-pages.yml', import.meta.url),
      'utf8',
    );

    expect(workflow).toContain('run: npm run textbooks:validate');
    expect(workflow.indexOf('run: npm run textbooks:validate')).toBeLessThan(
      workflow.indexOf('run: npm test -- --run'),
    );
  });
});
