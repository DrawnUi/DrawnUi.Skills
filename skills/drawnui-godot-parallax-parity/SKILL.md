---
name: drawnui-godot-parallax-parity
description: Use this whenever the user wants to recreate, port, match, debug, or tune a Godot parallax scene in DrawnUI or DrawnUI.Blazor, especially for layered backgrounds, explicit scroll_scale mapping, tiled floor bands, sprite grounding, viewport clipping, scene parity against a .tscn reference, or deciding whether SKMesh is justified versus plain image layers. Trigger aggressively for Godot-to-DrawnUI scene parity work even when the user only mentions one symptom such as wrong Y offsets, torches drifting, bricks not moving, player feet sinking into tiles, or clipping not working.
version: 1.0.0
tags: [drawnui, godot, parallax, blazor, maui]
---

# DrawnUI Godot Parallax Parity

Works with: DrawnUI for .NET 1.11.0.16 (.NET 11) and 1.10.9.20 (.NET 9 and 10).

Use this skill when porting a parallax scene from Godot into DrawnUI and the goal is parity, not just "something that looks close".

This skill exists because a long real-world port exposed recurring failure modes:

- ad hoc layer math drifted away from the source scene
- a backdrop stroke was mistaken for a clip viewport
- a Godot icon transform was incorrectly copied onto a different runtime sprite asset
- SKMesh was used where flat repeated images would have been simpler and faster

## What success looks like

A good result means:

1. every moving band maps to a real source node
2. every speed comes from source `scroll_scale` or an explicitly justified conversion
3. vertical composition matches the source scene bands
4. player and props sit on the floor correctly
5. the scene is clipped by a real viewport clip, not by a decorative border
6. DrawnUI-specific placement, caching, and rendering choices are deliberate

## Start from source truth

Before editing, extract the exact authored facts from the source scene and assets.

Always capture these first when available:

- each parallax node and its `scroll_scale`
- each repeat width or repeat size
- authored Y bands for floor, foreground, and background layers
- authored positions of props such as torches
- sprite animation speed from the source engine
- player node position and scale
- source texture dimensions and whether the source node uses centered positioning
- runtime asset dimensions of the target asset you will actually render in DrawnUI

If the target runtime asset differs from the Godot source asset, do not copy the transform blindly.

## Non-negotiable rules

### 1. Do not invent moving layers

Do not add runway strips, helper bands, or custom moving layers unless the source scene actually has them.

If a band moves, identify the exact source node that owns that movement.

### 2. Do not use ad hoc motion formulas

Every moving layer or strip must be mapped explicitly to a source `scroll_scale`.

If multiple layers appear visually related, that is not enough. Find the source node and use its authored motion basis.

### 3. Preserve source structure first

When porting a Godot scene, preserve the original container and layer structure before attempting platform-specific cleanup.

Do not introduce wrapper offsets, margins, or invented ownership changes on one element unless runtime evidence proves the target platform requires it.

### 4. Separate decorative borders from clipping

A stroked rectangle is only paint.

If code draws:

```csharp
canvas.DrawRect(dest, frame);
```

that is a border, not a clip.

Transparent pixels in upper layers will still reveal that border. If the scene must stay inside a viewport, add an explicit shared clip around the scene content.

### 5. Match asset semantics, not just node numbers

A Godot player node may reference a centered icon or sprite whose transform semantics differ from the runtime asset used in DrawnUI.

Examples of mismatch:

- centered icon in source vs top-left positioned control in DrawnUI
- square icon in source vs wide run spritesheet in target
- one texture in source vs per-frame box in target

In those cases, preserve perceived foot contact and character height instead of naively copying the source transform.

## DrawnUI-specific guidance

### Placement

For stable scene coordinates in DrawnUI, prefer `Left` and `Top` for positioned controls when the goal is scene-space placement.

Use `TranslationX` and `TranslationY` only when you truly want an extra transform-like offset.

For grounded sprites such as the player:

