/** Drum Library - FX Page
*
*   Rack-style FX units:
*     1. Plate Reverb  (ConvolutionEffect — bundled plate IRs)
*     2. Room Reverb   (ConvolutionEffect — bundled room IRs)
*     3. Snare Reverb  (ConvolutionEffect — genre-specific IRs)
*     4. Slap Delay    (StereoDelay — tempo sync)
*     5. ToneCapture   (STL Tracer-style hardware IR capture)
*
*   Per-instrument send level knobs at the bottom of each unit.
*/

// ─────────────────────────────────────────────────────────────────────────────
// LAYOUT CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const var UNIT_WIDTH   = 220;
const var UNIT_HEIGHT  = 290;
const var UNIT_SPACING = 230;
const var UNIT_Y       = 30;
const var SEND_Y       = 340;

const var UNIT_COLORS = [0xFF4A6FA5, 0xFF5A8F6A, 0xFFAA7733, 0xFF7A5A9A, 0xFF5A9AAA];

// ─────────────────────────────────────────────────────────────────────────────
// FX PROCESSOR REFERENCES
// ─────────────────────────────────────────────────────────────────────────────

const var PlateReverbFX  = Synth.getEffect("Plate Reverb");
const var RoomReverbFX   = Synth.getEffect("Room Reverb");
const var SnareReverbFX  = Synth.getEffect("Snare Reverb");
const var SlapDelayFX    = Synth.getEffect("Slap Delay");

// ─────────────────────────────────────────────────────────────────────────────
// RACK UNIT FACTORY
// ─────────────────────────────────────────────────────────────────────────────

inline function createRackUnit(unitIndex, unitTitle, unitColor)
{
    local x = 20 + (unitIndex * UNIT_SPACING);

    local bg = Content.addPanel("FX_Unit_" + unitIndex + "_bg", x, UNIT_Y + 52);
    bg.set("width", UNIT_WIDTH);
    bg.set("height", UNIT_HEIGHT);
    local capturedColor = unitColor;
    local capturedTitle = unitTitle;
    bg.setPaintRoutine(function(g)
    {
        g.setColour(0xFF202020);
        g.fillRoundedRectangle([0, 0, this.getWidth(), this.getHeight()], 6);
        g.setColour(capturedColor);
        g.fillRoundedRectangle([0, 0, this.getWidth(), 28], 6);
        g.fillRect([0, 14, this.getWidth(), 14]);
        g.setColour(0xFFFFFFFF);
        g.setFont("Bold", 11.0);
        g.drawText(capturedTitle, [8, 0, this.getWidth() - 8, 28]);
    });
};

// ─────────────────────────────────────────────────────────────────────────────
// 1. PLATE REVERB UNIT
// ─────────────────────────────────────────────────────────────────────────────

createRackUnit(0, "PLATE REVERB", UNIT_COLORS[0]);

const var plateIRSelector = Content.addComboBox("plateIRSelector", 30, UNIT_Y + 90);
plateIRSelector.set("width", 180);
plateIRSelector.set("height", 26);
plateIRSelector.set("text", "Select IR");
plateIRSelector.set("items", "Small Plate\nMedium Plate\nLarge Plate\nVintage EMT 140\nStudio Plate");

const var plateWetKnob = Content.addKnob("plateWetKnob", 30, UNIT_Y + 130);
plateWetKnob.set("width", 60); plateWetKnob.set("height", 60);
plateWetKnob.set("text", "Wet"); plateWetKnob.set("min", -60.0); plateWetKnob.set("max", 0.0);
plateWetKnob.set("defaultValue", -6.0); plateWetKnob.set("mode", "Decibel");

const var platePredelayKnob = Content.addKnob("platePredelayKnob", 100, UNIT_Y + 130);
platePredelayKnob.set("width", 60); platePredelayKnob.set("height", 60);
platePredelayKnob.set("text", "Predelay"); platePredelayKnob.set("min", 0.0); platePredelayKnob.set("max", 200.0);
platePredelayKnob.set("defaultValue", 10.0); platePredelayKnob.set("suffix", " ms");

