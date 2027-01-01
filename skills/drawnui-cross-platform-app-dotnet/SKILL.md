---
name: drawnui-cross-platform-app-dotnet
description: Create a new cross-platform app in C# / .NET with DrawnUI for .NET (Skia-drawn controls on SkiaSharp) - .NET MAUI for Android, iOS, macOS and Windows, plus WPF and OpenTK desktop heads (OpenTK adds Linux) and Blazor or pure WebAssembly web heads, all sharing one UI code. Checks the SDK and workloads, starts from the official templates, builds the complete app the user named (every screen of a real app of that kind, navigation, deliberate design, hover and accessibility), builds and runs it per platform. Use when someone wants a .NET MAUI app with a custom or animated UI, a C# cross-platform app, one C# codebase for mobile, desktop and web, a C# app on Linux, or a drawn UI in WPF or Blazor.
license: MIT
---

# Cross-platform app in C# / .NET

Works with: DrawnUI for .NET 1.11.0.16 (.NET 11) and 1.10.9.20 (.NET 9 and 10).

DrawnUI for .NET draws the UI with SkiaSharp inside one `Canvas`. The same C# control tree runs in
every head: .NET MAUI, WPF, OpenTK, Blazor WebAssembly and pure WebAssembly. Each official template
puts the UI in one method, `CreateMainContent()`, written the same way in every head.

Load `drawnui-fluent` before writing C# UI code (inline construction, `.Assign`, `.OnTapped`,
`.ObserveProperty`) and `drawnui` for engine rules (layouts, caching, gestures, accessibility).

## 1. Pick head

Take the head that matches what the user asked for; for "phones and desktop" take MAUI. Ordered by
reach:

| Head | Platforms | NuGet | Template folder |
|---|---|---|---|
| .NET MAUI | Android, iOS, macOS (Mac Catalyst), Windows | `DrawnUi.Maui` | `tpls/MAUI/EmptyCode` |
| OpenTK | Windows, Linux (one self-contained executable) | `DrawnUi.OpenTk` | `tpls/OpenTK/EmptyCode` |
| WPF | Windows, mixes with WPF XAML and bindings | `DrawnUi.Wpf` | `tpls/WPF/EmptyCode` |
| Blazor WebAssembly | web, Razor pages around the canvas | `DrawnUi.Blazor.Wasm` | `tpls/Blazor/EmptyCode` |
| Pure WebAssembly | web, .NET without Blazor | `DrawnUi.Web` | `tpls/Wasm/EmptyCode` |

Several heads can share one UI: keep `CreateMainContent()` and the screens it builds in a shared
folder or project that every head compiles.

## 2. Prerequisites (check before first build)

