#!/usr/bin/env python3
"""Generates the reel's Sinhala narration, one MP3 per line, with edge-tts and the si-LK-ThiliniNeural voice.

    python3 -m venv .venv && .venv/bin/pip install edge-tts
    .venv/bin/python marketing/reels/voiceover.py <outDir> +20%

edge-tts is free and needs no key, but it reaches Microsoft Edge's Read Aloud voices through an unofficial route that
Microsoft does not license for business use. Fine for drafts and organic posts; for paid ads, re-record with a real
voice (same lines, same timing) or use the Azure Speech free tier. Line start times live in mix.py (VO_AT).

"Easy Rent" is spelled ඊසි රෙන්ට් so the Sinhala voice says it as a name, not letter by letter.
"""
import asyncio, sys, edge_tts
OUT = sys.argv[1]
RATE = sys.argv[2] if len(sys.argv) > 2 else '+0%'
LINES = [
    "ගෙයක් හොයලා හොයලා මහන්සිද?",
    "මිල අහන්න ඉන්බොක්ස් කරන්නලු.",
    "බැකප් ගැන කවුරුත් කියන්නේ නෑ.",
    "ඇඩ්වාන්ස් ගෙව්වා, අංකය ඕෆ්.",
    "ඊසි රෙන්ට් එක්ක, දැන් ලේසියි.",
    "සෝලර්, වතුර, ෆයිබර්. ඕනේ දේ තෝරලා හොයන්න.",
    "හැම අංකයක්ම වට්ස්ඇප් එකෙන් තහවුරු කරලා.",
    "කැමති ගෙදර හම්බුණාම, කෙලින්ම කතා කරන්න.",
    "දැන්වීම් දාන්නත්, හොයන්නත් නොමිලේ. ඊසි රෙන්ට් ඩොට් එල් කේ.",
]
async def main():
    for i, text in enumerate(LINES, 1):
        await edge_tts.Communicate(text, 'si-LK-ThiliniNeural', rate=RATE).save(f'{OUT}/line{i}.mp3')
asyncio.run(main())