- size first
- then adjust `Top` so the feet land on the floor band
- use `Left` for authored X placement

### Rendering mode

For Blazor, keep the main `Canvas` in accelerated mode for this class of scene:

```razor
RenderingMode="@RenderingModeType.Accelerated"
```

### Clipping for performance

Use one shared rectangular clip at the scene viewport level.

Do not add redundant per-layer clips unless measurement proves they are needed. A single parent clip is normally the best balance of correctness and throughput for a flat parallax scene.

### Caching

Decide caching from redraw source and subtree stability.

- Stable overlay controls over a constantly redrawn scene can benefit from cache.
- Deep nested GPU caches should not be added casually.
- Prefer the smallest number of high-value caches.

## When NOT to use SKMesh

SKMesh is justified when you need:

- deformation
- perspective warping
- waving or bending geometry
- mesh-specific shader experiments

SKMesh is usually the wrong default when layers are only:

- flat repeated strips
- static sprites with parallax movement
- simple tiled floor bands
- ordinary foreground/background images

For a simple corridor parallax scene, repeated `SKImage` draws or equivalent DrawnUI image layers are often simpler, easier to clip, and likely cheaper than rebuilding mesh vertex buffers every frame.

Use SKMesh here only if the sample is intentionally a mesh showcase or if deformation is a planned requirement.

## Recommended workflow

1. Read the source scene file and asset metadata.
2. Write down the exact motion, repeat, and authored Y facts.
3. Build the scene with the same conceptual layer split as the source.
4. Map every moving layer to source `scroll_scale` values.
5. Match the floor and foreground bands before tuning props.
6. Match prop attachment and animation speed.
7. Match player size and foot contact using the actual runtime asset.
8. Add real viewport clipping if the scene must be bounded.
9. Re-evaluate whether SKMesh is still justified.
10. Validate in runtime, not by static reasoning alone.

## Runtime validation loop

For DrawnUI.Blazor parity work:

1. build the touched project
2. run the sample
3. read the integrated browser console
4. inspect the live route in the integrated browser
5. use screenshots only after confirming runtime loaded successfully
6. if runtime evidence contradicts the current theory, stop patching and re-anchor on the live behavior

Do not claim success from build-only validation for scene parity work.

## Symptom to cause map

### Torches drift faster than columns
Cause: torch motion is not bound to the same source node or motion basis as the layer they visually belong to.

Fix: map torches to the same authored layer movement that owns them in the source scene.

### Bricks do not move
Cause: floor strip is using a custom scroll formula instead of the source parallax node's motion basis.

Fix: treat the floor strip as its own authored moving layer if the source scene does.

### Player floats or shrinks into a tiny speck
Cause: source transform copied onto a different target asset with different sizing and anchoring semantics.

Fix: re-map using the runtime asset's frame box and preserve foot contact.

### Feet sink into the tiles
Cause: player `Top` is too low relative to the floor band.

Fix: keep size stable and raise `Top` until feet sit on the visual floor.

### Border appears over the scene
Cause: a border was drawn in a lower layer and later layers did not fully cover it due to transparency.

Fix: treat the border as decoration only; add explicit clipping separately if needed.

### Scene is not clipped by the viewport
Cause: stroke/fill rectangle was mistaken for a clip.

Fix: clip the shared scene container or canvas explicitly.

## Output expectations

When using this skill:

- identify the exact source-of-truth scene file and runtime asset set first
- explain mismatches in terms of authored source structure versus target runtime semantics
- prefer the smallest change that restores parity
- avoid hand-wavy visual guesses when source facts are available
- recommend plain image layers over SKMesh unless mesh-specific value is real

## Example prompts this skill should handle

- "match this Godot parallax scene in DrawnUI"
- "torches move faster than the columns"
- "the player feet sink into the tiles"
- "why is the border visible through the scene"
- "clip the scene to the viewport with best fps"
- "should this even be SKMesh or just images"
- "port this .tscn parallax layout to BlazorSandbox"
