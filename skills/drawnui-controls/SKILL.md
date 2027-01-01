---
name: drawnui-controls
description: Add custom drawn controls to an existing app without rewriting it - a DrawnUI canvas (Skia drawing) placed in the app's own layout, holding animated cards, gauges, charts, game-like buttons or any control painted pixel by pixel, with hover, gestures and accessibility. Detects the host (React web app, .NET MAUI, WPF, Blazor WebAssembly, Rust) and follows the matching part. Use when someone wants a custom control, a canvas inside their app, a drawn or animated widget, a Skia-painted component, a control that looks the same on every platform, or a custom UI element in React, MAUI, WPF, Blazor or Rust.
license: MIT
---

# Drawn controls in existing app

Works with: DrawnUI for Rust 1.8.19 (crate `drawnui`), DrawnUI for .NET 1.11.0.16 (.NET 11) and 1.10.9.20 (.NET 9 and 10), DrawnUi.React 1.9.0 (npm `drawnui-react`).

DrawnUI adds one canvas to the app's own layout. Inside it everything is drawn with Skia: layouts,
text, shapes, images, shaders, animations, gestures, hover and a screen-reader tree. Around it the
app stays as it is: same pages, navigation, bindings and native controls.

Two kinds of drawn controls, mixed freely:

- **Composed**: DrawnUI's controls (`SkiaShape`, `SkiaLabel`, `SkiaButton`, `SkiaStack`,
  `SkiaImage`, `SkiaSvg`, `SkiaLottie`...) with gradients, shadows, animations.
- **Painted**: a class of your own that draws on the Skia canvas in `Paint`, for gauges, charts,
  waveforms, anything no stock control draws.

## 1. Detect host

Look at the project the user works in:

| Found | Host | Part to follow |
|---|---|---|
| `package.json` with `react` | React web app | [references/react.md](references/react.md) |
| `*.csproj` with `<UseMaui>true` | .NET MAUI | [references/maui.md](references/maui.md) + [references/dotnet-card.md](references/dotnet-card.md) |
| `*.csproj` with `<UseWPF>true` | WPF | [references/wpf.md](references/wpf.md) + [references/dotnet-card.md](references/dotnet-card.md) |
| `*.csproj` with `Sdk="Microsoft.NET.Sdk.BlazorWebAssembly"` | Blazor WebAssembly | [references/blazor.md](references/blazor.md) + [references/dotnet-card.md](references/dotnet-card.md) |
| `Cargo.toml` | Rust | [references/rust.md](references/rust.md) |

Several match (a MAUI app with a web front end): ask which part of the app gets the control.
Nothing matches: the app is built with something DrawnUI does not host yet; say so, and offer a
new app with the `drawnui-cross-platform-app` skill instead.

## 2. Follow host part

Each part installs the package, starts the engine once, places a canvas in an existing page and
puts a sample card in it: a painted progress ring, a percentage, a title and a button. Then adapt
the card to what the user asked for. The card shows the rules every drawn control follows:

- **Size from the host**: the canvas takes the size the host layout gives it. Give it a height
  (or a layout row that has one) when the host layout sizes by content.
- **Hover** on everything clickable: a small lift of the control's own color.
- **Accessibility**: buttons are read as buttons, text as text, a value that changes is announced,
  a purely decorative drawing is left out of the screen-reader tree. Tab, Enter and Space work
  inside the canvas.
- **Gestures**: with `Gestures` set to `Enabled`, input a drawn control does not use goes on to the
  host, so a page scroll around the canvas keeps scrolling.
- **One cache at the top**: `UseCache = Image` on the card records it once and redraws it only when
  something in it changes.

## A painted control people can read values from

A chart, gauge or waveform in `Paint` is only a picture until it takes input and has a spoken value.
Build these in from the first version, in any engine:

- State = values + selected index. Multiply points by the scale in `Paint`, line widths and text included.
- Tap selects; a drag decides once, on its first move: more sideways than up or down belongs to the
  chart, else the page scrolls (in .NET set `IgnoreWrongDirection = true` on the scroll around it).
  The mouse without a button comes as the `Pointer` gesture.
- One Tab stop: slider role, a label, and a value with spoken text ("07:00, 3.1 meters"):
  `GetAccessibilityValue()` in .NET, `get AccessibilityValue()` in React, `accessibility_value` in Rust.
- Keys: Left and Down one back, Right and Up one on, Home, End. Screen readers step with Up and Down,
  so handle both pairs. .NET and React: `OnAccessibilityKey`; Rust: `.on_key_down` on the control.
- Show the selected value as text beside the chart too. Clamp the index when the values change; with
  no values say so in text and turn off `AccessibilityCanInteract`.

## 3. Verify

Build the app the way it is normally built (commands in each part). Web hosts: open the page and
read the browser console; the card's button is in the page's accessibility tree as a button.

## Next

- `drawnui`: every control, layouts, caching, gestures, animations, accessibility.
- `drawnui-fluent` (C#), `drawnui-react` (React), `drawnui-rust` (Rust): composition in each language.
- `drawnui-shaders`: SkSL effects on drawn controls. `drawnui-3d`: a 3D model as a control.
