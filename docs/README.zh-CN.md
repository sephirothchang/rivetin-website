<p align="center">
  <img src="../src/mark.svg" alt="Rivetin" width="64" height="64">
</p>

<h1 align="center">Rivetin 官网</h1>

<p align="center">
  <a href="../README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://github.com/sephirothchang/rivetin-website/actions/workflows/deploy-pages.yml"><img src="https://github.com/sephirothchang/rivetin-website/actions/workflows/deploy-pages.yml/badge.svg?branch=main" alt="官网部署"></a>
  <img src="https://img.shields.io/badge/Rivetin_0.4.4--rc.1-CloudTower_4.10.0-536d82?style=flat-square" alt="Rivetin 0.4.4-rc.1适用于 CloudTower 4.10.0">
  <img src="https://img.shields.io/badge/Framework_API-1-536d82?style=flat-square" alt="框架 API 1">
</p>

<p align="center">
  <a href="https://rivetin.dev/#platform">为什么选择 Rivetin</a> &nbsp;·&nbsp;
  <a href="https://rivetin.dev/#downloads">平台组件</a> &nbsp;·&nbsp;
  <a href="https://rivetin.dev/#extensions">插件预览</a> &nbsp;·&nbsp;
  <a href="https://rivetin.dev/#get-started">快速入门</a>
</p>

Rivetin 是面向 CloudTower 的独立扩展平台，将主机终端、vCenter 纳管和快照保护集成到同一个工作区。本仓库保存官网和公开清单。官网默认使用英语，可在右上角的语言菜单中切换为简体中文、日语、法语、德语或俄语。平台及插件源码由私有主仓库管理。

## 插件指南

