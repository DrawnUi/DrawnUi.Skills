---
name: drawnui-xaml-to-codebehind
description: Port DrawnUI XAML UI definitions to C# code-behind. Covers platform availability checks, x:Name field declarations, XAML enum-name mapping, OnPlatform handling, and port checklist. For C# composition and fluent extension patterns, see drawnui-fluent.
version: 1.1.0
tags: [drawnui, xaml, csharp, maui]
---

# DrawnUI XAML → Code-Behind Porting Skill

Works with: DrawnUI for .NET 1.11.0.16 (.NET 11) and 1.10.9.20 (.NET 9 and 10).

## C# Code-Behind Patterns

For all C# construction and fluent extension patterns — inline children, `.Assign(out _field)`, `.OnTapped()`, `.OnTextChanged()`, `.ObserveProperty()`, `.ObserveProperties()`, `.Adapt()`, `.WhenPaint()`, gradients, colors, shadows, SkiaLottie, SkiaImageTiles, SkiaBackdrop — see the **`drawnui-fluent`** skill.

---

## Before You Start

**Always check platform availability first.** Some controls exist only in MAUI, not Blazor.

### Availability Checklist (Blazor/WASM)
- ✅ `SkiaLayout`, `SkiaShape`, `SkiaLabel`, `SkiaImage`, `SkiaLottie`, `SkiaScroll`, `SkiaImageTiles`
- ✅ `SkiaBackdrop` (if added to Shared project — verify in `Shared.projitems`)
- ✅ `SkiaGradient`, `SkiaShadow`, fluent extensions
- ❌ `SkiaMauiElement`, `SkiaEditor`, `SkiaCamera` — MAUI only

To verify a control: grep `ClassName` in `src/Shared/Shared.projitems` and check it's not excluded in the Blazor `.csproj`.

---

## Field Declarations

Every `x:Name="Foo"` in XAML → `private ControlType Foo;` field in the class.

```csharp
private SkiaLabel LabelScore;
private SkiaImage Player;
private SkiaImageTiles ParallaxLayer;
private SkiaLottie PlayerShield;
private HealthBar HealthBar;  // field and type can share name in C#
```

---

## Layout Type Mapping

| XAML | C# |
|------|----|
| `Type="Column"` | `Type = LayoutType.Column` |
| `Type="Row"` | `Type = LayoutType.Row` |
| `Type="Absolute"` (default) | `Type = LayoutType.Absolute` or omit |
| `Type="Wrap"` | `Type = LayoutType.Wrap` |

---

## Property Reference

| XAML | C# Type | Notes |
|------|---------|-------|
| `Aspect="AspectCover"` | `TransformAspect.AspectCover` | SkiaImage |
| `Aspect="AspectFitFill"` | `TransformAspect.AspectFitFill` | SkiaImage |
| `TileAspect="Cover"` | `TransformAspect.Cover` | SkiaImageTiles — **not** AspectCover |
| `UseCache="ImageDoubleBuffered"` | `SkiaCacheType.ImageDoubleBuffered` | |
| `FillBlendMode="Color"` | `SKBlendMode.Color` | requires `using SkiaSharp` |
| `HorizontalTextAlignment="Center"` | `DrawTextAlignment.Center` | SkiaLabel |
| `ClipBackgroundColor="True"` | `ClipBackgroundColor = true` | SkiaShape |
| `LockRatio="1"` | `LockRatio = 1` | keeps aspect ratio |
| `VerticalOffset="26"` | `VerticalOffset = 26` | SkiaImage |
| `HeightRequest="-1"` | `HeightRequest = -1` | auto size |
| `MinimumWidthRequest="300"` | `MinimumWidthRequest = 300` | |

---

## OnPlatform → Ignore in Blazor

```xml
<draw:SkiaControl.UseCache>
    <OnPlatform x:TypeArguments="draw:SkiaCacheType">
        <On Platform="WinUI">Operations</On>
    </OnPlatform>
</draw:SkiaControl.UseCache>
```
Blazor is WASM only → drop the override, use the default value (`Image`, `ImageDoubleBuffered`, etc.).

---

## Caching Rules (summary)

- `Operations` — shapes, SVG, text; never for GPU shaders
- `Image` — static bitmaps
- `ImageDoubleBuffered` — animations (double memory cost)
- `GPU` — hardware accelerated; never nest GPU cache inside `Operations`
- Never cache: `SkiaScroll`, `SkiaDrawer`, `SkiaCarousel`, `SkiaMauiElement`

---

## Complete Port Checklist

1. ☐ Identify all `x:Name` → declare private fields
2. ☐ Check every control type exists on target platform
3. ☐ Replace all `{Binding}` with `.ObserveProperty()` / `.ObserveProperties()` (see `drawnui-fluent`)
4. ☐ Replace all `AddGestures.CommandTapped` with `.OnTapped()` (see `drawnui-fluent`)
5. ☐ Convert FillGradient/StrokeGradient inline (see `drawnui-fluent`)
6. ☐ Convert dynamic ColorPositions bindings to PropertyChanged wiring (see `drawnui-fluent`)
7. ☐ Drop `OnPlatform` overrides for Blazor target
8. ☐ Verify `Color.FromHex` format (#aarrggbb for 8-digit) (see `drawnui-fluent`)
9. ☐ `SkiaBackdrop` — verify available, place inside SkiaShape for corner clipping (see `drawnui-fluent`)
10. ☐ `SkiaImageTiles.TileAspect` uses `TransformAspect.Cover` not `AspectCover`
