# img-ascii

Turn an image, GIF or short video into animated ASCII art, then export it as a video, a GIF or text.

**[Try it: img-ascii.vercel.app](https://img-ascii.vercel.app)**

![A ringed planet drawn in coloured characters, beside the controls](docs/screenshot.png)

Everything runs in your browser. Your files never leave your device.

## What it does

- Opens images, GIFs and videos. From a longer video or GIF, you choose which 10 seconds to use.
- Animates a still picture with an Effect: Reveal, Wave, Shimmer or Rain. GIFs and videos keep their own motion, and can take an Effect too.
- Lets you change the speed, density, colours, background and characters, including your own.
- Exports a looping GIF or a video, or copies the current frame as text.

Video export needs a browser that can encode video. Where it can't, the page says so, and GIF export still works. Chrome is tested. Safari's engine has been checked but not the Safari app itself, and Firefox has not been checked.

## Run it

You need a current version of Node.js.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests |
| `npm run test:e2e` | Runs the browser tests, using your installed Google Chrome |
| `npm run typecheck` | Checks the types |
| `npm run build` | Builds the site into `dist` |

## How it works

One function, `createAnimation(source, settings)`, describes the whole animation. Ask it for any moment and it returns the characters and colours to draw. The live preview and the exports both use it, so an export matches what you see.

| Folder | Contents |
| --- | --- |
| `src/core` | The animation itself, with no browser or React code |
| `src/source` | Reading images, GIFs and videos |
| `src/render` | Drawing characters on a canvas |
| `src/export` | Making GIFs and videos in a worker |
| `src/ui` | The page |

[GLOSSARY.md](GLOSSARY.md) defines the terms used in the code. [docs/adr](docs/adr) records why everything runs in the browser.

## Samples

The sample pictures are public domain or CC0, apart from the planet, which was drawn for this project. [docs/samples.md](docs/samples.md) lists the sources.
