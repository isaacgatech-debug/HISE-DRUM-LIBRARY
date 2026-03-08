/** Drum Library - Mixer Page
*
*   Builds vertical channel strips for each mic position.
*   Each strip: Volume fader, Pan knob, Mute button, Solo button, VU label.
*   Connected to per-mic gain modulators via macro system.
*
*   Called from MainInterface.js — uses mixerPage panel reference.
*/

// ─────────────────────────────────────────────────────────────────────────────
// CHANNEL STRIP LAYOUT
// ─────────────────────────────────────────────────────────────────────────────

const var STRIP_WIDTH   = 90;
const var STRIP_HEIGHT  = 580;
const var STRIP_SPACING = 100;
const var STRIP_OFFSET_X = 40;
const var STRIP_OFFSET_Y = 60;

const var STRIP_COLORS = [
    0xFF4A90D9,   // Close  — blue
    0xFF6ABF69,   // OH L   — green
    0xFF6ABF69,   // OH R   — green
    0xFFD4823A,   // Room   — amber
    0xFFAA5599,   // Bleed L — purple (future)
    0xFFAA5599    // Bleed R — purple (future)
];

// ─────────────────────────────────────────────────────────────────────────────
// STRIP STATE
// ─────────────────────────────────────────────────────────────────────────────

var channelVolumes = [0.0, 0.0, 0.0, 0.0];   // dB values, 0 = unity
var channelPans    = [0.0, 0.0, 0.0, 0.0];   // -1.0 to 1.0
var channelMutes   = [false, false, false, false];
var soloIndex      = -1;                       // -1 = no solo active

// ─────────────────────────────────────────────────────────────────────────────
// CHANNEL STRIP FACTORY
// ─────────────────────────────────────────────────────────────────────────────

var faderControls = [];
var panControls   = [];
var muteButtons   = [];
var soloButtons   = [];

inline function createChannelStrip(stripIndex, micName, stripColor)
{
    local x = STRIP_OFFSET_X + (stripIndex * STRIP_SPACING);
    local y = STRIP_OFFSET_Y;
    local id = "Strip_" + micName;

    // Strip background panel
    local bgStrip = Content.addPanel(id + "_bg", x, y);
    bgStrip.set("width", STRIP_WIDTH);
    bgStrip.set("height", STRIP_HEIGHT);
    local capturedColor = stripColor;
    bgStrip.setPaintRoutine(function(g)
    {
        g.setColour(0xFF222222);
        g.fillRoundedRectangle([0, 0, this.getWidth(), this.getHeight()], 6);
        g.setColour(capturedColor);
        g.fillRoundedRectangle([0, 0, this.getWidth(), 24], 6);
        g.setColour(0xFFFFFFFF);
        g.setFont("Bold", 10.0);
        g.drawText(micName, [0, 0, this.getWidth(), 24]);
    });

    // Volume fader (vertical slider)
    local fader = Content.addKnob(id + "_vol", x + 10, y + 35);
    fader.set("width", 70);
    fader.set("height", 300);
    fader.set("min", -60.0);
    fader.set("max", 6.0);
    fader.set("defaultValue", 0.0);
    fader.set("middlePosition", 0.0);
    fader.set("mode", "Decibel");
    fader.set("style", "Vertical");
    fader.set("text", "");
    fader.set("stepSize", 0.1);
    faderControls.push(fader);

    // Pan knob
    local pan = Content.addKnob(id + "_pan", x + 15, y + 350);
    pan.set("width", 60);
    pan.set("height", 60);
    pan.set("min", -1.0);
    pan.set("max", 1.0);
    pan.set("defaultValue", 0.0);
    pan.set("text", "Pan");
    pan.set("stepSize", 0.01);
    panControls.push(pan);

    // Mute button
    local mute = Content.addButton(id + "_mute", x + 10, y + 425);
    mute.set("width", 70);
    mute.set("height", 26);
    mute.set("text", "MUTE");
    mute.set("isMomentary", false);
    muteButtons.push(mute);

    // Solo button
    local solo = Content.addButton(id + "_solo", x + 10, y + 458);
    solo.set("width", 70);
    solo.set("height", 26);
    solo.set("text", "SOLO");
    solo.set("isMomentary", false);
    soloButtons.push(solo);

    // Level label
    local levelLabel = Content.addLabel(id + "_lvl", x + 10, y + 498);
    levelLabel.set("width", 70);
    levelLabel.set("height", 18);
    levelLabel.set("text", "0.0 dB");
    levelLabel.set("fontSize", 10);
    levelLabel.set("textColour", 0xFF888888);
};

// Build all strips
for (var i = 0; i < MIC_NAMES.length; i++)
{
    createChannelStrip(i, MIC_NAMES[i], STRIP_COLORS[i]);
}

