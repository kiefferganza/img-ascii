# 08: Export a GIF

**What to build:** A visitor exports the Animation as a GIF that matches the screen, sees progress and can cancel.

**Blocked by:** 01 (Animate a Still Source)

**Status:** done

**Spec:** `../spec.md`, user stories 35, 37, 38, 39, 41

- [x] The GIF covers exactly one loop at 15 frames per second and repeats forever
- [x] Its long side is 640 pixels and it keeps the Source's proportions
- [x] It uses the current settings and a solid background
- [x] Progress is visible and the page stays responsive during export
- [x] Cancelling stops the work and leaves the page as it was
- [x] A failed export shows a plain message and keeps the settings
- [x] Export gets its ASCII Frames from the same operation as live playback
- [x] The browser test now continues through to a finished, valid GIF
