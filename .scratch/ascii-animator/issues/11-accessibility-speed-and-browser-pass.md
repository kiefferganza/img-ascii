# 11: Accessibility, speed and browser pass

**What to build:** Everyone can use the page, and every acceptance condition in the spec is measured and recorded.

**Blocked by:** 07 (Copy an ASCII Frame as text), 09 (Export a video), 10 (Final look and Samples)

**Status:** ready-for-human

**Spec:** `../spec.md`, user stories 42, 43

- [x] Everything can be reached and operated by keyboard, with visible focus
- [x] Controls have names, the Animation has a description, and progress and errors are announced
- [x] A Sample is moving within 2 seconds on a simulated normal connection
- [x] Default settings play at 30 or more frames per second on a mid-range phone; if only a simulated slow device was used, the result is recorded as an estimate
- [ ] All three exports are checked in current Chrome, Safari and desktop Firefox, and any unsupported video export is explained on the page
- [x] Results are recorded under Comments in this ticket, including anything not checked

## Comments

### What a person still has to check

1. **Safari app** (macOS and iPhone): the page opens moving, all three exports work, and focusing Colour mode or the custom characters does not zoom on an iPhone.
2. **Desktop Firefox:** everything. Nothing was run in it.
3. **A real mid-range phone:** play Van Gogh with Shimmer, the heaviest combination. The frame rates below are estimates.
4. **A screen reader** (VoiceOver or NVDA): start, progress, success, cancelling and failure of an export. Only the page's structure and live regions were checked, not speech.
5. Moving the window between a Retina and an ordinary screen in Safari.

### Conditions

2026-12-22, Apple M5, macOS 26.2, production build. Chrome was the installed one, headless. Scripts were kept out of the repo.

### Time until the Sample is moving

Navigation start to the third ASCII Frame. 10 runs each, a new browser and an empty cache every time, gzip from a local server. DevTools network throttling was used.

| Connection | Desktop, median (range) | Phone screen, CPU 4x slower |
| --- | --- | --- |
| 10 Mbps down, 40 ms round trip | 402 ms (399 to 414) | 467 ms (458 to 484) |
| Fast 3G: 1.6 Mbps, 150 ms | 1816 ms (1799 to 1821) | 1836 ms (1826 to 1848) |

About 238 KB arrives by then, and download time is what limits it. A local server leaves out DNS, TCP and TLS, which add about three round trips: 0.12 s on the normal connection, still far under 2 seconds, and 0.45 s on Fast 3G, which would then be over it.

First load, gzip: JavaScript 77 KB, CSS 2.4 KB, HTML 0.6 KB, plus the first Sample (125 KB) and thumbnails. The GIF reader (3 KB) and video reader (73 KB) load only when needed. The video worker (66 KB) loads after the Source is read, to test support.

### Frame rate on a phone: ESTIMATE

390 by 844 at pixel ratio 3, default settings (Density 72). 2 seconds, 102 to 120 frames, for each of all five Samples with all four Effects. Main-thread time per frame is a mean.

| CPU | Worst Sample and Effect | Frames per second | `frameAt` | `drawFrame` |
| --- | --- | --- | --- | --- |
| 4x slower | Van Gogh, Shimmer | 60 | 0.5 ms | 6.7 ms |
| 6x slower | Van Gogh, Shimmer | 51 | 1.2 ms | 10.5 ms |
| 6x slower | every other Sample | 60 | up to 0.6 ms | up to 6.6 ms |

- 60 is the screen's limit. The main thread's `fillText` calls limit the 6x result.
- CPU slowdown does not slow painting outside the main thread. Forcing the painting to finish took about 2.1 ms at full speed. If that were also 6 times slower and nothing overlapped, the worst case would be about 24 ms, or 41 frames per second.
- Every estimate is over 30, so `drawFrame` was left alone.

### A very tall Source

A 20 by 2000 PNG, median of 5 exports at Density 120: video 0.5 s, GIF 0.13 s. It no longer hangs. For comparison, 800 by 600: video 1.0 s, GIF 0.7 s.

### Defects fixed

- Starting an export lost the keyboard focus. The button now keeps it, and it returns there from Cancel.
- Exports now announce their start, their end and cancelling. Progress is announced at most every 5 seconds.
- In a low window, a scrollbar is now always visible in Chrome and Safari, and progress and messages scroll into view.
- Control edges were 1.45 to 1 against the page, and slider tracks about 2 to 1. Both are now at least 3 to 1.
- With forced colours, sliders and progress were invisible and the chosen options looked like the others.
- Colour mode is now 16 px on a 320 px screen, and still shows its text.
- The art sharpens after a move between screens in browsers without `device-pixel-content-box`, WebKit included. The test sends the browser's signal itself, because Chrome's emulation does not.

### Judged fine as it was

- **Arrow keys in the Sample chooser** load each Sample passed. That is how radio buttons work, loads passed over are aborted, and the last one wins.
- **Headings and landmarks:** one `h1`, one `main`, and named regions and groups. The credits are inside `main`, so they are not a landmark of their own.
- Text contrast is over 4.5 to 1. Disabled buttons are exempt.
- Reduced motion starts paused, Pause is always shown, and 200% zoom works without sideways scrolling.

### Browsers

| | Result |
| --- | --- |
| Chrome | Pass: all three exports, all end-to-end tests |
| WebKit 21623.1.14.11.9 through WKWebView. This is Safari's engine, **not the Safari app** | Pass: first Sample moves, PNG, JPEG, GIF and MP4 input, all four Effects, pause, copy, two GIF and two video exports. The files were opened in Chrome: H.264 MP4 at 1080 by 810 lasting 4 s, and looping GIFs |
| Safari app | NOT CHECKED |
| Firefox | NOT CHECKED: not installed |

Risks in Firefox, from reading the code:

- It needs version 130 on a desktop for video export. Mediabunny notes that Firefox may claim it can encode and then fail. The page would show the failure message, and GIF would still work.
- `Intl.Segmenter` runs when the page loads, so nothing appears before version 125. `:has()` needs 121.
- Strict fingerprinting protection changes pixels read from a canvas, which would spoil the art.
- On a Mac the panel's scrollbar may stay hidden, because the fix uses a style only Chrome and Safari have.

### Known and left

- In WebKit, zooming the page does not change the reported pixel ratio, so the art is a little soft above 100%. The page has no reliable way to know.
