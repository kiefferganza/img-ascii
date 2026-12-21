# ASCII animator, version one

Status: ready-for-agent

Terms follow `GLOSSARY.md`. Decision record: `docs/adr/0001-run-entirely-in-the-browser.md`.

## Problem Statement

Someone has a picture, GIF or short video and wants to see it as ASCII art that moves, then share it. A still block of characters loses the appeal, and a portfolio visitor will only give the page a few seconds before deciding whether it is worth their attention.

## Solution

A web page that is already showing an animated Sample when it opens. The visitor drops in their own Source, watches it become an Animation at once, adjusts six live controls, and takes the result away as a video, a GIF or copied text. Everything runs in the browser, so the Source never leaves their device.

## User Stories

### Arriving

1. As a visitor, I want to see a moving Animation as soon as the page opens, so that I understand the product without supplying anything.
2. As a visitor, I want to choose between several Samples, so that I can explore without finding my own image.
3. As a visitor, I want an obvious place to supply my own Source, so that I know what to do next.
4. As a visitor on a phone, I want the page, controls and playback to work on my screen, so that a portfolio link opened there still impresses.
5. As a visitor sensitive to motion, I want to start on a still, complete ASCII Frame with a play button, so that nothing moves until I ask.

### Supplying a Source

6. As a visitor, I want to drop a file onto the page, so that supplying a Source is quick.
7. As a visitor, I want to pick a file with a button, so that I can supply a Source on a phone or by keyboard.
8. As a visitor, I want to use PNG, JPEG and WebP images, so that my usual pictures work.
9. As a visitor, I want to use animated GIFs, so that clips I already have become ASCII.
10. As a visitor, I want to use MP4 and WebM videos, so that I can use footage I recorded.
11. As a visitor with a long Moving Source, I want the first 10 seconds used with a clear notice, so that I get a result rather than a rejection.
12. As a visitor with a long Moving Source, I want to choose where the 10 seconds start, so that I can use the best part.
13. As a visitor with a transparent image, I want transparent areas left blank, so that my chosen background shows through.
14. As a visitor whose file cannot be read, I want a plain explanation while the current Animation stays in place, so that I can try another file.
15. As a visitor, I want to know my Source stays on my device, so that I feel safe using personal pictures.

### Watching

16. As a visitor, I want characters to take the Source's colours by default, so that the picture stays recognisable.
17. As a visitor, I want the Animation to keep the Source's proportions, so that nothing looks stretched.
18. As a visitor, I want Wave and Shimmer to loop with no visible seam, so that the Animation feels endless.
19. As a visitor, I want Reveal and Rain to hold the finished picture before restarting, so that I can take it in.
20. As a visitor with a Still Source, I want an Effect already applied, so that my picture moves immediately.
21. As a visitor with a Moving Source, I want no Effect at first, so that I see my own motion clearly.
22. As a visitor with a very short GIF, I want it repeated until the chosen Effect fits, so that the Effect is readable.
23. As a visitor, I want to pause and resume, so that I can study or copy one ASCII Frame.

### Adjusting

24. As a visitor, I want to choose Reveal, Wave, Shimmer, Rain or no Effect, so that I control how the Animation moves.
25. As a visitor, I want to use any Effect on any Source, so that the controls behave the same for every file.
26. As a visitor, I want to change the speed, so that the motion suits the picture.
27. As a visitor, I want to change the Density, so that I can trade fine detail for bold characters.
28. As a visitor, I want to choose from four Character Sets, so that I can change the texture.
29. As a visitor, I want to type my own characters, so that the art can use a name or symbols I like.
30. As a visitor, I want my characters ordered by visual weight for me, so that any input gives a readable picture.
31. As a visitor, I want to switch to Single Colour and pick the colour, so that I can get the classic look.
32. As a visitor, I want to change the background colour, so that the art suits where I will use it.
33. As a visitor, I want every change to appear immediately, so that I can experiment.

### Taking it away

34. As a visitor, I want to export a video, so that I can share a sharp, small file.
35. As a visitor, I want to export a GIF, so that I can use the Animation where video is not accepted.
36. As a visitor, I want to copy the current ASCII Frame as text, so that I can paste it into a message or code.
37. As a visitor, I want exports to match what I see, so that there are no surprises.
38. As a visitor, I want to see export progress, so that I know it is working.
39. As a visitor, I want to cancel an export, so that I am not stuck waiting.
40. As a visitor whose browser cannot make video, I want the video button disabled with a reason, so that I know to use GIF.
41. As a visitor whose export fails, I want a plain explanation with my settings kept, so that I can try again.

### Access

42. As a keyboard user, I want to reach and operate everything, so that I do not need a mouse.
43. As a screen reader user, I want named controls, a described Animation and announced progress and errors, so that I can follow what is happening.

## Implementation Decisions

### Architecture

