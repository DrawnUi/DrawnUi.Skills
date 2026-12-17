---
name: drawnui-cross-platform-app-react
description: Create a new web app with React and DrawnUI (npm `drawnui-react`) - a fully drawn, animated UI on a Skia canvas (CanvasKit WebAssembly) that looks the same in every desktop and phone browser, composed with React components and hooks, built with Vite. Checks Node, starts from the official template, builds the complete app the user named (every screen of a real app of that kind, navigation with Back, deliberate design, hover and accessibility), runs and builds it. Use when someone wants a React canvas app, a web app with a custom or game-like UI, a pixel-identical web UI on every browser, a React app drawn with Skia, or a web UI that shares its design with native DrawnUI apps.
license: MIT
---

# Web app with React and DrawnUI

Works with: DrawnUi.React 1.5.0 (npm `drawnui-react`).

`drawnui-react` is the DrawnUI engine in TypeScript on CanvasKit (Skia compiled to WebAssembly),
composed with React. Controls are React tags with the same names and properties as DrawnUI for
.NET (`SkiaStack`, `SkiaLabel`, `SkiaButton`...), state lives in React hooks, and the whole UI is
drawn on one `<Canvas>`. A screen reader overlay and keyboard navigation come with it.

Load `drawnui-react` for everything past the first screen and `drawnui` for engine rules
(layouts, caching, gestures).

## 1. Prerequisites (check before first build)

- Node.js 20.19 or newer (22 LTS works): `node --version`. Missing or older: https://nodejs.org.
- git: `git --version` (the template comes from GitHub).

Tell the user what is missing before going on.

## 2. Create app from template

Fetch only the React template from the DrawnUI repository, copy it, remove the download:

```
git clone --depth 1 --filter=blob:none --sparse https://github.com/DrawnUi/DrawnUi.Net drawnui-template
git -C drawnui-template sparse-checkout set tpls/React/EmptyCode
cp -R drawnui-template/tpls/React/EmptyCode notes      # PowerShell: Copy-Item -Recurse drawnui-template/tpls/React/EmptyCode notes
rm -rf drawnui-template                                # PowerShell: Remove-Item -Recurse -Force drawnui-template
cd notes
```

Name it: in `package.json` set `"name"` (lowercase, here `notes`); in `index.html` set `<title>`
to the name people see. `package.json` takes `drawnui-react` at `latest`; pin the version
`npm install` picked once the app grows.

| File | Holds |
|---|---|
| `src/main.tsx` | startup: fonts (`FontText`, `FontTextTitle`, symbols, emoji), default styles, screen-reader roles, the `<Canvas>` |
| `src/MainPage.tsx` | the UI: one component drawn inside the canvas |
| `public/` | fonts, images (`drawnui.svg`), `favicon.ico` |
| `index.html` | page title, favicon, page background (keep it equal to the canvas background) |

`src/main.tsx` already makes every label readable and every button a button for screen readers
(`SkiaLabel.DefaultAccessibilityRole`, `SkiaButton.DefaultAccessibilityRole`).

## 3. First screen

This step shows the pattern every screen follows (state, builder, hover, role). It is not the
result: the deliverable is the complete app the user named, built in the next step.

Replace `src/MainPage.tsx`. The button takes a lighter color under the mouse, its hint tells screen
readers what it does, and the count is announced when it changes:

