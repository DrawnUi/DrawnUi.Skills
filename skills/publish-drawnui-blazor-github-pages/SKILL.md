---
name: publish-drawnui-blazor-github-pages
description: "Use when setting up or fixing GitHub Pages publishing for DrawnUI Blazor WebAssembly apps. Covers manual artifact-based Pages workflows, branch-selectable workflow_dispatch, global.json SDK pinning, GitHub Pages base-path handling, DrawnUI loader startup sequencing, and asset/runtime fixes for repo-subpath hosting."
triggers:
  - drawnui blazor github pages
  - publish drawnui wasm to github pages
  - blazor wasm github pages subpath
  - github pages drawnui app
  - artifact deploy github pages
  - workflow_dispatch branch pages
  - broken paths on github pages
  - blazor.webassembly.js 404
  - stale js css dll after publish
  - cloudflare cache blazor wasm
  - cache-proof blazor publish
version: 1.1.0
tags: [drawnui, blazor, github-pages, cicd]
---

# Publish DrawnUI Blazor WASM Apps To GitHub Pages

Works with: DrawnUI for .NET 1.11.0.6 (.NET 11) and 1.10.9.14 (.NET 9 and 10).

Use this skill when a DrawnUI-based Blazor WebAssembly app must be published to GitHub Pages and work correctly under a repository subpath such as `/RepoName/`.

This skill covers both:
- CI/CD workflow setup
- runtime/path fixes required so the deployed app actually works on Pages

## Goal

Produce a GitHub Pages deployment flow that is:
- manual-first
- artifact-based instead of committing generated site output
- branch-selectable for pre-merge testing
- compatible with DrawnUI Blazor startup requirements
- safe for repo-subpath hosting on GitHub Pages

For web games, treat these as required invariants, not optional polish:
- the published app must be route-independent and work under `/` and under a repo subpath such as `/RepoName/`
- the client must force one full reload after a deployed version change so stale runtime/assets do not keep running after publish

## When To Use

Apply this skill when the user asks for any of the following:
- publish a DrawnUI Blazor app to GitHub Pages
- create a GitHub Action for a DrawnUI WASM app
- make Pages deployment manual only
- deploy from artifacts instead of committed docs output
- allow selecting a branch for Pages publish
- fix GitHub Pages 404s for Blazor runtime or app assets
- fix DrawnUI app boot or asset paths only on GitHub Pages

Do not use this for:
- generic ASP.NET Core server apps
- server-side Blazor hosting
- non-GitHub static hosting unless the user explicitly wants the same pattern adapted

## Performance: AOT + compressed transfer (applies to every hosting target)

For game/animation-heavy DrawnUI apps, add to the csproj before any production publish:

```xml
<RunAOTCompilation>true</RunAOTCompilation>
```

`WasmBuildNative=true` is NOT AOT — it only relinks the native runtime; without `RunAOTCompilation` all C# runs interpreted in production (measured: ~2x FPS, 4x fewer stalls with AOT on weak hardware). Publish takes ~10 min instead of ~1. Brotli-compressed total stays same or smaller than non-AOT.

AOT makes `dotnet.native.wasm` ~5x bigger raw (e.g. 46MB raw / ~10MB br) — so compressed transfer becomes critical. GitHub Pages handles compression itself (no server config possible); VERIFY after deploy, never assume:

```bash
curl -sI -H "Accept-Encoding: br" "https://user.github.io/Repo/_framework/dotnet.native.<hash>.wasm" | grep -iE "content-encoding|content-length"
```

If Pages serves the wasm raw (no `content-encoding`, multi-MB length), the AOT size tradeoff may hurt first load badly — weigh it, or move to a host with `brotli_static` (see managevps skill). On self-hosted nginx this is two lines: `brotli_static on; gzip_static on;`.

## Core Pattern

For DrawnUI Blazor WASM apps on GitHub Pages, success usually requires all of the following:
- `workflow_dispatch` Pages workflow
- publish to a temporary artifacts directory
- rewrite `<base href>` to the repo subpath
- upload Pages artifact
- deploy Pages artifact
- optionally delete the temporary Actions artifact after deploy
- ensure startup waits for the fingerprinted Blazor runtime before DrawnUI loader boot
- ensure relative asset paths resolve under the GitHub Pages repo subpath
- ensure the app performs a one-time full reload when the deployed app version changes

