#!/usr/bin/env python3
"""Match exact lyrics to a sung recording and write timing.json.

usage: python timing.py SONG LYRICS -o timing.json [--lang tl] [--model small]

Lyrics file, one sung line per line:
  # note                     ignored
  Plain lyric line           timed automatically
  [red] Lyric line           same, in another palette (yellow, red)
  @ 4.0 12.5 [red] ^MY T|TLE title with fixed start and end seconds
"""
import argparse, difflib, json, re, sys, unicodedata

LEAD = 0.3    # start drawing this long before the line is sung
FADE = 0.3    # exit animation length
HOLD = 1.5    # longest hold after the last word


def norm(s):
    s = unicodedata.normalize("NFKD", s.casefold())
    return "".join(c for c in s if c.isalnum())


def split_words(s):
    return [w for w in re.split(r"[\s\-\u2010-\u2015]+", s) if norm(w)]


def sim(a, b):
    return difflib.SequenceMatcher(None, a, b).ratio()


def parse(path):
    items = []
    for no, raw in enumerate(open(path, encoding="utf-8"), 1):
        s = raw.strip()
        if not s or s.startswith("#"):
            continue
        item = {"pal": "yellow"}
        if s.startswith("@"):
            m = re.match(r"@\s*([\d.]+)\s+([\d.]+)\s+(.+)", s)
            if not m or float(m[1]) >= float(m[2]):
                sys.exit(f"{path}:{no}: titles look like '@ START END TEXT', with START before END")
            item.update({"title": 1, "in": float(m[1]), "out": float(m[2])})
            s = m[3]
        m = re.match(r"\[(\w+)\]\s*(.+)", s)
        if m:
            if m[1] not in ("yellow", "red"):
                sys.exit(f"{path}:{no}: unknown palette [{m[1]}]")
            item["pal"], s = m[1], m[2]
        item["text"] = s
        if not item.get("title") and not split_words(s):
            sys.exit(f"{path}:{no}: no words to match")
        items.append(item)
    return items


def align(lines, heard):
    """Global alignment of lyric words to heard words. One result per line."""
    A = [(i, norm(w)) for i, l in enumerate(lines) for w in split_words(l)]
    B = [(s, e, norm(p)) for s, e, w in heard for p in split_words(w)]
    N, M, gap = len(A), len(B), -0.35
    D = [[0.0] * (M + 1) for _ in range(N + 1)]
    T = [[0] * (M + 1) for _ in range(N + 1)]
    for i in range(1, N + 1):
        D[i][0], T[i][0] = i * gap, 1
    for j in range(1, M + 1):
        D[0][j], T[0][j] = j * gap * 0.5, 2
    for i in range(1, N + 1):
        for j in range(1, M + 1):
            D[i][j], T[i][j] = max(
                (D[i-1][j-1] + sim(A[i-1][1], B[j-1][2]) * 2 - 0.9, 0),
                (D[i-1][j] + gap, 1), (D[i][j-1] + gap, 2))
    hit, i, j = {}, N, M
    while i or j:
        k = T[i][j]
        if k == 0:
            i, j = i - 1, j - 1
            if sim(A[i][1], B[j][2]) >= 0.5:
                hit[i] = B[j]
        elif k == 1:
            i -= 1
        else:
            j -= 1
    out = []
    for li in range(len(lines)):
        ix = [k for k, (q, _) in enumerate(A) if q == li]
        h = [k for k in ix if k in hit]
        out.append({"start": hit[h[0]][0], "end": hit[h[-1]][1], "anchor": hit[h[0]][1], "missed": h[0] - ix[0],
                    "cov": len(h) / len(ix)} if h else None)
    return out


def usable(r):
    return bool(r) and r["cov"] >= 0.5


def choose(cands):
    """Pick one start from several passes over the same line.

    After a pause the model stretches the first word back into the silence, so its start
    is often early while its end is steady. Keep the passes that agree on that end, then
    take the latest start among them.
    """
    if not cands:
        return None, ["not heard, time is a guess"]
    whole = [c for c in cands if not c["missed"]]
    if not whole:
        c = max(cands, key=lambda c: c["cov"])
        return (max(0, c["start"] - 0.25 * c["missed"]), c["end"]), [f"first {c['missed']} word(s) not heard"]
    near = lambda c: [d for d in whole if abs(d["anchor"] - c["anchor"]) <= 0.25]
    group = near(max(whole, key=lambda c: (len(near(c)), c["cov"])))
    why = [] if len(group) > 1 else ["only one pass supports this time"]
    starts = [c["start"] for c in group]
    if max(starts) - min(starts) > 0.4:
        why.append(f"start could be {min(starts):.2f} to {max(starts):.2f}")
    if min(c["anchor"] - c["start"] for c in group) > 0.9:
        why.append("long first word, may start later")
    return (max(starts), max(c["end"] for c in group)), why


