# Drawn controls in React web app

`drawnui-react` adds a `<Canvas>` component: it sits in any React layout, and everything inside it
is drawn with Skia (CanvasKit WebAssembly). Drawn controls are React tags with props and hooks.

## Prerequisites

- A bundler that understands `?url` imports of `.wasm` files: Vite works as is.
- Node.js 20.19 or newer.

## 1. Package, fonts, startup

```
npm install drawnui-react
```

A browser has no system fonts for a canvas: give the app one, plus DrawnUI's symbol and emoji
subsets. Copy them from the DrawnUI template into `public/fonts`:

```
git clone --depth 1 --filter=blob:none --sparse https://github.com/DrawnUi/DrawnUi.Net drawnui-template
git -C drawnui-template sparse-checkout set tpls/React/EmptyCode/public/fonts
cp -R drawnui-template/tpls/React/EmptyCode/public/fonts public/     # PowerShell: Copy-Item -Recurse drawnui-template/tpls/React/EmptyCode/public/fonts public/
rm -rf drawnui-template                                              # PowerShell: Remove-Item -Recurse -Force drawnui-template
```

Start the engine once before the first render. In the entry file (`src/main.tsx` in Vite apps),
wrap the existing `createRoot(...).render(...)` call:

```tsx
import { Aria, Super } from "drawnui-react";
import { SkiaButton, SkiaLabel } from "drawnui-react/core";

Super.UseDrawnUi()
  .ConfigureFonts((fonts) => fonts
    .AddFont("fonts/OpenSans-Regular.ttf", "FontText")
    .AddFont("fonts/OpenSans-Semibold.ttf", "FontTextTitle")
    .AddSymbols()
    .AddEmojis())
  // Labels and button captions without a FontFamily draw in FontText.
  .ConfigureStyles((styles) => styles
    .AddStyle({ TargetType: SkiaLabel, ApplyToDerivedTypes: true, Setters: { FontFamily: "FontText" } })
    .AddStyle({ TargetType: SkiaButton, ApplyToDerivedTypes: true, Setters: { FontFamily: "FontText" } })
    .AddStyle({ TargetType: SkiaEditor, ApplyToDerivedTypes: true, Setters: { FontFamily: "FontText" } }))
  .BuildAsync()
  .then(() => {
    // Screen readers: every drawn label is read as text, every drawn button as a button.
    SkiaLabel.DefaultAccessibilityRole = Aria.RoleText;
    SkiaButton.DefaultAccessibilityRole = Aria.RoleButton;

    createRoot(document.getElementById("root")!).render(/* the app's existing tree, unchanged */);
  });
```

## 2. Painted control

`src/RingGauge.ts`: a class that paints with CanvasKit, registered as a JSX tag:

```ts
import type { FC } from "react";
import { Registry, type DrawnProps } from "drawnui-react";
import { SkiaControl, Super, type DrawingContext } from "drawnui-react/core";

/** A ring that fills with Value (0 to 1), painted with Skia. */
export class RingGauge extends SkiaControl {
  RingColor = "#4C8DFF";
  private _value = 0;

  get Value(): number { return this._value; }
  set Value(v: number) {
    this._value = Math.min(1, Math.max(0, v));
    this.Update(); // draw again
  }

  protected override Paint(ctx: DrawingContext): void {
    super.Paint(ctx);
    const CK = Super.CK;
    const d = ctx.Destination;
    const stroke = 10 * ctx.Scale; // points to pixels
    const rect = CK.LTRBRect(d.Left + stroke, d.Top + stroke, d.Right - stroke, d.Bottom - stroke);
    const paint = new CK.Paint();
    paint.setAntiAlias(true);
    paint.setStyle(CK.PaintStyle.Stroke);
    paint.setStrokeCap(CK.StrokeCap.Round);
    paint.setStrokeWidth(stroke);
    paint.setColor(CK.Color(255, 255, 255, 0.16));
    ctx.Context.Canvas.drawOval(rect, paint);
    paint.setColor(CK.parseColorString(this.RingColor));
    ctx.Context.Canvas.drawArc(rect, -90, 360 * this._value, false, paint);
    paint.delete();
  }
}

Registry.RingGauge = RingGauge as never;
export const RingGaugeTag = "RingGauge" as unknown as FC<DrawnProps<RingGauge>>;
```

## 3. Card

`src/DrawnCard.tsx`: the canvas and the card, placed anywhere in the app like any component:

```tsx
import { useState } from "react";
import { Aria, Canvas, SkiaButton, SkiaLabel, SkiaLayer, SkiaRow, SkiaShape, SkiaStack, Thickness } from "drawnui-react";
import { RingGaugeTag } from "./RingGauge";

// Object props are created once: a new Thickness on every render would remeasure the card.
const PADDING = new Thickness(20);
const ACCENT = "#4C8DFF";
const ACCENT_HOVER = "#6FA3FF";

export default function DrawnCard() {
  const [steps, setSteps] = useState(0);
  const [hover, setHover] = useState(false);

  return (
    <Canvas Gestures="Enabled" RenderingMode="Accelerated" style={{ height: 180 }}>
      <SkiaShape UseCache="Image" CornerRadius={16} BackgroundColor="#161B26" Padding={PADDING}
        HorizontalOptions="Center" VerticalOptions="Center">
        <SkiaRow Spacing={20}>
          <SkiaLayer WidthRequest={96} HeightRequest={96} VerticalOptions="Center">
            {/* Decorative: the percentage says the same to a screen reader. */}
            <RingGaugeTag Value={steps / 10} HorizontalOptions="Fill" VerticalOptions="Fill"
              AccessibilityRole={Aria.RolePresentation} />
            <SkiaLabel Text={`${steps * 10}%`} FontSize={20} TextColor="#FFFFFF"
              HorizontalOptions="Center" VerticalOptions="Center" AccessibilityLive="polite" />
          </SkiaLayer>
          <SkiaStack Spacing={10} VerticalOptions="Center">
            <SkiaLabel Text="Weekly goal" FontSize={18} TextColor="#FFFFFF" AccessibilityRole={Aria.RoleHeading} />
            <SkiaButton Text="Add 10%" BackgroundColor={hover ? ACCENT_HOVER : ACCENT} TextColor="#FFFFFF" FontSize={15}
              CornerRadius={8} WidthRequest={120} HeightRequest={36}
              AccessibilityHint="Adds ten percent to the weekly goal"
              HoverChanged={(_me, on) => setHover(on)}
              Tapped={() => setSteps((s) => (s + 1) % 11)} />
          </SkiaStack>
        </SkiaRow>
      </SkiaShape>
    </Canvas>
  );
}
```

- The canvas takes the size of its box: `style` sets it (any CSS height, or a flex child).
- One `<Canvas>` per drawn area. Keep the page background around it as it is.
- `Paint` draws in pixels (`ctx.Destination`, `ctx.Scale` converts points); a property that changes
  the drawing calls `Update()`. Delete CanvasKit objects you create (`paint.delete()`).

## 4. Build

```
npm run dev
npm run build
```

Open the page and read the browser console: no errors, and "Add 10%" is in the page's
accessibility tree as a button.