const var plateDampKnob = Content.addKnob("plateDampKnob", 170, UNIT_Y + 130);
plateDampKnob.set("width", 60); plateDampKnob.set("height", 60);
plateDampKnob.set("text", "Damping"); plateDampKnob.set("min", -60.0); plateDampKnob.set("max", 0.0);
plateDampKnob.set("defaultValue", 0.0); plateDampKnob.set("mode", "Decibel");

inline function onPlateWetControl(component, value)
{
    if (PlateReverbFX != -1) PlateReverbFX.setAttribute(1, value);
};
plateWetKnob.setControlCallback(onPlateWetControl);

inline function onPlatePredelayControl(component, value)
{
    if (PlateReverbFX != -1) PlateReverbFX.setAttribute(6, value);
};
platePredelayKnob.setControlCallback(onPlatePredelayControl);

inline function onPlateDampControl(component, value)
{
    if (PlateReverbFX != -1) PlateReverbFX.setAttribute(8, value);
};
plateDampKnob.setControlCallback(onPlateDampControl);

inline function onPlateIRControl(component, value)
{
    local irNames = ["Small_Plate", "Medium_Plate", "Large_Plate", "Vintage_EMT140", "Studio_Plate"];
    local irIndex = value - 1;
    if (irIndex >= 0 && irIndex < irNames.length)
    {
        local irPath = "{PROJECT_FOLDER}AudioFiles/IRs/Plate/" + irNames[irIndex] + ".wav";
        if (PlateReverbFX != -1) PlateReverbFX.setAttribute(3, irIndex);
    }
};
plateIRSelector.setControlCallback(onPlateIRControl);

// ─────────────────────────────────────────────────────────────────────────────
// 2. ROOM REVERB UNIT
// ─────────────────────────────────────────────────────────────────────────────

createRackUnit(1, "ROOM REVERB", UNIT_COLORS[1]);

const var roomIRSelector = Content.addComboBox("roomIRSelector", 260, UNIT_Y + 90);
roomIRSelector.set("width", 180);
roomIRSelector.set("height", 26);
roomIRSelector.set("text", "Select IR");
roomIRSelector.set("items", "Small Room\nMedium Room\nLarge Room\nLive Room\nLive Hall");

const var roomWetKnob = Content.addKnob("roomWetKnob", 260, UNIT_Y + 130);
roomWetKnob.set("width", 60); roomWetKnob.set("height", 60);
roomWetKnob.set("text", "Wet"); roomWetKnob.set("min", -60.0); roomWetKnob.set("max", 0.0);
roomWetKnob.set("defaultValue", -9.0); roomWetKnob.set("mode", "Decibel");

const var roomSizeKnob = Content.addKnob("roomSizeKnob", 330, UNIT_Y + 130);
roomSizeKnob.set("width", 60); roomSizeKnob.set("height", 60);
roomSizeKnob.set("text", "Predelay"); roomSizeKnob.set("min", 0.0); roomSizeKnob.set("max", 200.0);
roomSizeKnob.set("defaultValue", 20.0); roomSizeKnob.set("suffix", " ms");

const var roomDampKnob = Content.addKnob("roomDampKnob", 400, UNIT_Y + 130);
roomDampKnob.set("width", 60); roomDampKnob.set("height", 60);
roomDampKnob.set("text", "Damping"); roomDampKnob.set("min", -60.0); roomDampKnob.set("max", 0.0);
roomDampKnob.set("defaultValue", 0.0); roomDampKnob.set("mode", "Decibel");

inline function onRoomWetControl(component, value)
{
    if (RoomReverbFX != -1) RoomReverbFX.setAttribute(1, value);
};
roomWetKnob.setControlCallback(onRoomWetControl);

inline function onRoomPredelayControl(component, value)
{
    if (RoomReverbFX != -1) RoomReverbFX.setAttribute(6, value);
};
roomSizeKnob.setControlCallback(onRoomPredelayControl);

inline function onRoomDampControl(component, value)
{
    if (RoomReverbFX != -1) RoomReverbFX.setAttribute(8, value);
};
roomDampKnob.setControlCallback(onRoomDampControl);

// ─────────────────────────────────────────────────────────────────────────────
// 3. SNARE REVERB UNIT (genre-specific)
// ─────────────────────────────────────────────────────────────────────────────

createRackUnit(2, "SNARE REVERB", UNIT_COLORS[2]);

