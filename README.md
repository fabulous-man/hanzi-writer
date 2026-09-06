# 一笔一画 · 汉字笔顺练习

一个完全使用本地数据的简体中文笔顺学习网页。输入单个汉字，或粘贴一段文字，即可查看 animCJK 笔顺动画、总笔画数，以及“已有笔画 + 当前新增笔画高亮”的逐画累计图。

## 在线访问

[![Deploy to Tokyo server](https://github.com/fabulous-man/hanzi-writer/actions/workflows/deploy-server.yml/badge.svg)](https://github.com/fabulous-man/hanzi-writer/actions/workflows/deploy-server.yml)

- 网站：[https://hanzi.cuitsoftware.online](https://hanzi.cuitsoftware.online)
- 自动部署：[GitHub Actions](https://github.com/fabulous-man/hanzi-writer/actions/workflows/deploy-server.yml)

源码仓库保持私有。每次向 `main` 分支推送代码时，GitHub Actions 会自动运行课本校验、测试和构建，再通过专用 SSH 部署账号将版本发布到 Nginx 服务器。

## 已实现功能

- 单个汉字搜索与手动重新播放
- 段落练习支持“上一个字 / 下一个字”连续切换
- 内置“常见汉字1000”练习课本（1000 个字条目，去重后 980 个不同汉字）
- 当前字笔顺动画自动循环
- 总笔画数与逐画累计静态图
- 当前新增笔画使用朱红色高亮
- 段落提取、非汉字过滤、按首次出现顺序去重
- 汉字选择栏最多显示两行，超出部分使用滚动条查看
- 桌面端、平板和手机响应式布局
- 8,014 个 animCJK 简体中文 SVG 均随项目本地部署

## 添加与发布练习课本

项目会在构建时自动读取根目录 `textbooks/` 中的所有 `.txt` 文件：

1. 把 UTF-8 编码的课本文字保存为 `textbooks/课本名称.txt`。
2. TXT 文件名会显示为课本名称；内容中的标点、数字、空格会被忽略，重复汉字会自动去重。
3. 本地校验课本：

   ```bash
   npm run textbooks:validate
   ```

4. 自动校验、测试、构建、提交、推送并等待服务器部署：

   ```bash
   npm run textbooks:publish
   ```

发布前需确保 GitHub CLI 已登录（`gh auth status`）。发布命令必须在 `main` 分支运行，并要求工作区只包含 `textbooks/` 顶层的小写 `.txt` 改动，以免自动提交夹带其他文件。脚本会使用提交信息 `chore(textbooks): 更新练习课本`，推送后自动等待 `deploy-server.yml` 对应的 GitHub Action 完成。新增课本不需要再修改 JavaScript 或 workflow。

## 服务器部署

生产站点由 `Tokyo_1` 上的 Nginx 提供，静态文件位于 `/var/www/hanzi-writer`。部署工作流使用以下 GitHub Actions Secrets：

- `DEPLOY_HOST`：服务器地址
- `DEPLOY_USER`：无 sudo 权限的专用部署账号
- `DEPLOY_SSH_KEY`：专用部署私钥
- `DEPLOY_KNOWN_HOSTS`：固定的 SSH 主机公钥

工作流将每次构建存入以 Git commit SHA 命名的 `releases/` 目录，通过 `current` 软链接原子切换版本。部署密钥和服务器信息不得提交到 Git 仓库。

## 本地运行

需要 Node.js 20.19+ 或 22.12+。

```bash
npm install
npm run dev
```

浏览器访问终端显示的本地地址（通常为 `http://localhost:5173`）。

## 测试与构建

```bash
npm test -- --run
npm run build
```

构建结果位于 `dist/`。项目使用相对资源路径，因此可以把 `dist/` 部署在网站根目录或任意子目录；请通过静态 HTTP 服务器访问，不要直接双击 `index.html` 使用 `file://` 打开。

## 数据来源与许可

简体字数据来自 [parsimonhi/animCJK](https://github.com/parsimonhi/animCJK) 的 `svgsZhHans`，本地同步版本：`ec5e17cca76c87587790bcbce5ea0b4d4fb753d6`。

上游许可文件随数据保存在：

- `public/animcjk/licenses/COPYING.txt`
- `public/animcjk/licenses/LGPL.txt`

应用界面与业务代码位于 `src/`，未修改上游 SVG 内容。
