# Easy Rent reels

## Reel 1: the old way vs Easy Rent (30 s, 9:16)

- **Video with voice-over and sound effects:** `out/easyrent-old-way-vs-easy-rent-9x16-voice.mp4`. 1080 × 1920, 30 fps,
  H.264 video and AAC stereo audio. Sinhala narration in the Thilini voice (edge-tts), plus synthesised sound effects.
  No music yet.
- **Silent video:** `out/easyrent-old-way-vs-easy-rent-9x16.mp4`, for editing in Instagram Edits, CapCut or Meta
  Business Suite.
- **Source:** `old-way-vs-easy-rent.html`. Open it in a browser to watch it play. Every motion runs on one timeline.
- **Rebuild** after any change. It needs Edge, Chrome or Brave, Node 22+, Python 3 with numpy, and macOS. The video
  file is about 13 MB, so check before committing it.

  ```bash
  node marketing/reels/render.mjs marketing/reels/old-way-vs-easy-rent.html /tmp/reel-frames
  swift marketing/reels/encode.swift /tmp/reel-frames marketing/reels/out/easyrent-old-way-vs-easy-rent-9x16.mp4 30
  .venv/bin/python marketing/reels/voiceover.py /tmp/reel-vo +20%
  python3 marketing/reels/mix.py /tmp/reel-vo /tmp/reel-mix.wav            # add --music track.mp3 for a soundtrack
  afconvert -f m4af -d aac -b 192000 /tmp/reel-mix.wav /tmp/reel-mix.m4a
  swift marketing/reels/mux.swift marketing/reels/out/easyrent-old-way-vs-easy-rent-9x16.mp4 /tmp/reel-mix.m4a marketing/reels/out/easyrent-old-way-vs-easy-rent-9x16-voice.mp4
  ```

  Preview a few frames before a full render with `--only 90,330,720` on the first command.
  `render.mjs`, `encode.swift` and `mux.swift` are copied unchanged from the slpos.shop reel.

- **About the voice:** edge-tts is free and needs no key, but it reaches Microsoft Edge's Read Aloud voices through
  an unofficial route that Microsoft doesn't license for business use. Use it for drafts and organic posts. Before
  **paying to boost** the reel, re-record the same lines with a real voice (or the Azure Speech free tier) and rerun
  the last four steps.
- **Music:** download a free track from Meta Sound Collection or Pixabay Music and pass it to `mix.py --music`. The
  mix lowers it under the voice and lifts it for the ending.

**Claims.** The reel follows the rules in [`../facebook/README.md`](../facebook/README.md): free to list and search,
verified numbers, direct contact. It never says "no commission", "no brokers" or "100% free". The "Reviewed by Easy
Rent" stamp at 17.6 s is one of the fixes in `docs/market-position-2026-11.md` §4 that isn't live yet, the same as on
posts 5 and 6. The group posts, chat and listings are illustrations, and the phone number is masked (`07X XXX XXXX`).

All text sits inside the Reels safe area: 90 px from the sides, clear of the top 230 px and the bottom 380 px.

### Script

| Time | Scene | Sinhala (big) | English (small) |
| --- | --- | --- | --- |
| 0–3 s | Hook: a cluttered group feed | ගෙයක් හොයලා හොයලා මහන්සිද? | Tired of hunting for a house? |
| 3–5 s | Pain 1, red ✗ on "Price inbox" | මිල? "ඉන්බොක්ස් කරන්න" ලු | Price? "Inbox me." |
| 5–7 s | Pain 2, red ✗ | කරන්ට් බැකප්? කවුරුත් කියන්නේ නෑ | Power backup? Nobody says. |
| 7–9 s | Pain 3: advance paid, number unreachable | ඇඩ්වාන්ස් ගෙව්වා, අංකය ඕෆ් | Paid an advance. Number switched off. |
| 9–11 s | Turn: teal wipe, the house mark draws itself | දැන් ලේසියි. | Now it's easy. |
| 11–16 s | Search: tap Solar, Mains + Tank, Fiber, then results | ඕනේ දේ තෝරලා හොයන්න | Search by power backup, water and fiber. |
| 16–20.5 s | Listing: "WhatsApp verified" and "Reviewed" stamps land | හැම අංකයක්ම තහවුරු කරලා | Every number verified on WhatsApp. |
| 20.5–25 s | Tap WhatsApp, message and reply | කෙලින්ම කතා කරන්න | Call or WhatsApp. No account needed. |
| 25–30 s | Call to action | දැන්වීම් දාන්න නොමිලේ · හොයන්නත් නොමිලේ | Free to list · Free to search · easyrent.lk |

### Narration

Line start times are `VO_AT` in `mix.py`.

