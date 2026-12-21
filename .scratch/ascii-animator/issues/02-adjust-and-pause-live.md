# 02: Adjust and pause live

**What to build:** A visitor changes speed, Density, colour mode and background and sees each change immediately. They can pause and resume. Visitors who ask their device for reduced motion start on a still ASCII Frame with a play button.

**Blocked by:** 01 (Animate a Still Source)

**Status:** ready-for-agent

**Spec:** `../spec.md`, user stories 5, 23, 26, 27, 31, 32, 33

- [ ] Speed, Density, colour mode and background colour each update the Animation immediately
- [ ] Speed scales the whole Animation
- [ ] Single Colour lets the visitor pick the colour
- [ ] On a light background the brightness mapping flips, so the picture does not look like a negative
- [ ] Pause holds the current ASCII Frame and play resumes from it
- [ ] With reduced motion requested, the page starts paused on a complete ASCII Frame
- [ ] Supplying a new Source keeps the chosen settings
- [ ] Core tests cover background direction, Density, speed and both colour modes