## Preferred Workflow Shape

### 1. Use manual-only workflow dispatch

Default to:
- `workflow_dispatch`
- no automatic `push` trigger unless the user explicitly wants it

If the user wants pre-merge testing from a branch, add a branch input:

```yaml
on:
  workflow_dispatch:
    inputs:
      source_ref:
        description: Branch, tag, or commit to publish
        required: true
        default: main
```

And check out that ref:

```yaml
- uses: actions/checkout@v4
  with:
    ref: ${{ inputs.source_ref }}
```

Rule:
- when the user explicitly wants manual control, do not keep `push` triggers around

### 2. Use artifact-based Pages deployment

Preferred flow:
- publish app to a local temporary folder such as `artifacts/pages`
- upload with `actions/upload-pages-artifact`
- deploy with `actions/deploy-pages`
- avoid committing generated `docs/` or other built output to the repo

This keeps the repo clean and avoids churn from prebuilt files.

### 3. Pin SDK with `global.json`

If `global.json` is missing, add it and pin the installed SDK used by the repo.

Rule:
- use a real installed SDK version
- do not guess from target framework alone

Typical example:

```json
{
  "sdk": {
    "version": "10.0.300",
    "rollForward": "disable"
  }
}
```

### 4. Publish the actual web project

Use the real Blazor web project path, for example:

```powershell
dotnet workload restore ./src/Web/MyApp.Web.csproj
dotnet publish ./src/Web/MyApp.Web.csproj -c Release -o $publishRoot
```

Rule:
- restore workloads if the repo depends on them
- publish the concrete web `.csproj`, not the solution by default

## Recommended GitHub Actions Structure

Typical working shape:

```yaml
name: Deploy GitHub Pages

on:
  workflow_dispatch:
    inputs:
      source_ref:
        description: Branch, tag, or commit to publish
        required: true
        default: main

permissions:
  contents: read
  pages: write
  id-token: write
  actions: write

concurrency:
  group: github-pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ inputs.source_ref }}

      - uses: actions/setup-dotnet@v4
        with:
          global-json-file: global.json

      - name: Publish app
        shell: pwsh
        run: |
          $publishRoot = Join-Path $PWD 'artifacts/pages'
          if (Test-Path $publishRoot) {
              Remove-Item $publishRoot -Recurse -Force
          }

          dotnet workload restore ./src/Web/MyApp.Web.csproj
          dotnet publish ./src/Web/MyApp.Web.csproj -c Release -o $publishRoot

      - name: Rewrite base href
        shell: pwsh
        run: |
          $indexPath = Join-Path $PWD 'artifacts/pages/wwwroot/index.html'
          $content = Get-Content $indexPath -Raw
          $content = $content.Replace('<base href="/" />', '<base href="/RepoName/" />')
          Set-Content $indexPath $content

      - uses: actions/upload-pages-artifact@v3
        with:
          path: artifacts/pages/wwwroot

  deploy:
    runs-on: ubuntu-latest
    needs: build
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

## Artifact Cleanup Pattern

If the user wants the uploaded Actions artifact deleted after a successful Pages deploy, use GitHub CLI with the Actions API.

Pattern:

```yaml
      - name: Delete uploaded artifact
        if: success()
        shell: pwsh
        env:
          GH_TOKEN: ${{ github.token }}
          REPOSITORY: ${{ github.repository }}
        run: |
          $artifacts = gh api "/repos/$env:REPOSITORY/actions/artifacts" | ConvertFrom-Json
          $artifact = $artifacts.artifacts | Where-Object { $_.name -eq 'github-pages' } | Sort-Object id -Descending | Select-Object -First 1
          if ($artifact) {
              gh api -X DELETE "/repos/$env:REPOSITORY/actions/artifacts/$($artifact.id)"
          }
