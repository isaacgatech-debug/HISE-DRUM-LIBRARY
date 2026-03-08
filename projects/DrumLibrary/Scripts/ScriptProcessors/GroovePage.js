/** Drum Library - Groove & Fill Browser
*
*   Audio loop browser with:
*     - Scrollable loop list (filtered by drummer/style/BPM)
*     - Waveform preview panel
*     - Tempo-sync AudioLooper playback
*     - Fill pad grid (one-shot triggers)
*     - "Name your lick" attribution save
*
*   Grooves are audio loops stored in AudioFiles/Grooves/<DrummerName>/
*   Metadata: JSON sidecar per loop { bpm, style, drummer, name, type }
*/

// ─────────────────────────────────────────────────────────────────────────────
// LAYOUT
// ─────────────────────────────────────────────────────────────────────────────

const var BROWSER_X      = 20;
const var BROWSER_Y      = 20;
const var BROWSER_WIDTH  = 340;
const var BROWSER_HEIGHT = 480;
const var PREVIEW_X      = 375;
const var PREVIEW_Y      = 20;
const var PREVIEW_WIDTH  = 490;
const var PREVIEW_HEIGHT = 200;
const var FILL_PAD_Y     = 520;

// ─────────────────────────────────────────────────────────────────────────────
// LOOP PLAYER REFERENCE
// ─────────────────────────────────────────────────────────────────────────────

const var GroovePlayer = Synth.getMidiProcessor("Groove Player");

// ─────────────────────────────────────────────────────────────────────────────
// LOOP METADATA STORE
// ─────────────────────────────────────────────────────────────────────────────

var allLoops    = [];   // array of { name, drummer, style, bpm, type, path }
var filteredLoops = [];
var selectedLoopIndex = -1;
var isPlaying   = false;

// ─────────────────────────────────────────────────────────────────────────────
// FILTER STATE
// ─────────────────────────────────────────────────────────────────────────────

var filterDrummer = "All";
var filterStyle   = "All";
var filterBpmMin  = 60;
var filterBpmMax  = 220;

// ─────────────────────────────────────────────────────────────────────────────
// FILTER BAR
// ─────────────────────────────────────────────────────────────────────────────

const var filterLabel = Content.addLabel("filterLabel", BROWSER_X, BROWSER_Y + 52);
filterLabel.set("width", 60); filterLabel.set("height", 22);
filterLabel.set("text", "FILTER:"); filterLabel.set("fontSize", 10);
filterLabel.set("fontStyle", "Bold"); filterLabel.set("textColour", 0xFFAAAAAA);

const var drummerFilterBox = Content.addComboBox("drummerFilterBox", BROWSER_X + 65, BROWSER_Y + 52);
drummerFilterBox.set("width", 130); drummerFilterBox.set("height", 22);
drummerFilterBox.set("text", "Drummer");
drummerFilterBox.set("items", "All\nStarter Kit\nPat Boon\nDebbie Boon");

const var styleFilterBox = Content.addComboBox("styleFilterBox", BROWSER_X + 205, BROWSER_Y + 52);
styleFilterBox.set("width", 120); styleFilterBox.set("height", 22);
styleFilterBox.set("text", "Style");
styleFilterBox.set("items", "All\nRock\nJazz\nFunk\nBlues\nCountry\nR&B\nMetal\nPop\nReggae");

// BPM range
const var bpmMinKnob = Content.addKnob("bpmMinKnob", BROWSER_X, BROWSER_Y + 80 + 52);
bpmMinKnob.set("width", 55); bpmMinKnob.set("height", 55);
bpmMinKnob.set("text", "BPM Min"); bpmMinKnob.set("min", 40); bpmMinKnob.set("max", 220);
bpmMinKnob.set("defaultValue", 60); bpmMinKnob.set("stepSize", 1); bpmMinKnob.set("mode", "Discrete");

const var bpmMaxKnob = Content.addKnob("bpmMaxKnob", BROWSER_X + 65, BROWSER_Y + 80 + 52);
bpmMaxKnob.set("width", 55); bpmMaxKnob.set("height", 55);
bpmMaxKnob.set("text", "BPM Max"); bpmMaxKnob.set("min", 40); bpmMaxKnob.set("max", 220);
bpmMaxKnob.set("defaultValue", 220); bpmMaxKnob.set("stepSize", 1); bpmMaxKnob.set("mode", "Discrete");