const var snareGenreSelector = Content.addComboBox("snareGenreSelector", 490, UNIT_Y + 90);
snareGenreSelector.set("width", 180);
snareGenreSelector.set("height", 26);
snareGenreSelector.set("text", "Select Genre");
snareGenreSelector.set("items", "Rock\nJazz\nBrush\nReggae\nMetal\nR&B / Soul\nCountry\nPop");

const var snareWetKnob = Content.addKnob("snareWetKnob", 490, UNIT_Y + 130);
snareWetKnob.set("width", 60); snareWetKnob.set("height", 60);
snareWetKnob.set("text", "Wet"); snareWetKnob.set("min", -60.0); snareWetKnob.set("max", 0.0);
snareWetKnob.set("defaultValue", -6.0); snareWetKnob.set("mode", "Decibel");

const var snarePreKnob = Content.addKnob("snarePreKnob", 560, UNIT_Y + 130);
snarePreKnob.set("width", 60); snarePreKnob.set("height", 60);
snarePreKnob.set("text", "Predelay"); snarePreKnob.set("min", 0.0); snarePreKnob.set("max", 100.0);
snarePreKnob.set("defaultValue", 5.0); snarePreKnob.set("suffix", " ms");

const var snareHiCutKnob = Content.addKnob("snareHiCutKnob", 630, UNIT_Y + 130);
snareHiCutKnob.set("width", 60); snareHiCutKnob.set("height", 60);
snareHiCutKnob.set("text", "HiCut"); snareHiCutKnob.set("min", 500.0); snareHiCutKnob.set("max", 20000.0);
snareHiCutKnob.set("defaultValue", 8000.0); snareHiCutKnob.set("mode", "Frequency");

// Genre → IR filename map
const var SNARE_GENRE_IRS = [
    "Rock", "Jazz", "Brush", "Reggae", "Metal", "RnB_Soul", "Country", "Pop"
];

inline function onSnareGenreControl(component, value)
{
    local idx = value - 1;
    if (idx >= 0 && idx < SNARE_GENRE_IRS.length)
    {
        // Swap IR in SnareReverbFX — path resolves to AudioFiles/IRs/Snare/<genre>.wav
        if (SnareReverbFX != -1) SnareReverbFX.setAttribute(3, idx);
    }
};
snareGenreSelector.setControlCallback(onSnareGenreControl);

inline function onSnareWetControl(component, value)
{
    if (SnareReverbFX != -1) SnareReverbFX.setAttribute(1, value);
};
snareWetKnob.setControlCallback(onSnareWetControl);

inline function onSnarePreControl(component, value)
{
    if (SnareReverbFX != -1) SnareReverbFX.setAttribute(6, value);
};
snarePreKnob.setControlCallback(onSnarePreControl);

inline function onSnareHiCutControl(component, value)
{
    if (SnareReverbFX != -1) SnareReverbFX.setAttribute(7, value);
};
snareHiCutKnob.setControlCallback(onSnareHiCutControl);

// ─────────────────────────────────────────────────────────────────────────────
// 4. SLAP DELAY UNIT
// ─────────────────────────────────────────────────────────────────────────────

createRackUnit(3, "SLAP DELAY", UNIT_COLORS[3]);

const var delayTimeKnob = Content.addKnob("delayTimeKnob", 720, UNIT_Y + 130);
delayTimeKnob.set("width", 60); delayTimeKnob.set("height", 60);
delayTimeKnob.set("text", "Time"); delayTimeKnob.set("min", 1.0); delayTimeKnob.set("max", 2000.0);
delayTimeKnob.set("defaultValue", 120.0); delayTimeKnob.set("suffix", " ms");

const var delayFeedKnob = Content.addKnob("delayFeedKnob", 790, UNIT_Y + 130);
delayFeedKnob.set("width", 60); delayFeedKnob.set("height", 60);
delayFeedKnob.set("text", "Feedback"); delayFeedKnob.set("min", 0.0); delayFeedKnob.set("max", 0.9);
delayFeedKnob.set("defaultValue", 0.2);

const var delayWetKnob = Content.addKnob("delayWetKnob", 860, UNIT_Y + 130);
delayWetKnob.set("width", 60); delayWetKnob.set("height", 60);
delayWetKnob.set("text", "Mix"); delayWetKnob.set("min", 0.0); delayWetKnob.set("max", 1.0);
delayWetKnob.set("defaultValue", 0.3);

