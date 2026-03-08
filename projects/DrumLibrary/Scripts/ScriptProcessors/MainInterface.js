/** Drum Library - Main Interface Controller
*
*   Master UI script: handles page routing, kit/drummer selection,
*   MIDI note triggers, hit zone animation, and expansion loading.
*
*   Tab order: KIT (0) | MIXER (1) | FX (2) | GROOVES (3)
*/

// ─────────────────────────────────────────────────────────────────────────────
// UI SIZE & FRONT INTERFACE
// ─────────────────────────────────────────────────────────────────────────────

Content.makeFrontInterface(1200, 750);

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const var NUM_MIC_POSITIONS = 4;
const var MIC_NAMES         = ["Close", "OH L", "OH R", "Room"];
const var MIC_IDS           = ["Close", "OHLeft", "OHRight", "Room"];

const var INSTRUMENT_NAMES = ["Kick", "Snare", "HiHat", "Tom1", "Tom2", "Tom3", "Tom4", "Crash1", "Crash2", "Ride", "Splash"];
const var INSTRUMENT_NOTES = [36,     38,      42,      50,     48,     45,     43,     49,      57,      51,     55];

// GM note → instrument index lookup (built at init)
var noteToInstrumentIndex = {};
for (var i = 0; i < INSTRUMENT_NOTES.length; i++)
{
    noteToInstrumentIndex[INSTRUMENT_NOTES[i]] = i;
}

// ─────────────────────────────────────────────────────────────────────────────
// SAMPLER REFERENCES
// ─────────────────────────────────────────────────────────────────────────────

const var KickSampler   = Synth.getSampler("Kick Sampler");
const var SnareSampler  = Synth.getSampler("Snare Sampler");
const var HiHatSampler  = Synth.getSampler("HiHat Sampler");
const var TomSampler    = Synth.getSampler("Tom Sampler");
const var CymbalSampler = Synth.getSampler("Cymbal Sampler");

// ─────────────────────────────────────────────────────────────────────────────
// FX REFERENCES
// ─────────────────────────────────────────────────────────────────────────────

const var PlateReverb  = Synth.getEffect("Plate Reverb");
const var RoomReverb   = Synth.getEffect("Room Reverb");
const var SnareReverb  = Synth.getEffect("Snare Reverb");
const var SlapDelay    = Synth.getEffect("Slap Delay");

// ─────────────────────────────────────────────────────────────────────────────
// BACKGROUND & TAB SYSTEM
// ─────────────────────────────────────────────────────────────────────────────

const var bgPanel = Content.addPanel("bgPanel", 0, 0);
bgPanel.set("width", 1200);
bgPanel.set("height", 750);
bgPanel.set("allowCallbacks", "No callbacks");
bgPanel.setPaintRoutine(function(g)
{
    g.fillAll(0xFF1A1A1A);
    g.setColour(0xFF111111);
    g.fillRect([0, 0, 1200, 50]);
    g.setColour(0xFF2A2A2A);
    g.fillRect([0, 50, 1200, 2]);
});

// Tab button strip
const var TAB_LABELS = ["KIT", "MIXER", "FX", "GROOVES"];
var tabButtons = [];
var currentTab = 0;

inline function createTabButton(label, index)
{
    local btn = Content.addButton(label + "Tab", 20 + (index * 120), 12);
    btn.set("width", 110);
    btn.set("height", 26);
    btn.set("text", label);
    btn.set("isMomentary", false);
    btn.setControlCallback(onTabButtonControl);
    return btn;
};

for (var i = 0; i < TAB_LABELS.length; i++)
{
    tabButtons.push(createTabButton(TAB_LABELS[i], i));
}

// Page panels (full content area below tab bar)
var pagePanels = [];

inline function createPagePanel(pageIndex)
{
    local p = Content.addPanel("Page" + pageIndex, 0, 52);
    p.set("width", 1200);
    p.set("height", 698);
    p.set("visible", pageIndex == 0);
    return p;
};

