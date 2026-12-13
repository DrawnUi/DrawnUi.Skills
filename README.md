# DrawnUI Skills

<p align="center">
  <img src="assets/hero-habit-tracker.webp" width="100%" alt="Prompt 'build me a habit tracker for desktop, phone and web' and the resulting Rust app: progress ring, week strip, habit cards with streaks, a hovered card and a New habit button, shown in a desktop window, a browser and on an Android phone">
</p>
<p align="center">
  <img src="assets/hero-drawn-controls.webp" width="50%" alt="Drawn ring card inside a plain Vite React page: hover on the button, three taps fill the ring to 30%">
</p>

```
npx skills add DrawnUi/skills
```

Agent skills that build cross-platform apps and custom drawn controls with DrawnUI: one codebase,
same drawn UI on desktop, mobile and web, in Rust, C# / .NET or React.

[![skills.sh](https://skills.sh/b/DrawnUi/skills)](https://skills.sh/DrawnUi/skills)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Install

Claude Code:

```
claude plugin marketplace add DrawnUi/skills
claude plugin install drawnui@drawnui
```

Most coding agents, with [skills.sh](https://skills.sh), all skills or the ones you pick:

```
npx skills add DrawnUi/skills
npx skills add DrawnUi/skills --skill cross-platform-app
```

Codex:

```
$skill-installer install https://github.com/DrawnUi/skills/tree/main/skills/cross-platform-app
```

Cursor and other agents that read `.agents/skills`: copy the folders from `skills/` into
`~/.agents/skills/` (all projects) or `.agents/skills/` in the project.

## What you can build

Start with one of these two; they pick the right skill for the language or host:

- **`cross-platform-app`**: a new app for desktop, mobile and web from one codebase, with a custom,
  animated UI. Detects the language from the project or the request, or picks one: Rust, .NET or React.
  - `cross-platform-app-rust`: Rust app for Windows, macOS, Linux, Android, iOS and the web.
  - `cross-platform-app-dotnet`: C# app on .NET MAUI, WPF, OpenTK, Blazor or pure WebAssembly.
  - `cross-platform-app-react`: React web app drawn on a Skia canvas.
- **`drawn-controls`**: custom drawn controls (gauges, charts, animated cards, game boards) inside an
  existing React, MAUI, WPF, Blazor or Rust app, without rewriting it.

Each one goes from zero to a running app: checks prerequisites first, starts from the official
template, builds a first screen with hover effects and screen-reader names, ships an app icon.

Reference skills the entry skills hand off to (Rust, then .NET, then React, then add-ons). Each states the DrawnUI version it is written for:

| Skill | For |
|---|---|
| `drawnui-rust` | DrawnUI for Rust: setup per platform, web, Android, iOS |
| `drawnui-localization-rust` | languages and live language switch in Rust apps |
| `drawnui-from-slint` | coming to DrawnUI for Rust from Slint |
| `drawnui-port-net-to-rust` | porting DrawnUI .NET screens to Rust |
| `drawnui` | DrawnUI for .NET: controls, layouts, caching, gestures, rendering |
| `drawnui-fluent` | C# code-behind with fluent extensions |
| `drawnui-xaml-to-codebehind` | XAML screens moved to C# code-behind |
| `drawnui-blazor` | DrawnUI in Blazor WebAssembly |
| `publish-drawnui-blazor-github-pages` | Blazor WebAssembly app live on GitHub Pages |
| `drawnui-web-app` | pure WebAssembly apps (no Blazor) |
| `drawnui-opentk` | OpenTK desktop head (Windows, Linux) |
| `opengl-skia-state-restore` | raw OpenGL and DrawnUI on one context, no state clashes |
| `drawnui-game` | games on DrawnUI for .NET |
| `drawnui-godot-parallax-parity` | Godot parallax scenes matched in DrawnUI |
| `skiacamera` | camera apps: preview, photos, video, live effects (DrawnUi.Maui.Camera) |
| `drawnui-pdf` | DrawnUI layouts to PDF or images |
| `drawnui-net-harness` | headless tests of DrawnUI controls in .NET |
| `drawnui-react` | DrawnUI for React (`drawnui-react`) |
| `drawnui-web-tweaks` | browser builds in every engine: iPhone Safari, Android Chrome, WebViews, deploys |
| `drawnui-3d` | 3D models and scenes inside a DrawnUI screen |
| `drawnui-shaders` | SkSL shaders and porting GLSL / Shadertoy |
| `skmech` | SkiaSharp SKMesh custom meshes |

## Same app, every platform

The same Notes screen built by the Rust, .NET and React skills, drawn the same way by each engine:

<p align="center">
  <img src="assets/hero-cross-platform.png" width="100%" alt="Same Notes screen built by the Rust, .NET and React skills, side by side">
</p>

## Links

- DrawnUI for .NET: [drawnui.net](https://drawnui.net), [DrawnUi/DrawnUi.Net](https://github.com/DrawnUi/DrawnUi.Net)
- DrawnUI for Rust: [crates.io/crates/drawnui](https://crates.io/crates/drawnui), [DrawnUi/DrawnUi.Rust](https://github.com/DrawnUi/DrawnUi.Rust)
- DrawnUI for React: [npm drawnui-react](https://www.npmjs.com/package/drawnui-react), [helloreact.drawnui.net](https://helloreact.drawnui.net)
- Try it in the browser: [drawfiddle.com](https://drawfiddle.com)

## Contributing

Every skill is edited here, in `skills/`. The DrawnUI repos, drawnui.net and the demo sites serve
copies that `node dev/sync-skills.mjs --write` keeps in step; `node dev/sync-skills.mjs` checks them.

## License

[MIT](LICENSE)