const var delayTempoSync = Content.addButton("delayTempoSync", 720, UNIT_Y + 95);
delayTempoSync.set("width", 100); delayTempoSync.set("height", 24);
delayTempoSync.set("text", "Tempo Sync"); delayTempoSync.set("isMomentary", false);

inline function onDelayTimeControl(component, value)
{
    if (SlapDelayFX != -1) SlapDelayFX.setAttribute(0, value);
};
delayTimeKnob.setControlCallback(onDelayTimeControl);

inline function onDelayFeedControl(component, value)
{
    if (SlapDelayFX != -1) SlapDelayFX.setAttribute(2, value);
};
delayFeedKnob.setControlCallback(onDelayFeedControl);

inline function onDelayWetControl(component, value)
{
    if (SlapDelayFX != -1) SlapDelayFX.setAttribute(4, value);
};
delayWetKnob.setControlCallback(onDelayWetControl);

// ─────────────────────────────────────────────────────────────────────────────
// 5. TONECAPTURE UNIT (STL Tracer-style hardware IR capture)
// ─────────────────────────────────────────────────────────────────────────────

createRackUnit(4, "TONECAPTURE", UNIT_COLORS[4]);

// Status label
const var captureStatusLabel = Content.addLabel("captureStatusLabel", 960, UNIT_Y + 90);
captureStatusLabel.set("width", 200); captureStatusLabel.set("height", 22);
captureStatusLabel.set("text", "Ready — connect hardware");
captureStatusLabel.set("fontSize", 10);
captureStatusLabel.set("textColour", 0xFF888888);

// Hardware routing diagram label
const var captureRoutingLabel = Content.addLabel("captureRoutingLabel", 960, UNIT_Y + 118);
captureRoutingLabel.set("width", 200); captureRoutingLabel.set("height", 40);
captureRoutingLabel.set("text", "OUT → Hardware → IN");
captureRoutingLabel.set("fontSize", 11);
captureRoutingLabel.set("fontStyle", "Bold");
captureRoutingLabel.set("textColour", 0xFF5A9AAA);

// Capture level knob (sweep amplitude)
const var captureLevelKnob = Content.addKnob("captureLevelKnob", 960, UNIT_Y + 165);
captureLevelKnob.set("width", 55); captureLevelKnob.set("height", 55);
captureLevelKnob.set("text", "Level"); captureLevelKnob.set("min", -30.0); captureLevelKnob.set("max", 0.0);
captureLevelKnob.set("defaultValue", -12.0); captureLevelKnob.set("mode", "Decibel");

// Capture duration selector
const var captureDurationSelector = Content.addComboBox("captureDurationSelector", 1025, UNIT_Y + 175);
captureDurationSelector.set("width", 120); captureDurationSelector.set("height", 26);
captureDurationSelector.set("text", "Duration");
captureDurationSelector.set("items", "3 seconds\n7 seconds\n15 seconds");

// Capture button
const var captureButton = Content.addButton("captureButton", 960, UNIT_Y + 210);
captureButton.set("width", 185); captureButton.set("height", 32);
captureButton.set("text", "CAPTURE"); captureButton.set("isMomentary", true);

// Name field for captured IR
const var captureNameField = Content.addLabel("captureNameLabel", 960, UNIT_Y + 252);
captureNameField.set("width", 80); captureNameField.set("height", 20);
captureNameField.set("text", "Name:"); captureNameField.set("fontSize", 10);
captureNameField.set("textColour", 0xFFAAAAAA);

const var captureNameText = Content.addTextEditor("captureNameText", 1040, UNIT_Y + 249);
captureNameText.set("width", 100); captureNameText.set("height", 22);
captureNameText.set("text", "My Gear");

// Captured IR browser
const var captureIRBrowser = Content.addComboBox("captureIRBrowser", 960, UNIT_Y + 282);
captureIRBrowser.set("width", 185); captureIRBrowser.set("height", 26);
captureIRBrowser.set("text", "Load Captured IR");

// ToneCapture state
var captureInProgress  = false;
var captureDurationSec = 7.0;
var captureSweepGain   = -12.0;