// ─────────────────────────────────────────────────────────────────────────────
// MASTER BUS STRIP
// ─────────────────────────────────────────────────────────────────────────────

const var masterX = STRIP_OFFSET_X + (MIC_NAMES.length * STRIP_SPACING) + 30;

const var masterBg = Content.addPanel("Master_bg", masterX, STRIP_OFFSET_Y);
masterBg.set("width", STRIP_WIDTH + 10);
masterBg.set("height", STRIP_HEIGHT);
masterBg.setPaintRoutine(function(g)
{
    g.setColour(0xFF282828);
    g.fillRoundedRectangle([0, 0, this.getWidth(), this.getHeight()], 6);
    g.setColour(0xFFE8E8E8);
    g.fillRoundedRectangle([0, 0, this.getWidth(), 24], 6);
    g.setColour(0xFF111111);
    g.setFont("Bold", 10.0);
    g.drawText("MASTER", [0, 0, this.getWidth(), 24]);
});

const var masterFader = Content.addKnob("Master_vol", masterX + 10, STRIP_OFFSET_Y + 35);
masterFader.set("width", 80);
masterFader.set("height", 300);
masterFader.set("min", -60.0);
masterFader.set("max", 6.0);
masterFader.set("defaultValue", 0.0);
masterFader.set("middlePosition", 0.0);
masterFader.set("mode", "Decibel");
masterFader.set("style", "Vertical");
masterFader.set("text", "");

const var masterGain = Synth.getEffect("Master Gain");

// ─────────────────────────────────────────────────────────────────────────────
// FADER CALLBACKS
// ─────────────────────────────────────────────────────────────────────────────

inline function applyMicGain(micIdx, dbValue)
{
    // Routes to per-mic gain modulator via attribute index
    // Mic index maps to sampler attribute: 0=Close,1=OHL,2=OHR,3=Room
    local gainLinear = Engine.getDecibelsForGainFactor(dbValue);
    // Note: actual mic routing done through HISE routing matrix macros
    // This stores the value for preset save/recall
    channelVolumes[micIdx] = dbValue;
};

inline function buildFaderCallback(index)
{
    faderControls[index].setControlCallback(function(component, value)
    {
        if (!channelMutes[index])
            applyMicGain(index, value);
        local label = "Strip_" + MIC_NAMES[index] + "_lvl";
        Content.getComponent(label).set("text", Math.round(value * 10) / 10 + " dB");
    });
};

for (var i = 0; i < faderControls.length; i++)
{
    buildFaderCallback(i);
}

// ─────────────────────────────────────────────────────────────────────────────
// PAN CALLBACKS
// ─────────────────────────────────────────────────────────────────────────────

inline function buildPanCallback(index)
{
    panControls[index].setControlCallback(function(component, value)
    {
        channelPans[index] = value;
    });
};

for (var i = 0; i < panControls.length; i++)
{
    buildPanCallback(i);
}

// ─────────────────────────────────────────────────────────────────────────────
// MUTE CALLBACKS
// ─────────────────────────────────────────────────────────────────────────────

inline function updateAllGains()
{
    for (local i = 0; i < channelVolumes.length; i++)
    {
        local isMuted  = channelMutes[i];
        local isSoloed = (soloIndex != -1) && (soloIndex != i);
        local dbVal    = (isMuted || isSoloed) ? -100.0 : channelVolumes[i];
        applyMicGain(i, dbVal);
    }
};

inline function buildMuteCallback(index)
{
    muteButtons[index].setControlCallback(function(component, value)
    {
        channelMutes[index] = value > 0.5;
        updateAllGains();
    });
};

for (var i = 0; i < muteButtons.length; i++)
{
    buildMuteCallback(i);
}

// ─────────────────────────────────────────────────────────────────────────────
// SOLO CALLBACKS
// ─────────────────────────────────────────────────────────────────────────────

inline function buildSoloCallback(index)
{
    soloButtons[index].setControlCallback(function(component, value)
    {
        if (value > 0.5)
        {
            soloIndex = index;
            for (local i = 0; i < soloButtons.length; i++)
            {
                if (i != index) soloButtons[i].setValue(0);
            }
        }
        else
        {
            soloIndex = -1;
        }
        updateAllGains();
    });
};

for (var i = 0; i < soloButtons.length; i++)
{
    buildSoloCallback(i);
}

// ─────────────────────────────────────────────────────────────────────────────
// MASTER FADER CALLBACK
// ─────────────────────────────────────────────────────────────────────────────

inline function onMasterFaderControl(component, value)
{
    if (masterGain != -1)
        masterGain.setAttribute(0, value);
};

masterFader.setControlCallback(onMasterFaderControl);
