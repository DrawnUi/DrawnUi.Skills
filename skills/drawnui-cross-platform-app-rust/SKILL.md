---
name: drawnui-cross-platform-app-rust
description: Create a new cross-platform app in Rust with DrawnUI (the `drawnui` crate, Skia drawing) - one crate for Windows, macOS, Linux, the web (WebAssembly), Android and iOS. Checks prerequisites, starts from the official all-platform template, builds the complete app the user named (every screen of a real app of that kind, tabs and Back, deliberate design, hover and accessibility), runs it on desktop, in the browser and on phones, and renders it headless to a PNG. Use when someone wants a Rust GUI app, a Rust desktop and mobile app, a cross-platform Rust UI, a Rust app that also runs in the browser, or a Rust alternative to Electron, Flutter, Tauri, egui or Slint with a fully custom look.
license: MIT
---

# Cross-platform app in Rust

Works with: DrawnUI for Rust 1.8.19 (crate `drawnui`).

DrawnUI for Rust (`drawnui` on crates.io) draws the whole UI with Skia. The app is plain Rust:
state in your own struct, a `build` function that returns the control tree, observers and handlers
that read and change the state. Skia comes prebuilt with the crate: no C++ setup.

Follow the steps in order. Load `drawnui-rust` for anything past the first screen (lists, popups,
menus, 3D, sound, Android details) and `drawnui` for engine rules (layouts, caching, gestures).

## 1. Prerequisites (check before first build)

Every platform:

- Rust 1.94 or newer: `rustc --version`. Missing or older: install or update with rustup
  (https://rustup.rs), then `rustup update`.
- git: `git --version` (the template comes from GitHub).

Desktop, per build machine:

- **Windows**: the MSVC linker ("Desktop development with C++" in Visual Studio or the Build Tools).
  Check: `& "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe" -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`
  prints a folder when it is there. `rustup show` must list an `-msvc` toolchain.
- **macOS**: Xcode command line tools, `xcode-select -p` prints a folder (else `xcode-select --install`).
- **Linux** (Debian / Ubuntu names):
  `sudo apt install build-essential pkg-config libfontconfig1-dev libx11-dev libxkbcommon-dev libwayland-dev libgl1-mesa-dev libegl1-mesa-dev`

Only for the targets the user wants:

- **Web**: `rustup target add wasm32-unknown-emscripten` and Emscripten 6.0.10 on PATH
  (`emcc --version` prints 6.0.10):
  ```
  git clone https://github.com/emscripten-core/emsdk.git
  cd emsdk && ./emsdk install 6.0.10 && ./emsdk activate 6.0.10
  source ./emsdk_env.sh        # Windows PowerShell: .\emsdk_env.ps1
  ```
- **Android**: Android SDK with platform 36 and NDK 26 (`ANDROID_HOME` set; NDK 26, not newer),
  JDK 17 or newer (`JAVA_HOME`), `cargo install cargo-ndk`,
  `rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android i686-linux-android`.
- **iOS**: a Mac with Xcode, `rustup target add aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios`.

Missing tools for a target the user asked for: install the ones that need no admin rights yourself
and go on (rustup targets, `cargo install cargo-ndk`, Emscripten: clone emsdk next to the project,
not inside it). Look for an existing emsdk first (`emcc --version`, an `emsdk` folder in the user's
home or tools folder) and run its `emsdk_env` instead of a new download. For installs that need admin
rights or a large SDK (Visual Studio, Android SDK, Xcode), tell the user the command and build the
other targets meanwhile.

## 2. Create app from template

The DrawnUI for Rust repository has an all-platform starter in `templates/fiddle`: desktop, web
page, Gradle project for Android, build script for iOS, app icon, fonts. Fetch only that folder,
copy it, then remove the download. Replace `notes` with the app's crate name (lowercase letters,
digits and `_`):

```
git clone --depth 1 --filter=blob:none --sparse https://github.com/DrawnUi/DrawnUi.Rust drawnui-template
git -C drawnui-template sparse-checkout set templates/fiddle
cp -R drawnui-template/templates/fiddle notes           # PowerShell: Copy-Item -Recurse drawnui-template/templates/fiddle notes
rm -rf drawnui-template                                 # PowerShell: Remove-Item -Recurse -Force drawnui-template
cd notes
mv -f Cargo.android.toml Cargo.toml                     # PowerShell: Move-Item -Force Cargo.android.toml Cargo.toml
mv readme/all.md README.md && rm -rf readme variants.json   # PowerShell: Move-Item readme/all.md README.md; Remove-Item -Recurse readme, variants.json
```

`Cargo.android.toml` becomes `Cargo.toml`: it adds two small fixes (winit, android-activity) from
GitHub that Android needs, and builds the same on every other platform.

Now fill in the template's three placeholders in its text files: `myapp` = crate name, `My App` =
the name people see (window title, page title, under the phone icon), `121218` = background color
as RRGGBB. With crate `notes`, name `Notes`, background `0B0E14`:

```bash
for f in Cargo.toml src/lib.rs src/main.rs web/index.html web.ps1 web.sh android.ps1 android.sh android/build.gradle android/settings.gradle android/AndroidManifest.xml ios/ios.sh README.md; do
  sed -i.bak -e 's/myapp/notes/g' -e 's/My App/Notes/g' -e 's/121218/0B0E14/g' "$f" && rm "$f.bak"
done
chmod +x web.sh android.sh android/gradlew ios/ios.sh
```

```powershell
$files = 'Cargo.toml','src/lib.rs','src/main.rs','web/index.html','web.ps1','web.sh','android.ps1','android.sh','android/build.gradle','android/settings.gradle','android/AndroidManifest.xml','ios/ios.sh','README.md'
foreach ($f in $files) {
  $p = (Resolve-Path $f).Path
  [IO.File]::WriteAllText($p, [IO.File]::ReadAllText($p).Replace('myapp','notes').Replace('My App','Notes').Replace('121218','0B0E14'))
}
```

Then:

- App id: `com.example.notes` is now in `android/build.gradle`, `android.sh`, `android.ps1` and
  `ios/ios.sh`. Change `com.example` there to the user's own reverse domain before anything is published.
- README: its first lines describe the template; replace them with a line about the app.

What is where:

| File | Holds |
|---|---|
| `src/app.rs` | the app: `struct App` (state) and `fn build` (the screen) |
| `src/lib.rs` | startup: window title, fonts (`FontText`, `FontTextTitle`, symbols, emoji), background; `android_main` |
| `src/main.rs` | desktop, web and iOS entry |
| `assets/` | fonts and images, read as `assets/...` on every platform |
| `icon.ico` | app icon: Windows exe, window and taskbar, Linux window, iOS app icon |
| `web/` | page and `favicon.ico` for the browser build |
| `android/` | Gradle project (GameActivity); launcher icons in `android/res/mipmap-*` |
| `.cargo/config.toml` | browser link flags (keep the 1 MB stack and its overflow check), 16 KB pages on Android |