- Vite, React and TypeScript, built as a static site with no server.
- Four parts:
  - **Source reading** turns a file into timed pictures and applies the 10-second limit.
  - **Animation core** turns timed pictures and settings into ASCII Frames.
  - **Rendering** draws an ASCII Frame to a canvas.
  - **Export** walks the Animation from start to end and encodes it.
- React handles controls and page state only. The Animation core does not depend on React, the page or the canvas.
- The Animation core exposes one main operation: given timed pictures, settings and a moment in time, return the ASCII Frame for that moment. It also reports the loop length. The same inputs always return the same ASCII Frame, including for Shimmer and Rain, whose randomness is seeded.
- Live playback and export both use that operation, which is what makes exports match the screen.

### Conversion

- Characters are chosen by brightness only. The choice sits behind its own boundary so edge matching can be added later.
- Sampling accounts for characters being taller than they are wide, so proportions hold.
- Brightness maps to visual weight according to the background: on a dark background bright areas get heavier characters, and on a light background dark areas do.
- Transparent areas are always blank, even if the Character Set has no space.
- Character Set presets: classic ASCII, block shades, binary and minimal dots.
- Custom characters are de-duplicated and sorted by measured visual weight. While the field holds nothing usable, the last valid Character Set stays active.
- Default Density is lower on small screens.

### Effects and timing

- An Animation has at most one Effect. Still Sources start with Wave and Moving Sources start with none.
- Wave and Shimmer end exactly where they begin. Reveal and Rain complete the picture, hold for about 2 seconds, then restart.
- With a Still Source, the Effect sets the loop length. With a Moving Source, the source's length sets it and the Effect is timed to fit.
- If a Moving Source is too short for the chosen Effect, it repeats whole times until the loop lasts at least about 4 seconds.
- Speed scales the whole Animation, including motion from a Moving Source.
- A reduced-motion visitor starts paused on a complete ASCII Frame, never on a partly built Reveal or Rain.

### Reading Sources

- GIFs are decoded with a small library, because Safari only gained built-in decoding in 27.3.
- Videos are read with Mediabunny. Sound is dropped.
- Only the chosen 10 seconds of a Moving Source are decoded, to limit memory use.

### Export

- Video is MP4 at 30 frames per second with a 1080-pixel long side. It falls back to WebM when MP4 encoding is unavailable, and is disabled with a reason when neither works. Support is tested at runtime, not guessed from the browser's name.
- GIF is 15 frames per second with a 640-pixel long side.
- Both cover exactly one loop, use a solid background and keep the Source's proportions.
- Both show progress, can be cancelled and leave the page responsive.
- Text copy takes the ASCII Frame on screen, without colour.

### Interface

- Quiet dark studio look: neutral dark page, dominant art, small monospaced controls.
- Six controls: Effect, speed, Density, Character Set, colour mode and background colour. Playback has pause and play.
- Nothing is saved between visits.

### Samples and hosting

- Three or four public-domain Samples: a portrait, a high-contrast object, a landscape and a short moving clip. Each one's origin and licence is checked and recorded in the repo.
- Hosted on Vercel with a public GitHub repo. Creating or publishing either needs the owner's approval at that point.

## Testing Decisions

- A good test supplies input and checks what a visitor would notice. It does not check internal calls or structure.
- **Main seam: the Animation core's single operation.** Tests supply small hand-made pictures and settings, then check the returned ASCII Frames and loop length. They cover:
  - brightness, background direction, transparency and proportions
  - custom Character Set handling
  - each Effect on both kinds of Source
  - matching loop seams for Wave and Shimmer, and the hold for Reveal and Rain
  - repetition of short Moving Sources
  - identical output for identical inputs
- **Second seam: the page in a real browser.** One test supplies an image, sees an Animation and exports it. It exists because file reading, canvas drawing and encoding cannot be proved at the first seam.
- The 10-second limit is tested through source reading with a long and a short Moving Source.
- There are no pixel-by-pixel interface checks.
- There is no prior art: this is the first code in the repo.

## Acceptance

- A Sample is moving within 2 seconds of opening the page on a normal connection.
- Default settings play at 30 or more frames per second on a mid-range phone.
- All three exports work in current Chrome, Safari and desktop Firefox. Where a device cannot encode video, the page says so and GIF still works.
- Everything works by keyboard.

## Out of Scope

- Webcam input
- Pointer-driven Effects
- Combining Effects
- Edge-matched characters
- Sound
- Share links, accounts and saved work
- Export as HTML or a PNG of one ASCII Frame
- Export size and quality settings
- HEIC images
- Video export in browsers that cannot encode it, such as Firefox on Android

## Further Notes

- Browser support, checked 2026-12-22 against MDN data: video encoding is in Chrome 94+, desktop Firefox 130+ and Safari 16.4+. Which formats each device can encode varies.
- Mediabunny is licensed MPL-2.0.
- Exact defaults for Density and speed are tuned by eye during the build.
