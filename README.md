# lyrics-animation

A [Claude Code](https://claude.com/claude-code) skill that turns a song and its lyrics into a hand-drawn, glowing lyric video you can lay over your own footage in CapCut or any editor with a Screen blend mode.

![Example frames](example/preview.png)

Letters draw on, fill with light and fade out, with gold stars around each line. Output is 1920x1080 at 30 fps.

## Install

```bash
git clone https://github.com/beneru/lyrics-animation ~/.claude/skills/lyrics-animation
cd ~/.claude/skills/lyrics-animation
npm install && npm run setup
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

You also need ffmpeg, Node 18+ and Python 3.9+. The first timing run downloads a speech model of about 480 MB.

Then ask Claude Code something like: *make a lyrics animation for song.wav, here are the lyrics*.

## Try it without Claude

```bash
npm run example     # writes example.mp4 from the made-up lyrics in example/
```

With your own song:

```bash
.venv/bin/python scripts/timing.py song.wav lyrics.txt -o timing.json --lang en
node scripts/render.cjs --timing timing.json --sheet sheet.png                     # proofread
node scripts/render.cjs --timing timing.json --audio song.wav --out lyrics.mp4     # render
```

## Use it in CapCut

1. Put the lyric video on the track above your footage, starting at 0:00.
2. Change its **Blend** mode from Normal to **Screen**. The black disappears.
3. Do not use chroma key, and mute one copy of the song.

Over very bright shots the text looks pale. Darken those shots, or render with `--mode blue` and use chroma key instead. That version has solid letters with no glow, so it keys cleanly.

## Limits

- Automatic timing on sung audio is a first draft. On the one 46-line song it was measured on, 36 lines started within 0.4 s of the hand-corrected times. Lines the script is unsure about are marked `CHECK`; listen and fix them in `timing.json`. Expect many marks: it flags good lines too, and can still miss a wrong one.
- The included font covers Latin letters. Other scripts need another font.
- Only use songs and lyrics you have the right to use.

## Credits

Font: [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) by Patrick Wagesreiter, under the [SIL Open Font License](scripts/fonts/OFL.txt).
