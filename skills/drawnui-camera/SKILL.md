---
name: drawnui-camera
description: "Use when working with DrawnUi.Maui.Camera (SkiaCamera): setup, orientation, permissions, lifecycle, photo capture, video recording, real-time processing, overlays, audio, GPS metadata, and ML frame hooks."
version: 1.1.0
tags: [drawnui, camera, maui, skia, dotnet]
---

# SkiaCamera - DrawnUi.Maui.Camera

Works with: DrawnUi.Maui.Camera 1.11.0.1 (.NET 11) and 1.10.9.21 (.NET 9 and 10), on DrawnUI for .NET 1.11.0.16 and 1.10.9.20.

Cross-platform .NET MAUI camera control rendered with SkiaSharp. Supports photo, video, audio-only recording, real-time frame processing, SKSL shaders, GPS/EXIF injection, and raw ML frame access.

Repo: https://github.com/taublast/DrawnUi.Maui.Camera  
Docs: `docs/usage-guide.md`, `docs/video-recording.md`, `docs/api-reference.md`

For AI/ML:
- Prefer `OnRawFrameAvailable(RawCameraFrame frame)` + `frame.TryGetRgba(...)` for clean camera input.
- Use `OutputOrientation.Portrait` when the model expects portrait-up frames; width/height are final output size.
- Helpers preserve aspect ratio automatically and center-crop when needed.
- Use `cropRatio < 1f` to zoom into the centered crop window before scaling.
- Use `frame.TryGetRgbaBytes(...)` for custom backends that accept raw `RGBA8888` buffers.
- Use `frame.TryGetJpeg(...)` or `frame.TryGetPng(...)` for hosted multimodal APIs that expect standard image payloads.
- Use `NewPreviewSet` only when you need the final displayed preview after effects/overlays.
- `RawCameraFrame.RawImage` is optional advanced access and may be null on zero-copy GPU paths.
- `frame.RawImageRotation` tells raw-image consumers how much more rotation is needed to reach display orientation.
- `frame.DisplayRotation` tells how the current preview is rotated relative to portrait.
- On Apple/Android GPU helper paths, crop + final rotation + scale are applied before the final byte-buffer readback.
- `frame.TryGetRgba(...)` must be called synchronously inside the raw-frame callback.
- On Android the raw-frame callback can come from two threads at the start of a recording: the canvas (camera preview) and the recorder. Guard your output buffer: a lock, a `SemaphoreSlim` that skips a frame, or a buffer per thread.

---

## Installation

```bash
dotnet add package DrawnUi.Maui.Camera
```

```csharp
// MauiProgram.cs
builder.UseDrawnUi();
```

---

## Declaration

Canvas **must** have `RenderingMode="Accelerated"`.

```xml
xmlns:draw="http://schemas.appomobi.com/drawnUi/2023/draw"
xmlns:camera="clr-namespace:DrawnUi.Camera;assembly=DrawnUi.Maui.Camera"

<draw:Canvas RenderingMode="Accelerated" Gestures="Lock"
    HorizontalOptions="Fill" VerticalOptions="Fill">
    <camera:SkiaCamera

        x:Name="CameraControl"
        BackgroundColor="Black"
        PhotoQuality="Medium"
        Facing="Default"
        HorizontalOptions="Fill"
        VerticalOptions="Fill"
        ZoomLimitMax="10"
        ZoomLimitMin="1" />
</draw:Canvas>
```

**Layout rule:** No `Auto` rows, no unset width/height without `Fill` on the container - keeps camera size stable.

---

## Orientation Handling

Lock app to portrait at platform level. Video orientation depends on this.

**Android** (`Platforms/Android/MainActivity.cs`):
```csharp
[Activity(ScreenOrientation = ScreenOrientation.SensorPortrait, ...)]
```

**iOS** (`Platforms/iOS/Info.plist`):
```xml
<key>UIRequiresFullScreen</key>
<true/>
<key>UISupportedInterfaceOrientations</key>
<array>
    <string>UIInterfaceOrientationPortrait</string>
</array>
```

Rotate UI icons with device tilt without rotating the page:
```csharp
Super.RotationChanged += (sender, rotation) =>
{
    _buttonSettings.Rotation = rotation;
    _buttonFlash.Rotation = rotation;
};
```

### iOS 27 and Mac facts (iPhone 16 Pro iOS 27.2, macOS 27.2)