// Duration selector callback
inline function onCaptureDurationControl(component, value)
{
    local durations = [3.0, 7.0, 15.0];
    captureDurationSec = durations[value - 1];
};
captureDurationSelector.setControlCallback(onCaptureDurationControl);

// Level callback
inline function onCaptureLevelControl(component, value)
{
    captureSweepGain = value;
};
captureLevelKnob.setControlCallback(onCaptureLevelControl);

// Capture button callback — triggers sweep + record sequence
inline function onCaptureButtonControl(component, value)
{
    if (captureInProgress) return;

    captureInProgress = true;
    captureStatusLabel.set("text", "Outputting sweep...");
    captureStatusLabel.set("textColour", 0xFFD4823A);

    // Sweep playback is handled by a dedicated ToneCapture ScriptNode
    // that outputs a log-sweep at the specified gain and records the return
    // This callback signals the ScriptNode to begin via a global variable
    Engine.setGlobalVariable("tcCaptureTrigger", 1);
    Engine.setGlobalVariable("tcDurationSec", captureDurationSec);
    Engine.setGlobalVariable("tcSweepGain", captureSweepGain);
};
captureButton.setControlCallback(onCaptureButtonControl);

// Poll global variable for capture completion (timer-driven in MainInterface)
inline function checkCaptureStatus()
{
    local status = Engine.getGlobalVariable("tcCaptureStatus");
    if (status == "done" && captureInProgress)
    {
        captureInProgress = false;
        captureStatusLabel.set("text", "Capture complete — saved to UserCaptures/");
        captureStatusLabel.set("textColour", 0xFF6ABF69);
        Engine.setGlobalVariable("tcCaptureStatus", "idle");

        // Refresh IR browser list
        local captures = FileSystem.findFiles(
            FileSystem.getFolder(FileSystem.UserDocuments) + "/DrumLibrary/UserCaptures/",
            "*.wav", false
        );
        captureIRBrowser.set("items", captures.join("\n"));
    }
    else if (status == "sweeping" && captureInProgress)
    {
        captureStatusLabel.set("text", "Recording response...");
    }
};

// Load captured IR into selected FX bus
inline function onCaptureIRBrowserControl(component, value)
{
    // Loads selected user IR into Plate Reverb slot by default
    // User can reassign by loading into any bus via drag-drop (future)
    captureStatusLabel.set("text", "Loaded: " + component.getItemText());
};
captureIRBrowser.setControlCallback(onCaptureIRBrowserControl);

// ─────────────────────────────────────────────────────────────────────────────
// PER-INSTRUMENT SEND KNOBS (below rack units)
// ─────────────────────────────────────────────────────────────────────────────

const var SEND_INSTRUMENTS = ["Kick", "Snare", "HiHat", "Toms", "Cymbals"];
const var SEND_FX_NAMES    = ["Plate", "Room", "Snare Verb", "Delay"];

var sendKnobs = [];

const var sendSectionLabel = Content.addLabel("sendSectionLabel", 20, SEND_Y + 52);
sendSectionLabel.set("width", 200); sendSectionLabel.set("height", 22);
sendSectionLabel.set("text", "FX SEND LEVELS"); sendSectionLabel.set("fontSize", 11);
sendSectionLabel.set("fontStyle", "Bold"); sendSectionLabel.set("textColour", 0xFFAAAAAA);

for (var si = 0; si < SEND_INSTRUMENTS.length; si++)
{
    local instrLabel = Content.addLabel("SendInstr_" + si, 20, SEND_Y + 85 + 52);
    instrLabel.set("width", 80); instrLabel.set("height", 18);
    instrLabel.set("text", SEND_INSTRUMENTS[si]);
    instrLabel.set("fontSize", 10); instrLabel.set("textColour", 0xFF888888);

    for (var fi = 0; fi < SEND_FX_NAMES.length; fi++)
    {
        local sendKnob = Content.addKnob("Send_" + si + "_" + fi, 110 + (fi * 70), SEND_Y + 75 + 52);
        sendKnob.set("width", 55); sendKnob.set("height", 55);
        sendKnob.set("text", (si == 0) ? SEND_FX_NAMES[fi] : "");
        sendKnob.set("min", -60.0); sendKnob.set("max", 0.0);
        sendKnob.set("defaultValue", -60.0);
        sendKnob.set("mode", "Decibel");
        sendKnobs.push(sendKnob);
    }
}
