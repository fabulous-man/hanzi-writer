import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

export const WORKFLOW_FILE = 'deploy-pages.yml';
const COMMIT_MESSAGE = 'chore(textbooks): 更新练习课本';
const TEXTBOOK_PATH_PATTERN = /^textbooks\/[^/]+\.txt$/;
const REPOSITORY_ROOT = getRepositoryRoot();

export function getRepositoryRoot(moduleUrl = import.meta.url) {
  return fileURLToPath(new URL('../', moduleUrl));
}

function executable(name) {
  if (process.platform !== 'win32') {
    return name;
  }

  if (name === 'npm') {
    return 'npm.cmd';
  }

  return name;
}

export function formatCapturedOutput(output, preserveWhitespace = false) {
  const text = String(output ?? '');
  return preserveWhitespace ? text : text.trim();
}

function run(command, args, { capture = false, preserveWhitespace = false } = {}) {
  const result = spawnSync(executable(command), args, {
    cwd: REPOSITORY_ROOT,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    windowsHide: true,
  });

  if (result.error) {
    throw new Error(`无法运行 ${command}：${result.error.message}`);
  }

  if (result.status !== 0) {
    const detail = capture ? String(result.stderr || result.stdout).trim() : '';
    throw new Error(`${command} ${args.join(' ')} 执行失败${detail ? `：${detail}` : ''}`);
  }

  return capture ? formatCapturedOutput(result.stdout, preserveWhitespace) : '';
}

export function parseGitStatus(statusOutput) {
  const fields = String(statusOutput ?? '').split('\0');
  const changes = [];

  for (let index = 0; index < fields.length; index += 1) {
    const field = fields[index];
    if (!field) {
      continue;
    }

    const status = field.slice(0, 2);
    const path = field.slice(3);
    changes.push({ status, path });

    if (/[RC]/.test(status) && fields[index + 1]) {
      changes.push({ status: `${status}:source`, path: fields[index + 1] });
      index += 1;
    }
  }

  return changes;
}

export function assertOnlyTextbookChanges(statusOutput) {
  const changes = parseGitStatus(statusOutput);

  if (changes.length === 0) {
    throw new Error('没有需要发布的课本改动。请先在 textbooks 文件夹添加或修改 TXT。');
  }

  const unrelated = changes.filter(({ path }) => !TEXTBOOK_PATH_PATTERN.test(path));
  if (unrelated.length > 0) {
    throw new Error(
      `检测到课本目录外的改动，已停止自动提交：${unrelated.map(({ path }) => path).join('、')}`,
    );
  }

  return changes;
}

export function findWorkflowRun(runs, headSha) {
  return runs.find((run) => run.headSha === headSha) ?? null;
}

async function waitForWorkflow(headSha) {
  console.log('正在等待 GitHub Pages Action 启动…');

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const output = run(
      'gh',
      [
        'run',
        'list',
        '--workflow',
        WORKFLOW_FILE,
        '--commit',
        headSha,
        '--limit',
        '5',
        '--json',
        'databaseId,headSha,status,conclusion,url',
      ],
      { capture: true },
    );
    const workflowRun = findWorkflowRun(JSON.parse(output || '[]'), headSha);

    if (workflowRun) {
      console.log(`已触发 Action：${workflowRun.url}`);
      run('gh', [
        'run',
        'watch',
        String(workflowRun.databaseId),
        '--exit-status',
        '--interval',
        '5',
      ]);
      return workflowRun;
    }

    await delay(2000);
  }

  throw new Error('推送成功，但 60 秒内未找到对应的 GitHub Pages Action。');
}

async function main() {
  const insideRepository = run('git', ['rev-parse', '--is-inside-work-tree'], { capture: true });
  if (insideRepository !== 'true') {
    throw new Error('当前目录不是 Git 仓库。');
  }

  const branch = run('git', ['branch', '--show-current'], { capture: true });
  if (branch !== 'main') {
    throw new Error(`自动发布只能在 main 分支运行，当前分支为 ${branch || 'detached HEAD'}。`);
  }

  const status = run(
    'git',
    ['status', '--porcelain=v1', '-z', '--untracked-files=all'],
    { capture: true, preserveWhitespace: true },
  );
  const changes = assertOnlyTextbookChanges(status);
  console.log(`检测到 ${changes.length} 项课本改动。`);

  run('gh', ['auth', 'status']);
  run('git', ['fetch', 'origin', 'main']);
  const divergence = run(
    'git',
    ['rev-list', '--left-right', '--count', 'HEAD...origin/main'],
    { capture: true },
  )
    .split(/\s+/)
    .map(Number);

  if (divergence[0] !== 0 || divergence[1] !== 0) {
    throw new Error('本地 main 与 origin/main 不同步，请先处理待推送或待拉取的提交。');
  }

  run('npm', ['run', 'textbooks:validate']);
  run('npm', ['test', '--', '--run']);
  run('npm', ['run', 'build']);

  run('git', ['add', '--all', '--', 'textbooks']);
  run('git', ['commit', '-m', COMMIT_MESSAGE]);
  const headSha = run('git', ['rev-parse', 'HEAD'], { capture: true });
  run('git', ['push', 'origin', 'main']);

  await waitForWorkflow(headSha);
  console.log('✓ 课本已提交、推送，并通过 GitHub Pages Action 部署。');
}

const entryPoint = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : '';
if (entryPoint === import.meta.url) {
  main().catch((error) => {
    console.error(`发布失败：${error.message}`);
    process.exitCode = 1;
  });
}