## 3. First screen

This step shows the pattern every screen follows (state, builder, hover, role). It is not the
result: the deliverable is the complete app the user named, built in the next step.

Replace `src/app.rs` with the app's first screen. Every button gets hover and a screen-reader role
from one helper, so they cannot drift apart. `app.rs` is pulled into `lib.rs` with `include!`:
plain `//` comments only (a `//!` comment there fails with E0753).

```rust
// The app: its state (App) and its screen (build).
use drawnui::prelude::*;

#[derive(Default)]
struct App {
    count: i32,
}

const ACCENT: Color = Color::from_rgb(76, 141, 255);
const ACCENT_HOVER: Color = Color::from_rgb(111, 163, 255);

/// Every button of the app: one look, a lighter color under the mouse, read as a button.
fn button(text: &str) -> Build<SkiaButton> {
    SkiaButton::new(text)
        .accessibility_role(Aria::BUTTON)
        .background_color(ACCENT)
        .text_color(Color::WHITE)
        .font_size(16)
        .corner_radius(10)
        .on_hovered(|me, _app: &mut App, _cx, on| me.set_background_color(if on { ACCENT_HOVER } else { ACCENT }))
}

fn build(_app: &mut App) -> Build<SkiaLayout> {
    SkiaLayout::column().spacing(16).padding(24).center().children((
        SkiaLabel::new("Notes")
            .font_family("FontTextTitle")
            .font_size(28)
            .text_color(Color::WHITE)
            .horizontal_options(LayoutOptions::Center)
            .accessibility_role(Aria::HEADING),
        SkiaLabel::new("")
            .font_size(14)
            .text_color(ACCENT)
            .horizontal_options(LayoutOptions::Center)
            .accessibility_role(Aria::TEXT)
            .accessibility_live(Aria::LIVE_POLITE)
            .observe(|me, app: &App| {
                me.set_text(match app.count {
                    0 => "Nothing tapped yet".to_string(),
                    1 => "Tapped once".to_string(),
                    n => format!("Tapped {n} times"),
                })
            }),
        button("Tap me")
            .width_request(200)
            .height_request(44)
            .horizontal_options(LayoutOptions::Center)
            .accessibility_hint("Adds one to the count")
            .on_tapped(|_me, app: &mut App, _cx| app.count += 1),
    ))
}
```

How it works: `build` runs once and returns the tree. `observe` runs again whenever the state
changes and updates only that control. `on_tapped` gets the state mutably. A control that shows
no text of its own (a switch, a slider, an icon button) gets `.accessibility_label("Dark mode")`
that says what it controls, never its role. Decorative children inside a control that is already
named (an icon, a label repeating the name) get `.accessibility_role(Aria::PRESENTATION)` so screen
readers skip them; there is no `Aria::NONE`.

Rounded corners: `corner_radius` exists on `SkiaShape`, `SkiaButton` and `SkiaEditor`, not on
layouts. `SkiaLayer`, `SkiaRow` and `SkiaStack` are builders, not types: they return
`Build<SkiaLayout>`, so a handle is `Handle<SkiaLayout>` and a handler takes
`&mut Mut<'_, SkiaLayout>`. Mixed children in one list: `Vec<Detached>` with
`use drawnui::Detached;` (not in the prelude) and `.into()` on each. A rounded, tappable card is
a `SkiaShape` wrapping a `SkiaRow`. Handlers that call methods
on `me` or `cx` need the closure types written out (else error E0282):

```rust
const CARD: Color = Color::from_rgb(28, 33, 44);
const CARD_HOVER: Color = Color::from_rgb(38, 45, 60);

fn card(title: &'static str) -> Build<SkiaShape> {
    SkiaShape::new()
        .corner_radius(12)
        .background_color(CARD)
        .padding(16)
        .accessibility_role(Aria::BUTTON)
        .accessibility_label(title)
        .on_hovered(|me: &mut Mut<'_, SkiaShape>, _app: &mut App, _cx: &mut Cx<'_>, on: bool| {
            me.set_background_color(if on { CARD_HOVER } else { CARD })
        })
        .on_tapped(|_me: &mut Mut<'_, SkiaShape>, app: &mut App, _cx: &mut Cx<'_>| app.count += 1)
        .children(SkiaRow::new().spacing(12).children((
            // A row aligns children to the top: center each one vertically.
            SkiaLabel::new("○")
                .font_size(20)
                .font_family_fallback("FontSymbols,FontSymbols2")
                .vertical_options(LayoutOptions::Center)
                .accessibility_role(Aria::PRESENTATION),
            SkiaLabel::new(title)
                .font_size(16)
                .text_color(Color::WHITE)
                .vertical_options(LayoutOptions::Center)
                .accessibility_role(Aria::PRESENTATION),
        )))
}
```

Symbols such as ✓ ○ → come from the template's symbol fonts: name them on the control,
`.font_family_fallback("FontSymbols,FontSymbols2")`; the headless test in step 6 registers them.

## 4. Build the whole app (the deliverable)

Now build the complete app the user asked for, in the scope of a real product of that kind
(`drawnui-cross-platform-app` step 3: scope, design, motion, done check, habit tracker example). The
pieces below are the Rust side of it; all of them compile against `drawnui` 1.8.4.

**Shell: tabs, pages, Back.** Keep its handle in `App` (`shell: Handle<SkiaShell>`):

```rust
fn shell(app: &mut App) -> Build<SkiaShell> {
    let p = pal(app.saved.dark);
    SkiaShell::new()
        .assign(&mut app.shell)
        .page_background_color(p.bg)
        .tab_bar_color(p.card)
        .tab_bar_height(64.0)
        .tabs([("today", "Today"), ("history", "History"), ("settings", "Settings")])
        .tab_bar_template(move |_app: &mut App, info: &ShellTabBarInfo| tab_bar(info, p))
        .on_tab_selected(|_me, app: &mut App, _cx, index| app.tab = index)
        .route("today", |app: &mut App, _: &ShellArguments| today_page(app))
        .route("history", |app: &mut App, _: &ShellArguments| history_page(app))
        .route("settings", |app: &mut App, _: &ShellArguments| settings_page(app))
}
```

Full shell API (bars, arguments, deep links, defaults): https://docs.rs/drawnui (`SkiaShell`), engine rules in `drawnui` (SkiaShell); a shell in a translated app: `drawnui-rust` § SkiaShell in a localized app.
Pages pushed with `cx.go_to(shell, route, true)` live inside the tab, ABOVE the tab bar: use
them for drill-down inside a section. Add / edit screens cover the tab bar as a full-screen modal
sheet with its own header (Back + title), built from the app state when it opens:

