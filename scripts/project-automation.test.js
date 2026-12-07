import { access, readFile } from 'node:fs/promises';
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

  it('validates and tests before building in the GitHub Pages workflow', async () => {
    const workflow = await readFile(
      new URL('../.github/workflows/deploy-pages.yml', import.meta.url),
      'utf8',
    );

    expect(workflow).toContain('run: npm run textbooks:validate');
    expect(workflow.indexOf('run: npm run textbooks:validate')).toBeLessThan(
      workflow.indexOf('run: npm test -- --run'),
    );
    expect(workflow.indexOf('run: npm test -- --run')).toBeLessThan(
      workflow.indexOf('run: npm run build'),
    );
  });

  it('deploys the build artifact with minimal GitHub Pages permissions', async () => {
    const workflow = await readFile(
      new URL('../.github/workflows/deploy-pages.yml', import.meta.url),
      'utf8',
    );

    expect(workflow).toContain('contents: read');
    expect(workflow).toContain('pages: write');
    expect(workflow).toContain('id-token: write');
    expect(workflow).toContain('actions/checkout@v7');
    expect(workflow).toContain('actions/setup-node@v7');
    expect(workflow).toContain('actions/configure-pages@v6');
    expect(workflow).toContain('actions/upload-pages-artifact@v5');
    expect(workflow).toContain('actions/deploy-pages@v5');
    expect(workflow).toContain('path: dist');
  });

  it('does not keep the retired SSH server deployment', async () => {
    await expect(
      access(new URL('../.github/workflows/deploy-server.yml', import.meta.url)),
    ).rejects.toThrow();
    await expect(access(new URL('./deploy-release.sh', import.meta.url))).rejects.toThrow();
  });
});