const var typeToggle = Content.addButton("typeToggle", BROWSER_X + 135, BROWSER_Y + 94 + 52);
typeToggle.set("width", 90); typeToggle.set("height", 26);
typeToggle.set("text", "Fills Only"); typeToggle.set("isMomentary", false);

// ─────────────────────────────────────────────────────────────────────────────
// LOOP LIST PANEL
// ─────────────────────────────────────────────────────────────────────────────

const var loopListPanel = Content.addPanel("loopListPanel", BROWSER_X, BROWSER_Y + 155 + 52);
loopListPanel.set("width", BROWSER_WIDTH);
loopListPanel.set("height", BROWSER_HEIGHT - 155);
loopListPanel.set("allowCallbacks", "Clicks Only");

loopListPanel.setPaintRoutine(function(g)
{
    g.setColour(0xFF1A1A1A);
    g.fillRoundedRectangle([0, 0, this.getWidth(), this.getHeight()], 4);

    local rowH = 36;
    for (local i = 0; i < filteredLoops.length; i++)
    {
        local y = i * rowH;
        if (y + rowH > this.getHeight()) break;

        local isSelected = (i == selectedLoopIndex);
        g.setColour(isSelected ? 0xFF2A4A2A : (i % 2 == 0 ? 0xFF1E1E1E : 0xFF222222));
        g.fillRect([0, y, this.getWidth(), rowH]);

        g.setColour(isSelected ? 0xFFD4823A : 0xFFDDDDDD);
        g.setFont("Bold", 11.0);
        g.drawText(filteredLoops[i].name, [8, y + 2, 200, 16]);

        g.setColour(0xFF888888);
        g.setFont("Regular", 9.0);
        g.drawText(filteredLoops[i].drummer + " | " + filteredLoops[i].style + " | " + filteredLoops[i].bpm + " BPM",
                   [8, y + 18, this.getWidth() - 8, 14]);

        if (filteredLoops[i].type == "fill")
        {
            g.setColour(0xFF5A9AAA);
            g.fillRoundedRectangle([this.getWidth() - 38, y + 10, 32, 16], 3);
            g.setColour(0xFFFFFFFF);
            g.setFont("Bold", 8.0);
            g.drawText("FILL", [this.getWidth() - 38, y + 10, 32, 16]);
        }

        g.setColour(0xFF333333);
        g.drawLine(0, y + rowH - 1, this.getWidth(), y + rowH - 1, 1.0);
    }
});