- iOS 27: `UIApplication.SharedApplication.StatusBarOrientation` answers `Unknown` in scene-based apps (the UIKit scene lifecycle the iOS/Catalyst 27 SDK requires). Read the interface orientation from the foreground `UIWindowScene` (`EffectiveGeometry.InterfaceOrientation` on 16+, `InterfaceOrientation` on 13-15); the status bar only as a fallback. DrawnUi.Maui.Camera 1.10.9.12+ does this; 1.10.9.11 and older show a sideways preview on iOS 27 in scene-based apps (measured); apps without a scene manifest on iOS 27 were reported sideways too (a store review, not measured).
- The connection's `VideoOrientation` + interface orientation table is still right on iOS 27: iPhone 16 Pro portrait, back = LandscapeRight -> 90, selfie = LandscapeLeft -> 90, equal to `AVCaptureDeviceRotationCoordinator.videoRotationAngleRelativeToDeviceOrientation:(Portrait)` (new in iOS 27, absent on Mac Catalyst 27.2 at runtime, bound in the .NET iOS 27.2 pack only as `GetVideoRotationAngleRelativeToDeviceOrientation`).
- iPhone 17 / 17 Pro / Air: the Center Stage front camera is mounted differently; a FIXED portrait = 90 mapping is wrong there (Flutter camera issue 196204). Take angles from the connection or the rotation coordinator, never from a model table.
- Mac Catalyst: the camera list has no back camera; the built-in FaceTime camera and virtual cameras (OBS, Camo) all report `Position=Front`, `DeviceType=BuiltInWideAngleCamera`. A native macOS process sees `Unspecified` instead. The iPhone app on a Mac finds no `Back` device at all.
- Mac: the camera hands frame 1 in its own (black) pixel buffer and later frames in other buffers, so a preview texture wrapped once from frame 1 stays black. iPhones also cycle buffers. Never dispose a wrapped Metal texture a dispatch may still read: release it only after the command buffer that used it completed (1.10.9.14 re-wraps only on a Mac and retires textures behind a shared-event fence; 1.10.9.13 crashed iPhones with a Metal "encoder released without endEncoding" abort).

- Mac testing (Mac Catalyst): permission prompts appear only for an app started through LaunchServices (`open App.app`); an app run straight from `Contents/MacOS/<exe>` gets no prompt, TCC answers for the parent process and the check returns not granted. `Console.WriteLine` from a Catalyst app does not reach the unified log (`log show`): write probes to a file. Reset with `tccutil reset Camera <bundle id>` / `tccutil reset Photos <bundle id>`. Seen once, not reproduced: on the very first launch of a fresh Demo build the preview drew black frames (frames flowing) until the app was reopened; after a TCC reset it came up live at once.
- Ask for the camera permission only to open a viewfinder (`NeedPermissionsSet = NeedPermissions.Camera`): a still capture asks for Photos itself when it saves (Apple), so gating the preview on Photos only adds a dead end when the user picks "Select Photos" or refuses Photos.

---

## Camera Startup

Set `IsOn = true` after Canvas first draw to avoid initialization race:

```csharp
Canvas.WillFirstTimeDraw += (sender, context) => {
    Tasks.StartDelayed(TimeSpan.FromMilliseconds(500), () => {
        CameraControl.IsOn = true;
    });
};
```

Auto backgrounding/resuming is built in - no extra code needed.

---

## Permissions

### Setup flags
`NeedPermissions` is nested in `SkiaCamera`: outside a camera subclass write `SkiaCamera.NeedPermissions.Camera`.

```csharp
camera.NeedPermissionsSet = NeedPermissions.Camera
    | NeedPermissions.Gallery
    | NeedPermissions.Microphone;   // flags: Camera=1, Gallery=2, Microphone=4, Location=8
camera.IsOn = true; // auto-checks on start
```

### Manual async
```csharp
bool ok = await SkiaCamera.RequestPermissionsAsync(
    NeedPermissions.Camera | NeedPermissions.Gallery | NeedPermissions.Microphone);
if (ok) camera.IsOn = true;
```

### Silent check (no OS dialog)
```csharp
bool alreadyGranted = await SkiaCamera.RequestPermissionsGrantedAsync(
    NeedPermissions.Camera | NeedPermissions.Gallery | NeedPermissions.Microphone);
```

### Manifest entries (Android)
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />
```

Saving your own photos and clips needs no `READ_MEDIA_*` permission: `NeedPermissions.Gallery` is granted by itself on Android 13 and newer, asks for read access on Android 10 to 12 and for write access on Android 9 and older. Declare `READ_MEDIA_IMAGES` / `READ_MEDIA_VIDEO` only when the app reads media made by other apps.

For `OpenFileInGallery` on Android, FileProvider config required in `AndroidManifest.xml` - see README.

### Info.plist entries (iOS)
```xml
<key>NSCameraUsageDescription</key><string>...</string>
<key>NSPhotoLibraryAddUsageDescription</key><string>...</string>
<key>NSPhotoLibraryUsageDescription</key><string>...</string>
<key>NSMicrophoneUsageDescription</key><string>...</string>
```

---

## Camera Lifecycle

```csharp
camera.IsOn = true;   // start + permission check + app lifecycle management
camera.IsOn = false;  // stop

// IsOn vs Start(): IsOn handles lifecycle/permissions. Start() is direct.

// Global management
var activeCameras = SkiaCamera.Instances;
SkiaCamera.StopAll();   // static void; there is no StopAllAsync (docs/usage-guide.md is wrong)
```

State events:
```csharp
camera.StateChanged += (sender, state) =>
{
    // HardwareState.Off / .On / .Error
};
```

Error recovery pattern:
```csharp
camera.OnError += async (s, error) =>
{
    if (_attempts++ < 3)
    {
        camera.IsOn = false;
        await Task.Delay(500);
        camera.IsOn = true;
    }
};
```

---

## Camera Selection

```csharp
camera.Facing = CameraPosition.Default;  // back
camera.Facing = CameraPosition.Selfie;   // front

// Enumerate all cameras
var cameras = await camera.GetAvailableCamerasAsync();
// CameraInfo: Id, Name, Position, Index, HasFlash

camera.Facing = CameraPosition.Manual;
camera.CameraIndex = 2;
```

---

## Flash

```csharp
// Preview torch
camera.FlashMode = FlashMode.On;   // Off / On / Strobe