```rust
fn open_editor(app: &mut App, cx: &mut Cx<'_>, shell: ControlId, id: Option<u32>) {
    app.editing = id;
    app.draft = id.and_then(|id| app.habit(id).cloned()).unwrap_or_else(Habit::new);
    let sheet = edit_sheet(app); // SkiaLayout::column().fill().background_color(p.bg): header + SkiaScroll
    app.sheet_open = true;
    cx.push_modal(shell, sheet, ModalOptions { use_gestures: true, ..ModalOptions::default() });
}
// Save, Delete and the header's Back: app.sheet_open = false; cx.pop_modal(shell, true);
```

Escape closes it like Back, from the window-level key handler in `src/configure.rs`:

```rust
fn configure_ui(ui: drawnui::Ui<App>) -> drawnui::Ui<App> {
    ui.on_key_down(|app: &mut App, e: &drawnui::KeyEvent<'_>, cx: &mut drawnui::Cx<'_>| {
        if e.kind != drawnui::KeyKind::Down || e.handled || e.key != "Escape" || !app.sheet_open {
            return false;
        }
        app.sheet_open = false;
        cx.go_back(app.shell, true); // pops the top popup or modal
        true
    })
}
```

Switch tabs with `cx.select_tab(shell, i)`. In the tab bar template give each tab `Aria::TAB`,
its name, an observer that colors the selected one from `app.tab`, and put the tabs in a centered
group: `SkiaWrap::new().width_request(480.0).horizontal_options(LayoutOptions::Center).split(3)`.
`.center()` on a column centers the column, not its children: an icon over its caption needs
`horizontal_options(LayoutOptions::Center)` on the icon and on the caption too.

```rust
const TABS: [(&str, &str); 3] = [(UI_TODAY, "Today"), (UI_HISTORY, "History"), (UI_SETTINGS, "Settings")];

fn tab_bar(info: &ShellTabBarInfo, p: Pal) -> Build<SkiaLayout> {
    let shell = info.shell;
    let (on, off) = (p.accent, p.muted);
    let items: Vec<Build<SkiaLayout>> = TABS
        .iter()
        .enumerate()
        .map(|(i, (svg_body, name))| {
            SkiaLayout::column()
                .fill_x()
                .spacing(2)
                .padding((0, 8, 0, 8))
                .accessibility_role(Aria::TAB)
                .accessibility_label(*name)
                .on_tapped(move |_me: &mut Mut<'_, SkiaLayout>, _app: &mut App, cx: &mut Cx<'_>| cx.select_tab(shell, i))
                .children((
                    icon(svg_body, 24.0, off)
                        .horizontal_options(LayoutOptions::Center)
                        .observe(move |me, app: &App| me.set_tint_color(if app.tab == i { on } else { off })),
                    SkiaLabel::new(*name)
                        .font_size(12.0)
                        .text_color(off)
                        .horizontal_options(LayoutOptions::Center)
                        .observe(move |me, app: &App| me.set_text_color(if app.tab == i { on } else { off })),
                ))
        })
        .collect();
    SkiaLayout::column().fill().children((
        SkiaShape::new().fill_x().height_request(1).background_color(p.line),
        SkiaWrap::new().width_request(480.0).horizontal_options(LayoutOptions::Center).split(3).spacing(0).children(items),
    ))
}
```
A page is a `SkiaScroll` whose one content goes in `.content(...)` (it has no `.children`):

```rust
fn page(app: &App, content: Build<SkiaLayout>) -> Build<SkiaScroll> {
    SkiaScroll::new().fill().content(
        SkiaLayout::column()
            .fill_x()
            .width_request(1100.0)
            .horizontal_options(LayoutOptions::Center)
            .padding((if app.wide { 24 } else { 16 }, 12, if app.wide { 24 } else { 16 }, 40))
            .children((content,)),
    )
}
```

The page header holds the Add button (`page(title, subtitle, Some(add_button), content)`), so it
stays inside the content column on wide windows. Dialogs: `cx.open_popup(shell, content,
PopupOptions::default())` and `cx.close_popup(shell, true)`; short notes: `cx.show_toast(shell,
"Habit deleted", 1800.0)`.

**Adaptive layout.** The window reports its size through `Ui::on_canvas_resized`; when the
width crosses the breakpoint, set a flag and rebuild the tree (same rebuild as the theme switch).
Wire it in `src/configure.rs` next to the key handler:

```rust
// configure_ui: ui.on_canvas_resized(resized).on_key_down(...)
fn resized(app: &mut App, size: Size, cx: &mut Cx<'_>) {
    let wide = size.width >= 900.0;
    if wide != app.wide {
        app.wide = wide;
        rebuild(app, cx); // clear_children(root) + add_child(root, build_content(app)), back to app.tab
    }
}
```

`build_content` returns, for wide windows, a column with the app bar (logo, section tabs that call
`cx.select_tab(app.shell, i)`, settings on the right) over the shell built with
`.show_tab_bar(false)`; for phones, the shell with its tab bar. Pages take `app.wide` to choose
their columns: `SkiaWrap::new().split(if app.wide { 4 } else { 2 })` for stat cards,
`split(if app.wide { 2 } else { 1 })` for item cards, charts side by side. Content width on wide windows: about 1100 pt
(`.width_request(1100.0).horizontal_options(LayoutOptions::Center)`).

**Identity.** Logo as an SVG string (`SkiaSvg::new("").svg_string(LOGO)`, gradients work), app
name in `drawnui::run(APP_NAME, ..)` for the window title. Display font: put an OFL face in
`assets/fonts` (for example Poppins-Bold.ttf and Poppins-SemiBold.ttf from
https://github.com/google/fonts/tree/main/ofl/poppins, with its OFL.txt) and register it in
`src/lib.rs` and in the headless test: `.font("FontDisplay", "assets/fonts/Poppins-Bold.ttf")`,
`.font("FontTextTitle", "assets/fonts/Poppins-SemiBold.ttf")`. Hero: a `SkiaShape` with
`corner_radius` (it clips its children) holding layers: the scene as an SVG string generated at
the hero's own size (`viewBox="0 0 {w} {h}"`, sky gradient, hill paths, trees, a left fade into
the card color; `.fill()` with `.aspect(TransformAspect::Fill)` stretches it over the whole hero,
`AspectCover` when its viewBox already matches), then the focal parts as separate
controls placed with alignment and margins (sun, clouds, birds, a fire) so they stay in view at
every width and can move, then the text column with a progress ring. Night scenes get depth from
layered ridges with a light rim stroke on each and a warm glow on the ground under the fire.
Radial gradients on an `<ellipse>`: Skia's SVG module gives an ellipse an empty bounding box, so
a gradient in the default `objectBoundingBox` units draws black. Either draw a `<circle>` flattened
around its center, `transform="translate(0 cy) scale(1 ry/rx) translate(0 -cy)"`, with the default
gradient (the browser look: the gradient stretches with the shape), or keep the `<ellipse>` and
give the gradient `gradientUnits="userSpaceOnUse"` with `cx`, `cy`, `r` in user units (a round
gradient):