```tsx
import { useState } from "react";
import { Aria, SkiaButton, SkiaLabel, SkiaStack, Thickness } from "drawnui-react";

// Object props are created once: a new Thickness on every render would remeasure the stack.
const PADDING = new Thickness(24);
const ACCENT = "#4C8DFF";
const ACCENT_HOVER = "#6FA3FF";

export default function MainPage() {
  const [taps, setTaps] = useState(0);
  const [hover, setHover] = useState(false);

  return (
    <SkiaStack UseCache="Image" Spacing={16} Padding={PADDING} HorizontalOptions="Center" VerticalOptions="Center">
      <SkiaLabel Text="Notes" FontFamily="FontTextTitle" FontSize={28} TextColor="#FFFFFF"
        HorizontalOptions="Center" AccessibilityRole={Aria.RoleHeading} />

      <SkiaLabel Text={taps === 0 ? "Nothing tapped yet" : taps === 1 ? "Tapped once" : `Tapped ${taps} times`}
        FontSize={14} TextColor={ACCENT} HorizontalOptions="Center" AccessibilityLive="polite" />

      <SkiaButton Text="Tap me" UseCache="Image" BackgroundColor={hover ? ACCENT_HOVER : ACCENT} TextColor="#FFFFFF" FontSize={16}
        CornerRadius={10} WidthRequest={200} HeightRequest={44} HorizontalOptions="Center"
        AccessibilityHint="Adds one to the count"
        HoverChanged={(_me, on) => setHover(on)}
        Tapped={async (me) => {
          setTaps((t) => t + 1);
          await me.ScaleToAsync(0.96, 0.96, 60);
          await me.ScaleToAsync(1, 1, 60);
        }} />
    </SkiaStack>
  );
}
```

A control that shows no text of its own (a switch, a slider, an icon button) gets
`AccessibilityLabel` saying what it controls, never its role. A tappable card or row gets
`AccessibilityRole={Aria.RoleButton}`: that also gives it the hand cursor.

## 4. Build the whole app (the deliverable)

Now build the complete app the user asked for, in the scope of a real product of that kind
(`drawnui-cross-platform-app` step 3: scope, design, motion, done check, habit tracker example). The
React side of it (load `drawnui-react` first):

- **Navigation**: `<SkiaShell Routes={...} Tabs={[...]} Titles={...}>`; inside a page
  `const shell = useShell()`, then `shell.GoToAsync("edit?id=3")`, `shell.GoBackAsync()`,
  `shell.ShowToast("Habit deleted")`. Each tab keeps its own page stack, browser Back works
  (`UseBrowserHistory`, on by default). Own bars through `NavBarTemplate` / `TabBarTemplate`. Add / edit screens
  open full-screen over the tab bar with `shell.PushModalAsync(<EditSheet />)` and carry their own
  header with Back.
- **Icons**: `SkiaSvg` with the SVG as a string and a tint color per use; never emoji or symbol
  glyphs as icons.
- **Tap answer**: first line of every tap handler,
  `control.ScaleToAsync(0.96, 0.96, 70, Easing.CubicOut).then(() => control.ScaleToAsync(1, 1, 180, Easing.CubicOut))`.
- **Wide windows**: page content `WidthRequest={640} HorizontalOptions="Center"`.
- **Test every screen** in Chromium and WebKit (Playwright): click through every screen, both
  themes, a narrow and a wide window, screenshot each step and look at it, then reload and check
  that the data is still there.

## 5. Run and build

```
npm install
npm run dev          # http://localhost:5173, reloads on save
npm run build        # type check + production build in dist/
npm run preview      # serves dist/ to check the build
```

`dist/` is a static site: upload it to any static host. It works in desktop and phone browsers
alike; touch, mouse, wheel and keyboard all drive the same controls.

## 6. Icon

Replace `public/favicon.ico` with the app's own icon (multi-size, 16 to 256 px); `index.html`
already links it.

## 7. Saving data

Save the app's data as JSON in the browser's `localStorage`. `src/store.ts`:

```ts
const KEY = "notes"; // one key per app

/** The saved value, or `fallback` on first start or unreadable data. */
export function load<T>(fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "null") as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export function save(data: unknown): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked (private mode): the app keeps working without saving.
  }
}
```

Load once for the first state (`useState(() => load({ notes: [] as string[] }))`) and call
`save(...)` after each change.

## Next

- `drawnui-react`: React composition rules, lists, shell and navigation, editors, menus,
  accessibility, Vite plugins for stamped assets and crawler-readable pages, 3D add-on.
- `drawnui`: layouts, caching, gestures, animations (same engine as .NET and Rust).
- Live demo with a page per feature: https://helloreact.drawnui.net. Docs:
  https://drawnui.net/articles/react/index.html
