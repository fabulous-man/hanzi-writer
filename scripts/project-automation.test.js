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

  it('validates and tests before building in the server deployment workflow', async () => {
    const workflow = await readFile(
      new URL('../.github/workflows/deploy-server.yml', import.meta.url),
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

  it('deploys a SHA-addressed release through dedicated SSH secrets', async () => {
    const workflow = await readFile(
      new URL('../.github/workflows/deploy-server.yml', import.meta.url),
      'utf8',
    );
    const deployScript = await readFile(
      new URL('./deploy-release.sh', import.meta.url),
      'utf8',
    );

    expect(workflow).toContain('contents: read');
    expect(workflow).not.toContain('pages: write');
    expect(workflow).toContain('secrets.DEPLOY_HOST');
    expect(workflow).toContain('secrets.DEPLOY_USER');
    expect(workflow).toContain('secrets.DEPLOY_SSH_KEY');
    expect(workflow).toContain('secrets.DEPLOY_KNOWN_HOSTS');
    expect(workflow).toContain('scripts/deploy-release.sh');
    expect(workflow).toContain('$GITHUB_SHA');
    expect(workflow.indexOf('secrets.DEPLOY_SSH_KEY')).toBeGreaterThan(
      workflow.indexOf('run: npm run build'),
    );
    expect(workflow.indexOf('secrets.DEPLOY_HOST')).toBeGreaterThan(
      workflow.indexOf('run: npm run build'),
    );

    expect(deployScript).toContain('set -Eeuo pipefail');
    expect(deployScript).toContain('/var/www/hanzi-writer/releases');
    expect(deployScript).toContain('ln -sfn');
    expect(deployScript).toContain('mv -Tf');
  });

  it('does not keep the retired GitHub Pages workflow', async () => {
    await expect(
      access(new URL('../.github/workflows/deploy-pages.yml', import.meta.url)),
    ).rejects.toThrow();
  });

  it('keeps deployment shell scripts on LF line endings', async () => {
    const attributes = await readFile(new URL('../.gitattributes', import.meta.url), 'utf8');

    expect(attributes).toContain('*.sh text eol=lf');
  });
});