// Capture flash
camera.CaptureFlashMode = CaptureFlashMode.Auto;  // Off / Auto / On

if (camera.IsFlashSupported && camera.IsAutoFlashSupported)
    camera.CaptureFlashMode = CaptureFlashMode.Auto;
```

---

## Photo Capture

```csharp
camera.CaptureSuccess += OnCaptureSuccess;

private async void TakePicture()
{
    if (camera.State == HardwareState.On && !camera.IsBusy)
    {
        camera.FlashScreen(Color.Parse("#EEFFFFFF"));
        await camera.TakePicture().ConfigureAwait(false);
    }
}

private void OnCaptureSuccess(object sender, CapturedImage captured)
{
    // captured.Image -> SKImage (full res)
    // captured.Time  -> DateTime
    // captured.Meta  -> Metadata (EXIF: ISO, shutter, aperture, focal length, orientation, GPS, timestamp, Software, Vendor, Model)
    captured.Meta.Software = "My App";   // stamp before saving
}
// save: var path = await camera.SaveToGalleryAsync(captured, "MyAlbum");
```

`Effect` (`SkiaImageEffect`) only changes the PREVIEW. The photo from `TakePicture()` has no effect until you render it into the still yourself (see "Bake shader into still photo" below).
Subscribe to events BEFORE `IsOn = true`; check `State == HardwareState.On && !IsBusy` before capture.

Reuse existing live overlay code on captured still photo:

```csharp
private async void OnCaptureSuccess(object sender, CapturedImage captured)
{
    var imageWithOverlay = await CameraControl.RenderCapturedPhotoAsync(
        captured,
        overlay: null,
        drawOverlay: CameraControl.ProcessFrame,
        useGpu: true);

    captured.Image.Dispose();
    captured.Image = imageWithOverlay;
}
```

Notes:
- `drawOverlay` runs after the still image is rendered and before optional `SkiaLayout` overlay rendering.
- `composeBase` runs before `drawOverlay` and is the still-photo equivalent of a preview-stage canvas composition step.
- Existing compatibility overloads do not run the extra pre-overlay stage unless you select the new overload.
- The synthetic `DrawableFrame` uses callback-space width/height for the replayed overlay viewport.
- For rotated stills, `drawOverlay` is replayed using the captured device orientation so reused preview/recording overlay code sees the expected viewport orientation.
- `Scale` defaults to `1f` unless you pass another value.
- `IsPreview` is currently `false` for this path.
- Use `createdImage` on the legacy convenience overload: `RenderCapturedPhotoAsync(captured, overlay, createdImage, ...)`.
- Use `configureImage` only on the full overload that also exposes `composeBase` and `drawOverlay`.
- Use named arguments when mixing stages to avoid overload ambiguity.

Still-photo mark sizing rule:
- If bitmap masks/hats already look correct but landmark dots and rectangle strokes become nearly invisible on large exported photos, do not redefine global `DrawableFrame.Scale` semantics just for that.
- Keep bitmap overlays and DrawnUI controls on their existing geometry/layout scaling paths.
- Apply this only to manual pixel-sized paint values such as `SKPaint.StrokeWidth` and point sizes.
- Do not apply this rule to font sizes.
- For landmark/rectangle paints only, derive a separate photo-only mark scale before `EnsureDetectionPaints(...)`.
- DetectFaces pattern: `var scaleForMarks = frame.Scale * RenderingScale; if (!frame.IsPreview) scaleForMarks = Math.Min(frame.Width, frame.Height) / 300f; EnsureDetectionPaints(scaleForMarks);`
- This uses a 300 DPI-style assumption for still-photo exports, keeps preview behavior unchanged, and preserves the optimization of setting paint widths once inside `EnsureDetectionPaints(...)` instead of mutating widths per draw call.

When still-photo output must mirror a preview-style background pass before overlay drawing,
use the `composeBase` overload:

```csharp
private async void OnCaptureSuccess(object sender, CapturedImage captured)
{
    using var sepiaPaint = new SKPaint { ColorFilter = SKColorFilter.CreateColorMatrix(_sepiaMatrix) };

    var imageWithPreviewStyle = await CameraControl.RenderCapturedPhotoAsync(
        captured,
        composeBase: (canvas, frameImage) =>
        {
            canvas.DrawImage(frameImage, 0, 0, sepiaPaint);
        },
        drawOverlay: CameraControl.ProcessPreview,
        useGpu: true);

    captured.Image.Dispose();
    captured.Image = imageWithPreviewStyle;
}
```

### Fast add capture button (DrawnUI overlay, direct save)

Use this when you need a quick still-photo shutter over live camera preview without preview-review UI.

Key points:
- Put button inside DrawnUI tree over the camera.
- Cache outer shutter control at top level only when camera/live surface redraws every frame.
- Do not cache inner shutter child separately.
- Reflect `CameraControl.IsBusy` in the button visuals.
- Save directly in `CaptureSuccess`.

```xml
<draw:SkiaLayout HorizontalOptions="Fill" VerticalOptions="Fill">

    <ui:AppCamera
        x:Name="CameraControl"
        HorizontalOptions="Fill"
        VerticalOptions="Fill" />

    <draw:SkiaShape
        x:Name="CapturePhotoButton"
        Tapped="OnCapturePhotoTapped"
        HorizontalOptions="Center"
        VerticalOptions="End"
        Margin="0,0,0,20"
        UseCache="GPU"
        ZIndex="100"
        Type="Circle"
        HeightRequest="54"
        LockRatio="1"
        StrokeWidth="4"
        StrokeColor="#D9F6FF"
        BackgroundColor="Transparent"
        Padding="4">

        <draw:SkiaShape
            x:Name="CapturePhotoButtonInner"
            Type="Circle"
            BackgroundColor="#E5F2F7"
            HorizontalOptions="Fill"
            VerticalOptions="Fill" />

    </draw:SkiaShape>

