# Impulse Response Library

Place `.wav` IR files in the appropriate subdirectory.
All IRs should be 44.1kHz or 48kHz stereo WAV files.

## Directory Structure

```
IRs/
├── Plate/
│   ├── Small_Plate.wav
│   ├── Medium_Plate.wav
│   ├── Large_Plate.wav
│   ├── Vintage_EMT140.wav
│   └── Studio_Plate.wav
│
├── Room/
│   ├── Small_Room.wav
│   ├── Medium_Room.wav
│   ├── Large_Room.wav
│   ├── Live_Room.wav
│   └── Live_Hall.wav
│
├── Snare/
│   ├── Rock.wav
│   ├── Jazz.wav
│   ├── Brush.wav
│   ├── Reggae.wav
│   ├── Metal.wav
│   ├── RnB_Soul.wav
│   ├── Country.wav
│   └── Pop.wav
│
└── UserCaptures/
    └── (user-generated hardware ToneCapture IRs saved here)
```

## ToneCapture IRs

User-captured hardware IRs from the ToneCapture panel are saved to:
`~/Documents/DrumLibrary/UserCaptures/<name>.wav`

These are loaded back via the ToneCapture IR browser on the FX page.
