# Drawn controls in .NET MAUI app

## Prerequisites

- `Microsoft.Maui.Controls` 10.0.110 or newer on .NET 10, 11.0.10 or newer on .NET 11. Projects made
  with `dotnet new maui` reference it as `Version="$(MauiVersion)"`, which is the SDK's own MAUI
  version (11.0.0 on SDK 11.0.100) and fails restore with NU1605 "package downgrade". Pin it:
  `dotnet add package Microsoft.Maui.Controls --version 11.0.10` (on .NET 10: `--version 10.0.110`).

## 1. Package and startup

```
dotnet add package DrawnUi.Maui
```

In `MauiProgram.cs`, after `.UseMauiApp<App>()`:

```csharp
builder
    .UseMauiApp<App>()
    .UseDrawnUi();

// Screen readers: every drawn label is read as text, every drawn button as a button.
SkiaLabel.DefaultAccessibilityRole = DrawnUi.Models.Aria.RoleText;
SkiaButton.DefaultAccessibilityRole = DrawnUi.Models.Aria.RoleButton;
```

with `using DrawnUi.Draw;` at the top of the file.

## 2. Card

Add `DrawnCard.cs` from [dotnet-card.md](dotnet-card.md), namespace set to the app's.

## 3. Canvas in page

XAML page: declare the namespace on the root element and put a canvas where the card goes, in
the page's existing layout:

```xml
<ContentPage ...
             xmlns:draw="http://schemas.appomobi.com/drawnUi/2023/draw">
    <VerticalStackLayout>
        <!-- the page's own controls stay as they are -->
        <draw:Canvas x:Name="DrawnHost"
                     Gestures="Enabled"
                     RenderingMode="Accelerated"
                     HorizontalOptions="Fill" />
    </VerticalStackLayout>
</ContentPage>
```

In the page's code-behind, after `InitializeComponent()`:

```csharp
DrawnHost.Content = DrawnCard.Create();
```

A page built in C# adds `new DrawnUi.Views.Canvas { Gestures = GesturesMode.Enabled, RenderingMode = RenderingModeType.Accelerated, Content = DrawnCard.Create() }`
to its layout instead.

Size: in a `VerticalStackLayout` the canvas is as tall as its content. In a `Grid` row with `*`
it fills the row; in an `Auto` row or a `ScrollView`, give it a `HeightRequest`.

## 4. Build

```
dotnet build -f net11.0-windows10.0.19041.0     # or net11.0-android, net11.0-ios, net11.0-maccatalyst
```

Use the target frameworks the app's `.csproj` lists (`net10.0-...` on .NET 10). `dotnet build -t:Run -f <framework>`
starts it.