</draw:SkiaLayout>
```

```csharp
private bool _isCapturingPhoto;

private async void OnCapturePhotoTapped(object? sender, ControlTappedEventArgs e)
{
    if (_isCapturingPhoto)
        return;

    if (CameraControl.State != HardwareState.On || CameraControl.IsBusy)
        return;

    try
    {
        _isCapturingPhoto = true;
        CapturePhotoButton.IsEnabled = false;
        UpdateCaptureButtonVisualState();
        await CameraControl.TakePicture();
    }
    catch (Exception ex)
    {
        _isCapturingPhoto = false;
        ResetCaptureButton();
        ShowAlert("Capture Failed", ex.Message);
    }
}

private void OnCaptureSuccess(object? sender, CapturedImage captured)
{
    Tasks.StartDelayed(TimeSpan.FromMilliseconds(16), async () =>
    {
        try
        {
            var rendered = await CameraControl.RenderCapturedPhotoAsync(
                captured,
                overlay: null,
                drawOverlay: CameraControl.ProcessFrame,   // there is no `processor:` parameter
                useGpu: true);

            captured.Image.Dispose();
            captured.Image = rendered;

            var savedPath = await CameraControl.SaveToGalleryAsync(captured, "DetectFaces");
            if (string.IsNullOrEmpty(savedPath))
                ShowAlert("Save Failed", "Photo was captured but could not be saved to gallery.");
        }
        catch (Exception ex)
        {
            ShowAlert("Save Failed", ex.Message);
        }
        finally
        {
            _isCapturingPhoto = false;
            MainThread.BeginInvokeOnMainThread(ResetCaptureButton);
        }
    });
}

private void OnCaptureFailed(object? sender, Exception ex)
{
    _isCapturingPhoto = false;
    ResetCaptureButton();
    ShowAlert("Capture Failed", ex.Message);
}

private void OnCameraControlPropertyChanged(object? sender, System.ComponentModel.PropertyChangedEventArgs e)
{
    if (e.PropertyName == nameof(CameraControl.IsBusy) || string.IsNullOrEmpty(e.PropertyName))
    {
        MainThread.BeginInvokeOnMainThread(UpdateCaptureButtonVisualState);
    }
}

private void ResetCaptureButton()
{
    UpdateCaptureButtonVisualState();
}

private void UpdateCaptureButtonVisualState()
{
    var isBusy = CameraControl?.IsBusy == true || _isCapturingPhoto;
    var isReady = CameraControl?.State == HardwareState.On && !isBusy;

    CapturePhotoButton.IsEnabled = isReady;
    CapturePhotoButton.Opacity = CameraControl?.State == HardwareState.On ? 1.0 : 0.7;
    CapturePhotoButtonInner.Opacity = isBusy ? 0.5 : 1.0;
    CapturePhotoButton.ScaleX = isBusy ? 0.92 : 1.0;
    CapturePhotoButton.ScaleY = isBusy ? 0.92 : 1.0;
}
```

Wire these too:

```csharp
CameraControl.PropertyChanged += OnCameraControlPropertyChanged;
CameraControl.CaptureSuccess += OnCaptureSuccess;
CameraControl.CaptureFailed += OnCaptureFailed;
```

### Capture format
```csharp
camera.PhotoQuality = CaptureQuality.Max;    // Max / High (-20%) / Medium / Low / Preview / Manual
// Preview = no real still shot, the current preview frame is returned as the capture (preview must be on)

// Manual format
var formats = await camera.GetAvailableCaptureFormatsAsync();
camera.PhotoQuality = CaptureQuality.Manual;
camera.PhotoFormatIndex = selectedIndex;
// Preview aspect auto-syncs to match capture format (WYSIWYG)
```

### Bake shader into still photo
```csharp
var imageWithEffect = await CameraControl.RenderCapturedPhotoAsync(captured, null, image =>
{
    image.VisualEffects.Add(new SkiaShaderEffect
    {
        ShaderSource = ShaderEffectHelper.GetFilename(CameraControl.VideoEffect),
    });
}, true);

captured.Image.Dispose();
captured.Image = imageWithEffect;
```

Grain, dither, scanlines and any other shader pattern must be image-relative, or the baked photo looks different from the preview on high-resolution captures (preview frame ~720-1080 px, still 4K+; verified iPhone 16 Pro). The full rule, code and a device-free check: `drawnui` skill, Shader Effects, "Resolution-independent procedural textures".
- Existing camera/photo/video shader: check its scaling first, before any other change.
- New camera/photo/video shader: implement image-relative scaling from the start.

---

## Real-Time Effects & Custom Shaders

```csharp
camera.Effect = SkiaImageEffect.Sepia;  // preview only. None / BlackAndWhite / Pastel / Tint / Darken / Lighten / Grayscale / Sepia / InvertColors / Contrast / Saturation / Brightness / Gamma / TSL / HSL / Custom