- **.NET SDK**: `dotnet --list-sdks`. The templates target .NET 11 (SDK 11.0.100 or newer,
  https://dotnet.microsoft.com/download). DrawnUI also supports .NET 10: on a machine with SDK 10
  only, change every `net11.0` in the `.csproj` to `net10.0`, and for MAUI take
  `Microsoft.Maui.Controls` 10.0.110 or newer; for Blazor / WebAssembly the `Microsoft.AspNetCore.*`
  packages 10.0.x.
- **Workloads**: `dotnet workload list`.
  - MAUI needs `maui` (or the per-platform `maui-android`, `maui-ios`, `maui-maccatalyst`,
    `maui-windows`).
  - Blazor and pure WebAssembly need `wasm-tools` (the templates link Skia into the app's wasm).
  - Missing ones: `dotnet workload install maui` / `dotnet workload install wasm-tools`. This changes
    the machine's .NET setup: ask the user before running it.
- **Android** (MAUI): Android SDK and a JDK. After creating the app (step 3),
  `dotnet build -t:InstallAndroidDependencies -f net11.0-android "-p:AcceptAndroidSDKLicenses=True"`
  installs them; an emulator or a phone with USB debugging to run on (`adb devices`).
- **iOS and macOS** (MAUI): a Mac with the Xcode version the workload asks for.
- **Windows** (MAUI): Windows 10 version 2004 (build 19041) or newer.
- **Linux** (OpenTK): `sudo apt install libglfw3 libopenal1 libgl1`.
- git: `git --version` (the template comes from GitHub).

Tell the user what is missing and the command that installs it before going on.

## 3. Create app from template

Fetch only the head's template folder from the DrawnUI repository, copy it, remove the download.
Here MAUI into `Notes`; for another head put its folder from the table in both places:

```
git clone --depth 1 --filter=blob:none --sparse https://github.com/DrawnUi/DrawnUi.Net drawnui-template
git -C drawnui-template sparse-checkout set tpls/MAUI/EmptyCode
cp -R drawnui-template/tpls/MAUI/EmptyCode Notes     # PowerShell: Copy-Item -Recurse drawnui-template/tpls/MAUI/EmptyCode Notes
rm -rf drawnui-template                              # PowerShell: Remove-Item -Recurse -Force drawnui-template
cd Notes
```

Rename the template: `EmptyCode` = project and namespace, `emptycode` = the lowercase app id,
`DrawnApp` = the name people see. With project `Notes` and name `Notes`:

```bash
grep -rlI -e EmptyCode -e emptycode -e DrawnApp . | while read -r f; do
  sed -i.bak -e 's/EmptyCode/Notes/g' -e 's/emptycode/notes/g' -e 's/DrawnApp/Notes/g' "$f" && rm "$f.bak"
done
mv EmptyCode.csproj Notes.csproj
```

```powershell
Get-ChildItem -Recurse -File -Include *.cs,*.csproj,*.xaml,*.razor,*.html,*.json,*.md,*.plist,*.xml,*.appxmanifest | ForEach-Object {
  $t = [IO.File]::ReadAllText($_.FullName)
  $n = $t.Replace('EmptyCode','Notes').Replace('emptycode','notes').Replace('DrawnApp','Notes')
  if ($n -ne $t) { [IO.File]::WriteAllText($_.FullName, $n) }
}
Rename-Item EmptyCode.csproj Notes.csproj
```

MAUI: the app id is now `com.drawnui.notes` (`ApplicationId` in the `.csproj`); change
`com.drawnui` to the user's own reverse domain before anything is published.

What is where:

| File | Holds |
|---|---|
| `MainPage.cs` (MAUI), `MainWindow.cs` (WPF, OpenTK), `MainPage.razor.cs` (Blazor), `MainPage.cs` (WebAssembly) | the UI: `CreateMainContent()` between the `<fiddle:content>` markers |
| `MauiProgram.cs` (MAUI), `App.xaml.cs` (WPF), `Program.cs` (others) | startup: `UseDrawnUi`, fonts `FontText` and `FontTextTitle` |
| `GlobalUsings.cs` | the DrawnUI namespaces, so UI code needs no `using` |
| `Resources/` (MAUI, WPF, OpenTK), `wwwroot/` (web) | fonts, images (`drawnui.svg`), app icon |

MAUI pages derive from `BasePageReloadable`: C# Hot Reload rebuilds the screen on save.

## 4. First screen

This step shows the pattern every screen follows (state, builder, hover, role). It is not the
result: the deliverable is the complete app the user named, built in the next step.

At startup, next to `UseDrawnUi`, make every label readable and every button a button for screen
readers (in `MauiProgram.CreateMauiApp`, `App.OnStartup` for WPF, `Program.cs` for the others):

```csharp
SkiaLabel.DefaultAccessibilityRole = DrawnUi.Models.Aria.RoleText;
SkiaButton.DefaultAccessibilityRole = DrawnUi.Models.Aria.RoleButton;
```

In the pure WebAssembly `Program.cs`, `Main` is one expression (`static Task Main(...) => ...`):
turn it into a block first, the two lines, then `return` the same expression.

Then replace the body of `CreateMainContent()`:

```csharp
var taps = 0;
SkiaLabel counter = null!;
var accent = Color.Parse("#4C8DFF");
var accentHover = Color.Parse("#6FA3FF");

return new SkiaStack()
{
    UseCache = SkiaCacheType.Image,
    Spacing = 16,
    Padding = new Thickness(24),
    HorizontalOptions = LayoutOptions.Center,
    VerticalOptions = LayoutOptions.Center,
    Children =
    {
        new SkiaLabel("Notes")
        {
            FontFamily = "FontTextTitle",
            FontSize = 28,
            TextColor = Colors.White,
            HorizontalOptions = LayoutOptions.Center,
            AccessibilityRole = DrawnUi.Models.Aria.RoleHeading,
        },

        new SkiaLabel("Nothing tapped yet")
            {
                FontSize = 14,
                TextColor = accent,
                HorizontalOptions = LayoutOptions.Center,
            }
            .WithAccessibilityLive()
            .Assign(out counter),

        new SkiaButton("Tap me")
            {
                UseCache = SkiaCacheType.Image,
                BackgroundColor = accent,
                TextColor = Colors.White,
                FontFamily = "FontText",
                FontSize = 16,
                CornerRadius = 10,
                WidthRequest = 200,
                HeightRequest = 44,
                HorizontalOptions = LayoutOptions.Center,
                AccessibilityHint = "Adds one to the count",
            }
            .OnHovered((me, on) => me.BackgroundColor = on ? accentHover : accent)
            .OnTapped(async me =>
            {
                taps++;
                counter.Text = taps == 1 ? "Tapped once" : $"Tapped {taps} times";
                await me.ScaleToAsync(0.96, 0.96, 60);
                await me.ScaleToAsync(1, 1, 60);
            }),
    }
};
```

Rules from `drawnui-fluent`: build controls inline in `Children`, keep references with
`.Assign(out field)`, wire events with `.OnTapped`, `.OnHovered`, `.OnTextChanged`. A control that
shows no text of its own (a switch, a slider, an icon button) gets `AccessibilityLabel` saying what
it controls, never its role.

Text fields (`SkiaEditor`) come with a light gray field fill. On a dark design set
`BackgroundColor` to the field color or `Colors.Transparent`.

## 5. Build the whole app (the deliverable)

Now build the complete app the user asked for, in the scope of a real product of that kind
(`drawnui-cross-platform-app` step 3: scope, design, motion, done check, habit tracker example). The
.NET side of it (load `drawnui` and `drawnui-fluent` first):

- **Navigation**: `SkiaShell` for routes and Back (`GoToAsync("edit?id=3")`, `PopAsync()`),
  modals, popups and toasts (`ShowToast`); tabs with `SkiaViewSwitcher` (`SelectedIndex`,
  `AnimateTabs`), each tab its own page. Add / edit screens open full-screen over the tab bar with
  `PushModalAsync` and carry their own header with Back. See `drawnui` § SkiaShell for hosting per head.
- **Icons**: `SkiaSvg` with the SVG as a string and a tint color per use; never emoji or symbol
  glyphs as icons.
- **Tap answer**: first line of every tap handler,
  `_ = me.ScaleToAsync(0.96, 0.96, 70, Easing.CubicOut).ContinueWith(_ => me.ScaleToAsync(1, 1, 180, Easing.CubicOut));`
- **State on screen**: values that change in place through `ObserveProperty` / `ObserveProperties`
  on the view model; lists from an `ObservableCollection` as `ItemsSource` with an `ItemTemplate`.
- **Wide windows**: page content `WidthRequest = 640, HorizontalOptions = Center`.
- **Test every screen**: the headless harness (`drawnui-net-harness`) renders, taps and saves a
  PNG per step; look at every capture, both themes, one wide window, then run each head once
  through the same path and restart it to see the data kept.

## 6. Build and run

First `dotnet build` per head (restores the packages). Then:

| Head | Run |
|---|---|
| MAUI on Windows | `dotnet build -t:Run -f net11.0-windows10.0.19041.0` |
| MAUI on Android | `dotnet build -t:Run -f net11.0-android` (emulator or phone in `adb devices`) |
| MAUI on Mac | `dotnet build -t:Run -f net11.0-maccatalyst` |
| MAUI on iOS | `dotnet build -t:Run -f net11.0-ios` (simulator; a device needs signing) |
| WPF, OpenTK | `dotnet run` |
| Blazor, pure WebAssembly | `dotnet run`, open the URL it prints |

Publish: OpenTK `dotnet publish -c Release -r win-x64` (or `linux-x64`, `linux-arm64`) gives one
executable; web heads `dotnet publish -c Release`, upload `bin/Release/net11.0/publish/wwwroot`.

On a desktop the MAUI template opens a phone-sized window (`DesktopWindow` in `MauiProgram.cs`);
remove it for a normal resizable window.

## 7. Icon

The templates ship the DrawnUI icon on every head. For the app's own icon, replace the file and
keep its name:

- MAUI: `Resources/AppIcon/appicon.png` (square, 1024 px); or the svg pair the `.csproj` comment shows.
- WPF, OpenTK: `icon.ico`, multi-size 16 to 256 px (exe, window title bar, taskbar).
- Blazor, pure WebAssembly: `wwwroot/favicon.ico`.

## 8. Saving data

Small settings (a theme, the last tab): MAUI `Preferences.Default.Set("theme", "dark")` and
`Preferences.Default.Get("theme", "dark")`.

The app's data: one JSON file in the app's data folder, with source-generated JSON so trimmed
Release builds (iOS, Android) keep working. `Store.cs`:

```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

public class Saved
{
    public List<string> Notes { get; set; } = new();
}

// Source-generated JSON: works in trimmed Release builds (iOS, Android) too.
[JsonSerializable(typeof(Saved))]
partial class StoreJson : JsonSerializerContext { }

public static class Store
{
    // MAUI: FileSystem.AppDataDirectory.
    // OpenTK, WPF: Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Notes").
    static readonly string Folder = FileSystem.AppDataDirectory;
    static string FilePath => Path.Combine(Folder, "notes.json");

    public static Saved Load()
    {
        try { return JsonSerializer.Deserialize(File.ReadAllText(FilePath), StoreJson.Default.Saved) ?? new(); }
        catch (Exception e) when (e is IOException or JsonException or UnauthorizedAccessException) { return new(); }
    }

    public static void Save(Saved data)
    {
        Directory.CreateDirectory(Folder);
        // Write a temp file, then replace: a crash mid-write never leaves half a file.
        var tmp = FilePath + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(data, StoreJson.Default.Saved));
        File.Move(tmp, FilePath, overwrite: true);
    }
}
```

Load once when the screen is built (`_saved = Store.Load();`) and call `Store.Save(_saved)` after
each change. Add each type you save to the `[JsonSerializable]` list.

Blazor WebAssembly and pure WebAssembly: files in the browser live in memory and are gone on
reload. Keep the same `Saved` and `StoreJson`, and let `Store` use the page's `localStorage` (per
site, about 5 MB); both web templates already set `AllowUnsafeBlocks`, which `[JSImport]` needs:

```csharp
using System.Runtime.InteropServices.JavaScript;

public static partial class Store
{
    const string Key = "notes";

    public static Saved Load()
    {
        try { return JsonSerializer.Deserialize(GetItem(Key) ?? "{}", StoreJson.Default.Saved) ?? new(); }
        catch (Exception e) when (e is JsonException or JSException) { return new(); }
    }

    public static void Save(Saved data) => SetItem(Key, JsonSerializer.Serialize(data, StoreJson.Default.Saved));

    [JSImport("globalThis.localStorage.getItem")]
    private static partial string GetItem(string key);

    [JSImport("globalThis.localStorage.setItem")]
    private static partial void SetItem(string key, string value);
}
```

## Next

- `drawnui-fluent`: C# composition, bindings (`ObserveProperty`), animations, gradients, shadows.
- `drawnui`: layouts (`SkiaStack`, `SkiaLayout`, `SkiaGrid`), caching, gestures, lists, accessibility.
- `drawnui-blazor`, `drawnui-web-app`, `drawnui-opentk`: details of those heads.
- `drawnui-game`: games with `DrawnGame`. `drawnui-3d`: 3D models inside a screen.
- Docs: https://drawnui.net. Live editor: https://drawfiddle.com (its export writes the same
  `CreateMainContent()`).
