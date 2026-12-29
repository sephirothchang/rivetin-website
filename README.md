<p align="center">
  <img src="src/mark.svg" alt="Rivetin" width="64" height="64">
</p>

<h1 align="center">Rivetin website</h1>

<p align="center">
  <strong>English</strong> · <a href="docs/README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://github.com/sephirothchang/rivetin-website/actions/workflows/deploy-pages.yml"><img src="https://github.com/sephirothchang/rivetin-website/actions/workflows/deploy-pages.yml/badge.svg?branch=main" alt="Website deployment"></a>
  <img src="https://img.shields.io/badge/Rivetin_0.4.4--rc.1-CloudTower_4.10.0-536d82?style=flat-square" alt="Rivetin 0.4.4-rc.1 target is CloudTower 4.10.0">
  <img src="https://img.shields.io/badge/Framework_API-1-536d82?style=flat-square" alt="Framework API 1">
</p>

<p align="center">
  <a href="https://rivetin.dev/#platform">Why Rivetin</a> &nbsp;·&nbsp;
  <a href="https://rivetin.dev/#downloads">Components</a> &nbsp;·&nbsp;
  <a href="https://rivetin.dev/#extensions">Extension library</a> &nbsp;·&nbsp;
  <a href="https://rivetin.dev/#get-started">Getting started</a>
</p>

Rivetin is an independent extension platform for CloudTower. It brings host terminals, vCenter management and snapshot protection into the same workspace. This repository contains the website and the public catalog. The website opens in English. The language menu also offers Simplified Chinese, Japanese, French, German and Russian. The platform and plugin source code stays in the private project repository.

## Plugin guides