// Custom SKSL shader via subclass
var shader = new SkiaShaderEffect { ShaderSource = "myshader.sksl" };
VisualEffects.Add(shader);
Effect = SkiaImageEffect.Custom;

// Live shader code editing
shader.ShaderCode = newSkslCode;
```

---

## Zoom

```csharp
camera.Zoom = 2.0;
camera.ZoomLimitMin = 1.0;
camera.ZoomLimitMax = 10.0;

// Zoomed is EventHandler<double>: raised when the zoom level changes
camera.Zoomed += (s, zoom) => label.Text = $"x{zoom:0.0}";
```

---

## Live Processing: ProcessFrame / ProcessPreview / NewPreviewSet

| Callback | Fires on | Use |
|----------|----------|-----|
| `ProcessFrame` | Each **encoded** video frame | Bake overlays/watermarks into recording |
| `ProcessPreview` | Each **preview** frame | Show overlays on live view |
| `NewPreviewSet` | After preview display | Read-only AI/ML analysis |

`ProcessFrame` requires `UseRealtimeVideoProcessing = true`.

```csharp
camera.UseRealtimeVideoProcessing = true;

camera.ProcessFrame = frame =>
{
    // frame.Canvas, frame.Width, frame.Height, frame.Time, frame.Scale (1.0), frame.IsPreview (false)
    frame.Canvas.DrawText($"REC {frame.Time:mm\\:ss}", 50, 100, paint);
};

camera.ProcessPreview = frame =>
{
    // frame.Scale = PreviewScale
    frame.Canvas.DrawText("PREVIEW", 50 * frame.Scale, 100 * frame.Scale, paint);
};

// Read-only ML/AI (use semaphore to skip frames when busy)
camera.NewPreviewSet += (sender, source) =>
{
    source.ProtectFromDispose = true;
    if (!_sem.Wait(0)) { source.ProtectFromDispose = false; return; }
    Task.Run(async () =>
    {
        try { await RunMLAsync(source.Image); }
        finally { source.ProtectFromDispose = false; source.Dispose(); _sem.Release(); }
    });
};
```

### Camera coordinate rects

| Property | Description |
|----------|-------------|
| `DrawingRect` | Full bounding rect of control on canvas |
| `DisplayRect` | Actual image area (excludes letterbox bars when using `Fit` aspect) |

Use `DisplayRect` for overlay positioning and touch-to-camera coordinate mapping.

---

## Raw Frame ML Hook (Zero-Overhead)

GPU-accelerated raw frame access **before** any overlay compositing.

```csharp
public class MyCam : SkiaCamera
{
    private readonly byte[] _mlBuffer = new byte[224 * 224 * 4]; // RGBA8888
    private readonly SemaphoreSlim _sem = new(1, 1);

    protected override void OnRawFrameAvailable(RawCameraFrame frame)
    {
        if (!_sem.Wait(0)) return;                       // model busy: skip frame
        // Must run synchronously inside the callback (GPU context valid only here)
        if (!frame.TryGetRgba(224, 224, _mlBuffer)) { _sem.Release(); return; }

        var snapshot = _mlBuffer.ToArray();
        Task.Run(() =>
        {
            try { RunInference(snapshot); }
            finally { _sem.Release(); }
        });
    }
}
```

There is NO `OnRawFrameAcquired`. The hook is `OnRawFrameAvailable(RawCameraFrame)`, called before any compositing/overlay/downscale, during preview and recording. The old `OnRawFrameAvailable(SKImage? rawImage, int rotation)` overload is `[Obsolete]`. Protected `TryGetMLFrame(rawImage, w, h, buffer)` / `TryGetRgba(rawImage, ...)` still exist on the camera for that legacy path. `frame.TryGetRgba` = GPU scale + readback on Metal (iOS/Mac) and GL (Android) -> RGBA8888, `w*h*4` bytes, display-oriented. **Windows is different:** it takes a `GRContext` only from the recording encoder, and the encoder is created with `grContext: null`, so in preview and in recording it is a RASTER surface: a CPU draw of the CPU-resident camera frame plus a memcpy, on the UI thread (which is also the render thread on Windows). Measured on a Core Ultra 9: 0.25-0.3 ms to 192x144, 0.8-1.0 ms to 340x256, about the same from 640x480 up to 1920x1080 sources (cost follows the target size). The doc comment in `SkiaCamera.RawFrame.Shared.cs` still says "SKSurface+GRContext" for Windows and is stale. Other exports: `TryGetRgbaBytes(w, h, out bytes)`, `TryGetJpeg(w, h, out bytes)`, `TryGetPng`.

| API | Has overlays? | GPU? | Zero-alloc? |
|-----|--------------|------|-------------|
| `NewPreviewSet` | Yes (when recording with `UseRecordingFramesForPreview = true`, the default) | No | No |
| `OnRawFrameAvailable` + `frame.TryGetRgba` | Never | Yes on iOS/Mac/Android, NO on Windows (CPU raster draw) | Yes (pre-allocated buffer) |

---

## Mock Source (still image instead of the camera)

`camera.MockSource = SKImage.FromEncodedData(stream)` (bindable `SKImage`, MAUI flavor, made for store screenshots and the iOS Simulator): hardware not started, camera permission dropped from the request (other `NeedPermissionsSet` flags still asked), `State` On, a 33 ms timer calls `UpdatePreview()` so the image travels `AquireFrameFromNative` -> `SetFrameFromNative` like a camera frame (shaders, `ProcessPreview`, `NewPreviewSet`, `OnRawFrameAvailable`). `TakePicture()` returns the image (`Rotation 0`, `DeviceRotation 0`, `Meta = CreateMetadata()` + `Orientation 1`). `StartVideoRecording()` throws `NotSupportedException` + `RecordingFailed`. Null = no timer, one null check per frame.

Internals worth knowing (source `src/MAUI/Lib/SkiaCamera.MockSource.cs`):
- The image is copied once into an immutable `SKBitmap`; each frame is `SKImage.FromBitmap(bitmap)`: no pixel copy, and the GPU uploads once because such raster images keep the bitmap's generation id as unique id (texture cache hit). Disposing the frame only unrefs.
- The unstarted `NativeCamera` is still created (gallery save, Android `SetZoom` NREs on a null native).
- `State` has a coerce hook (`CoerceStateCore`, shared): while the mock timer runs State stays On, because Windows' native State setter posts Off to the UI thread after an async stop and would switch the mock off.
- `UpdatePreviewScaleFromFormat` skips while mocked (the unstarted native returns a 1280x720 fallback format, PreviewScale went 0.938).
- Apple `TryGetRgbaCore` ignores `rawImage` (Metal `PreviewTexture`): mock frames go through shared `TryGetRgbaOnCpu`.
- `InjectFrame` is one-shot on MAUI (next hardware frame takes over); only the headless NET flavor treats it as the source.
- Windows check: sample `--auto-run mock` (SampleAutomation), 22 checks incl. hardware->mock->hardware.

## Video Recording

```csharp
camera.CaptureMode = CaptureModeType.Video;   // Still / Video / Other. Set BEFORE StartVideoRecording
camera.VideoQuality = VideoQuality.Standard;  // Low 480p30 / Standard 720p30 / High 1080p30 / Ultra 1080p60 or 4K30 / Manual (VideoFormatIndex)
camera.EnableAudioRecording = true;
camera.UseRealtimeVideoProcessing = true;  // enable ProcessFrame

