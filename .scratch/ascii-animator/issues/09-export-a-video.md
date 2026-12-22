# 09: Export a video

**What to build:** A visitor exports the Animation as a video. If their browser cannot make one, they see why and can still use GIF.

**Blocked by:** 08 (Export a GIF)

**Status:** done

**Spec:** `../spec.md`, user stories 34, 40

- [x] The video covers exactly one loop at 30 frames per second with a 1080-pixel long side, keeping the Source's proportions
- [x] MP4 is used when the device can encode it, and WebM otherwise
- [x] Support is tested at runtime, not guessed from the browser's name
- [x] With neither available, the button is disabled with a short reason
- [x] Progress, cancelling and failure behave as they do for GIF
- [x] The exported file plays outside the browser
