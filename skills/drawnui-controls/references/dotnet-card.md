# Drawn card in C# (MAUI, WPF, Blazor)

One C# file, the same in every .NET host. Add it to the project as `DrawnCard.cs` and set the
namespace to the app's own. The host part (MAUI, WPF, Blazor) shows where the canvas goes.

```csharp
using DrawnUi;
using DrawnUi.Draw;
using DrawnUi.Models;
using DrawnUi.Views;
using SkiaSharp;

namespace MyApp;

/// <summary>
/// A ring that fills with Value (0 to 1), painted with Skia.
/// </summary>
public class RingGauge : SkiaControl
{
    private readonly SKPaint _paint = new() { IsAntialias = true, Style = SKPaintStyle.Stroke, StrokeCap = SKStrokeCap.Round };
    private double _value;

    public double Value
    {
        get => _value;
        set
        {
            _value = Math.Clamp(value, 0, 1);
            Update(); // draw again
        }
    }

    public SKColor RingColor { get; set; } = SKColor.Parse("#4C8DFF");

    protected override void Paint(DrawingContext ctx)
    {
        base.Paint(ctx);

        var stroke = 10 * ctx.Scale; // points to pixels
        var rect = ctx.Destination;
        rect.Inflate(-stroke, -stroke);
        _paint.StrokeWidth = stroke;

        _paint.Color = SKColors.White.WithAlpha(40);
        ctx.Context.Canvas.DrawOval(rect, _paint);
        _paint.Color = RingColor;
        ctx.Context.Canvas.DrawArc(rect, -90, (float)(360 * _value), false, _paint);
    }

    public override void OnDisposing()
    {
        _paint.Dispose();
        base.OnDisposing();
    }
}

/// <summary>
/// The card the canvas shows: a painted ring, its percentage, a title and a button.
/// </summary>
public static class DrawnCard
{
    public static SkiaControl Create()
    {
        var steps = 0;
        RingGauge ring = null!;
        SkiaLabel percent = null!;
        var accent = Color.Parse("#4C8DFF");
        var accentHover = Color.Parse("#6FA3FF");

        return new SkiaShape()
        {
            UseCache = SkiaCacheType.Image,
            CornerRadius = 16,
            BackgroundColor = Color.Parse("#161B26"),
            Padding = new Thickness(20),
            HorizontalOptions = LayoutOptions.Center,
            VerticalOptions = LayoutOptions.Center,
            Children =
            {
                new SkiaRow()
                {
                    Spacing = 20,
                    Children =
                    {
                        new SkiaLayer()
                        {
                            WidthRequest = 96,
                            HeightRequest = 96,
                            VerticalOptions = LayoutOptions.Center,
                            Children =
                            {
                                // Decorative: the percentage next to it says the same to a screen reader.
                                new RingGauge()
                                    {
                                        HorizontalOptions = LayoutOptions.Fill,
                                        VerticalOptions = LayoutOptions.Fill,
                                        AccessibilityRole = Aria.RolePresentation,
                                    }
                                    .Assign(out ring),

                                new SkiaLabel("0%")
                                    {
                                        FontSize = 20,
                                        TextColor = Colors.White,
                                        HorizontalOptions = LayoutOptions.Center,
                                        VerticalOptions = LayoutOptions.Center,
                                        AccessibilityRole = Aria.RoleText,
                                    }
                                    .WithAccessibilityLive()
                                    .Assign(out percent),
                            }
                        },

                        new SkiaStack()
                        {
                            Spacing = 10,
                            VerticalOptions = LayoutOptions.Center,
                            Children =
                            {
                                new SkiaLabel("Weekly goal")
                                {
                                    FontSize = 18,
                                    TextColor = Colors.White,
                                    AccessibilityRole = Aria.RoleHeading,
                                },

                                new SkiaButton("Add 10%")
                                    {
                                        BackgroundColor = accent,
                                        TextColor = Colors.White,
                                        FontSize = 15,
                                        CornerRadius = 8,
                                        WidthRequest = 120,
                                        HeightRequest = 36,
                                        AccessibilityRole = Aria.RoleButton,
                                        AccessibilityHint = "Adds ten percent to the weekly goal",
                                    }
                                    .OnHovered((me, on) => me.BackgroundColor = on ? accentHover : accent)
                                    .OnTapped(me =>
                                    {
                                        steps = (steps + 1) % 11;
                                        ring.Value = steps / 10.0;
                                        percent.Text = $"{steps * 10}%";
                                    }),
                            }
                        },
                    }
                },
            }
        };
    }
}
```

- `Paint` draws in pixels: `ctx.Destination` is the control's rect, `ctx.Scale` converts points.
  Draw only there; animate with DrawnUI animators or by changing a property, never by looping in `Paint`.
- A property that changes the drawing calls `Update()`.
- Controls are built inline in `Children`; `.Assign(out field)` keeps a reference, `.OnTapped`,
  `.OnHovered` wire events (load `drawnui-fluent` for more).
