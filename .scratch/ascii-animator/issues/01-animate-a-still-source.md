# 01: Animate a Still Source

**What to build:** A visitor opens the page to a Sample already moving as ASCII art. They drop in or pick their own PNG, JPEG or WebP and see it at once in Source Colour with Wave applied. This ticket also sets up the project and establishes the Animation core's single operation: timed pictures, settings and a moment in time in, one ASCII Frame out.

**Blocked by:** None (can start immediately)

**Status:** done

**Spec:** `../spec.md`, user stories 1, 3, 6, 7, 8, 13, 14, 15, 16, 17, 20

- [x] The page opens with one bundled still Sample animating with Wave
- [x] A PNG, JPEG or WebP can be supplied by dropping it on the page or with a file button
- [x] Characters are chosen by brightness and take the Source's colours
- [x] The Animation keeps the Source's proportions, allowing for characters being taller than wide
- [x] Transparent areas are blank
- [x] Wave ends exactly where it begins
- [x] An unreadable file shows a plain message and the current Animation stays
- [x] The page states that the Source stays on the device
- [x] The Animation core has no dependency on React, the page or the canvas, and returns the same ASCII Frame for the same inputs
- [x] Core tests cover brightness, transparency, proportions and the Wave seam
- [x] A browser test supplies an image and sees an Animation

## Comments

The bundled Sample is an original drawn for this repo. Ticket 10 replaces it with licence-checked public-domain Samples.
