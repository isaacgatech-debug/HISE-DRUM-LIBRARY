# Grooves & Fills Audio Library

Place loop audio files in subdirectories named after each drummer.
Each loop should have a matching JSON sidecar with the same base filename.

## Directory Structure

```
Grooves/
├── Starter/
│   ├── Groove_01.wav
│   ├── Groove_01.json
│   ├── Groove_02.wav
│   ├── Groove_02.json
│   └── ...
│
├── PatBoon/
│   ├── PatBoon_Lick_01.wav
│   ├── PatBoon_Lick_01.json
│   └── ...
│
└── DebbieBoon/
    ├── DebbieBoon_Fill_01.wav
    ├── DebbieBoon_Fill_01.json
    └── ...
```

## JSON Sidecar Format

```json
{
  "name": "Pat Boon - Lick 01",
  "drummer": "Pat Boon",
  "style": "Rock",
  "bpm": 128,
  "type": "fill",
  "bars": 2,
  "timeSig": "4/4"
}
```

- **type**: `"groove"` (looping pattern) or `"fill"` (one-shot fill)
- **bpm**: Tempo the loop was recorded at (used for tempo-sync stretch)
- **drummer**: Must match the expansion drummer name exactly