```rust
// Ring: a track circle and an Arc shape (value1 = start degrees, value2 = sweep degrees).
SkiaLayer::new().width_request(96.0).height_request(96.0).children((
    SkiaShape::new().shape_type(ShapeType::Circle).fill().stroke_color(track).stroke_width(9),
    SkiaShape::new().shape_type(ShapeType::Arc).fill().stroke_color(p.accent).stroke_width(9)
        .value1(-90.0).value2(360.0 * ratio).assign(&mut app.ring),
))
```

**Motion.** Every key action moves (`drawnui-cross-platform-app` step 3, item 6). Built-in animators
on `Cx`: `scale_to`, `translate_to`, `rotate_to`, `fade_to` (id, target, ms, easing), `animate`
(id, ms, easing, `|v, cx|` with eased 0..1), `action_on_tick` (every frame until stopped),
`pause_animation` / `resume_animation`, `on_finished`, `after`. Easings: `easing::cubic_out`,
`sin_in`, `bounce_out`, or any `fn(f32) -> f32`. Write properties of any control with
`cx.any_mut(id)` (`set_scale_x`, `set_translation_x`, `set_rotation`, `set_opacity`) or a typed
handle with `cx.get_mut(handle)` (`set_value2` on the ring). Keep the values you animate from in
`App`: controls have setters, not getters. Text the user types the same way: a `SkiaEditor`
has no text getter, so keep it in `App` from `.on_text_changed(|_me, app: &mut App, _cx, text|
app.restore_text = text.to_owned())`.

```rust
/// Settles like a spring: starts at `from`, overshoots 1, rests at 1.
fn spring(from: f32, v: f32) -> f32 {
    1.0 - (1.0 - from) * (-6.0 * v).exp() * (10.0 * v).cos()
}

/// Tick: the check fills with a spring, a ring and eight sparks burst out of it. `sparks` are
/// small circles (the last one a ring) stacked under the check with opacity 0; collect their ids
/// with `.assign(&mut handle)` while building the card and move them into its `on_tapped`.
fn check_motion(cx: &mut Cx<'_>, check: ControlId, sparks: &[ControlId], on: bool) {
    if !on {
        press(cx, check); // shrink to 0.94 and back
        return;
    }
    cx.animate(check, 560.0, easing::linear, move |v, cx| {
        if let Some(mut c) = cx.any_mut(check) {
            c.set_scale_x(spring(0.5, v));
            c.set_scale_y(spring(0.5, v));
        }
    });
    let n = sparks.len() - 1;
    for (k, &s) in sparks.iter().enumerate() {
        if let Some(mut c) = cx.any_mut(s) {
            c.set_translation_x(0.0);
            c.set_translation_y(0.0);
            c.set_scale_x(1.0);
            c.set_scale_y(1.0);
            c.set_opacity(if k == n { 0.6 } else { 1.0 });
        }
        if k == n {
            cx.scale_to(s, 1.8, 1.8, 480.0, easing::cubic_out);
        } else {
            let a = k as f32 / n as f32 * std::f32::consts::TAU;
            cx.translate_to(s, a.cos() * 34.0, a.sin() * 34.0, 460.0, easing::cubic_out);
        }
        cx.fade_to(s, 0.0, 480.0, easing::sin_in);
    }
}

/// The ring sweeps from the old score to the new one.
fn ring_motion(app: &mut App, cx: &mut Cx<'_>, to: f32) {
    let (ring, from) = (app.ring, app.shown);
    app.shown = to;
    cx.animate(ring, 650.0, easing::cubic_out, move |v, cx| {
        if let Some(mut c) = cx.get_mut(ring) {
            c.set_value2(360.0 * (from + (to - from) * v));
        }
    });
}
```

Confetti for a finished set: an overlay `SkiaLayer::new().fill().input_transparent(true)` as the
last child of the root; add 30 to 40 small shapes to it with `cx.add_child`, each starting at
the origin with `translation_x/y`, then `translate_to` a random point, `rotate_to` a few turns
and `fade_to(0.0)` over about a second; `cx.after(overlay, 1700.0, ..)` clears it.

Ambient motion (clouds and birds drift, flames flicker) runs on ONE ticker for the window,
started on the first `on_canvas_resized`, and runs only while it can be seen: its tab shown, the
window not minimized, the hero not scrolled away. The ticker closure has no `App`, so the list
of moving controls is shared:

```rust
#[derive(Clone, Copy)]
enum Amb {
    Drift { id: ControlId, speed: f32, span: f32, phase: f32 },
    Flicker { id: ControlId, phase: f32 },
}
// App: amb: Rc<RefCell<Vec<Amb>>>, ticker: Option<AnimationId>. Builders push their controls:
//   let mut h = Handle::<SkiaSvg>::default(); let cloud = cloud_svg.assign(&mut h);
//   app.amb.borrow_mut().push(Amb::Drift { id: h.into(), speed: 7.0, span: w + 280.0, phase: 0.0 });
// A rebuild clears the list before it builds again.

// Headless `settle` needs an end: no ticker in tests.
static MOTION: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(!cfg!(test));

fn start_motion(app: &mut App, cx: &mut Cx<'_>) {
    if app.ticker.is_some() || !MOTION.load(std::sync::atomic::Ordering::Relaxed) {
        return;
    }
    let amb = app.amb.clone();
    app.ticker = Some(cx.action_on_tick(app.root, move |ms, cx| {
        let t = (ms / 1000.0) as f32;
        amb.borrow_mut().retain(|a| match *a {
            Amb::Drift { id, speed, span, phase } => cx.any_mut(id).map(|mut c| {
                c.set_translation_x((t * speed + phase).rem_euclid(span) - 140.0);
                c.set_translation_y((t * 0.9 + phase).sin() * 2.0);
            }).is_some(),
            Amb::Flicker { id, phase } => cx.any_mut(id).map(|mut c| {
                // .anchor_y(1.0) on the flame: it flickers from its base
                c.set_scale_y(1.0 + 0.07 * (t * 8.3 + phase).sin() + 0.04 * (t * 21.0 + phase).sin());
                c.set_rotation(2.5 * (t * 5.1 + phase).sin());
            }).is_some(),
        });
    }));
}
```