```

Rules:
- use `GH_TOKEN`, not a custom `GITHUB_*` variable name
- only delete the artifact after a successful deploy
- keep the logic minimal and repo-scoped

## Git Ignore Rule

If the repo used to commit generated Pages output, remove that generated output from git and ignore it.

Preferred ignores:
- `artifacts/`
- any local publish scratch folder
- generated docs/site output if the repo is moving fully to artifact deploys

Rule:
- do not leave temporary validation output in the repo

## Runtime Fixes Required For DrawnUI Blazor On GitHub Pages

Workflow success is not enough. DrawnUI Blazor apps often need runtime fixes for Pages.

### 1. Wait for the fingerprinted Blazor runtime before DrawnUI loader startup

On .NET 10 Blazor WASM, `blazor.webassembly.js` may be fingerprinted. Do not hardcode a classic script tag path and assume `window.Blazor` is ready immediately.

Preferred pattern in `wwwroot/index.html`:

```html
<script>
    globalThis.ensureBlazorRuntime = () => {
        if (!globalThis.myAppBlazorModule) {
            globalThis.myAppBlazorModule = import('./_framework/blazor.webassembly.js');
        }

        return globalThis.myAppBlazorModule;
    };
</script>

<script>
    globalThis.ensureBlazorRuntime()
        .then(() => globalThis.DrawnUiLoader.startBlazorWithLoader({}))
        .catch(error => {
            console.error('Blazor startup failed.', error);
            const errorUi = document.getElementById('blazor-error-ui');
            if (errorUi) errorUi.style.display = 'block';
        });
