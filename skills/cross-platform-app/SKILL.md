---
name: cross-platform-app
description: Build a new cross-platform app from one codebase - desktop (Windows, macOS, Linux), mobile (Android, iOS) and web - with a custom, animated UI that looks the same on every platform, drawn with Skia by DrawnUI. Picks the language (Rust, C# / .NET, or React / TypeScript for the web) from the project or the request, Rust when nothing says otherwise, hands off to the setup skill for that language, then builds the complete app the user named, every screen a real app of that kind has, with navigation, a deliberate design and a screen-by-screen done check. Use when someone asks for a cross-platform app, a desktop and mobile app, one codebase for all platforms, an app for Windows, Mac, Linux, Android, iOS and the browser, a custom-designed or animated UI, or a pixel-identical app on every OS.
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
template, first screen, then the whole app (step 3 below), run on each platform. The engine skill `drawnui` explains layouts, caching,
gestures and controls for all three languages; the language skill says which other skills to load.

## 3. Build the whole app

The template is the start, never the result. After setup, build the COMPLETE app the user named,
in the scope a real product of that kind has in the app stores. A one-screen toggle list is a
demo, not a habit tracker. The bar: put next to the same request built without these skills
(an agent's default stack), ours wins clearly on look, completeness, smoothness and on build
errors along the way.

1. **Scope from real apps.** Before code, write down the top features two or three well-known
   apps of that category share (for a habit tracker: daily check-off, streaks with a badge,
   history calendar, per-habit color and icon, repeat days, reminder time, themes), and build all
   of them. The done check ticks this list item by item. Ask the user only when the request is
   truly open ("an app"); for a named kind, its category defines the scope.
2. **Navigation.** Tabs for the main sections. Add / edit / detail screens cover the whole window,
   tab bar included, as on iOS and Android (a full-screen modal sheet or a pushed page without the
   tab bar), with Back in their header. Back works from the button, Escape, Android back and the
   browser where the engine supports it. Use the engine's shell (`SkiaShell`), not screens swapped
   by hand.
3. **Design from the first screen.** Pick a palette (background, card, text, muted text, accent,
   danger, plus one color per user item when the category uses them), one type scale (title,
   heading, body, small), one spacing step, one corner radius. Line icons as SVG (the template's
   emoji and symbol fonts are small subsets: icons drawn as text show as boxes). Every list has a
   real empty state: picture, one line of what goes here, the button that fills it, and sample data
   to try. Light and dark themes when the category has them. On wide windows the content keeps a
   readable column (about 640 pt) centered, as phone apps do on a desktop, and everything that
   belongs to the page stays inside that column: the Add action sits in the page header (never a
   floating button pinned to the window corner), sheet headers and Back too; the tab bar items sit
   in a centered group (about 480 pt), or the tabs become a side rail on desktop widths.
   **Contrast**: every text on a filled background reaches WCAG AA 4.5:1 in both themes (white on
   the filled accent, not dark text on a mid-tone); colored text (streaks, links) only where it
   passes on that theme's background, else regular text next to a colored icon. Disabled buttons
   change color (line background, muted text), not opacity.
   **Sample data** ("Start with examples") fills EVERY screen at its best on the first run:
   weeks of mixed done and missed days, different streak lengths, reminders set, so history,
   charts and stats are alive, never one filled cell and "100%".
4. **Motion.** Every tap answers: the pressed card shrinks to about 0.96 and springs back
   (70 ms down, 180 ms up, cubic out); state changes (check marks, progress rings) update in place;
   pages slide.
5. **Hover and accessibility** stay on every control (see "Every app ships with").
6. **Data** survives a restart on every platform (each language skill has the store).

### Worked example: habit tracker

| Screen | What it has |
|---|---|
| Today | date and "+" in the header, progress ring (done of due today), one card per habit due today: icon in its color, name, streak with a flame badge from 3 days, reminder time, check circle; tap the card marks it done; edit button; empty state with "Add your first habit" and "Start with examples" (six weeks of history) |
| Add / Edit habit (full-screen sheet over the tab bar) | Back, live preview card, name, icon grid, color swatches, repeat days (M to S), reminder time, Save (disabled while invalid), Delete when editing |
| History | per habit: 5-week calendar grid Monday first, today outlined, current streak, best streak, done rate since the habit was added |
| Settings | theme Dark / Light, reminders on / off, reset all data with a confirm dialog, about |

Reminders: the time is stored per habit and shown in the UI on every platform; the notification
itself is scheduled per platform (Android AlarmManager + notification channel, iOS
UNUserNotificationCenter, desktop OS toast while the app or its tray runs, web Notification API
while the tab is open). Say which platforms schedule it in the final message.

Streak rules real apps use: count only the days the habit is due, an open today does not break
the streak, days before the habit existed are not misses.

### Done check

Before saying done, compare the result with a real app of that kind, screen by screen, from
captures (headless PNGs or browser screenshots, every screen, both themes, one wide window).
Tick the feature list from step 1 item by item. For each screen: does a real app show more, does any text clip or wrap badly, does an icon show as
a box, is the empty state real, does Back return where the user came from, does a restart keep the
data, does every filled control pass 4.5:1, is anything pinned to the window edge on the wide
capture instead of the content column. Fix and capture again until the app could stand next to the real one. Never stop at one
screen.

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