Pause and resume it from one place. Call it from `on_tab_selected`, from the window's
`Ui::on_visibility_changed` (in `configure_ui`:
`.on_visibility_changed(|app: &mut App, visible: bool, cx: &mut drawnui::Cx<'_>| { app.hidden = !visible; motion_gate(app, cx); })`)
and from the page scroll:

```rust
fn motion_gate(app: &App, cx: &mut Cx<'_>) {
    if let Some(a) = app.ticker {
        if app.tab == 0 && !app.hidden && !app.hero_away { cx.resume_animation(a) } else { cx.pause_animation(a) }
    }
}
// Today page: page(app, content).on_scrolled(move |_me, app: &mut App, cx: &mut Cx<'_>, offset: Point| {
//     let away = offset.y.abs() > hero_bottom;
//     if away != app.hero_away { app.hero_away = away; motion_gate(app, cx); }
// })
```

Frames of an animation for review, headless: `tap` settles (the animation is over when it
returns), so tap with a one-step pan and step the clock:

```rust
h.pan((200.0, 680.0), (200.0, 680.0), 16.0, 1); // a tap that is not settled
for (i, ms) in [0.0, 30.0, 40.0, 50.0, 60.0, 80.0, 120.0, 200.0].iter().enumerate() {
    h.frame_after(*ms);
    h.save_png(&format!("target/shots/check-{i}.png"));
}
```

**Charts without a library**: bars are shapes. One bar = a `SkiaLayer` holding a track shape and
a value shape of height `max * ratio` with `vertical_options(LayoutOptions::End)`; 28 of them in
`SkiaWrap::new().split(28).spacing(4)`. Horizontal rate bars:
`SkiaShape::new().fill_x().horizontal_fill_ratio(r)` over a track, and nothing after it that
sets the horizontal options: a later `.horizontal_options(LayoutOptions::Start)` replaces the
fill and the bar draws nothing.

**Reminders** (and any notification at a set time) fire for real on desktop and in the browser
while the app runs; phones have no local notification hook in the engine yet, so there the
reminder UI is hidden (`drawnui-cross-platform-app`: no control that does nothing). Desktop uses
`notify-rust` (Windows toast, macOS, Linux D-Bus; no known advisories), the browser its
Notification API after the user allows it. `Cargo.toml`:

```toml
[target.'cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))'.dependencies]
notify-rust = "4"
```

Start the clock once from `resized` (`start_reminders(app, cx)`), add
`reminders_started: bool` and `fired: BTreeSet<(u32, i64)>` to `App`, call
`reminders::ask_permission()` from the tap that picks a time or turns reminders on, and show the
reminder picker, the time on the card and the Settings switch only when `REMINDERS_WORK`
(`.is_visible(REMINDERS_WORK)`). Use `local_now()` for every date and time: in the browser
chrono's `Local` is UTC.

```rust
/// Reminders fire where the app can show a notification at that time: desktop OS notifications
/// and the browser's Notification API, while the app runs. Phones: the engine has no local
/// notification hook yet, so the reminder UI is hidden there.
const REMINDERS_WORK: bool = cfg!(any(target_os = "windows", target_os = "macos", target_os = "linux", target_os = "emscripten"));

mod reminders {
    /// Shows one notification now.
    pub fn show(title: &str, body: &str) {
        #[cfg(any(target_os = "windows", target_os = "macos", target_os = "linux"))]
        if let Err(e) = notify_rust::Notification::new().summary(title).body(body).show() {
            eprintln!("reminder not shown: {e}");
        }
        #[cfg(target_os = "emscripten")]
        if let (Ok(title), Ok(body)) = (std::ffi::CString::new(title), std::ffi::CString::new(body)) {
            unsafe { crate::web::app_notify(title.as_ptr(), body.as_ptr()) }
        }
        #[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux", target_os = "emscripten")))]
        let _ = (title, body);
    }

    /// Browser: asks once for permission. Call it from a tap: browsers ignore it otherwise.
    pub fn ask_permission() {
        #[cfg(target_os = "emscripten")]
        unsafe { crate::web::app_ask_notify() }
    }
}

/// Checks the reminders once a minute, on the minute: a habit due today, not done yet, whose time
/// is now, gets one notification. Not in tests (the timer never ends).
fn start_reminders(app: &mut App, cx: &mut Cx<'_>) {
    if !REMINDERS_WORK || app.reminders_started || cfg!(test) {
        return;
    }
    app.reminders_started = true;
    reminder_tick(app, cx);
}

fn reminder_tick(app: &mut App, cx: &mut Cx<'_>) {
    use chrono::Timelike;
    let now = local_now();
    let minute = (now.hour() * 60 + now.minute()) as u16;
    let t = today();
    if app.saved.reminders {
        for h in &app.saved.habits {
            if h.reminder == Some(minute) && h.due(t) && !app.is_done(h.id, t) && app.fired.insert((h.id, t)) {
                reminders::show(&h.name, "Time for this one: keep the ember lit.");
            }
        }
    }
    let wait = 60_200 - (now.second() * 1000 + now.and_utc().timestamp_subsec_millis().min(999)) as u64;
    cx.after(app.root, wait as f32, |app: &mut App, cx: &mut Cx<'_>| reminder_tick(app, cx));
}

/// Wall-clock time in the user's time zone. In the browser chrono's `Local` is UTC, so the
/// offset comes from the page (`Date.getTimezoneOffset`, minutes behind UTC).
fn local_now() -> chrono::NaiveDateTime {
    #[cfg(target_os = "emscripten")]
    {
        let behind = unsafe { crate::web::app_minutes_behind_utc() };
        chrono::Utc::now().naive_utc() - chrono::Duration::minutes(behind as i64)
    }
    #[cfg(not(target_os = "emscripten"))]
    chrono::Local::now().naive_local()
}
```

`crate::web` and the three page calls (`app_notify`, `app_ask_notify`, `app_minutes_behind_utc`):
section 8, "Page calls in the browser".

On Windows an app without an installer shortcut shows its notifications under "Windows
PowerShell" (notify-rust's default app id); an installed app sets its own with `.app_id(..)`.

**Backup** works the same on every platform through the clipboard: Copy backup =
`cx.set_clipboard(serde_json::to_string(&app.saved)?)`; Restore = a sheet with a `SkiaEditor` the
user pastes into, parsed with `serde_json::from_str::<Saved>`, then a rebuild.