[扩展列表](https://rivetin.dev/#extensions)和[插件指南](https://rivetin.dev/guide.html#plugin-guides)展示 Rivetin 0.4.4-rc.1 的 13 款插件，包含内置 SSH 通道和小维。该预发布版仅适配 CloudTower 4.10.0。最新稳定版仍为 0.4.2。

自动巡检已迁入[集群健康](https://rivetin.dev/docs/plugins/skyline-health.html)，迁移步骤见[原插件指南](https://rivetin.dev/docs/plugins/auto-inspection.html)。历史目录和[安全策略转换指南](https://rivetin.dev/docs/plugins/security-policy-converter.html)仍可单独查看。安全策略转换和 [CloudTower 备份](https://rivetin.dev/docs/plugins/cloudtower-backup.html)均不在本次发行范围内。

## 插件开发指南

官网手册支持简体中文和英文。其他站点语言回退到英文并保留原偏好。八篇共 56 章，另有 99 个挂载点。同步维护 `src/developer-guide.json` 与 `src/developer-en.json` 的中英文正文。中文文件定义章节顺序、旧链接映射及共享示例。首页、侧栏和前后章导航共用目录。

完成正式构建和检查后，运行 `node scripts/build-offline-guide.mjs <开发包解压根目录> <新目录>`。使用与 `src/developer-guide.json` 中 `kit.sdk` 一致的已核验 SDK 中同时包含 SHA256SUMS 和 Rivetin-SDK 的目录，输出放在 dist 之外。单文件 HTML 内含中英文、字体、全部示意图及选定的 SDK 源码附件。官网不附带这些源码。

执行 `node scripts/import-developer-guide.mjs <离线手册.html>` 比对离线版与 dist。只有审阅完整替代版后才追加 `--import <已核定的SHA256>` 导入数据和示意图。重新构建，执行 `python scripts/guide-fonts.py`，完成内容及交互检查后再发布。保留旧章节 ID，移动小节时添加 redirects 映射。

## 从发行清单同步

发行流程传入已核对的预发布版或稳定版版本号 `version`、完整源码提交号 `commit` 及 `plugins[]`。各项包含 `id`、独立版本 `version`、`frameworkApi` 和 `compatibility`，其中 `frameworkMinVersion` 为框架最低版本，`towerBuilds` 取平台与插件共同支持的版本。

```sh
node scripts/sync-prerelease.mjs plan --input display.json
node scripts/sync-prerelease.mjs sync --input display.json
node scripts/sync-prerelease.mjs check --input display.json
node scripts/guide-versions.mjs ../rivetin/Rivetin-Plugins
```

可用 `--input -` 从标准输入读取。仅 `sync` 更新 `src/prerelease.json` 和 `src/guide-versions.json`。发布前核对六语文案。该步骤不会开放下载，也不会改动历史市场。以下目录流程独立执行。

官网通过主项目生成的 `public-input.json` 接收版本、插件预览和兼容声明。只接收预览元数据。安装器、平台包、插件 ZIP 和业务镜像仅在私有仓库中交付。新增插件须先补齐官网文案、各语言翻译、操作指南和必要的字体字符。

主项目的本地演练会在隔离副本中执行下列同步。第一条命令会写入副本的项目快照、目录和账本。第二条只读复核。

```sh
npm run sync:project -- --input <public-input.json>
npm run sync:project -- --input <public-input.json> --check
```

演练数据标记为 `rehearsal`，只允许在本地副本使用 `node scripts/check.mjs --production --rehearsal` 验证。Pages 的生产检查拒绝演练快照。正式同步需要已经确认的私有发行和官网发布授权。提交后按目录编号核对 HTTPS 返回内容及摘要。使用 Chrome MCP 验证本地页面和交互。

## 历史内部预览 0.4.0-alpha.3

**暂未开放下载。** 官网展示组件功能、版本与兼容性，不提供安装器、离线包或插件包。[使用指南](https://rivetin.dev/guide.html)中的安装步骤适用于已取得内部构建的团队。

| 组件 | 预览版本 | 用途 |
| --- | --- | --- |
| 命令行安装器（CLI） | `0.4.0-alpha.3` | 在 Windows 或 macOS 上安装、修复和升级 Rivetin。 |
| 框架与 Island | `0.4.0-alpha.3` | 管理权限，将插件接入 CloudTower。 |
| 生命周期管理器（LCM） | `0.2.0-alpha.2` | 协调服务器上的维护与恢复操作。 |
| 运行时 | `1.1.0` | 在 Linux AMD64 上运行插件后端服务。 |

目标服务器使用 Linux AMD64。本次在 CloudTower 4.10.0 测试环境完成了实机升级和服务健康检查。CloudTower 4.9.0 仅完成离线验证。macOS 安装器已交叉编译，尚未在 Mac 上实测。

## 历史插件预览 0.4.0-alpha.3

当时的 [v4 清单](../public/catalog/v4/plugins.json)收录 10 个插件，每个插件仅保留一个预览版本。所有条目均声明使用框架 API 1，适用于上述两个 CloudTower 版本，状态为草稿，不包含实际下载地址或软件包摘要。[清单元数据](../public/catalog/v4/release.json)提供清单编号和清单文件的 SHA-256 摘要。

| 插件 | 预览版本 | 最低 Rivetin 版本 |
| --- | --- | --- |
| [公共 SSH 通道](https://rivetin.dev/#extension-ssh) | `0.3.0-alpha.2` | `0.4.0-alpha.1` |
| [主机终端](https://rivetin.dev/#extension-terminal) | `0.2.0-alpha.2` | `0.4.0-alpha.1` |
| [vCenter 纳管](https://rivetin.dev/#extension-vcenter) | `0.3.0-alpha.2` | `0.4.0-alpha.1` |
| [网络拓扑可视化编辑](https://rivetin.dev/#extension-topology) | `0.2.0-alpha.23` | `0.4.0-alpha.1` |
| [防勒索快照保护](https://rivetin.dev/#extension-ransomware) | `0.2.0-alpha.2` | `0.4.0-alpha.1` |
| [自动巡检](https://rivetin.dev/docs/plugins/auto-inspection.html) | `0.2.0-alpha.2` | `0.4.0-alpha.1` |
| [磁盘健康](https://rivetin.dev/#extension-smart) | `0.3.0-alpha.2` | `0.4.0-alpha.1` |
| [IPMI 地址跳转](https://rivetin.dev/#extension-ipmi) | `0.2.0-alpha.2` | `0.3.1-alpha.104` |
| [右键菜单](https://rivetin.dev/#extension-context) | `0.6.0-alpha.2` | `0.3.1-alpha.104` |
| [深色模式](https://rivetin.dev/#extension-dark) | `0.2.0-alpha.2` | `0.3.0` |

[网络拓扑可视化编辑指南](https://rivetin.dev/docs/plugins/network-topology.html)介绍了如何绘制蓝图并预检变更。本版已在 CloudTower 4.10.0 的两个集群上实测蓝图编辑，应用和回滚仅在隔离环境中通过模拟 CloudTower 验证。

## 构建与验证官网

请在仓库根目录使用 Node.js 22 和 npm。构建官网无需安装器、平台离线包或插件包。

```sh
npm run test:content
npm run test:catalog
npm run check:catalog
npm run build
npm run check
npm run preview
```

本地预览默认通过 `43210` 端口提供 `dist/` 中的页面。请在桌面和移动设备上检查语言切换、键盘导航、组件顺序和插件详情。若同级框架仓库已安装 `jsdom`，还可运行 `npm run check:interactions`。

部署前执行 `npm run build:production` 和 `npm run check:production`。这两条命令只在本机构建和验证页面。构建目录中出现非预期文件、页面包含制品链接或清单包含可安装条目时，检查会报错。
