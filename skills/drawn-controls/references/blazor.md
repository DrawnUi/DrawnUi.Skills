# Drawn controls in Blazor WebAssembly app

DrawnUI's `Canvas` is a Razor component: it sits in any page and draws on WebGL. A screen-reader
overlay mirrors the drawn controls into the page's accessibility tree.

## Prerequisites

- The `wasm-tools` workload (`dotnet workload list`): DrawnUI links Skia into the app's wasm. When
  missing, `dotnet workload install wasm-tools` changes the machine's .NET setup: ask the user first.
- The app targets `net10.0` or `net11.0`.

## 1. Package, project, startup

```
dotnet add package DrawnUi.Blazor.Wasm
```

In the `.csproj`, inside the first `<PropertyGroup>`:

```xml
<WasmBuildNative>true</WasmBuildNative>
<AllowUnsafeBlocks>true</AllowUnsafeBlocks>
```

A browser has no system fonts for a canvas: give the app one. Copy a `.ttf` into `wwwroot`, for
example OpenSans from the DrawnUI template:

```
git clone --depth 1 --filter=blob:none --sparse https://github.com/DrawnUi/DrawnUi.Net drawnui-template
git -C drawnui-template sparse-checkout set tpls/Blazor/EmptyCode/wwwroot
cp drawnui-template/tpls/Blazor/EmptyCode/wwwroot/OpenSans-*.ttf wwwroot/    # PowerShell: Copy-Item drawnui-template/tpls/Blazor/EmptyCode/wwwroot/OpenSans-*.ttf wwwroot/
rm -rf drawnui-template                                                       # PowerShell: Remove-Item -Recurse -Force drawnui-template
```

In `Program.cs`, add at the top:

```csharp
using DrawnUi.Draw;
using DrawnUi.Models;
```

and replace the last line `await builder.Build().RunAsync();` with:

```csharp
// Screen readers: every drawn label is read as text, every drawn button as a button.
SkiaLabel.DefaultAccessibilityRole = Aria.RoleText;
SkiaButton.DefaultAccessibilityRole = Aria.RoleButton;

await Super.UseDrawnUi(builder)
    .WithBaseUrl(builder.HostEnvironment.BaseAddress)
    .WithOptions(o => o.UseDesktopKeyboard = true)
    // Drawn labels and button captions without a FontFamily draw in FontText.
    .ConfigureStyles(styles =>
    {
        styles.AddStyle(new Style
        {
            ApplyToDerivedTypes = true,
            TargetType = typeof(SkiaLabel),
            Setters = { new Setter { Property = SkiaLabel.FontFamilyProperty, Value = "FontText" } },
        });
        styles.AddStyle(new Style
        {
            ApplyToDerivedTypes = true,
            TargetType = typeof(SkiaButton),
            Setters = { new Setter { Property = SkiaButton.FontFamilyProperty, Value = "FontText" } },
        });
    })
    .ConfigureFonts(fonts =>
    {
        // Symbol and emoji subsets shipped with DrawnUI, then the app's font.
        fonts.AddEmojis();
        fonts.AddSymbols();
        fonts.AddFont("OpenSans-Regular.ttf", "FontText");
    })
    .BuildAndRunAsync();
```

In `_Imports.razor` add:

```razor
@using DrawnUi.Draw
@using DrawnUi.Views
```

## 2. Card

Add `DrawnCard.cs` from [dotnet-card.md](dotnet-card.md), namespace set to the app's.

## 3. Canvas in page

In any page, a box with a height and the canvas inside it:

```razor
<div class="drawn-host">
    <Canvas Content="_card"
            RenderingMode="RenderingModeType.Accelerated"
            Gestures="GesturesMode.Enabled"
            HorizontalOptions="LayoutOptions.Fill"
            VerticalOptions="LayoutOptions.Fill" />
</div>

@code {
    // Built once: the canvas keeps drawing this tree.
    private readonly SkiaControl _card = DrawnCard.Create();
}
```

In `wwwroot/css/app.css` (the app's global stylesheet), the box gives the canvas its size:

```css
.drawn-host { height: 180px; display: flex; flex-direction: column; }
.drawn-host > * { flex: 1 1 auto; min-height: 0; }
```

## 4. Build and run

```
dotnet build
dotnet run
```

Open the URL it prints, then read the browser console: no errors, and the card's button is in
the page's accessibility tree as a button.
