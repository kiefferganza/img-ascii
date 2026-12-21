# Run entirely in the browser

Reading a Source, converting it, animating it and exporting it all happen in the visitor's browser; there is no server, and a Source never leaves the device. We chose this for privacy, zero processing cost and instant feedback from the controls.

## Considered Options

- **Server-side conversion and export**: would give identical results on every device, but costs money per use, adds upload waits and requires handling people's images.
- **Browser app with stored share links**: would make Animations easier to pass on, but needs image storage and breaks the promise that a Source stays on the device.

## Consequences

- There are no share links and no saved work. People share by exporting, and a refresh starts over.
- Video export depends on what the browser can encode, so it must be checked at runtime and may be unavailable.
- Source length and export size are capped to suit a phone's memory and speed.
