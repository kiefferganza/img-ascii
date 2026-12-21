# 08: Export a GIF

**What to build:** A visitor exports the Animation as a GIF that matches the screen, sees progress and can cancel.

**Blocked by:** 01 (Animate a Still Source)

**Status:** ready-for-agent

**Spec:** `../spec.md`, user stories 35, 37, 38, 39, 41

- [ ] The GIF covers exactly one loop at 15 frames per second and repeats forever
- [ ] Its long side is 640 pixels and it keeps the Source's proportions
- [ ] It uses the current settings and a solid background
- [ ] Progress is visible and the page stays responsive during export
- [ ] Cancelling stops the work and leaves the page as it was
- [ ] A failed export shows a plain message and keeps the settings
- [ ] Export gets its ASCII Frames from the same operation as live playback
- [ ] The browser test now continues through to a finished, valid GIF