await camera.StartVideoRecording();
await camera.StopVideoRecording();           // save
await camera.StopVideoRecording(true);       // abort, discard

camera.RecordingSuccess += async (s, video) =>
{
    var path = await camera.MoveVideoToGalleryAsync(video, "MyAlbum");
};

// RecordingProgress is NOT raised on the UI thread
camera.RecordingProgress += (s, duration) =>
{
    MainThread.BeginInvokeOnMainThread(() => label.Text = $"{duration:mm\\:ss}");
};

camera.RecordingFailed += (s, ex) => { /* Exception */ };
camera.IsRecordingChanged += (s, isRecording) => { /* bool, drive REC UI */ };
```

Audio-only (`EnableVideoRecording = false`, `EnableAudioRecording = true`) finishes through `AudioRecordingSuccess` (`CapturedAudio`) / `AudioRecordingFailed`, not `RecordingSuccess`.

### Audio/video channel control

| Property | Default | Notes |
|----------|---------|-------|
| `EnableVideoPreview` | true | Show preview |
| `EnableVideoRecording` | true | Record video frames |
| `EnableAudioRecording` | true | Capture audio into file |
| `EnableAudioMonitoring` | false | Live audio callbacks (visualizers, STT) |

Disable all video + enable audio -> audio-only `.m4a` recording.

### CameraAudioMode
```csharp
camera.AudioMode = CameraAudioMode.VideoRecording;  // Default / VideoRecording / Voice / Flat
```

This is the lib's "audio quality/preset" knob (iOS Camera-app style mic modes). Bindable, default `Default`, enum since camera 1.10.5.6:

| Mode | iOS (`AudioCapture.Apple.cs`) | Android (`AudioCaptureAndroid.cs`) | Windows |
|------|------|------|------|
| `Default` | `AVAudioSession.ModeDefault` | `AudioSource.Mic` | ignored (TODO) |
| `VideoRecording` | `ModeVideoRecording` (native Camera app sound) | `AudioSource.Camcorder` | ignored |
| `Voice` | `ModeDefault` + `SetVoiceProcessingEnabled(true)` (AGC, echo cancel, noise suppress) | `AudioSource.VoiceCommunication` | ignored |
| `Flat` | `ModeMeasurement` | `AudioSource.Unprocessed` (API 29+, else Mic) | ignored |

- Both Apple and Android copy `AudioMode` into an audio capture only when they create it (Apple `SkiaCamera.Apple.cs` ~707/3843/3928; Android recording/preview/audio-only sites). The recording capture is disposed in stop and abort, so a change applies from the NEXT clip, never to a running one or a live pre-recording buffer. Set it before `IsOn`/first `StartVideoRecording()`.
- Android: confirm the mode on device with logcat `[SkiaCamera.Android] Recording audio capture created with AudioMode=X` + `[AudioCaptureAndroid] AudioSource=Y for AudioMode=X`.
- App pattern: record audio always on (`EnableAudioRecording = true`, old bool setting ignored), persisted user setting for `AudioMode` (e.g. default `VideoRecording`) applied in the camera ctor + on picker change, action-sheet row "Audio preset" with Auto/Video/Voice/Raw.
- `NativeCamera.Android/Windows.SetAudioMode` are stubs (non-realtime path).
- `docs/api-reference.md` lists `Baseline` instead of `Default`, so trust the enum source.
- Selector UI reference: lib sample `src/MAUI/Sample/UI/MainPage.cs` `SelectAudioMode()` (action sheet) + `MainPage.Ui.cs` ~916 label bound via `.ObserveProperty(CameraControl, nameof(AudioMode))`.

---

### Pause / resume recording

`await camera.PauseVideoRecording()` / `ResumeVideoRecording()` (no-op unless live recording and the state changes), `IsRecordingPaused` (bindable, read-only) + `IsRecordingPausedChanged`; resets to false on stop/fail/abort. Paused time is cut from the file (no gap, audio and video in sync; stopping while paused saves the clip); durations and `RecordingProgress` exclude paused time. Realtime recording path only: other paths throw `NotSupportedException` (iOS native movie-file output has no pause). Expect up to ~0.1 s of audio shift at each cut on iOS.

## Audio Processing (Subclass)

```csharp
public class MyCamera : SkiaCamera
{
    // Fires for every captured sample while recording, and in preview only when EnableAudioMonitoring = true
    // The returned sample is what the writer uses. Use for visualization, speech recognition, gain.
    protected override AudioSample OnAudioSampleAvailable(AudioSample sample)
    {
        AmplifyPcm16(sample.Data, gainFactor);        // in place, before base: gain reaches event + file
        return base.OnAudioSampleAvailable(sample);   // base raises AudioSampleAvailable, so skipping base kills the event
    }