</script>
```

Rule:
- start DrawnUI only after the runtime promise resolves
- this avoids splash-screen hangs and `window.Blazor` not-ready failures

### 2. Rewrite `<base href>` for the repo subpath

GitHub Pages repo sites are not served from `/`.

Example:
- repo `SpaceShooter` publishes under `/SpaceShooter/`
- repo `DrawnUi.Breakout` publishes under `/DrawnUi.Breakout/`

The deployed `index.html` must have:

```html
<base href="/RepoName/" />
```

Rule:
- do the rewrite during publish workflow
- do not rely on a root `/` base for repo Pages hosting

### 3. Ensure app assets resolve under the base address

Root-relative fetches such as `/Space/Sprites/player.png` break on Pages because they skip the repo subpath.

Preferred fix:
- resolve paths inside the web asset loader layer, not by polluting shared game/app code with GitHub Pages resolvers

For DrawnUI specifically:
- keep app/shared code using normal logical paths like `Space/Sprites/player.png`
- resolve the actual request path in the Blazor-side image loader using the current `HttpClient.BaseAddress`

Rule:
- web-only asset path hacks belong in the Blazor loader layer
- do not leak web-specific resolvers into MAUI/shared game code

Important exception for component-scoped CSS and site CSS:
- CSS `url(...)` references are not repaired by image registration in `Program.cs`
- root-relative CSS paths like `url('/Images/back.jpg')` still target the domain root and break on repo-subpath hosting
- for wallpapers, background textures, game backdrops, and other CSS-driven visuals, prefer deploy-location-relative paths such as `url('Images/back.jpg')`

Rule:
- if an image works in local debug but disappears only after GitHub Pages deploy, inspect `.razor.css` and site CSS for root-relative `url('/...')` before changing runtime asset registration

### 4. Normalize image registration keys if app code uses aliases

If an app registers images by logical name and later consumes those names from shared UI, ensure slash normalization matches.

Example problem:
- registered alias uses backslashes
- consuming code uses forward slashes
- image lookup fails locally and on Pages

Rule:
- normalize alias keys consistently, usually to forward slashes

### 5. Use the app base address for explicit URL registrations

For fonts or explicitly registered images in Blazor `Program.cs`, build URLs off `builder.HostEnvironment.BaseAddress`.

Pattern:

```csharp
var assetBaseUri = builder.HostEnvironment.BaseAddress;
```

Then register URLs relative to that base.

Rule:
- explicit URLs should respect the current deployed origin and subpath

### 6. Add app-version reload for published web games

For Blazor WASM games, route independence alone is not enough. A stale client can keep old runtime files, CSS, or assets after deploy.

Preferred pattern:
- keep a single app version constant such as `AppConstants.Version`
- store the last seen version in browser storage using a stable key such as `AppConstants.LastSeenVersionKey`
- in `App.razor`, compare the stored version with the current version during startup
- if the version changed, write the new version first and then force a full reload once

Minimal shape:

```razor
@code {
  protected override void OnInitialized()
  {
    var lastSeenVersion = AppSettings.Get(AppConstants.LastSeenVersionKey, string.Empty);
    if (string.IsNullOrWhiteSpace(lastSeenVersion))
    {
      AppSettings.Set(AppConstants.LastSeenVersionKey, AppConstants.Version);
      return;
    }

    if (!string.Equals(lastSeenVersion, AppConstants.Version, StringComparison.Ordinal))
    {
      AppSettings.Set(AppConstants.LastSeenVersionKey, AppConstants.Version);
      Navigation.NavigateTo(Navigation.Uri, forceLoad: true);
    }
  }
}
```

Rules:
- prefer an existing version source such as `AppConstants.Version` instead of inventing a second constant
- write the new version before `forceLoad`, otherwise the app can loop forever
- treat this as part of publish hardening for web games, especially on GitHub Pages where cached clients are common

### 7. Cache-proof any publish (stale JS/CSS/DLL) — automatic, no per-publish action

The app-version forced reload (§6) needs a *fresh* client to run at all. If a CDN/browser
serves a stale `index.html` or stale `_framework` files, even that reload logic is stale.
Make staleness structurally impossible with content hashes carried IN THE REPO, so every
future publish inherits it. Applies to any Blazor WASM app; the fiddle case is special
because it deliberately disables framework fingerprinting.

**Layer A — app-owned JS/CSS referenced in `index.html`: content-hashed filenames.**
```xml
<!-- csproj -->
<OverrideHtmlAssetPlaceholders>true</OverrideHtmlAssetPlaceholders>
```
```html
<!-- index.html: build rewrites the placeholder to e.g. foo.un6yqhv4du.js -->
<script src="_content/MyRcl/foo#[.{fingerprint}].js"></script>
```
New URL only when bytes change → no cache can serve stale; unchanged builds reuse cache.
No manual `?v=` bumps. Works for RCL `_content/...` paths too (verified). Independent of
`WasmFingerprintAssets`.

**Layer B — `_framework/*.dll`/`.wasm`/`blazor.boot.json`: bust in `loadBootResource`.**
Needed when `WasmFingerprintAssets=false` (e.g. the fiddle, where the in-browser Roslyn
compiler fetches `_framework/*.dll` by plain name and would 404 on hashed names). Don't
rename the files — bust the URL instead:
```js
loadBootResource: function (type, name, defaultUri, integrity) {
    if (type !== 'dotnetjs' && location.hostname !== 'localhost') {
        // integrity present (assemblies/wasm) -> content-addressed, stable per file.
        // absent (blazor.boot.json) -> per-load nonce so the tiny manifest is always
        // fresh; its updated hashes then cascade to the changed DLLs.
        const bust = integrity
            ? '?v=' + integrity.replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)
            : '?t=' + Date.now();
        return (async function () {
            const r = await fetch(defaultUri + '.br' + bust, { cache: 'no-cache' });
            /* ...brotli decode... */
        })();
    }
}
```
Razor-compiled component CSS lives inside the DLLs, so Layer B covers CSS-in-DLL too.
Inline `<style>` in `index.html` rides with the (always-fresh) HTML.

**Layer C — the entry file cannot hash itself (Cloudflare / any CDN, ONE-TIME, dashboard).**
`index.html` points at all the hashes, so it must never be edge-cached, or clients keep
reading old hash references. On GitHub Pages the origin sends a short TTL; a fronting
**Cloudflare** overrides it (observed `Cache-Control: max-age=14400` = 4h). This is a
dashboard step the agent cannot do — instruct the user:

> Cloudflare → Caching → **Cache Rules**: match `Hostname = <site> AND (URI Path = "/" OR URI Path ends with "/index.html")` → **Bypass cache** (or Edge TTL ≤ 60s). Optionally set `Browser Cache TTL = Respect Existing Headers` site-wide.

After Layer C, publishing anything is safe forever: fresh `index.html` reaches users
immediately, and every hashed (A) / busted (B) asset follows. Layer C alone fixes ~90%
(fresh HTML + boot.json → everything downstream revalidates); A/B make it bulletproof.

Note: the Layer B branch runs only on non-localhost, so it can't be exercised by a local
`dotnet run` — validate the logic by inspection, and confirm Layer A by checking the
served `<script src>` shows a hash (not the literal `#[.{fingerprint}]`).

