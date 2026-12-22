---
name: lyrics-animation
description: Make a full-length animated lyric video (hand-drawn letters that draw on, glow and fade, with gold stars) to lay over someone's own footage in CapCut or another editor. Use when the user gives a song and its lyrics and asks for a lyric video, lyrics animation, lyric overlay, karaoke-style text, or lyrics on a black, green, blue or transparent background, or when a lyric overlay leaves a green rim after chroma key.
owner: creative
---

# Lyrics Animation

> Built on 2026-12-22 from one finished 4:22 Christmas song that worked in CapCut.

Turns a song plus its exact lyrics into a 1920x1080, 30 fps overlay video.

## Inputs needed
- The song file (required).
- The exact lyrics (required). Use them word for word. Leave out singer names and section labels.
- A title and when it shows (optional).
- The editor and what the footage looks like (optional). This decides the background.

## Pick the background

| Mode | Looks like | In the editor | Weak spot |
|---|---|---|---|
| `black` (default) | Soft glow and fades | Blend mode **Screen**, no chroma key | Text turns pale over snow, white shirts, bright sky |
| `blue` | Solid gold letters, dark outline, no glow | Chroma key, pick the blue | No glow; exits by shrinking, not fading |
| `green` | Same as blue | Chroma key, pick the green | Can leave a green rim; strong keying eats the yellow |

Glow and fades are half-transparent, so on green or blue they mix with the background and leave
a coloured rim. That is why only `black` has them. Do not offer a transparent video by default:
a full song was 2.5 GB, and it showed hard round shapes instead of a soft glow for the user.

## Setup (once)
Needs ffmpeg, Node 18+ and Python 3.9+. Run from this folder:
```bash
npm install && npm run setup
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```
To use a browser that is already installed, skip `npm run setup` and set `CHROME_PATH`.
The first timing run downloads the speech model (about 480 MB for `small`).

## Steps
Keep the user's files in their project folder, not in this one.

1. **Write `lyrics.txt`**, one sung line per line. See `example/lyrics.txt`.
   - `# note` is ignored.
   - `[red] text` uses the red palette. The default is yellow.
   - `@ 4.0 12.5 [red] ^P~PER L|GHTS` is a title with fixed start and end seconds.
     In titles, `^` makes the next letter big, `~` draws a tree for A, `|` draws a candle for I.
2. **Time it:**
   ```bash
   .venv/bin/python scripts/timing.py SONG lyrics.txt -o timing.json --lang tl
   ```
   Set `--lang` to the song's language. It takes about as long as the song or longer on a laptop, so run
   it in the background. Lines marked `CHECK` are the least certain; good lines get marked too.
3. **Check the timing.** This is a first draft: on the one song measured, 36 of 46 lines were within
   0.4 s. Lines that open with a repeated word ("Sabay-sabay") were the worst. Fix `in` and `out` (seconds) in `timing.json` by hand. `in` is 0.3 s before
   the line is sung. Running step 2 again overwrites these fixes.
4. **Proofread every line** against the lyrics the user gave:
   ```bash
   node scripts/render.cjs --timing timing.json --sheet sheet.png
   ```
5. **Send a short test first**, about 20 seconds, and have the user try it in their editor:
   ```bash
   node scripts/render.cjs --timing timing.json --audio SONG --start 10 --end 30 --out test.mp4
   ```
6. **Render the full song:**
   ```bash
   node scripts/render.cjs --timing timing.json --audio SONG --out lyrics-black.mp4
   ```
   Run it in the background. `--jobs 3` suits a laptop with 8 threads.
7. **Tell the user how to use it.** For `black` in CapCut: put it on the track above the video at 0:00,
   change Blend from Normal to Screen, skip chroma key, mute one copy of the song.

If the editor has no Screen blend, export the footage without lyrics and burn them in:
```bash
ffmpeg -i footage.mp4 -i lyrics-black.mp4 -filter_complex \
 "[0:v]scale=1920:1080,fps=30,format=gbrp[a];[1:v]format=gbrp[b];[a][b]blend=all_mode=screen:shortest=1,format=yuv420p" \
 -map 0:a? -c:a copy -crf 16 final.mp4
```

## Done means
- Every line on the sheet matches the supplied lyrics, with nothing cut off.
- The script reports the expected frame count and "plays through cleanly".
- The user has heard the timing against the song, or you told them it has not been checked by ear.
- You looked at frames of the finished file. For `black`, try it over a bright shot as well.

## Never
- Change, correct or complete the lyrics without asking.
- Say it works in the user's editor before they have tried it.
- Publish the song, its lyrics or its timing file without the user's permission.

## Changing the look
`scripts/glow.js` draws `black`; `scripts/clean.js` draws `blue` and `green`. Colours are in `PAL`,
the text height is `YB`, and the font is loaded in `setup`. A replacement font must contain every
letter in the lyrics.
