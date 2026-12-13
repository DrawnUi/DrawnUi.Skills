# DrawnUI Skills

<p align="center">
  <img src="assets/hero-habit-tracker.webp" width="100%" alt="Prompt 'build me a habit tracker for desktop, phone and web' and the resulting Rust app: progress ring, week strip, habit cards with streaks, a hovered card and a New habit button, shown in a desktop window, a browser and on an Android phone">
</p>

## What is DrawnUI

With [DrawnUI](https://drawnui.net) you write one app and it runs on Windows, macOS, Linux, Android, iOS and in the browser, looking and moving the same everywhere. Every control is drawn with Skia, the graphics engine behind Chrome and Android, so there are no native widgets to differ between platforms: your design is what ships.

- **Rust, C# / .NET or React**: same controls, layouts, gestures and caching in each
- **Custom and animated by nature**: cards, gauges, charts, game-like buttons, shaders, 3D models
- **Fast**: finished parts of the screen are cached and drawn again instead of repainted
- **Accessible**: screen readers, keyboard navigation and focus on every platform
- **Fits into existing apps**: drop a drawn canvas into a React, .NET MAUI, WPF, Blazor or Rust app

These skills teach your AI agent to build with it, from an empty folder to a finished app.
Docs, demos and guides: **[drawnui.net](https://drawnui.net)**

## Quick start

1. You need an AI coding agent (Claude Code, Codex, Cursor) and Node.js.
2. Add the skills: `npx skills add DrawnUi/DrawnUi.Skills`
3. In an empty folder, ask your agent: "build me a habit tracker for desktop, phone and web"

It checks your machine, builds the app in Rust (or C# or React, if you ask for it) and runs it on desktop, in the browser and on your phone.

[![skills.sh](https://skills.sh/b/DrawnUi/DrawnUi.Skills)](https://skills.sh/DrawnUi/DrawnUi.Skills)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## DrawnUI versions covered

| Engine | Versions |
|---|---|
| DrawnUI for Rust | `drawnui` 1.8.4, `drawnui-add3d` 1.0.1 |
| DrawnUI for .NET | 1.11.0.6 (.NET 11), 1.10.9.14 (.NET 9 and 10) |
| DrawnUI for React | `drawnui-react` 1.4.2, `drawnui-react-add3d` 1.0.2 |

Each skill names its versions in its "Works with" line.

## Start here

New to DrawnUI? Ask for what you want to build; these skills pick the language and the rest:

| Skill | You get |
|---|---|
| `drawnui-cross-platform-app` | new app for desktop, mobile and web from one codebase, language picked for you |
| `drawnui-cross-platform-app-rust` | Rust app for Windows, macOS, Linux, Android, iOS and web |
| `drawnui-cross-platform-app-dotnet` | C# app on .NET MAUI, WPF, OpenTK, Blazor or pure WebAssembly |
| `drawnui-cross-platform-app-react` | React web app drawn on a Skia canvas |
| `drawnui-controls` | custom drawn controls (gauges, charts, animated cards, game boards) inside an existing app |

Each goes from zero to a running app: checks prerequisites, starts from the official template,
builds a first screen with hover effects and screen-reader names, ships an app icon.

## Engines

| Skill | For |
|---|---|
| `drawnui-rust` | DrawnUI for Rust: setup per platform, web, Android, iOS, popups, sound |
| `drawnui` | DrawnUI for .NET: controls, layouts, caching, gestures, rendering |
| `drawnui-fluent` | C# code-behind with fluent extensions |
| `drawnui-blazor` | DrawnUI in Blazor WebAssembly |
| `drawnui-web-app` | pure WebAssembly apps, no Blazor |
| `drawnui-opentk` | OpenTK desktop head for Windows and Linux |
| `drawnui-react` | DrawnUI for React |
| `drawnui-web-tweaks` | browser builds in every engine: iPhone Safari, Android Chrome, WebViews, deploys |

## Porting

| Skill | For |
|---|---|
| `drawnui-port-net-to-rust` | DrawnUI .NET screens moved to Rust |
| `drawnui-from-slint` | coming to DrawnUI for Rust from Slint |
| `drawnui-xaml-to-codebehind` | XAML screens moved to C# code-behind |
| `drawnui-godot-parallax-parity` | Godot parallax scenes matched in DrawnUI |

## Features

| Skill | For |
|---|---|
| `drawnui-3d` | 3D models and scenes inside a DrawnUI screen |
| `drawnui-shaders` | SkSL shaders, GLSL and Shadertoy ports |
| `drawnui-game` | games on DrawnUI for .NET |
| `drawnui-camera` | camera apps: preview, photos, video, live effects |
| `drawnui-camera-multilens` | iPhone pinch zoom across its back lenses with the camera add-on |
| `drawnui-rust-menu` | desktop menu bar and hamburger drawer in Rust apps |
| `drawnui-localization-rust` | languages and live language switch in Rust apps |
| `drawnui-pdf` | DrawnUI layouts to PDF or images |

## Tools

| Skill | For |
|---|---|
| `drawnui-net-harness` | headless tests of DrawnUI controls in .NET |
| `drawnui-blazor-github-pages` | Blazor WebAssembly app live on GitHub Pages |
| `drawnui-opengl-state-restore` | raw OpenGL and DrawnUI sharing one GL context |
| `drawnui-skmesh` | SkiaSharp SKMesh custom meshes |

## Add-ons from other authors

A DrawnUI add-on made by someone else ships its skill in its own repository, in `skills/<name>/SKILL.md`. Open the repository linked from the add-on's package page and install the skill from there.

## Other ways to install

Claude Code:

```
claude plugin marketplace add DrawnUi/DrawnUi.Skills
claude plugin install drawnui@drawnui
```

One skill with skills.sh:

```
npx skills add DrawnUi/DrawnUi.Skills --skill drawnui-cross-platform-app
```

## Same app, every platform

Same Notes screen built by the Rust, .NET and React skills, drawn the same way by each engine:

<p align="center">
  <img src="assets/hero-cross-platform.png" width="100%" alt="Same Notes screen built by the Rust, .NET and React skills, side by side">
</p>

## Links

- Skills guide: [drawnui.net/articles/ai-skills.html](https://drawnui.net/articles/ai-skills.html)
- All skills online: [drawnui.org/skills](https://drawnui.org/skills)
- DrawnUI for .NET: [drawnui.net](https://drawnui.net), [DrawnUi/DrawnUi.Net](https://github.com/DrawnUi/DrawnUi.Net)
- DrawnUI for Rust: [crates.io/crates/drawnui](https://crates.io/crates/drawnui), [DrawnUi/DrawnUi.Rust](https://github.com/DrawnUi/DrawnUi.Rust)
- DrawnUI for React: [npm drawnui-react](https://www.npmjs.com/package/drawnui-react), [helloreact.drawnui.net](https://helloreact.drawnui.net)
- Try it in the browser: [drawfiddle.com](https://drawfiddle.com)

## Contributing

Edit skills here only, in `skills/`. DrawnUI repos, drawnui.net and demo sites serve copies:
after an edit run `node dev/sync-skills.mjs --write` to update them, and `node dev/sync-skills.mjs`
to check that every copy matches. A copy edited outside this repo is never overwritten: merge its
change here first, then sync.

## License

[MIT](LICENSE)
