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
   apps of that category share (for a habit tracker: daily check-off, day / week view with date
   navigation, streaks with a badge, insights with charts over weeks, per-habit color and icon,
   repeat days, reminder time, themes, backup and restore, remove sample data), and build all of
   them. Every category has insights or stats, date or period navigation, and export / backup in
   its list unless real apps of that kind truly lack them. The done check ticks this list item by item. Ask the user only when the request is
   truly open ("an app"); for a named kind, its category defines the scope.
2. **Navigation.** Tabs for the main sections. Add / edit / detail screens cover the whole window,
   tab bar included, as on iOS and Android (a full-screen modal sheet or a pushed page without the
   tab bar), with Back in their header. Back works from the button, Escape, Android back and the
   browser where the engine supports it. Use the engine's shell (`SkiaShell`), not screens swapped
   by hand.
3. **Identity.** Every app gets a name (not the category word), an SVG logo used in the app bar,
   the about card and the icon, a display font for headings (bundle an OFL face such as Poppins,
   body text stays in the template font), and a deliberate palette with character: a warm or
   brand hue for light and dark, never default gray cards on near-black. Where the category has
   one, a hero: an illustration (SVG scene, day and night versions for the two themes) with a
   greeting and today's progress.
4. **Adaptive layout.** Pick the layout from the window width (about 900 pt): phones get a
   bottom tab bar and one-column content; wide windows get a different layout that uses the
   space: an app bar with the logo, the sections as tabs and settings on the right, content up to
   about 1100 pt with more columns (a week grid instead of one day, stat cards four across, charts
   side by side). Never a phone column floating in a desktop window. Rebuild the tree when the
   width crosses the breakpoint.
5. **Design from the first screen.** Pick a palette (background, card, text, muted text, accent,
   danger, plus one color per user item when the category uses them), one type scale (title,
   heading, body, small), one spacing step, one corner radius. Line icons as SVG (the template's
   emoji and symbol fonts are small subsets: icons drawn as text show as boxes). Every list has a
   real empty state: picture, one line of what goes here, the button that fills it, and sample data
   to try. Light and dark themes when the category has them. Everything that belongs to the
   page stays inside its content width: the Add action sits beside the section heading (never a
   floating button pinned to the window corner), sheet headers and Back too; forms keep a readable
   column (about 640 pt); a phone tab bar keeps its items in a centered group (about 480 pt).
   **Contrast**: every text on a filled background reaches WCAG AA 4.5:1 in both themes (white on
   the filled accent, not dark text on a mid-tone); colored text (streaks, links) only where it
   passes on that theme's background, else regular text next to a colored icon. Disabled buttons
   change color (line background, muted text), not opacity.
   **Sample data** ("Start with examples") fills EVERY screen at its best on the first run:
   weeks of mixed done and missed days, different streak lengths, reminders set, so history,
   charts and stats are alive, never one filled cell and "100%".
6. **Motion.** Every tap answers: the pressed card shrinks to about 0.96 and springs back
   (70 ms down, 180 ms up, cubic out); state changes (check marks, progress rings) update in place;
   pages slide.
7. **Hover and accessibility** stay on every control (see "Every app ships with").
8. **Data** survives a restart on every platform (each language skill has the store).

### Worked example: habit tracker

| Screen | What it has |
|---|---|
| Today | logo and name, hero scene with greeting and today's progress, "My habits" with New habit, a card with date navigation (previous, range, next, Today) and a Day / Week switch (Day on phones, Week on wide windows), then one line per habit: icon tile in its color, name, schedule and reminder time, a check circle per shown day (tap marks that day; days not due show a dot, future days wait), today's column tinted, flame and streak, a more button that opens Edit; "Includes sample habits · Remove samples"; empty state with the logo, "New habit" and "Start with examples" (six weeks of history) |
| Add / Edit habit (full-screen sheet over the tab bar) | Back, live preview card, name, icon grid, color swatches, repeat days (M to S), reminder time, Save (disabled while invalid), Delete when editing |
| Insights | last 28 days: stat cards (completion, longest streak now, perfect days, strongest weekday), daily completion bars, completion by weekday, per habit rate bar with best and current streak |
| Settings | theme Light / Dark, reminders on / off, copy backup and restore backup (paste), remove sample habits, reset all data with a confirm dialog, about with the logo |

Reminders: the time is stored per habit and shown in the UI on every platform; the notification
itself is scheduled per platform (Android AlarmManager + notification channel, iOS
UNUserNotificationCenter, desktop OS toast while the app or its tray runs, web Notification API
while the tab is open). Say which platforms schedule it in the final message.

Streak rules real apps use: count only the days the habit is due, an open today does not break
the streak, days before the habit existed are not misses.

### Done check

The bar: build the same request the way an agent does without these skills (usually a React or
Flutter web app) or take one already made, capture both at phone width (390) and desktop width
(1366), and put them side by side. Ours must win clearly on look (identity, illustration,
typography), on layout at both widths, and on scope; native targets alone do not win.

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
