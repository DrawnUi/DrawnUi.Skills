---
name: drawnui-opengl-state-restore
description: Use when mixing raw OpenGL rendering with Skia or DrawnUI on the same framebuffer/context. Covers GL state pollution after Skia compositing (viewport, stencil, depth mask), the 4-line restore pattern, GRContext.ResetContext() contract, CanvasHost and DrawnUiWindow.RenderScene() patterns, and AcceleratedRetained mode for transparent overlays over 3D scenes.
version: 1.0.0
tags: [opengl, skia, drawnui, opentk, opengl-state, mixed-rendering, 3d-overlay]
---

# OpenGL + Skia/DrawnUI Mixed Rendering — GL State Restore

Works with: DrawnUI for .NET 1.11.0.16 (.NET 11) and 1.10.9.20 (.NET 9 and 10) on the OpenTK head, and any SkiaSharp app sharing a GL context.

## Problem

When mixing raw OpenGL rendering with Skia (DrawnUI, SkiaSharp, Flutter, etc.) on the **same framebuffer/context**, Skia does **not restore GL state** after compositing. It leaves the context dirty in ways that silently break your 3D rendering next frame:

| State left dirty | Effect on your GL scene |
|---|---|
| `GL_VIEWPORT` set to Skia's internal coords | Cube/mesh vertices produce correct NDC but map **off-screen** — geometry invisible |
| `GL_STENCIL_TEST` enabled, Skia's ref/func active | Stencil value everywhere is 0 after your `GL.Clear`; all fragments **fail stencil** → nothing draws |
| `glDepthMask(false)` | `GL.Clear(DepthBufferBit)` has **no effect** — old depth values from previous frame corrupt depth test |
| Color mask may be partial | Some channels may not write |

**Symptom**: Background clear color visible but 3D geometry invisible. Appears fine on first frame (before Skia renders), breaks from second frame onward.

## Fix — Restore Before Your GL Draw

Add these 4 lines **before** `GL.Clear` and your draw calls, every frame:

```csharp
// Restore GL state Skia left dirty from previous frame's overlay rendering.
GL.Viewport(0, 0, clientWidth, clientHeight);
GL.Disable(EnableCap.StencilTest);
GL.DepthMask(true);
GL.ColorMask(true, true, true, true);

GL.ClearColor(r, g, b, 1f);
GL.Clear(ClearBufferMask.ColorBufferBit | ClearBufferMask.DepthBufferBit | ClearBufferMask.StencilBufferBit);
GL.Enable(EnableCap.DepthTest);
// ... your draw calls ...
GL.Finish();
```

Then after your GL draw, before Skia renders:

```csharp
grContext.ResetContext();   // tells Skia its cached VAO/program/state is stale
// ... Skia/DrawnUI render ...
```

## Why `ResetContext()` Is Also Required

Skia caches bound program, VAO, texture units, etc. Your raw GL draw changes them. Without `ResetContext()`, Skia reuses its stale cache and renders with wrong GL state on its side.

## DrawnUI / OpenTK Canonical Pattern

### Using `CanvasHost` (standalone overlay over existing GameWindow):

```csharp
protected override void OnRenderFrame(FrameEventArgs e)
{
    base.OnRenderFrame(e);

    // ── 1. Restore Skia's dirty GL state ───────────────────────────────
    GL.Viewport(0, 0, ClientSize.X, ClientSize.Y);
    GL.Disable(EnableCap.StencilTest);
    GL.DepthMask(true);
    GL.ColorMask(true, true, true, true);

    // ── 2. Render 3D scene ─────────────────────────────────────────────
    GL.ClearColor(0.04f, 0.06f, 0.12f, 1f);
    GL.Clear(ClearBufferMask.ColorBufferBit | ClearBufferMask.DepthBufferBit | ClearBufferMask.StencilBufferBit);
    GL.Enable(EnableCap.DepthTest);
    DrawMyScene();
    GL.Finish();

    // ── 3. Composite DrawnUI overlay ───────────────────────────────────
    _host!.ResetGrContext();   // re-sync Skia after direct GL calls
    _host!.Render();

    SwapBuffers();
}
```

Canvas must use `RenderingMode = RenderingModeType.AcceleratedRetained` with `BackgroundColor = Colors.Transparent` so Skia does not clear the framebuffer before compositing.

### Using `DrawnUiWindow` base class (override `RenderScene()`):

`DrawnUiWindow.RenderDrawnUi()` already includes the restore block and calls `_grContext.ResetContext()` after `RenderScene()`. Just override and call `GL.Finish()` at the end:

```csharp
protected override void RenderScene()
{
    GL.Enable(EnableCap.DepthTest);
    DrawMyScene();
    GL.Finish();
}
```

## Applies To

Any framework that composites 2D over a shared OpenGL context without restoring state:

- **DrawnUI + OpenTK** (confirmed)
- **SkiaSharp** rendering on a GRContext sharing an OpenGL context with raw GL
- **Flutter** desktop embedding mixing platform views
- **Dear ImGui** when rendered before/after custom OpenGL (same pattern, different specific states)
- **NanoVG** mixed with raw OpenGL
- Any **Skia GPU backend** (Vulkan, Metal have analogous issues with pipeline state)

## Key Insight

`GRContext.ResetContext()` is a **two-way contract**:
- Call it **after your GL draw** → tells Skia "you don't know what state the context is in now"
- The restore block **before your GL draw** → tells your code "you don't know what Skia left behind"

Both sides are required. The restore block is cheap (4 GL calls); skip either side and rendering breaks.
