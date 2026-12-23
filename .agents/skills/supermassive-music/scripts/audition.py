#!/usr/bin/env python3
"""Compare Tidal Forces cues at matched loudness without modifying the sources."""

import argparse
from pathlib import Path
import re
import subprocess

SECONDS = 15
TARGET = -15.5
CEILING = -1.5


def run(*command):
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode:
        raise SystemExit(result.stderr.strip() or f"{command[0]} failed")
    return result


def measure(*args, filters="anull"):
    report = run("ffmpeg", "-nostdin", "-hide_banner", "-nostats", *args,
                 "-map", "0:a:0", "-af", filters + ",ebur128=peak=true:framelog=verbose",
                 "-f", "null", "-").stderr.split("Summary:")[-1]
    loudness = re.search(r"I:\s+(-?[\d.]+) LUFS", report)
    peak = re.search(r"Peak:\s+(-?[\d.]+) dBFS", report)
    if not loudness or not peak or float(loudness[1]) <= -70:
        raise SystemExit(f"Cannot measure usable sound in {args[-1]}. Check the cue point.")
    return float(loudness[1]), float(peak[1])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--clip", nargs=2, action="append", required=True,
                        metavar=("SECONDS", "FILE"), help="repeat in listening order")
    parser.add_argument("--out", type=Path, required=True, help="new MP3 path")
    parser.add_argument("--phone", action="store_true", help="mono, 220 Hz to 9 kHz")
    args = parser.parse_args()
    if args.out.exists() or args.out.suffix.lower() != ".mp3":
        parser.error("choose a new .mp3 output file")
    filters = "aresample=44100,aformat=channel_layouts=stereo"
    if args.phone:
        filters += ",pan=mono|c0=0.5*c0+0.5*c1,highpass=f=220,lowpass=f=9000"

    inputs, clips = [], []
    target = TARGET
    for i, (offset, filename) in enumerate(args.clip):
        file = Path(filename).resolve(strict=True)
        duration = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration",
                             "-of", "csv=p=0", file).stdout)
        start = float(offset)
        if not 0 <= start <= duration - SECONDS:
            parser.error(f"choose a start that leaves {SECONDS}s of audio in {file.name}")
        level, peak = measure("-i", file)
        trim = min(TARGET - level, CEILING - peak)
        mins, secs = divmod(i * SECONDS, 60)
        print(f"{mins}:{secs:02}  {file.name} at {start:g}s  |  full {duration:.1f}s  "
              f"{level:.1f} LUFS  {peak:.1f} dBTP  suggested trim {trim:+.1f} dB")
        segment = ["-ss", str(start), "-t", str(SECONDS), "-i", file]
        inputs.extend(segment)
        # Keep the same loudness for every clip even when a transient limits gain.
        level, peak = measure(*segment, filters=filters)
        target = min(target, level + CEILING - peak)
        clips.append(level)

    graph = []
    for i, level in enumerate(clips):
        graph.append(f"[{i}:a:0]{filters},asetpts=PTS-STARTPTS,volume={target-level:.2f}dB,"
                     f"afade=t=in:d=0.12,afade=t=out:st={SECONDS-.6}:d=0.6[c{i}]")
    labels = "".join(f"[c{i}]" for i in range(len(clips)))
    graph.append(f"{labels}concat=n={len(clips)}:v=0:a=1[out]")
    run("ffmpeg", "-nostdin", "-v", "error", "-n", *inputs, "-filter_complex",
        ";".join(graph), "-map", "[out]", "-map_metadata", "-1", "-b:a", "192k",
        args.out.resolve())
    print(f"Preview target {target:.1f} LUFS  |  {args.out}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        raise SystemExit(str(error)) from error
