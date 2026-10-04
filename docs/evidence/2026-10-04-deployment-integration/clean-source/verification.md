# Clean-source verification: deployment baseline

The clean full-workspace build below is for commit `04b7b24f0c75bc9780395a692212cd747d24e912`. The archive was created with `git archive`, so ignored files were excluded. Afterward, the temporary source received only three tracked files from delta commit `c4458ca4794c35ca386ec9ef63fba97a8bd205fb` (`f28626fd3cd78dc3749aad1007cf008981237e5f` combined head): `apps/api/src/mail/server.ts`, `apps/web/scripts/auth-browser-check.mjs`, and `apps/api/README.md`. This is a partial overlay for the API build check, not a fresh full-workspace build of the combined head.

## Results

- Node `24.20.0` and npm `11.19.0`: `npm ci --offline` passed (561 packages; 0 vulnerabilities). npm reported the optional `fsevents@2.3.3` install script as not approved.
- Flutter `3.47.2`: `flutter pub get --enforce-lockfile --offline` passed using an isolated `PUB_CACHE`.
- `npm run build` passed across the Web, API, and contracts workspaces. It compiled the desktop playtest runtime, generated Prisma Client `7.10.0`, and completed TypeScript builds. Vite emitted its existing large-chunk advisory.
- The first build attempt could not update the default Prisma engine-cache timestamp (`EPERM`); the successful retry used a temporary `XDG_CACHE_HOME` populated from the already available engine. No source or dependency manifest changed for this workaround.
- A separate fresh archive passed `npm ci --offline --omit=dev --workspace @journalocracy/api --workspace @journalocracy/contracts` (336 packages; 0 vulnerabilities). `npm exec --workspace @journalocracy/api -- prisma --version` resolved Prisma CLI `7.10.0`, the expected schema engine, and Node `24.20.0`. This was a CLI resolution check only; it made no database connection.
- After applying the three tracked files listed above with `git show`, `npm run build --workspace @journalocracy/api` passed. This runs the API prebuild, Prisma Client generation, contracts compilation, and API TypeScript build; it did not reinstall packages or rebuild the Dart runtime. The exact three-file patch from baseline to combined head has SHA-256 `f3fb1d1dae50aaea59c2f5d65e0b94df1ff35b8cc4e831148b1099867b42f11e`. Individual copied-file hashes: `server.ts` `f2ef7b2a6fff3b1cf42da776bcc1222f83ebdf9e8aa18d8e9292c36fa1c063d7`; auth harness `ad0c60f87a7299a0b13dd81d797f864d52e3eca54dcfc9e9c4138489d84d92c9`; API README `b57d5b7e93f5f1f36d6af490882c7d9cd05f80b09f1131d769153d2c6f027625`.
- Built Web output contains all 20 Alpine mountain-module PNGs, the four checked Alpine/Round Door scene JSON files, and `mountain-modules-v1` in compiled contracts/runtime output. The compiled Dart desktop runtime is `desktop-runtime-019e217dc9b2f5eb.js` (SHA-256 `019e217dc9b2f5eb8e4863b163ba9cab213d216f4e6fe32379770f2341befdb1`).
- Ruby/Psych `2.6` parsed both deployment YAML files without installing packages. `render.yaml` sets `autoDeployTrigger: 'off'` and `databases[0].ipAllowList: []`; `release-check.yml` has only the `workflow_dispatch` trigger.
- Docker CLI was absent (`docker` was not found), so no image build or container run is claimed. The clean-source build does not repeat the full test suites run separately by the parent task.

## Commands

Commands ran in fresh `git archive` extractions with the pinned toolchains and isolated config/cache paths. In the command lines below, `<node-bin>`, `<flutter-sdk>`, and `<temp>` stand for the local toolchain and private temporary paths used for this run.

```sh
SWAYBOUND_NODE_BIN=<node-bin> bash scripts/node-tool.sh npm ci --offline

SWAYBOUND_FLUTTER_SDK=<flutter-sdk> XDG_CONFIG_HOME=<temp>/flutter-config \
  PUB_CACHE=<temp>/pub-cache \
  bash scripts/flutter-tool.sh pub get --enforce-lockfile --offline

SWAYBOUND_NODE_BIN=<node-bin> SWAYBOUND_FLUTTER_SDK=<flutter-sdk> \
  XDG_CONFIG_HOME=<temp>/flutter-config XDG_CACHE_HOME=<temp>/cache \
  PUB_CACHE=<temp>/pub-cache \
  bash scripts/node-tool.sh npm run build

SWAYBOUND_NODE_BIN=<node-bin> bash scripts/node-tool.sh npm ci --offline \
  --omit=dev --workspace @journalocracy/api \
  --workspace @journalocracy/contracts
SWAYBOUND_NODE_BIN=<node-bin> \
  bash scripts/node-tool.sh npm exec --workspace @journalocracy/api -- prisma --version
```

## Raw logs

The successful build log is accompanied by its initial Prisma-cache permission failure so the workaround is visible. Published logs normalize trailing whitespace and final blank lines; original stdout remains in the temporary execution records.

- [`npm-ci-offline.txt`](npm-ci-offline.txt)
- [`flutter-pub-get-offline.txt`](flutter-pub-get-offline.txt)
- [`npm-build-initial-cache-permission-failure.txt`](npm-build-initial-cache-permission-failure.txt)
- [`npm-build.txt`](npm-build.txt)
- [`npm-ci-production-only.txt`](npm-ci-production-only.txt)
- [`prisma-cli-version.txt`](prisma-cli-version.txt)
- [`api-build-mail-port-delta.txt`](api-build-mail-port-delta.txt)
- [`deployment-config-check.txt`](deployment-config-check.txt)
