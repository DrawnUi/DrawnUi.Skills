# Drawn controls in WPF app

`DrawnUiElement` is an ordinary WPF `FrameworkElement`: it sits in any WPF layout, takes part in
XAML, bindings and styles, and draws its content with Skia on the GPU.

## Prerequisites

- The app targets `net10.0-windows` or `net11.0-windows` (`TargetFramework` in the `.csproj`).

## 1. Package and startup

```
dotnet add package DrawnUi.Wpf
```

In `App.xaml.cs`, start DrawnUI once before the first window shows:

```csharp
protected override void OnStartup(StartupEventArgs e)
{
    base.OnStartup(e);
    DrawnUi.Draw.Super.UseDrawnUi().Build();

    // Screen readers: every drawn label is read as text, every drawn button as a button.
    DrawnUi.Draw.SkiaLabel.DefaultAccessibilityRole = DrawnUi.Models.Aria.RoleText;
    DrawnUi.Draw.SkiaButton.DefaultAccessibilityRole = DrawnUi.Models.Aria.RoleButton;
}
```

Fonts of your own: put the `.ttf` in the project as content copied to the output
(`<Content Include="Fonts\**" CopyToOutputDirectory="PreserveNewest" />`) and register it in the
same chain: `.ConfigureFonts(fonts => fonts.AddFont("Fonts/OpenSans-Regular.ttf", "FontText"))`
before `.Build()`.

## 2. Card

Add `DrawnCard.cs` from [dotnet-card.md](dotnet-card.md), namespace set to the app's.

## 3. Canvas in window

```xml
<Window ...
        xmlns:draw="http://schemas.appomobi.com/drawnUi/2023/draw">
    <StackPanel>
        <!-- the window's own controls stay as they are -->
        <draw:DrawnUiElement x:Name="DrawnHost" Height="180" RenderingMode="Accelerated" Gestures="Enabled" />
    </StackPanel>
</Window>
```

In the window's code-behind, after `InitializeComponent()`:

```csharp
DrawnHost.Content = DrawnCard.Create();
```

Size: the element takes the size WPF gives it; in a `StackPanel` give it a `Height`, in a `Grid`
cell it fills the cell. With `Gestures="Enabled"` a wheel the card does not use scrolls the
`ScrollViewer` around it. Tab reaches the drawn button, Narrator reads it through UI Automation.

## 4. Build

```
dotnet build
dotnet run
```