**Icons as SVG**, tinted per use (the template's emoji font is a small subset):

```rust
fn icon(body: &str, size: f32, color: Color) -> Build<SkiaSvg> {
    let svg = format!(r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{body}</svg>"##);
    SkiaSvg::new("").svg_string(svg).tint_color(color)
        .width_request(size).height_request(size)
        .center() // centered both ways: in a row, and over a caption in a column
        .accessibility_role(Aria::PRESENTATION)
}
// icon(r#"<path d="M12 3c3.5 4.2 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2.5-6.8 6-11z"/>"#, 24.0, teal)
```

Write the format string as `r##"..."##`: the SVG holds `"#`, which ends an `r#` string.

**Tap answer**, called first in every tap handler with `me.id()`:

```rust
fn press(cx: &mut Cx<'_>, id: ControlId) {
    let a = cx.scale_to(id, 0.96, 0.96, 70.0, easing::cubic_out);
    cx.on_finished(a, move |_app: &mut App, cx: &mut Cx<'_>| {
        cx.scale_to(id, 1.0, 1.0, 180.0, easing::cubic_out);
    });
}
```

**State on screen.** Values that change in place (check circle, progress ring `ShapeType::Arc`
with `value1(-90.0)` start and `set_value2(360.0 * ratio)` sweep, streak text) use observers:
`.observe(move |me, app: &App| me.set_value2(...))`. Lists whose items come and go (habits added,
deleted, reset) are rebuilt from the data after the change, in one helper every change calls:

```rust
fn changed(app: &mut App, cx: &mut Cx<'_>) {
    store::save(&app.saved);
    let list = app.today_list;
    cx.clear_children(list);
    for item in today_items(app) {
        cx.add_child(list, item);
    }
}
```

**Theme switch**: rebuild the root under the same parent and return to the tab the user was on:

```rust
fn rebuild(app: &mut App, cx: &mut Cx<'_>, tab: usize) {
    let root = app.root;
    cx.clear_children(root);
    let content = shell(app);
    cx.add_child(root, content);
    cx.after(root, 1.0, move |app: &mut App, cx: &mut Cx<'_>| cx.select_tab(app.shell, tab));
}
```

**Layout details**:

- Grids of equal cells (icon picker, color swatches, weekday chips, a calendar):
  `SkiaWrap::new().split(7).spacing(6)` with `.fill_x()` children. There is no `columns()`.
- Readable column on wide windows: the page's content gets `.width_request(640.0)
  .horizontal_options(LayoutOptions::Center)`; on narrow screens it takes the screen width.
  `maximum_width_request` alone keeps it on the left.
- Toggles report their state with `.accessibility_is_pressed(Some(on))` (`set_accessibility_is_pressed`
  in observers), roles `Aria::CHECKBOX`, `Aria::RADIO`, `Aria::TAB`; a live summary line takes
  `.accessibility_live(Aria::LIVE_POLITE)`.
- Text alignment enum: `TextAlignment::Center`.
- Palette with a `fill` color for filled buttons and selected segments (white text on it, at
  least 4.5:1, e.g. `#3B5BDB`) separate from `accent` for accent text and icons on the background.
  Disabled buttons: `set_background_color(p.line)` + `set_text_color(p.muted)`, not opacity.
- Switch: `SkiaSwitch::new().is_toggled(on).color_frame_on(p.fill).on_toggled(|_me, app: &mut App, _cx, on| ...)`.

**Sample data** fills every screen: "Start with examples" writes habits created weeks ago with
done days behind them (a streak running into yesterday, one miss before it, a mixed past from a
deterministic hash so the look is stable between runs):

```rust
fn seed_examples(saved: &mut Saved) {
    let t = today();
    for (name, icon, color, days, rate, streak, reminder) in [
        ("Drink 8 glasses of water", 0, 4, [true; 7], 85, 12, Some(9 * 60)),
        ("Read 10 pages", 1, 5, [true; 7], 70, 5, Some(21 * 60)),
        // ...
    ] {
        let id = saved.next_id;
        saved.next_id += 1;
        let h = Habit { id, name: name.into(), icon, color, days, created: t - 41, reminder, sample: true };
        let (mut left, mut day) = (streak, t - 1);
        while day >= h.created {
            if h.due(day) {
                let mut x = (id as u64) << 32 ^ day as u64; // splitmix: no weekday stripes
                x = (x ^ (x >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
                x = (x ^ (x >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
                let hash = ((x ^ (x >> 31)) % 100) as i64;
                let done = if left > 0 { left -= 1; true } else if left == 0 { left = -1; false } else { hash < rate };
                if done {
                    saved.done.insert((id, day));
                }
            }
            day -= 1;
        }
        saved.habits.push(h);
    }
}
```

**Test every screen.** One headless test walks the app like a user and saves a PNG per step;
`cargo test --release`, then look at every PNG:

```rust
#[test]
fn screens() {
    if let Some(f) = store::file() {
        let _ = std::fs::remove_file(f); // first start
    }
    let mut h = host(); // Ui + fonts as in step 6, Headless::new(ui, 420, 860, 1.0)
    h.save_png("target/shot-1-empty.png");
    h.tap(210.0, 473.0); h.settle(); h.save_png("target/shot-2-today.png");
    h.tap(382.0, 742.0); h.settle(); h.save_png("target/shot-3-add.png");
    h.type_text("Stretch 5 minutes");
    // ... every tab, both themes, an edit, then a second host = restart:
    let mut again = host();
    again.save_png("target/shot-after-restart.png");
    let saved = std::fs::read_to_string(store::file().unwrap()).unwrap();
    assert!(saved.contains("Stretch 5 minutes"));
}
```

Add one more test at 1280 x 800 for the wide window. Then run the desktop app and the web build
once each through the same path (step 5) and check that the data is still there after a restart
or a page reload.

## 5. Run

Desktop (the window opens with the app icon on the title bar and taskbar):

```
cargo run --release
```

The first build downloads Skia for the platform and takes a few minutes; later builds are quick.
The app lands in `target/release/` with its `assets` folder next to it.

Web (Emscripten on PATH, see step 1):

```
./web.sh                          # Windows PowerShell: .\web.ps1
python3 -m http.server 8080 -d dist
```

Open http://localhost:8080. `dist/` is the whole site; upload it to any static host.

Android (phone or emulator that `adb devices` lists):

```
./android.sh --install           # phone (arm64): builds, installs, starts; Windows PowerShell: .\android.ps1 -Install
./android.sh x86_64 --install     # emulator; Windows PowerShell: .\android.ps1 -Abi x86_64 -Install
./android.sh                      # APK only (arm64): target/android/<crate>.apk
```

`adb` comes from the SDK's `platform-tools` folder: put it on PATH. With more than one device
attached, pick one with `ANDROID_SERIAL=<serial from adb devices>` before the script.

iOS (on a Mac):

```
ios/ios.sh                        # simulator
ios/ios.sh device                 # the connected iPhone, signed with the user's Apple developer account
```

## 6. See screen without window

Agents and CI can render the screen headless (CPU, no window, no GPU) and look at the PNG. Add at
the end of `src/app.rs`:

```rust
#[cfg(test)]
mod screen_test {
    use super::*;

    #[test]
    fn first_screen_draws() {
        // Fonts as bytes or as paths (the headless host reads paths itself); mixing both in one
        // builder is fine. Fallback fonts take a path only. Background as in src/lib.rs.
        let regular = std::fs::read("assets/fonts/OpenSans-Regular.ttf").unwrap();
        let semibold = std::fs::read("assets/fonts/OpenSans-Semibold.ttf").unwrap();
        let ui = drawnui::Ui::new(App::default(), build)
            .font_bytes("FontText", &regular)
            .font_bytes("FontTextTitle", &semibold)
            .font_fallback("FontSymbols", "assets/fonts/NotoSansMathSymbols-Subset.ttf")
            .font_fallback("FontSymbols2", "assets/fonts/NotoSansSymbols2-Subset.ttf")
            .background(Color::from_rgb(11, 14, 20));
        let mut host = drawnui::testing::Headless::new(ui, 400, 300, 1.0);
        host.settle();
        host.save_png("target/first-screen.png");
    }
}
```

`cargo test --release first_screen_draws`, then open `target/first-screen.png`. The same host
hovers (`host.hover(200.0, 149.0)`), taps (`host.tap(200.0, 149.0)`, points as `f32`), types,
scrolls and reads pixels (`host.pixel(200, 149)`, integers) for real UI tests; `host.settle()` plays
animations to their end. The host gives no access to the app state: assert on what the screen shows
(pixels, `host.rect(id)`) and on the saved JSON, which tests write to `target/test-data` (step 8).

## 7. Icon

The template ships the DrawnUI icon everywhere. For the app's own icon replace, same names:

- `icon.ico`: multi-size, 16 to 256 px. Windows exe, window and taskbar; Linux window; iOS app icon.
- `web/favicon.ico`: browser tab.
- `android/res/mipmap-*/ic_launcher.png`: Android launcher, one size per folder (48, 72, 96, 144, 192 px).

## 8. Saving data

The engine keeps no storage of its own: save the app's data as JSON with serde, in a file in the
app's data folder on desktop and phones and in `localStorage` in the browser. Add to `Cargo.toml`:

```toml
serde = { version = "1", features = ["derive"] }
serde_json = "1"
```

`src/store.rs` (set `NAME` to the crate name):

```rust
//! Saved data: one JSON file in the app's data folder (desktop, Android, iOS),
//! one `localStorage` key in the browser.
use serde::{Serialize, de::DeserializeOwned};

/// Folder, file and key name.
const NAME: &str = "notes";

/// The saved value, or `T::default()` on first start or unreadable data.
pub fn load<T: DeserializeOwned + Default>() -> T {
    read().and_then(|text| serde_json::from_str(&text).ok()).unwrap_or_default()
}

pub fn save<T: Serialize>(data: &T) {
    if let Ok(text) = serde_json::to_string(data) {
        write(&text);
    }
}

/// Android: the app's internal files folder, set in `android_main`.
#[cfg(target_os = "android")]
pub static ANDROID_DIR: std::sync::OnceLock<std::path::PathBuf> = std::sync::OnceLock::new();

#[cfg(not(target_os = "emscripten"))]
pub fn file() -> Option<std::path::PathBuf> {
    #[allow(unused_imports)]
    use std::{env::var_os, path::PathBuf};
    // Tests save under target/test-data, never into the user's real data, one file per test:
    // cargo runs tests in parallel, each on a thread named after the test.
    if cfg!(test) {
        let test = std::thread::current().name().unwrap_or("main").replace("::", "-");
        return Some(PathBuf::from("target/test-data").join(format!("{NAME}-{test}.json")));
    }
    #[cfg(target_os = "android")]
    let dir = ANDROID_DIR.get().cloned();
    #[cfg(target_os = "windows")]
    let dir = var_os("APPDATA").map(|d| PathBuf::from(d).join(NAME));
    #[cfg(target_os = "macos")]
    let dir = var_os("HOME").map(|h| PathBuf::from(h).join("Library/Application Support").join(NAME));
    #[cfg(target_os = "ios")]
    let dir = var_os("HOME").map(|h| PathBuf::from(h).join("Library/Application Support"));
    #[cfg(target_os = "linux")]
    let dir = var_os("XDG_DATA_HOME")
        .map(PathBuf::from)
        .or_else(|| var_os("HOME").map(|h| PathBuf::from(h).join(".local/share")))
        .map(|d| d.join(NAME));
    dir.map(|d| d.join(format!("{NAME}.json")))
}

#[cfg(not(target_os = "emscripten"))]
fn read() -> Option<String> {
    std::fs::read_to_string(file()?).ok()
}

#[cfg(not(target_os = "emscripten"))]
fn write(text: &str) {
    let Some(path) = file() else { return };
    if let Some(dir) = path.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    // Write a temp file, then rename: a crash mid-write never leaves half a file.
    let tmp = path.with_extension("json.tmp");
    if std::fs::write(&tmp, text).is_ok() {
        let _ = std::fs::rename(&tmp, &path);
    }
}

#[cfg(target_os = "emscripten")]
fn read() -> Option<String> {
    let key = std::ffi::CString::new(NAME).ok()?;
    let mut buf = vec![0u8; 64 * 1024];
    // SAFETY: a NUL-terminated key; the call writes at most `buf.len()` bytes.
    let mut len = unsafe { crate::web::app_load(key.as_ptr(), buf.as_mut_ptr(), buf.len() as i32) }.max(0) as usize;
    if len >= buf.len() {
        // Longer than the first buffer: once more with room for all of it.
        buf = vec![0u8; len + 1];
        len = unsafe { crate::web::app_load(key.as_ptr(), buf.as_mut_ptr(), buf.len() as i32) }.max(0) as usize;
    }
    let text = String::from_utf8_lossy(&buf[..len.min(buf.len() - 1)]).into_owned();
    (!text.is_empty()).then_some(text)
}

#[cfg(target_os = "emscripten")]
fn write(text: &str) {
    if let (Ok(key), Ok(text)) = (std::ffi::CString::new(NAME), std::ffi::CString::new(text)) {
        unsafe { crate::web::app_save(key.as_ptr(), text.as_ptr()) }
    }
}
```

### Page calls in the browser

The app's own calls into the page (storage, notifications, the time zone) are EM_JS functions in a
small C file: emcc compiles them into the app's JavaScript glue, so nothing is evaluated at run
time and the app works under a strict content security policy
(`script-src 'self' 'wasm-unsafe-eval'`). Never call `emscripten_run_script*`: such a page refuses
it and the app stops. Each EM_JS function is reached through a plain C function, the one Rust calls.
Add `worker-src 'self' blob:` to the policy to keep DrawnUI's image decoding in its worker; without it the host decodes on the
page and Chromium logs the refused worker.

`src/web.c`:

```c
// The app's calls into the page (browser build). EM_JS: compiled into the glue, no eval.
#include <emscripten/em_js.h>

// Saved text of `key` into `buf` (NUL-terminated, cut at `cap`); its full length in bytes, 0 when none.
EM_JS(int, app_js_load, (const char* key, char* buf, int cap), {
  var v = "";
  try { v = localStorage.getItem(UTF8ToString(key)) || ""; } catch (e) {}
  var bytes = new TextEncoder().encode(v), n = Math.min(bytes.length, cap - 1);
  HEAPU8.set(bytes.subarray(0, n), buf);
  HEAPU8[buf + n] = 0;
  return bytes.length;
});

EM_JS(void, app_js_save, (const char* key, const char* text), {
  try { localStorage.setItem(UTF8ToString(key), UTF8ToString(text)); } catch (e) {}
});

EM_JS(void, app_js_notify, (const char* title, const char* body), {
  if (window.Notification && Notification.permission === "granted") new Notification(UTF8ToString(title), { body: UTF8ToString(body) });
});

EM_JS(void, app_js_ask_notify, (void), {
  if (window.Notification && Notification.permission === "default") Notification.requestPermission();
});

EM_JS(int, app_js_minutes_behind_utc, (void), { return new Date().getTimezoneOffset(); });

int app_load(const char* key, char* buf, int cap) { return app_js_load(key, buf, cap); }
void app_save(const char* key, const char* text) { app_js_save(key, text); }
void app_notify(const char* title, const char* body) { app_js_notify(title, body); }
void app_ask_notify(void) { app_js_ask_notify(); }
int app_minutes_behind_utc(void) { return app_js_minutes_behind_utc(); }
```

Keep only the functions the app uses. Strings go in as pointers (`UTF8ToString`); text comes back
through a buffer Rust passes (`TextEncoder` + `HEAPU8.set`). Use `""` for an empty string in the
JavaScript: clang warns on `''`.

In `src/lib.rs`:

```rust
#[cfg(target_os = "emscripten")]
mod web {
    use std::ffi::c_char;
    unsafe extern "C" {
        pub fn app_load(key: *const c_char, buf: *mut u8, cap: i32) -> i32;
        pub fn app_save(key: *const c_char, text: *const c_char);
        pub fn app_notify(title: *const c_char, body: *const c_char);
        pub fn app_ask_notify();
        pub fn app_minutes_behind_utc() -> i32;
    }
}
```

`Cargo.toml`:

```toml
[build-dependencies]
cc = "1.2"
```

`build.rs`: compile the file in the browser build, first thing in `main` (the template's
`build.rs` returns early for emscripten: put this above that return):

```rust
if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("emscripten") {
    compile_web();
    return;
}
```

```rust
/// Compiles `src/web.c` with emcc. emsdk 6 on Windows ships emcc.exe / emar.exe only (cc-rs looks
/// for .bat files there): the tool on PATH, unless the build names its own.
fn compile_web() {
    println!("cargo:rerun-if-changed=src/web.c");
    let mut build = cc::Build::new();
    let tool = |name: &str| {
        let path = std::env::var_os("PATH").unwrap_or_default();
        std::env::split_paths(&path).find_map(|dir| ["exe", "bat", ""].iter().map(|e| dir.join(name).with_extension(e)).find(|p| p.is_file()))
    };
    if std::env::var_os("CC_wasm32_unknown_emscripten").is_none() && std::env::var_os("CC").is_none() {
        if let Some(emcc) = tool("emcc") {
            build.compiler(emcc);
        }
    }
    if std::env::var_os("AR_wasm32_unknown_emscripten").is_none() && std::env::var_os("AR").is_none() {
        if let Some(emar) = tool("emar") {
            build.archiver(emar);
        }
    }
    build.file("src/web.c").compile("app_web");
}
```

In `src/lib.rs`, declare the module above `include!("app.rs")` and give Android its folder first
thing in `android_main`:

```rust
mod store;
include!("app.rs");
// ...
fn android_main(app: drawnui::AndroidApp) {
    let _ = store::ANDROID_DIR.set(app.internal_data_path().unwrap_or_default());
    drawnui::set_android_app(app);
    run();
}
```

In `src/app.rs`, load in `Default` and save after each change:

```rust
#[derive(serde::Serialize, serde::Deserialize, Default)]
struct Saved {
    notes: Vec<String>,
}

struct App {
    saved: Saved,
}

impl Default for App {
    fn default() -> Self {
        App { saved: store::load() }
    }
}

// in a handler:
SkiaButton::new("Add").on_tapped(|_me, app: &mut App, _cx| {
    app.saved.notes.push("New note".into());
    store::save(&app.saved);
})
```

Under `cfg(test)` the store reads and writes `target/test-data/<NAME>-<test name>.json`: tests
never touch the user's real data, and tests running in parallel never share a file. Delete
`store::file()` at the start of a test that needs a first start.

## 9. Sound

Every sound (effects, voices, music, sound made in code) plays through the `drawnui-audio` crate:
one code path for Windows, macOS, Linux, iOS, Android and the browser. Write no per-platform players.

```toml
drawnui-audio = "0.1"
```

```rust
use drawnui_audio::{Audio, Layout, Note, Sample};

let audio = Audio::open()?;                                 // keep it in the app state
let click = Sample::decode(include_bytes!("../assets/click.wav"))?;   // WAV, MP3, OGG, FLAC
audio.play(&click, Note::default());
let tone = Sample::from_frames(frames, Layout::Mono, 44100); // sound made in code (f32 frames)
audio.play(&tone, Note { volume: 0.8, ..Note::default() });
```

- Open `Audio` once when the app starts, before the first tap, and keep it: the browser unlocks sound
  on a tap, click or key only for an output that already exists (iOS Safari keeps an output opened
  later silent). Never open it lazily on the first sound.
- Phones: pause with the app (`on_visibility_changed` + `audio.set_paused(!visible)`).
- Linux builds need `libasound2-dev`.
- More (channels, loops, streams, generators): the `drawnui-rust` skill, "Sound".

## Next

- `drawnui-rust`: everything per platform (web stack size, Linux, Android, iOS scene lifecycle),
  lists and masonry, popups and menus, transforms, sound, screen readers, custom controls.
- `drawnui`: layouts (`SkiaLayout`, `SkiaStack`, `SkiaGrid`), caching, gestures, animations.
- `drawnui-localization-rust`: several languages and switching between them while the app runs.
- `drawnui-3d`: 3D models and scenes inside a screen.
- Coming from Slint: `drawnui-from-slint`. Porting a DrawnUI .NET app: `drawnui-port-net-to-rust`.
- API reference: https://docs.rs/drawnui
