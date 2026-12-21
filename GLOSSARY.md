# img-ascii

Turns a person's own images into animated ASCII art that they can watch and take away.

## Language

### Input

**Source**:
The visual a person supplies to be turned into ASCII art.
_Avoid_: Upload, input, file

**Still Source**:
A Source with a single picture and no motion of its own.
_Avoid_: Static image, photo

**Moving Source**:
A Source that already contains motion as a sequence of pictures.
_Avoid_: Animated image, clip

**Sample**:
A Source bundled with the product, shown so a visitor sees an Animation before supplying anything.
_Avoid_: Demo, example, placeholder

### Output

**ASCII Frame**:
One picture expressed as a grid of characters, each with a colour.
_Avoid_: Text image, ASCII output

**Animation**:
The sequence of ASCII Frames a person watches and takes away, whatever the origin of its motion.
_Avoid_: Video, playback

**Effect**:
Motion invented by the product and applied to ASCII Frames, as opposed to motion already in the Source.
_Avoid_: Filter, transition, animation style

**Character Set**:
The ordered characters an ASCII Frame may use, from visually lightest to heaviest.
_Avoid_: Ramp, palette, font

**Density**:
The number of character columns in an ASCII Frame; more columns means finer detail.
_Avoid_: Resolution, size, quality

### Effects

An Animation has at most one Effect.

**Reveal**:
The Effect in which characters type or scramble into place until the picture is complete.
_Avoid_: Typewriter, intro

**Wave**:
The Effect in which a ripple travels through the picture.
_Avoid_: Ripple, distortion

**Shimmer**:
The Effect in which characters flicker between others of similar visual weight.
_Avoid_: Noise, flicker, glitch

**Rain**:
The Effect in which falling columns of characters expose the picture.
_Avoid_: Matrix, waterfall

### Colour

**Source Colour**:
The colour mode in which each character takes its colour from the matching area of the Source. It is the default.
_Avoid_: Full colour, RGB mode

**Single Colour**:
The colour mode in which every character shares one colour.
_Avoid_: Monochrome, terminal mode, black and white