Do not confuse this with the `blazor-wasm-version-reload` skill. That one forces a one-time
client reload on an app-version bump — but it can't run if the client already booted a
stale `index.html`/runtime (old `App.razor` sees no mismatch). This §7 is what guarantees
the fresh boot; version-reload layers on top for app-state reasons and is largely redundant
once A/B/C are in. Symptom "published but users see old build" → apply §7 first.

## DrawnUI-Specific Startup Rule

If the app uses `DrawnUiLoader.startBlazorWithLoader(...)`, treat loader boot sequencing as a first-class runtime requirement.

Do not report success if:
- the workflow passes
- but the deployed app stays stuck on the splash/loading screen

## Validation Workflow

Always validate both build and runtime.

### CI Validation

Check:
- workflow is manual-only if requested
- selected branch input works
- artifact deploy job succeeds
- no generated site output is being committed anymore

### Runtime Validation

After deploy or local repro with the same base-path conditions, verify:
- app opens under the repo subpath
- no `404` for `_framework/blazor.webassembly.js`
- no `404` for images, Lottie files, fonts, or other app assets
- DrawnUI loader completes and the app leaves the splash screen
- browser console is clean except for known non-blocking warnings
- if a visual asset is missing but the direct asset URL returns `200`, inspect the compiled CSS and confirm the path is not root-relative
- after bumping the app version, exactly one forced reload occurs and the app then boots normally on the new version

For local smoke tests:
- prefer `http://localhost:port`
- avoid `127.0.0.1` if the app derives behavior from the host name

## Common Failure Modes

### `blazor.webassembly.js` 404 on Pages

Cause:
- hardcoded root path or broken startup assumption

Fix:
- use dynamic runtime import and correct base href

### App stuck on DrawnUI loading screen

Cause:
- DrawnUI loader starts before Blazor runtime is ready

Fix:
- wait for `ensureBlazorRuntime()` before calling `startBlazorWithLoader(...)`

### Images or Lottie files work locally but 404 on Pages

Cause:
- root-relative fetches skip the repo subpath

Fix:
- resolve relative requests against `BaseAddress` inside the Blazor asset loader path

Special case:
- the direct asset URL may return `200` while the visual still fails in the app
- this often means the missing asset comes from CSS, not the runtime loader
- check `.razor.css` or app CSS for `url('/...')` and replace it with a deploy-location-relative path such as `url('Images/back.jpg')`

Concrete example:
- broken on Pages: `background-image: url('/Images/back.jpg');`
- safe under any publish base path: `background-image: url('Images/back.jpg');`

### Shared MAUI code broke while fixing web paths

Cause:
- Pages-specific resolver logic was added to shared or MAUI-facing code

Fix:
- revert app/shared resolver pollution and move the web fix into the DrawnUI Blazor loader layer

### Workflow passes but deployed content still stale

Cause:
- browser cache, CDN edge cache (Cloudflare `max-age`), or service worker state still serving an old client
- app assets not content-hashed, so unchanged URLs return cached old bytes

Fix:
- validate runtime behavior directly
- apply the cache-proofing layers in Runtime Fix §7 (hash app JS/CSS, bust `_framework` in `loadBootResource`, stop caching `index.html` at the CDN)
- consider app-level startup version reload logic (§6) in addition

## Minimal Decision Rules

When implementing this pattern:
- keep the workflow artifact-based
- default to manual dispatch with branch selection when the user wants pre-merge testing
- fix runtime subpath issues at the web loader layer, not in shared app logic
- require route-independent asset behavior for web games
- require one-time version-change reload for published web games
- validate the deployed app itself, not just the workflow logs

## Deliverable Expectation

A correct result usually includes:
- `global.json` SDK pin if needed
- manual `workflow_dispatch` Pages workflow
- optional branch input for publishing non-main refs
- base href rewrite during publish
- artifact upload and deploy jobs
- optional artifact cleanup step
- runtime startup sequencing fix for DrawnUI loader
- asset path behavior that works under GitHub Pages repo subpaths
- removal or ignoring of prebuilt site output when switching to artifact deploys
