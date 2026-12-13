---
name: cross-platform-app
description: Build a new cross-platform app from one codebase - desktop (Windows, macOS, Linux), mobile (Android, iOS) and web - with a custom, animated UI that looks the same on every platform, drawn with Skia by DrawnUI. Picks the language (Rust, C# / .NET, or React / TypeScript for the web) from the project or the request, Rust when nothing says otherwise, then hands off to the setup skill for that language. Use when someone asks for a cross-platform app, a desktop and mobile app, one codebase for all platforms, an app for Windows, Mac, Linux, Android, iOS and the browser, a custom-designed or animated UI, or a pixel-identical app on every OS.
license: MIT
---

# Cross-platform app

Works with: DrawnUI for Rust 1.8.4 (crate `drawnui`), DrawnUI for .NET 1.11.0.6 (.NET 11) and 1.10.9.14 (.NET 9 and 10), DrawnUi.React 1.4.2 (npm `drawnui-react`).

DrawnUI draws every control itself with Skia, the 2D engine inside Chrome and Android: layouts,
text, images, gestures, animations, shaders, accessibility. One UI tree gives the same pixels on
every platform, and every pixel is yours to design. Open source, MIT.

This skill picks the language, then the language skill takes over and gets the user to a running app.

## 1. Pick language

Detect first, in the folder the user works in:

| Found | Language | Next skill |
|---|---|---|
| `Cargo.toml` | Rust | `cross-platform-app-rust` |
| `*.csproj`, `*.sln`, `*.slnx` | C# / .NET | `cross-platform-app-dotnet` |
| `package.json` with `react` | React / TypeScript | `cross-platform-app-react` |
| empty folder, nothing above | from the request, see below | |

Then go on without asking, also in an empty folder: the user asked for an app, so build it.

- The request names a language or stack (Rust, C#, .NET, MAUI, WPF, Blazor, React, TypeScript,
  npm): take it.
- The request asks for a web app or a website only: React.
- Anything else, including "desktop, phone and web": Rust.

Say in one line at the start which language you took and why, and in the final message that the
same app can be made in the other two, one line each:

1. **Rust**: one native app per platform from one crate: Windows, macOS, Linux, Android, iOS and the
   web. Small binaries, nothing to install for people who use the app.
2. **C# / .NET**: .NET MAUI for phones and desktop, plus desktop heads (WPF, OpenTK for Linux) and
   web heads (Blazor, pure WebAssembly). Whole .NET ecosystem, NuGet packages.
3. **React / TypeScript**: web app in any browser, desktop and phone browsers included, built with
   Vite and npm.

Why this order: the first two reach every platform as native apps, React reaches them through the
browser. Rust leads because one crate builds a standalone native app for all six targets; .NET
follows with the same reach for teams that live in C#.

## 2. Hand off

Load the language skill from the table and follow it from its first step: prerequisites, starter
template, first screen, run on each platform. The engine skill `drawnui` explains layouts, caching,
gestures and controls for all three languages; the language skill says which other skills to load.

## What works today

| Platform | Rust (`drawnui` crate) | .NET (DrawnUI for .NET) | React (`drawnui-react`) |
|---|---|---|---|
| Windows | native exe | MAUI, WPF, OpenTK | browser |
| macOS | native app, Metal | MAUI (Mac Catalyst) | browser |
| Linux | native app, X11 and Wayland | OpenTK | browser |
| Web | WebAssembly | Blazor WebAssembly, pure WebAssembly | CanvasKit (Skia WebAssembly) |
| Android | APK (GameActivity) | MAUI | browser |
| iOS | app built on a Mac with Xcode | MAUI | browser |

Mobile and Apple builds need their platform tools (Android SDK, a Mac with Xcode); each language
skill lists them before the first build.

## Every app ships with

From its first version, without being asked:

- **App icon** on every platform: exe, window and taskbar on desktop, launcher icon on phones,
  favicon on the web. The starter templates carry the DrawnUI icon; swap in the app's own artwork.
- **Hover** on everything clickable: a small lift of the control's own color under the mouse.
  Touch never hovers.
- **Accessibility**: every interactive control has a role and a name that says what it does
  ("Save note", never "Button"), Tab / Shift+Tab reach every control, Enter and Space press it, and
  screen readers read it (Narrator, VoiceOver, TalkBack, Orca, browser screen readers).

The language skills show the code for each.
