# Drawn controls in Rust app

DrawnUI for Rust (`drawnui` crate) owns its window and event loop (`drawnui::run`): it is the app's
UI, not a widget inside another toolkit's window. So:

- **A DrawnUI for Rust app**: add the control below to any screen.
- **A Rust app on another toolkit** (egui, iced, Slint, a raw winit window): DrawnUI does not embed
  into that window. Port the screen that needs the drawn controls to DrawnUI (from Slint:
  `drawnui-from-slint`), or start the drawn part as its own DrawnUI window. Say this to the user
  before going on.
- **A web page**: a DrawnUI app built for the browser draws into a `<canvas>` element of any page
  (`DrawnUi.start({ canvas, create })`, see the `drawnui-rust` skill, "Web page" and "Several
  DrawnUI previews on one web page").
- **No app yet**: start one with `drawnui-cross-platform-app-rust`.

## 1. Painted control

A control of your own embeds the control it builds on (here `SkiaShape`, for size, padding and
cache) and implements `Control`, drawing after its base in `paint`. Add it as `src/ring_gauge.rs`
(declare `mod ring_gauge;` and `use ring_gauge::RingGauge;` in the crate root):

```rust
use drawnui::controls::layout::LayoutProps;
use drawnui::controls::shape::ShapeProps;
use drawnui::prelude::*;
use drawnui::skia::{Paint, PaintCap, PaintStyle};

/// A ring that fills with `value` (0 to 1), painted with Skia.
pub struct RingGauge {
    shape: SkiaShape,
    pub value: f32,
    color: Color,
}

impl RingGauge {
    #[allow(clippy::new_ret_no_self)]
    pub fn new(color: Color) -> Build<RingGauge> {
        Build::new(RingGauge { shape: SkiaShape::default(), value: 0.0, color })
    }
}

// The base's properties (size, padding, cache...) stay reachable on the new control.
impl Has<ShapeProps> for RingGauge {
    fn part(&self) -> &ShapeProps { &self.shape.p }
    fn part_mut(&mut self) -> &mut ShapeProps { &mut self.shape.p }
}
impl Has<LayoutProps> for RingGauge {
    fn part(&self) -> &LayoutProps { Has::<LayoutProps>::part(&self.shape) }
    fn part_mut(&mut self) -> &mut LayoutProps { Has::<LayoutProps>::part_mut(&mut self.shape) }
}

impl Control for RingGauge {
    fn inner(&self) -> Option<&dyn Control> { Some(&self.shape) }
    fn inner_mut(&mut self) -> Option<&mut dyn Control> { Some(&mut self.shape) }

    fn paint(&self, cx: &mut PaintCx) {
        self.shape.paint(cx);
        let stroke = 10.0 * cx.scale; // points to pixels
        let rect = cx.rect.with_inset((stroke, stroke));
        let mut paint = Paint::default();
        paint.set_anti_alias(true).set_style(PaintStyle::Stroke).set_stroke_width(stroke).set_stroke_cap(PaintCap::Round);
        paint.set_color(Color::from_argb(40, 255, 255, 255));
        cx.canvas.draw_oval(rect, &paint);
        paint.set_color(self.color);
        cx.canvas.draw_arc(rect, -90.0, 360.0 * self.value, false, &paint);
    }
}
```

`paint` draws in pixels: `cx.rect` is the control's rect, `cx.scale` converts points. It only
draws; a change of `value` comes through `observe` (below), which marks the control to draw again.

## 2. Card

In the screen's `build`, with the app state holding `steps: u32`:

```rust
const ACCENT: Color = Color::from_rgb(76, 141, 255);
const ACCENT_HOVER: Color = Color::from_rgb(111, 163, 255);

fn card() -> Build<SkiaShape> {
    SkiaShape::new()
        .use_cache(CacheType::Image)
        .corner_radius(16)
        .background_color(Color::from_rgb(22, 27, 38))
        .padding(20)
        .center()
        .children(SkiaLayout::row().spacing(20).children((
            SkiaLayout::layer().width_request(96).height_request(96).children((
                // Decorative: the percentage says the same to a screen reader.
                RingGauge::new(ACCENT).fill().accessibility_role(Aria::PRESENTATION).observe(|me, app: &App| {
                    me.control_mut().value = app.steps as f32 / 10.0;
                    me.mark(Dirty::DRAW);
                }),
                SkiaLabel::new("0%")
                    .font_size(20)
                    .text_color(Color::WHITE)
                    .center()
                    .accessibility_role(Aria::TEXT)
                    .accessibility_live(Aria::LIVE_POLITE)
                    .observe(|me, app: &App| me.set_text(format!("{}%", app.steps * 10))),
            )),
            SkiaLayout::column().spacing(10).children((
                SkiaLabel::new("Weekly goal").font_size(18).text_color(Color::WHITE).accessibility_role(Aria::HEADING),
                SkiaButton::new("Add 10%")
                    .accessibility_role(Aria::BUTTON)
                    .accessibility_hint("Adds ten percent to the weekly goal")
                    .background_color(ACCENT)
                    .text_color(Color::WHITE)
                    .font_size(15)
                    .corner_radius(8)
                    .width_request(120)
                    .height_request(36)
                    .on_hovered(|me, _app: &mut App, _cx, on| me.set_background_color(if on { ACCENT_HOVER } else { ACCENT }))
                    .on_tapped(|_me, app: &mut App, _cx| app.steps = (app.steps + 1) % 11),
            )),
        )))
}
```

Put `card()` in the screen's children where the card goes.

## 3. Build and check

```
cargo build --release
```

Check without a window: render the screen with `drawnui::testing::Headless` (see
`drawnui-cross-platform-app-rust`, "See screen without window"), then `host.tap(x, y)` on the
button, `host.settle()`, and save the PNG again: the ring and the percentage move on.