    // Fires during recording when UseRealtimeVideoProcessing = true
    // Use for in-place audio effects on encoder path - MUST call base
    public override void WriteAudioSample(AudioSample sample)
    {
        // sample.Data, .SampleRate, .Channels, .BitDepth, .SampleCount
        // Keep under 10ms - runs on audio capture thread (~23ms intervals)
        base.WriteAudioSample(sample);
    }
}
```

### AudioSampleConverter (for STT APIs)

```csharp
var converter = new AudioSampleConverter(targetSampleRate: 16000);
converter.SetFormat(sampleRate: 48000, channels: 2);
byte[] pcmMono = converter.Process(rawPcm16Data); // null = silence gated
```

---

## Pre-Recording (Look-Back Buffer)

```csharp
camera.EnablePreRecording = true;
camera.PreRecordDuration = TimeSpan.FromSeconds(5);
```

`StartVideoRecording()` becomes 3-state:
1. First call -> `IsPreRecording = true`, circular buffer starts, nothing saved
2. Second call -> `IsRecording = true`, buffer prepended to live file
3. `StopVideoRecording()` -> finalize; `StopVideoRecording(true)` -> abort/discard

Both `IsPreRecording` and `IsRecording` are bindable for UI.

---

## DrawnUI Layout Overlay

There is NO `InitializeOverlayLayouts` in the lib. `docs/api-reference.md:105` and `docs/video-recording.md:256` still show it, and they are stale. The working pattern, from lib sample `src/MAUI/Sample/UI/AppCamera.cs` `DrawOverlay` + `FrameOverlay.cs`, renders the overlay by hand from inside `ProcessFrame`/`ProcessPreview`:

- Overlay = subclass of lib `CameraOverlayLayout : SkiaLayer` (`Shared/Lib/Controls`) holding a lib `CameraOverlayContent` in its protected `Content`. Lay children out for PORTRAIT only; `SetOrientation(orientation, frameRect, overlayScale)` rotates the content ±90 for landscape.
- ONE overlay instance serves both preview and recording. Create it after the Canvas exists (sample: `_overlay = CameraControl.CreateOverlay()`, root `UseCache = Operations`).
- Point both callbacks at one method: `ProcessFrame = OnFrameProcessing; ProcessPreview = OnFrameProcessing;`.

```csharp
bool DrawOverlay(DrawableFrame frame, FrameOverlay layout)
{
    var overlayScale = 1.5f * frame.Scale * _formatScale;   // sample: 1.5f "magic number"
    // _formatScale = max(formatW, formatH) / divider, divider from min side: 720->1280, 1080->1920, 1440->2560, 2160->3840, 4320->7680
    // using GetRotationCorrectedDimensions(CurrentVideoFormat.Width, .Height); recompute when CurrentVideoFormat changes
    var frameRect = new SKRect(0, 0, frame.Width, frame.Height);

    layout.AdaptLayoutToMode(frame.IsPreview);   // app method: e.g. captions Center in preview, End in file
    if (layout.NeedMeasure)
    {
        layout.SetOrientation(orientation, frameRect, overlayScale);
        layout.Measure(frameRect.Width, frameRect.Height, overlayScale);
        layout.Arrange(new SKRect(0, 0, layout.MeasuredSize.Pixels.Width, layout.MeasuredSize.Pixels.Height),
            layout.MeasuredSize.Pixels.Width, layout.MeasuredSize.Pixels.Height, overlayScale);
    }
    var ctx = new SkiaDrawingContext
    {
        Canvas = frame.Canvas, Width = frame.Width, Height = frame.Height,
        Superview = Superview   // enables animations + disposal manager inside the overlay
    };
    layout.Render(new DrawingContext(ctx, frameRect, overlayScale));
    return true;
}
```

Invalidate (remeasure) the overlay when any of these change: `CurrentVideoFormat`, `DisplayRect` (letterboxing), preview `frame.Scale`, or orientation. Do NOT follow orientation while `IsRecording || IsPreRecording` (sample locks it so the file doesn't rotate mid-clip). In landscape the sample also does `overlayScale *= 0.8f`. Orientation source: `Super.OrientationChanged += (s, e) => camera.Orientation = e`.

Caching: an optional `ImageDoubleBuffered` wrapper around `Content` gives each encoder frame a ready snapshot without stalling on layout. Fast-changing panels (audio EQ) use `ImageDoubleBuffered`; a panel that is the source for an `AnimatedShaderEffect` needs `Image`; labels use `Operations`. Anything drawn in this overlay is burned into the recording (sample captions are).

---

## GPS & Metadata

**iOS** Info.plist: `NSLocationWhenInUseUsageDescription`  
**Android** manifest: `android.permission.ACCESS_FINE_LOCATION`  
**Windows** appxmanifest: `<DeviceCapability Name="location" />`

```csharp
camera.InjectGpsLocation = true;
await camera.RefreshGpsLocation(); // call on main thread before recording/capture

