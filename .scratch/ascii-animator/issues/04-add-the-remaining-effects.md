# 04: Add the remaining Effects

**What to build:** A visitor chooses Reveal, Wave, Shimmer, Rain or no Effect. Each one loops cleanly or holds the finished picture as designed.

**Blocked by:** 01 (Animate a Still Source)

**Status:** ready-for-agent

**Spec:** `../spec.md`, user stories 18, 19, 24

- [ ] Reveal, Wave, Shimmer, Rain and no Effect can be chosen, one at a time
- [ ] Shimmer ends exactly where it begins
- [ ] Reveal and Rain complete the picture, hold it for about 2 seconds, then restart
- [ ] Shimmer and Rain give identical ASCII Frames for identical inputs
- [ ] A visitor who starts paused for reduced motion sees a complete picture for every Effect
- [ ] With no Effect, a Still Source shows a still ASCII Frame
- [ ] Core tests cover each Effect's loop length, and its seam or hold