def spread(spans, floors, total):
    """Fill lines with no time by sharing out the gap between their neighbours."""
    spans, k = list(spans), 0
    while k < len(spans):
        if spans[k]:
            k += 1
            continue
        j = k
        while j < len(spans) and not spans[j]:
            j += 1
        lo = max(spans[k-1][1] if k else 0, floors[k])
        hi = spans[j][0] if j < len(spans) else total
        step = max(0, hi - lo) / (j - k)
        for n in range(k, j):
            spans[n] = (lo + step * (n - k), lo + step * (n - k + 1))
        k = j
    return spans


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("song"); ap.add_argument("lyrics")
    ap.add_argument("-o", "--out", default="timing.json")
    ap.add_argument("--lang", help="language code such as en or tl (default: detect)")
    ap.add_argument("--model", default="small", help="faster-whisper model name or folder")
    ap.add_argument("--threads", type=int, default=4)
    a = ap.parse_args()

    items = parse(a.lyrics)
    sung = [q for q in items if not q.get("title")]
    if not sung:
        sys.exit("no sung lines found in the lyrics file")

    from faster_whisper import WhisperModel, decode_audio
    audio = decode_audio(a.song, sampling_rate=16000)
    total = len(audio) / 16000
    model = WhisperModel(a.model, device="cpu", compute_type="int8", cpu_threads=a.threads)

    def listen(s, e, prompt=None):
        seg, info = model.transcribe(audio[int(s * 16000):int(e * 16000)], language=a.lang, beam_size=5,
                                     word_timestamps=True, initial_prompt=prompt,
                                     condition_on_previous_text=False)
        words = [(w.start + s, w.end + s, w.word.strip()) for g in seg for w in (g.words or [])]
        return words, info.language

    print(f"pass 1: whole song ({total:.0f} s)", flush=True)
    heard, lang = listen(0, total)
    a.lang = a.lang or lang
    texts = [q["text"] for q in sung]
    floors, floor = [], 0.0    # a line cannot start before a title listed above it has ended
    for q in items:
        if q.get("title"):
            floor = q["out"]
        else:
            floors.append(floor)
    first = align(texts, heard)
    if not any(usable(r) for r in first):
        sys.exit("none of the lyrics were recognised; check --lang and the lyrics file")

    # Listen again to two lines at a time, telling the model what to expect. The windows
    # are shifted by one line in pass 3, so each line is heard in two different contexts.
    heard_by = [[r] if usable(r) else [] for r in first]
    for off in (0, 1):
        print(f"pass {off + 2}: checking pairs of lines", flush=True)
        spans = spread([choose(c)[0] for c in heard_by], floors, total)
        for i in range(-off, len(sung), 2):
            g = [k for k in (i, i + 1) if 0 <= k < len(sung)]
            s, e = max(0, spans[g[0]][0] - 1.4), min(total, spans[g[-1]][1] + 1.5)
            if e - s < 1:
                continue
            words, _ = listen(s, e, " ".join(texts[k] for k in g))
            for k, r in zip(g, align([texts[k] for k in g], words)):
                if usable(r):
                    heard_by[k].append(r)

    picks = [choose(c) for c in heard_by]
    for q, (_, why), (s, e) in zip(sung, picks, spread([p for p, _ in picks], floors, total)):
        q["_s"], q["_e"], q["_why"] = s, e, list(why)

    review = []
    for k, q in enumerate(sung):
        q["in"] = max(0, q["_s"] - LEAD)
        if k and q["in"] < sung[k-1]["in"] + 0.5:
            q["_why"].append("too close to the line before it")
            q["in"] = sung[k-1]["in"] + 0.5
    items.sort(key=lambda q: q["in"])
    for k, q in enumerate(items):
        if q.get("title"):
            continue
        out = q["_e"] + HOLD
        if k + 1 < len(items):
            out = min(out, items[k+1]["in"] - FADE)
        q["out"] = max(q["in"] + 0.2, out)

    for n, q in enumerate(items, 1):
        q["in"], q["out"] = round(q["in"], 2), round(q["out"], 2)
        why = q.get("_why", [])
        print(f"{n:3} {q['in']:7.2f} {q['out']:7.2f}  {q['text']}" + (f"   <- CHECK: {'; '.join(why)}" if why else ""))
        review += [n] if why else []
    clean = [{k: v for k, v in q.items() if k[0] != "_"} for q in items]
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(clean, f, ensure_ascii=False, indent=1)
    print(f"wrote {a.out}: {len(items)} items, {len(review)} to check by ear" + (f": {review}" if review else ""))


if __name__ == "__main__":
    main()
