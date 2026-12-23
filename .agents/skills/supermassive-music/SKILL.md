---
name: supermassive-music
description: Compose, prompt, generate, extend, or audition instrumental music for Supermassive and its Tidal Forces soundtrack. Use for new songs, Higgsfield music batches, alternate takes, and evaluating whether a track fits the game. Excludes gameplay sound effects and unrelated music projects.
---

# Supermassive music

Write for a player timing a single input while two black holes spiral together. The rhythm should make it easy to settle into orbit. The melody should make the space around it feel enormous.

## Choose a musical direction

Use the shipped recordings in `music/` as the primary references. Check `audio.js` for the current catalog and playback trims. Pick one or two nearby tracks and decide what the new piece adds. The original inspiration was the passage around 1:00–1:27 in [The Rain Formerly Known as Purple](https://www.youtube.com/watch?v=EGXPAoyP_cg&t=60s). Carry forward the steady pulse and the way a lonely, sustained lead blooms over it. Write fresh melodies and arrangements.

| In-game reference | Listen near | What to carry forward |
| --- | --- | --- |
| The Long Fall | 1:14 and 1:37 | Glassy subdivisions, patient bass pulse, space opening up in the quieter section |
| A Sun in Reverse | 0:18 and 2:20 | Expressive bent guitar notes, answering keys, room between phrases |
| Signal Through Ice | 0:55 | A bright, fragile figure growing into wide chords |
| Light Takes Years | 1:02 | Unhurried beat and a wistful melody hovering over it |
| The Night Side | 2:54 | Sparse low pulse and distant guitar turning ominous |
| Tidal Lock | 3:15 | Swaying compound meter, organ and interlocking parts |
| Periapsis | 0:52 | Fast articulation beneath longer, calmer notes |
| Roche Limit | 0:56 and 3:59 | Guitar-led tension growing into a heavy, melodic release |
| When the Stars Go Out | 4:42 | A small piano idea returning at full scale |

Use the shipped **Roche Limit** remake for dark material. The earlier version missed the mark despite the right mood. **Gravity Assist** was left off the album for fit. Steer away from its playful funk bounce and airy wordless vocal hook. These are project defaults. Follow a deliberate change of direction from the user.

## Write the brief

- Default to original, lyric-free instrumental space rock with warm analog electronics. Try 92–108 BPM for the main orbit, 82–90 for a slow drift, or a faster pulse for pressure. These are starting points. A 6/8 sway or a repeating figure across a straight backbeat can change the motion.
- Give the track one recognizable motif early. Describe its contour, rests and tone. Let a sustained guitar or gliding monosynth answer a repeating figure. Try minor add9 chords, suspensions or a brief major lift. Keep the bass and drums clear through the change.
- Vary full songs across 3–6 minutes. A run can last only a minute or two, so establish momentum in the opening bars and give the player a payoff in the first minute. Develop the motif through a quieter middle, a changed reprise and a natural tail for playlist rotation. Make a seamless loop only when requested.
- Keep the lead and bass intelligible in mono on a small speaker. Put width and long delay on supporting parts. Leave gaps for feeding sounds, Nova chimes and the merger heartbeat. Avoid alarm-like beeps, fake impacts, constant cymbal wash, trailer hits and big EDM drops.
- For a batch, vary the lead instrument, rhythmic feel, intensity and development. Give each a distinct, understated title. Check for collisions with the catalog. Avoid giving every song the same build.

Example direction for a new 4:12 cue, **After the Transit**

> Instrumental psychedelic space rock, 101 BPM. A muted analog sequence groups eight notes 3+3+2 against a loose live backbeat. Within eight bars a glassy electric guitar reaches up twice, holds the second note, then rests for a whole bar. A soft reed synth fills that space. Let the bass descend under suspended chords around 0:48 while the drums hold steady. Halfway through, strip back to the sequence and delayed guitar harmonics. Bring the opening phrase back in longer notes above rolling toms, then leave the reed synth to finish it alone. Quiet awe with an undertow of danger. Warm, centered mids, wide echoes, clear transient space. No voices, choir, vocal samples or sound effects.

## Generate and audition

Use Higgsfield MCP by default when generation is requested. For a brief or prompt request, deliver the writing alone. Check the live music model schema. The album used ElevenLabs Music v2.5 (`elevenlabs_music_v2_5`) with `force_instrumental: true` and duration in seconds. Explicitly exclude vocals in the prompt too. Estimate the requested set, honor any budget and use quoted parameters when supported. Keep job IDs and follow the provider's current batch, wait and display instructions. Resolve uncertain job status before any paid retry.

For an extension of an existing favorite, preserve the actual recording. If continuation is unavailable, use beat-aligned edits with a new bridge or countermelody and a varied return. Label a fresh generation as a reinterpretation. Keep source files, prompts and working mixes outside the game tree until selected.

Listen to the opening, first lift, middle and ending when audio is available. Check for accidental vocals, weak hooks, hard cuts, repetitive stretches and whether the lead competes with gameplay. Compare a representative passage between two existing tracks at matched loudness. Use the helper below from the repository root with Python 3, FFmpeg and ffprobe. Replace the middle clip with a candidate and choose a useful start in seconds.

```sh
python3 .agents/skills/supermassive-music/scripts/audition.py \
  --clip 74 music/the-long-fall.mp3 \
  --clip 18 music/a-sun-in-reverse.mp3 \
  --clip 239 music/roche-limit.mp3 \
  --out /tmp/supermassive-audition.mp3
```

The helper reports whole-file levels and suggests a trim for each raw file. It separately matches the 15-second excerpts and prints their positions. Add `--phone` for a rough mono, bandwidth-limited check. Measurements alone cannot verify musical fit. Supply playable tracks, durations and listening notes, with a comparison reel for multiple candidates. Distinguish intended qualities from what was actually heard.

## When asked to integrate

Preserve the masters. The shipped format is stereo MP3 at 128 kbps, 44.1 kHz, with a lowercase hyphenated filename. Aim near −15.5 LUFS integrated with true peak at or below −1.5 dBTP after gain. Use the measured game file to set `trim` in dB in `audio.js`. Apply gain once. Verify duration, tempo and tonal center against the recording, since generation can drift from the brief. The numeric key is a low MIDI root for the feeding tones, which play an octave above it.

Keep titles stable for saved choices and opening-track lookups in `campaign.js` and `game.js`. Preserve the streaming mixer, separate effects, repeat and rotation across levels. Follow the project's cache-version convention and test playback, seeking and transitions on desktop and mobile with a byte-range server. Generation alone does not authorize a game change or deployment.
