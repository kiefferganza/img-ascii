# 05: Animate a GIF

**What to build:** A visitor supplies an animated GIF and sees its own motion as ASCII art, then can add any Effect on top.

**Blocked by:** 04 (Add the remaining Effects)

**Status:** ready-for-agent

**Spec:** `../spec.md`, user stories 9, 21, 22, 25

- [ ] An animated GIF plays with its own frame timing
- [ ] GIFs that store only the changed part of each picture display correctly
- [ ] A Moving Source starts with no Effect
- [ ] Every Effect works on a Moving Source and is timed to fit its length
- [ ] A Moving Source too short for the chosen Effect repeats whole times until the loop lasts at least about 4 seconds
- [ ] A GIF with a single picture is treated as a Still Source
- [ ] Core tests cover Effect timing and repetition on Moving Sources
- [ ] Works in Safari versions without built-in GIF decoding