for (var i = 0; i < 4; i++)
{
    pagePanels.push(createPagePanel(i));
}

inline function onTabButtonControl(component, value)
{
    if (value == 0) return;

    for (local i = 0; i < TAB_LABELS.length; i++)
    {
        if (component.get("text") == TAB_LABELS[i])
        {
            currentTab = i;
        }
    }

    for (local i = 0; i < pagePanels.length; i++)
    {
        pagePanels[i].set("visible", i == currentTab);
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// KIT PAGE (Tab 0)
// ─────────────────────────────────────────────────────────────────────────────

const var kitPage = pagePanels[0];

kitPage.setPaintRoutine(function(g)
{
    g.fillAll(0xFF1A1A1A);
    g.setColour(0xFF252525);
    g.fillRoundedRectangle([20, 20, 360, 658], 8);
    g.setColour(0xFF2E2E2E);
    g.fillRoundedRectangle([400, 20, 780, 658], 8);
    g.setColour(0xFFD4823A);
    g.setFont("Bold", 13.0);
    g.drawText("DRUMMER", [20, 20, 360, 30]);
    g.setColour(0xFFAAAAAA);
    g.setFont("Regular", 11.0);
    g.drawText("Kit View", [400, 20, 780, 30]);
});

// Drummer selector
const var drummerSelector = Content.addComboBox("drummerSelector", 30, 60);
drummerSelector.set("width", 340);
drummerSelector.set("height", 30);
drummerSelector.set("text", "Select Drummer");
drummerSelector.set("items", "Starter Kit");

// Kit selector
const var kitSelector = Content.addComboBox("kitSelector", 30, 105);
kitSelector.set("width", 340);
kitSelector.set("height", 30);
kitSelector.set("text", "Select Kit");
kitSelector.set("items", "Starter Kit A");

// Drummer info card
const var drummerNameLabel = Content.addLabel("drummerNameLabel", 30, 150);
drummerNameLabel.set("width", 340);
drummerNameLabel.set("height", 28);
drummerNameLabel.set("text", "Starter Kit");
drummerNameLabel.set("fontSize", 18);
drummerNameLabel.set("fontStyle", "Bold");
drummerNameLabel.set("textColour", 0xFFD4823A);

const var drummerStyleLabel = Content.addLabel("drummerStyleLabel", 30, 180);
drummerStyleLabel.set("width", 340);
drummerStyleLabel.set("height", 22);
drummerStyleLabel.set("text", "Style: All-Around");
drummerStyleLabel.set("fontSize", 12);
drummerStyleLabel.set("textColour", 0xFF888888);

// Hit zone panels — displayed in the kit view area
// Each hit zone is a clickable panel that highlights on MIDI trigger
var hitZonePanels = [];

// Hit zone layout positions (x, y within kit page, 400px offset for kit area)
var hitZoneLayout = [
    [620, 480, 80, 80,  "KICK"],
    [560, 320, 70, 70,  "SNARE"],
    [470, 220, 55, 55,  "HH"],
    [700, 220, 60, 60,  "TOM1"],
    [760, 260, 60, 60,  "TOM2"],
    [820, 320, 65, 65,  "TOM3"],
    [870, 390, 70, 70,  "TOM4"],
    [450, 160, 65, 65,  "CRASH1"],
    [900, 170, 65, 65,  "CRASH2"],
    [950, 240, 70, 55,  "RIDE"],
    [500, 190, 45, 45,  "SPLASH"]
];

var hitZoneActive = [];
for (var i = 0; i < INSTRUMENT_NAMES.length; i++)
{
    hitZoneActive.push(false);

    local layout  = hitZoneLayout[i];
    local hzPanel = Content.addPanel("HZ_" + INSTRUMENT_NAMES[i], layout[0], layout[1] + 52);
    hzPanel.set("width", layout[2]);
    hzPanel.set("height", layout[3]);
    local hzLabel = layout[4];
    local hzIndex = i;

    hzPanel.setPaintRoutine(function(g)
    {
        local isActive = hitZoneActive[hzIndex];
        local baseCol  = isActive ? 0xFFD4823A : 0xFF3A3A3A;
        local rimCol   = isActive ? 0xFFFFAA55 : 0xFF555555;
        g.setColour(baseCol);
        g.fillEllipse([2, 2, this.getWidth() - 4, this.getHeight() - 4]);
        g.setColour(rimCol);
        g.drawEllipse([2, 2, this.getWidth() - 4, this.getHeight() - 4], 2.0);
        g.setColour(0xFFFFFFFF);
        g.setFont("Bold", 9.0);
        g.drawText(hzLabel, [0, 0, this.getWidth(), this.getHeight()]);
    });

    hitZonePanels.push(hzPanel);
}

// Transpose control
const var transposeKnob = Content.addKnob("transposeKnob", 30, 600);
transposeKnob.set("width", 70);
transposeKnob.set("height", 70);
transposeKnob.set("text", "Transpose");
transposeKnob.set("min", -24);
transposeKnob.set("max", 24);
transposeKnob.set("defaultValue", 0);
transposeKnob.set("stepSize", 1);
transposeKnob.set("mode", "Discrete");

// ─────────────────────────────────────────────────────────────────────────────
// MIXER PAGE (Tab 1) — delegated to MixerPage.js via include
// ─────────────────────────────────────────────────────────────────────────────

const var mixerPage = pagePanels[1];

// ─────────────────────────────────────────────────────────────────────────────
// FX PAGE (Tab 2) — delegated to FXPage.js
// ─────────────────────────────────────────────────────────────────────────────

const var fxPage = pagePanels[2];

// ─────────────────────────────────────────────────────────────────────────────
// GROOVES PAGE (Tab 3) — delegated to GroovePage.js
// ─────────────────────────────────────────────────────────────────────────────

const var groovesPage = pagePanels[3];

// ─────────────────────────────────────────────────────────────────────────────
// DRUMMER / KIT SELECTION CALLBACKS
// ─────────────────────────────────────────────────────────────────────────────

inline function onDrummerSelectorControl(component, value)
{
    local drummerName = component.getItemText();
    drummerNameLabel.set("text", drummerName);
};

drummerSelector.setControlCallback(onDrummerSelectorControl);

inline function onKitSelectorControl(component, value)
{
    local kitName = component.getItemText();
    KickSampler.loadSampleMap("Starter_Kick");
    SnareSampler.loadSampleMap("Starter_Snare");
    HiHatSampler.loadSampleMap("Starter_HiHat");
    TomSampler.loadSampleMap("Starter_Toms");
    CymbalSampler.loadSampleMap("Starter_Cymbals");
};

kitSelector.setControlCallback(onKitSelectorControl);

// ─────────────────────────────────────────────────────────────────────────────
// TRANSPOSE CALLBACK
// ─────────────────────────────────────────────────────────────────────────────

var currentTranspose = 0;

inline function onTransposeKnobControl(component, value)
{
    currentTranspose = value;
};

transposeKnob.setControlCallback(onTransposeKnobControl);

// ─────────────────────────────────────────────────────────────────────────────
// MIDI CALLBACKS
// ─────────────────────────────────────────────────────────────────────────────

// Timer for hit zone flash decay (fires every 80ms)
const var HIT_FLASH_DURATION_MS = 80;

function onNoteOn()
{
    local note = Message.getNoteNumber();
    local idx  = noteToInstrumentIndex[note];

    if (idx != undefined)
    {
        hitZoneActive[idx] = true;
        hitZonePanels[idx].repaint();
        Engine.setTimer(HIT_FLASH_DURATION_MS * idx + 1, 0);
    }
}

function onNoteOff()
{
}

function onController()
{
    // CC routing handled per-control via macro system
}

function onTimer()
{
    // Decay all active hit zones
    for (var i = 0; i < hitZoneActive.length; i++)
    {
        if (hitZoneActive[i])
        {
            hitZoneActive[i] = false;
            hitZonePanels[i].repaint();
        }
    }
}

function onControl(number, value)
{
}
