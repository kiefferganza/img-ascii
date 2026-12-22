# 06: Animate a video

**What to build:** A visitor supplies an MP4 or WebM and sees it as ASCII art. For any Moving Source over 10 seconds, the first 10 are used with a clear notice, and a slider chooses a different start.

**Blocked by:** 05 (Animate a GIF)

**Status:** done

**Spec:** `../spec.md`, user stories 10, 11, 12

- [x] MP4 and WebM videos play as ASCII art without sound
- [x] Phone videos recorded in portrait appear the right way up
- [x] A Moving Source over 10 seconds uses its first 10 seconds and says so
- [x] A slider moves the start point, and appears only when the Source is over the limit
- [x] The limit and slider also apply to GIFs
- [x] Only the chosen part is decoded
- [x] A video the browser cannot decode shows a plain message and the current Animation stays
- [x] Source reading tests cover a Moving Source over the limit and one under it