loopListPanel.setMouseCallback(function(event)
{
    if (event.clicked)
    {
        local rowH = 36;
        local clickedIndex = Math.floor(event.y / rowH);
        if (clickedIndex >= 0 && clickedIndex < filteredLoops.length)
        {
            selectedLoopIndex = clickedIndex;
            loopListPanel.repaint();
            loadSelectedLoop();
        }
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// WAVEFORM PREVIEW PANEL
// ─────────────────────────────────────────────────────────────────────────────

const var waveformPanel = Content.addPanel("waveformPanel", PREVIEW_X, PREVIEW_Y + 52);
waveformPanel.set("width", PREVIEW_WIDTH);
waveformPanel.set("height", PREVIEW_HEIGHT);
waveformPanel.setPaintRoutine(function(g)
{
    g.setColour(0xFF161616);
    g.fillRoundedRectangle([0, 0, this.getWidth(), this.getHeight()], 6);
    g.setColour(0xFF333333);
    g.drawRoundedRectangle([0, 0, this.getWidth(), this.getHeight()], 6, 1.0);

    if (selectedLoopIndex < 0)
    {
        g.setColour(0xFF444444);
        g.setFont("Regular", 12.0);
        g.drawText("Select a loop to preview", [0, 0, this.getWidth(), this.getHeight()]);
        return;
    }

    // Draw placeholder waveform bars (real waveform drawn by AudioDisplayComponent in HISE)
    g.setColour(0xFFD4823A);
    local barW  = 3;
    local barGap = 2;
    local numBars = Math.floor(this.getWidth() / (barW + barGap));
    local centerY = this.getHeight() / 2;
    for (local b = 0; b < numBars; b++)
    {
        local barH = 10 + Math.abs(Math.sin(b * 0.3)) * (centerY - 10);
        local bx   = b * (barW + barGap);
        g.fillRect([bx, centerY - barH / 2, barW, barH]);
    }

    local loopName = (selectedLoopIndex >= 0) ? filteredLoops[selectedLoopIndex].name : "";
    g.setColour(0xFFFFFFFF);
    g.setFont("Bold", 11.0);
    g.drawText(loopName, [8, 8, 300, 18]);
});

// ─────────────────────────────────────────────────────────────────────────────
// LOOP INFO DISPLAY
// ─────────────────────────────────────────────────────────────────────────────

const var loopInfoLabel = Content.addLabel("loopInfoLabel", PREVIEW_X, PREVIEW_Y + PREVIEW_HEIGHT + 10 + 52);
loopInfoLabel.set("width", PREVIEW_WIDTH); loopInfoLabel.set("height", 22);
loopInfoLabel.set("text", "Select a loop"); loopInfoLabel.set("fontSize", 11);
loopInfoLabel.set("textColour", 0xFF888888);

// ─────────────────────────────────────────────────────────────────────────────
// TRANSPORT CONTROLS
// ─────────────────────────────────────────────────────────────────────────────

const var playLoopBtn = Content.addButton("playLoopBtn", PREVIEW_X, PREVIEW_Y + PREVIEW_HEIGHT + 38 + 52);
playLoopBtn.set("width", 80); playLoopBtn.set("height", 30);
playLoopBtn.set("text", "PLAY"); playLoopBtn.set("isMomentary", false);

const var stopLoopBtn = Content.addButton("stopLoopBtn", PREVIEW_X + 90, PREVIEW_Y + PREVIEW_HEIGHT + 38 + 52);
stopLoopBtn.set("width", 80); stopLoopBtn.set("height", 30);
stopLoopBtn.set("text", "STOP"); stopLoopBtn.set("isMomentary", true);

const var syncTempoBtn = Content.addButton("syncTempoBtn", PREVIEW_X + 180, PREVIEW_Y + PREVIEW_HEIGHT + 38 + 52);
syncTempoBtn.set("width", 100); syncTempoBtn.set("height", 30);
syncTempoBtn.set("text", "Tempo Sync"); syncTempoBtn.set("isMomentary", false);

const var loopVolumeKnob = Content.addKnob("loopVolumeKnob", PREVIEW_X + 300, PREVIEW_Y + PREVIEW_HEIGHT + 28 + 52);
loopVolumeKnob.set("width", 55); loopVolumeKnob.set("height", 55);
loopVolumeKnob.set("text", "Volume"); loopVolumeKnob.set("min", -60.0); loopVolumeKnob.set("max", 6.0);
loopVolumeKnob.set("defaultValue", 0.0); loopVolumeKnob.set("mode", "Decibel");

// ─────────────────────────────────────────────────────────────────────────────
// FILL PAD GRID (8 pads)
// ─────────────────────────────────────────────────────────────────────────────

const var fillPadLabel = Content.addLabel("fillPadLabel", BROWSER_X, FILL_PAD_Y + 52);
fillPadLabel.set("width", 200); fillPadLabel.set("height", 22);
fillPadLabel.set("text", "FILL PADS"); fillPadLabel.set("fontSize", 11);
fillPadLabel.set("fontStyle", "Bold"); fillPadLabel.set("textColour", 0xFF5A9AAA);

var fillPads     = [];
var fillPadNames = ["Fill 1", "Fill 2", "Fill 3", "Fill 4", "Fill 5", "Fill 6", "Fill 7", "Fill 8"];

const var PAD_SIZE = 100;
const var PAD_GAP  = 8;

for (var pi = 0; pi < 8; pi++)
{
    local pad = Content.addButton("FillPad_" + pi, BROWSER_X + pi * (PAD_SIZE + PAD_GAP), FILL_PAD_Y + 28 + 52);
    pad.set("width", PAD_SIZE); pad.set("height", PAD_SIZE);
    pad.set("text", fillPadNames[pi]); pad.set("isMomentary", true);
    fillPads.push(pad);
}

// ─────────────────────────────────────────────────────────────────────────────
// "NAME YOUR LICK" ATTRIBUTION SECTION
// ─────────────────────────────────────────────────────────────────────────────

const var lickSectionLabel = Content.addLabel("lickSectionLabel", PREVIEW_X, FILL_PAD_Y + 52);
lickSectionLabel.set("width", 300); lickSectionLabel.set("height", 22);
lickSectionLabel.set("text", "NAME YOUR LICK"); lickSectionLabel.set("fontSize", 11);
lickSectionLabel.set("fontStyle", "Bold"); lickSectionLabel.set("textColour", 0xFFD4823A);

const var lickDrummerLabel = Content.addLabel("lickDrummerLabel", PREVIEW_X, FILL_PAD_Y + 30 + 52);
lickDrummerLabel.set("width", 80); lickDrummerLabel.set("height", 22);
lickDrummerLabel.set("text", "Drummer:"); lickDrummerLabel.set("fontSize", 10);
lickDrummerLabel.set("textColour", 0xFF888888);

const var lickDrummerField = Content.addTextEditor("lickDrummerField", PREVIEW_X + 85, FILL_PAD_Y + 28 + 52);
lickDrummerField.set("width", 160); lickDrummerField.set("height", 24);
lickDrummerField.set("text", "Your Name");

const var lickNameLabel = Content.addLabel("lickNameLabel", PREVIEW_X, FILL_PAD_Y + 62 + 52);
lickNameLabel.set("width", 80); lickNameLabel.set("height", 22);
lickNameLabel.set("text", "Lick Name:"); lickNameLabel.set("fontSize", 10);
lickNameLabel.set("textColour", 0xFF888888);

const var lickNameField = Content.addTextEditor("lickNameField", PREVIEW_X + 85, FILL_PAD_Y + 60 + 52);
lickNameField.set("width", 160); lickNameField.set("height", 24);
lickNameField.set("text", "My Signature Fill");

const var lickStyleBox = Content.addComboBox("lickStyleBox", PREVIEW_X + 255, FILL_PAD_Y + 28 + 52);
lickStyleBox.set("width", 120); lickStyleBox.set("height", 24);
lickStyleBox.set("text", "Style");
lickStyleBox.set("items", "Rock\nJazz\nFunk\nBlues\nCountry\nR&B\nMetal\nPop\nReggae");

const var lickBpmField = Content.addTextEditor("lickBpmField", PREVIEW_X + 255, FILL_PAD_Y + 60 + 52);
lickBpmField.set("width", 60); lickBpmField.set("height", 24);
lickBpmField.set("text", "120");

const var saveLickBtn = Content.addButton("saveLickBtn", PREVIEW_X + 325, FILL_PAD_Y + 58 + 52);
saveLickBtn.set("width", 80); saveLickBtn.set("height", 28);
saveLickBtn.set("text", "SAVE"); saveLickBtn.set("isMomentary", true);

// ─────────────────────────────────────────────────────────────────────────────
// CALLBACKS
// ─────────────────────────────────────────────────────────────────────────────

inline function applyFilters()
{
    filteredLoops = [];
    local showFillsOnly = typeToggle.getValue() > 0.5;

    for (local i = 0; i < allLoops.length; i++)
    {
        local loop = allLoops[i];
        local passDrummer = (filterDrummer == "All") || (loop.drummer == filterDrummer);
        local passStyle   = (filterStyle == "All")   || (loop.style == filterStyle);
        local passBpm     = (loop.bpm >= filterBpmMin) && (loop.bpm <= filterBpmMax);
        local passFill    = !showFillsOnly || (loop.type == "fill");

        if (passDrummer && passStyle && passBpm && passFill)
            filteredLoops.push(loop);
    }

    selectedLoopIndex = -1;
    loopListPanel.repaint();
    waveformPanel.repaint();
    loopInfoLabel.set("text", filteredLoops.length + " loops found");
};

inline function loadSelectedLoop()
{
    if (selectedLoopIndex < 0 || selectedLoopIndex >= filteredLoops.length) return;
    local loop = filteredLoops[selectedLoopIndex];
    loopInfoLabel.set("text", loop.name + " — " + loop.drummer + " | " + loop.style + " | " + loop.bpm + " BPM");
    waveformPanel.repaint();
};

inline function onDrummerFilterControl(component, value)
{
    filterDrummer = (value == 1) ? "All" : component.getItemText();
    applyFilters();
};
drummerFilterBox.setControlCallback(onDrummerFilterControl);

inline function onStyleFilterControl(component, value)
{
    filterStyle = (value == 1) ? "All" : component.getItemText();
    applyFilters();
};
styleFilterBox.setControlCallback(onStyleFilterControl);

inline function onBpmMinControl(component, value)
{
    filterBpmMin = value;
    applyFilters();
};
bpmMinKnob.setControlCallback(onBpmMinControl);

inline function onBpmMaxControl(component, value)
{
    filterBpmMax = value;
    applyFilters();
};
bpmMaxKnob.setControlCallback(onBpmMaxControl);

inline function onTypeToggleControl(component, value)
{
    applyFilters();
};
typeToggle.setControlCallback(onTypeToggleControl);

inline function onPlayLoopControl(component, value)
{
    if (value < 0.5) return;
    if (selectedLoopIndex < 0) return;
    isPlaying = true;
    Engine.setGlobalVariable("grooveLoopPath", filteredLoops[selectedLoopIndex].path);
    Engine.setGlobalVariable("grooveLoopPlay", 1);
};
playLoopBtn.setControlCallback(onPlayLoopControl);

inline function onStopLoopControl(component, value)
{
    isPlaying = false;
    Engine.setGlobalVariable("grooveLoopPlay", 0);
};
stopLoopBtn.setControlCallback(onStopLoopControl);

// Save lick attribution
inline function onSaveLickControl(component, value)
{
    if (selectedLoopIndex < 0) return;
    local drummer = lickDrummerField.getText();
    local lickName = lickNameField.getText();
    local style   = lickStyleBox.getItemText();
    local bpm     = lickBpmField.getText();

    // Write JSON metadata sidecar alongside the loop file
    local metaObj = {
        "name": lickName,
        "drummer": drummer,
        "style": style,
        "bpm": parseInt(bpm),
        "type": "fill"
    };

    Engine.setGlobalVariable("saveLickMeta", JSON.stringify(metaObj));
    Engine.setGlobalVariable("saveLickPath", filteredLoops[selectedLoopIndex].path);
    Engine.setGlobalVariable("saveLickTrigger", 1);

    loopInfoLabel.set("text", "Saved: " + drummer + " - " + lickName);
};
saveLickBtn.setControlCallback(onSaveLickControl);

// Fill pad callbacks
inline function buildFillPadCallback(index)
{
    fillPads[index].setControlCallback(function(component, value)
    {
        if (value < 0.5) return;
        Engine.setGlobalVariable("fillPadIndex", index);
        Engine.setGlobalVariable("fillPadTrigger", 1);
    });
};

for (var pi = 0; pi < fillPads.length; pi++)
{
    buildFillPadCallback(pi);
}

// ─────────────────────────────────────────────────────────────────────────────
// POPULATE SAMPLE LOOPS ON INIT
// ─────────────────────────────────────────────────────────────────────────────

inline function addLoop(name, drummer, style, bpm, type, path)
{
    local loop = {};
    loop.name    = name;
    loop.drummer = drummer;
    loop.style   = style;
    loop.bpm     = bpm;
    loop.type    = type;
    loop.path    = path;
    allLoops.push(loop);
};

// Starter placeholder loops — real files populated from expansion pack JSONs
addLoop("Groove 01",          "Starter Kit", "Rock",   120, "groove", "{PROJECT_FOLDER}AudioFiles/Grooves/Starter/Groove_01.wav");
addLoop("Groove 02",          "Starter Kit", "Funk",   100, "groove", "{PROJECT_FOLDER}AudioFiles/Grooves/Starter/Groove_02.wav");
addLoop("Groove 03",          "Starter Kit", "Jazz",    90, "groove", "{PROJECT_FOLDER}AudioFiles/Grooves/Starter/Groove_03.wav");
addLoop("Groove 04",          "Starter Kit", "Blues",   80, "groove", "{PROJECT_FOLDER}AudioFiles/Grooves/Starter/Groove_04.wav");
addLoop("Pat Boon - Lick 01", "Pat Boon",    "Rock",   128, "fill",   "{EXP_FOLDER}AudioFiles/Grooves/PatBoon/PatBoon_Lick_01.wav");
addLoop("Pat Boon - Lick 02", "Pat Boon",    "Funk",   110, "fill",   "{EXP_FOLDER}AudioFiles/Grooves/PatBoon/PatBoon_Lick_02.wav");
addLoop("Debbie Boon - Fill 01", "Debbie Boon", "Jazz",  95, "fill", "{EXP_FOLDER}AudioFiles/Grooves/DebbieBoon/DebbieBoon_Fill_01.wav");
addLoop("Debbie Boon - Groove 01", "Debbie Boon", "R&B", 88, "groove", "{EXP_FOLDER}AudioFiles/Grooves/DebbieBoon/DebbieBoon_Groove_01.wav");

applyFilters();