The [extension library](https://rivetin.dev/#extensions) and [plugin guides](https://rivetin.dev/guide.html#plugin-guides) show the 13 plugins in Rivetin 0.4.4-rc.1, including SSH Channel and Rivia. This pre-release supports CloudTower 4.10.0 only. The latest stable release remains 0.4.2.

[Cluster Health](https://rivetin.dev/docs/plugins/skyline-health.html) now manages automated inspections. The [former plugin guide](https://rivetin.dev/docs/plugins/auto-inspection.html) explains migration. The historical catalog and the [Security Policy Converter guide](https://rivetin.dev/docs/plugins/security-policy-converter.html) remain available separately. Neither Security Policy Converter nor [CloudTower Backup](https://rivetin.dev/docs/plugins/cloudtower-backup.html) ships in this release.

## Plugin developer guide

The developer page serves English and Simplified Chinese. Other site languages display English without changing the site preference. Eight parts share 56 chapter IDs, 99 slots, examples and diagrams. Keep both chapter texts in `src/developer-guide.json` and `src/developer-en.json` aligned. The Chinese file defines chapter order, old section redirects and shared examples. The reader uses the same order on the overview, in the sidebar and for previous and next links.

The release workflow updates both editions in this checkout during the developer tools build. It reads the distribution, CLI, framework, SDK, packager, three example versions and three Rust crate versions independently. Use `RIVETIN_GUIDE_WEBSITE` in the main project to select a separate website checkout. Keep current version references marked with `data-kit` and both sets of shell commands aligned. Historical compatibility floors stay literal. The workflow checks for drift before sealing and leaves publication to the website maintainer.

For editorial changes, update both editions together. After a clean production build and checks, run `node scripts/build-offline-guide.mjs <extracted-kit-root> <new-directory>`. Use the verified SDK matching `kit.sdk` in `src/developer-guide.json`. Its root contains SHA256SUMS and Rivetin-SDK. The builder verifies the example manifests, Rust crate versions and source files. Keep the output outside dist. The standalone HTML includes both languages, local fonts, all slot figures and the selected SDK sources. The website omits those sources. Give the reviewed HTML its own version and pin its checksum as the reader template in the main project's `scripts/developer-guide.json`.

Run `node scripts/import-developer-guide.mjs <offline.html>` to compare the full edition against dist. Only for a reviewed replacement, append `--import <reviewed-sha256>` to import its data and figures. Rebuild, run `python scripts/guide-fonts.py`, then check content and interactions before release. Keep shared chapter IDs stable and map any moved sections in redirects.

## Sync a release

The release workflow sends the reviewed RC or stable version, full source commit and selected plugin metadata. The display input contains `version`, `commit` and `plugins[]`. Each entry carries its own `id`, `version`, `frameworkApi` and `compatibility` with `frameworkMinVersion` and the supported `towerBuilds`.

```sh
node scripts/sync-prerelease.mjs plan --input display.json
node scripts/sync-prerelease.mjs sync --input display.json
node scripts/sync-prerelease.mjs check --input display.json
node scripts/guide-versions.mjs ../rivetin/Rivetin-Plugins
```

Use `--input -` for stdin. Only `sync` writes `src/prerelease.json` and `src/guide-versions.json`. Review copy in all six languages before publishing. This step never publishes downloads or updates the historical marketplace. The following catalog workflow is separate.

The private project supplies a reviewed `public-input.json` containing component versions and catalog metadata. Run `npm run sync:project -- --input <file>` in an isolated copy and repeat with `--check` to verify the snapshot. The catalog only accepts draft entries with no package links or digests. Review translations and guides for each new extension. Pages rejects rehearsal snapshots. Release artifacts stay in the private repository.

## Internal preview history for 0.4.0-alpha.3

**Downloads are closed.** The website describes the components and their compatibility. It does not distribute installers, offline bundles or plugin packages. The [guide](https://rivetin.dev/guide.html) includes instructions for teams that already have an internal build.

| Component | Preview version | Role |
| --- | --- | --- |
| CLI | `0.4.0-alpha.3` | Install, repair and upgrade Rivetin from Windows or macOS. |
| Framework + Island | `0.4.0-alpha.3` | Manage permissions and integrate extensions with CloudTower. |
| Lifecycle Manager | `0.2.0-alpha.2` | Coordinate server maintenance and recovery. |
| Runtime | `1.1.0` | Run plugin services on Linux AMD64. |

The target server must run Linux AMD64. We tested the upgrade and checked service health on CloudTower 4.10.0 in a test environment. CloudTower 4.9.0 passed offline checks only. The macOS installer was cross-compiled and has not been run on a Mac.

## Extension preview history for 0.4.0-alpha.3

The [v4 catalog](public/catalog/v4/plugins.json) listed one preview version per extension. All ten entries declared framework API 1 and both CloudTower builds. Each has draft status and no package URL or package digest. The [catalog metadata](public/catalog/v4/release.json) identifies the list and its SHA-256 digest.

| Extension | Preview version | Minimum Rivetin version |
| --- | --- | --- |
| [SSH Channel](https://rivetin.dev/#extension-ssh) | `0.3.0-alpha.2` | `0.4.0-alpha.1` |
| [Host Terminal](https://rivetin.dev/#extension-terminal) | `0.2.0-alpha.2` | `0.4.0-alpha.1` |
| [vCenter Manager](https://rivetin.dev/#extension-vcenter) | `0.3.0-alpha.2` | `0.4.0-alpha.1` |
| [Network Topology Editor](https://rivetin.dev/#extension-topology) | `0.2.0-alpha.23` | `0.4.0-alpha.1` |
| [Ransomware Protection](https://rivetin.dev/#extension-ransomware) | `0.2.0-alpha.2` | `0.4.0-alpha.1` |
| [Automated Inspection](https://rivetin.dev/docs/plugins/auto-inspection.html) | `0.2.0-alpha.2` | `0.4.0-alpha.1` |
| [Disk SMART](https://rivetin.dev/#extension-smart) | `0.3.0-alpha.2` | `0.4.0-alpha.1` |
| [IPMI Redirection](https://rivetin.dev/#extension-ipmi) | `0.2.0-alpha.2` | `0.3.1-alpha.104` |
| [Context Menu](https://rivetin.dev/#extension-context) | `0.6.0-alpha.2` | `0.3.1-alpha.104` |
| [Dark Mode](https://rivetin.dev/#extension-dark) | `0.2.0-alpha.2` | `0.3.0` |

The [Network Topology Editor guide](https://rivetin.dev/docs/plugins/network-topology.html) covers drafting and checking network changes. We tested editing on two CloudTower 4.10.0 clusters. For this build, apply and rollback were tested only with a simulated CloudTower.

## Build and verify the website

Use Node.js 22 and npm from the repository root. Building the website requires no installer, platform bundle or plugin package.

```sh
npm run test:content
npm run test:catalog
npm run check:catalog
npm run build
npm run check
npm run preview
```

The local preview serves `dist/` on port `43210` by default. Check the language menu, navigation, component order and plugin dialogs on desktop and mobile. If the adjacent framework checkout has `jsdom` installed, run `npm run check:interactions` as well.

Before deployment, run `npm run build:production` and `npm run check:production`. These commands only build and validate local files. The checks reject unexpected files in the output, package links and installable catalog entries.