camera.RecordingSuccess += async (s, video) =>
{
    video.Meta = new Metadata
    {
        Software = "MyApp 1.0",
        Vendor = "Acme",
        UserComment = "take 3"
    };
    await camera.MoveVideoToGalleryAsync(video, "MyAlbum");
};
```

Direct injection without gallery:
```csharp
await Mp4MetadataInjector.InjectMetadataAsync(filePath, meta);
await Mp4LocationInjector.InjectLocationAsync(filePath, lat, lon);
```

---

## Performance Rules

- `UseRealtimeVideoProcessing = true` required for `ProcessFrame` and `WriteAudioSample`
- `EnableAudioMonitoring = true` required for `OnAudioSampleAvailable`
- Keep `ProcessFrame` / audio callbacks under 10ms - no allocations in hot path
- Use semaphore pattern in `NewPreviewSet` to skip frames when ML is busy
- `SkiaCacheType.ImageDoubleBuffered` on complex overlay children

## Device field notes

### iOS: 10-bit formats give a black FIRST session (iPhone 16 Pro / 17 Pro, iOS 26)
- 10-bit HDR sensors expose each resolution several times, one per pixel format: `420v`, `420f` (8-bit) and `x420`, `x422` (10-bit). Picking a 10-bit one for `AVCaptureVideoDataOutput` (asks for 32BGRA) delivers NO frames on the process's first session: `State` is `On`, the daemon runs at 60 fps, the app-side output counter stays 0. Later sessions in the same process work, so "switch to video and back fixes it" is the tell.
- Never pick formats by index into the flat list; duplicates make "the middle entry" arbitrary. Since 1.10.6.13 `GetFilteredFormats` keeps 8-bit formats only and quality is a megapixel budget over distinct still sizes (`SelectFormatByPixelBudget`).
- Verify on device without lib logs: `idevicesyslog -p <app> -p cameracaptured`, compare `_setActiveFormat:` (FourCC), daemon `FigCaptureFrameCounter` and app-process `FigCaptureFrameCounter ... -> <AVCaptureVideoDataOutput>`.

### iOS: permission checks
- `CheckPermissions` runs OS prompts on the main thread on purpose: a `CLLocationManager` created off the main thread never prompts and never completes.
- Concurrent callers are queued (1.10.6.13), not dropped. Dropping let a second debounced restart stop the session without a start: `State` On, viewfinder black.
- Gate the viewfinder on camera permission only (`NeedPermissionsSet = Camera`) and ask Photos at save time; a refused Photos prompt must not black out the camera.

### iOS: virtual-device lens switching (iPhone 16 Pro, iOS 26)
- An attached `AVCaptureDepthDataOutput` on `BuiltInDualWideCamera` makes iOS lock `MinAvailableVideoZoomFactor` to 2.0 (wide lens), so the ultra-wide is gone. On `BuiltInTripleCamera` the depth output did not lock (ActiveDepthDataFormat null). Never add a depth output nothing reads.
- With a subject near the camera (monitor at desk distance), the virtual device stays on the ultra-wide at every zoom (close-focus/macro fallback, `FallbackPrimaryConstituentDevices`) and zoom is a soft digital crop. Test lens switching on a far subject (more than 3 m) only. Far: UW below 2.0, Wide from 2.0, Tele from 10.0 (`VirtualDeviceSwitchOverVideoZoomFactors` [2,10] on the 16 Pro triple), with `AVCaptureStillImageOutput` + `PresetInputPriority` + a 1280x720 format.
- Log `ActivePrimaryConstituentDevice?.DeviceType` + `LensPosition` per zoom change to see the lens in use: LensPosition 0.00 at desk distance, 0.58-0.75 far.

### iOS: restarts and exposure
- A Facing / format / quality change restarts through a 500 ms debounce; the old device's frames keep flowing until then, and `State` goes On BEFORE the first new frame. Anything keyed on the new device (mirror, thumbnails) must wait for the first frame, not for `On`.
- After a (re)start auto exposure ramps up to ~1 s: first frames black, then over/undershoot. `IsAdjustingExposure` (KVO `adjustingExposure`) tells when it settled.