| Starts | Line |
| --- | --- |
| 0.1 s | ගෙයක් හොයලා හොයලා මහන්සිද? |
| 3.0 s | මිල අහන්න ඉන්බොක්ස් කරන්නලු. |
| 5.0 s | බැකප් ගැන කවුරුත් කියන්නේ නෑ. |
| 7.05 s | ඇඩ්වාන්ස් ගෙව්වා, අංකය ඕෆ්. |
| 9.6 s | ඊසි රෙන්ට් එක්ක, දැන් ලේසියි. |
| 12.0 s | සෝලර්, වතුර, ෆයිබර්. ඕනේ දේ තෝරලා හොයන්න. |
| 16.2 s | හැම අංකයක්ම වට්ස්ඇප් එකෙන් තහවුරු කරලා. |
| 20.8 s | කැමති ගෙදර හම්බුණාම, කෙලින්ම කතා කරන්න. |
| 25.3 s | දැන්වීම් දාන්නත්, හොයන්නත් නොමිලේ. ඊසි රෙන්ට් ඩොට් එල් කේ. |

### Sound cues

Already mixed in (`CUES` in `mix.py`), so line up any music or re-recorded effects with these:

| Time | Sound |
| --- | --- |
| 0.3, 0.65, 1.0 | Pops as the group posts appear |
| 3.5, 5.5, 7.5 | A short "wrong" buzz as each red ✗ appears |
| 7.2, 7.7 | Message pops |
| 8.2 | A drop-out thunk: "This number is unreachable" |
| 8.85 → 9.3 | A rising swoosh into the teal wipe, then a chime as the house draws itself |
| 11.0 | A whoosh as the phone slides up |
| 12.2, 12.8, 13.4, 14.0 | Taps on Solar, Mains + Tank, Fiber, then Show homes |
| 14.3 | A whoosh as the results slide in |
| 16.8, 17.6 → 17.75 | Two stamp thumps, then a success chime |
| 21.4 | A tap on WhatsApp |
| 22.0, 23.2 | Message pops: the question, then the owner's reply |
| 24.75 | A whoosh into the call to action |
| 28.2 | A gentle "ding" as the easyrent.lk button pulses |

### Captions

Five angles. Pick one per post, or rotate them when you post the reel again. Each is Sinhala first, then English.

**1. Curiosity hook**

> ගෙයක් හොයලා හොයලා මහන්සිද? 🏠
> "ඉන්බොක්ස් කරන්න" නෑ. කරන්ට් බැකප්, වතුර, ෆයිබර් ඔක්කොම කලින්ම බලන්න. කැමති ගෙදර හම්බුණාම කෙලින්ම කතා කරන්න.
>
> Tired of hunting for a house? No "inbox me". See power backup, water and fiber up front, then call or WhatsApp
> directly.
> 👉 easyrent.lk · දැන්වීම් දාන්නත්, හොයන්නත් නොමිලේ
> #EasyRent #SriLanka #HouseForRent #ගෙවල්කුලියට

**2. Power cut**

> කරන්ට් ගියත් ලයිට් තියෙන ගෙයක් ඕනද? ⚡
> සෝලර්, ජෙනරේටර්, UPS තියෙන ගෙවල් විතරක් පෙන්නන්න පුළුවන්.
>
> Want a place that stays on in a power cut? Show only homes with solar, a generator or UPS.
> 👉 easyrent.lk
> #EasyRent #PowerCut #SriLanka #ApartmentForRent

**3. Rent safely**

> ගෙදර බලන්න කලින් ඇඩ්වාන්ස් ගෙවන්න එපා. 🔒
> Easy Rent එකේ හැම අංකයක්ම WhatsApp එකෙන් තහවුරු කරලා.
>
> Never pay an advance before you see the house. Every number on Easy Rent is verified on WhatsApp.
> 👉 easyrent.lk
> #EasyRent #RentSafe #ScamAlert #SriLanka

**4. Workflow tip**

> තප්පර 10න් ගැළපෙන ගෙවල් ටික. ⏱️
> සෝලර් ✓ මේන්ස් + ටැංකිය ✓ ෆයිබර් ✓ → ගෙවල් පෙන්නන්න.
>
> Matching homes in seconds: Solar ✓ Mains + Tank ✓ Fiber ✓ → Show homes.
> 👉 easyrent.lk/listings
> #EasyRent #WorkFromHome #SriLanka #HouseForRent

**5. Direct call to action (landlords)**

> ගෙදර කුලියට දෙන්නද? 📸
> ෆොටෝ ටිකයි ලිපිනයයි 077 071 1939 ට WhatsApp කරන්න. දැන්වීම දාන්න ගාස්තුවක් නෑ.
>
> Renting out a house? WhatsApp the photos and address to 077 071 1939. Listing is free.
> 👉 https://wa.me/94770711939
> #EasyRent #Landlord #HouseForRent #SriLanka

### Posting

- Post as a **Reel** on the Easy Rent Facebook Page and on Instagram. Choose the first frame (the "ගෙයක් හොයලා හොයලා
  මහන්සිද?" question) as the cover.
- Put the link in the caption, and in the first comment too.
- Check which Page you're acting as before posting. On 2026-11-28 Facebook switched to the slpos.shop Page twice
  mid-session.
- Before boosting, re-record the voice (see above), and check the "Reviewed by Easy Rent" stamp is live on the site.
