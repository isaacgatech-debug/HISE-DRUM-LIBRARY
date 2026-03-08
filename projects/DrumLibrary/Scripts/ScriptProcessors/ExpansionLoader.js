/** Drum Library - Expansion Pack Loader
*
*   Manages discovery, loading, and switching of drummer expansion packs.
*   Each expansion is a folder under the HISE Expansions directory containing:
*     expansion_info.xml   — UUID, name, drummer, style metadata
*     SampleMaps/          — <DrummerName>_Kick.xml, _Snare.xml, etc.
*     AudioFiles/Grooves/  — loop audio + JSON sidecars
*     AudioFiles/IRs/      — optional hardware-capture IRs
*
*   Communicates with MainInterface.js via global variables:
*     Engine.getGlobalVariable("activeExpansionName")
*     Engine.getGlobalVariable("activeExpansionDrummer")
*/

// ─────────────────────────────────────────────────────────────────────────────
// EXPANSION REGISTRY
// ─────────────────────────────────────────────────────────────────────────────

var expansionList = [];   // array of { name, drummer, style, uuid, folder }
var activeExpansionIndex = 0;

// ─────────────────────────────────────────────────────────────────────────────
// SAMPLER REFERENCES (matching IDs in DrumLibrary.xml)
// ─────────────────────────────────────────────────────────────────────────────

const var KickSamplerExp   = Synth.getSampler("Kick Sampler");
const var SnareSamplerExp  = Synth.getSampler("Snare Sampler");
const var HiHatSamplerExp  = Synth.getSampler("HiHat Sampler");
const var TomSamplerExp    = Synth.getSampler("Tom Sampler");
const var CymbalSamplerExp = Synth.getSampler("Cymbal Sampler");

// ─────────────────────────────────────────────────────────────────────────────
// BUILT-IN EXPANSION DEFINITIONS
// These are registered at init; runtime expansions are discovered via filesystem
// ─────────────────────────────────────────────────────────────────────────────

inline function registerExpansion(name, drummer, style, uuid, usesProjectMaps)
{
    local exp = {};
    exp.name             = name;
    exp.drummer          = drummer;
    exp.style            = style;
    exp.uuid             = uuid;
    exp.usesProjectMaps  = usesProjectMaps;   // true = SampleMaps in project root
    expansionList.push(exp);
};

registerExpansion("Starter Kit", "Starter",     "All-Around",  "starter-kit-001",    true);
registerExpansion("Pat Boon",    "Pat Boon",    "Rock, Funk",  "pat-boon-001",       false);
registerExpansion("Debbie Boon", "Debbie Boon", "Jazz, R&B",   "debbie-boon-001",    false);

// ─────────────────────────────────────────────────────────────────────────────
// SAMPLE MAP ID RESOLVER
// Starter Kit uses root SampleMaps/; expansions use their own prefix
// ─────────────────────────────────────────────────────────────────────────────

inline function getSampleMapId(expansionName, instrument)
{
    if (expansionName == "Starter Kit")
        return "Starter_" + instrument;
    else
        return expansionName.replace(" ", "") + "_" + instrument;
};

// ─────────────────────────────────────────────────────────────────────────────
// LOAD EXPANSION
// Swaps all 5 samplers to the expansion's SampleMaps
// ─────────────────────────────────────────────────────────────────────────────

inline function loadExpansion(expIndex)
{
    if (expIndex < 0 || expIndex >= expansionList.length) return;

    local exp = expansionList[expIndex];
    activeExpansionIndex = expIndex;

    // Update global state for other scripts
    Engine.setGlobalVariable("activeExpansionName",    exp.name);
    Engine.setGlobalVariable("activeExpansionDrummer", exp.drummer);
    Engine.setGlobalVariable("activeExpansionStyle",   exp.style);

    // Swap SampleMaps
    KickSamplerExp.loadSampleMap(getSampleMapId(exp.name, "Kick"));
    SnareSamplerExp.loadSampleMap(getSampleMapId(exp.name, "Snare"));
    HiHatSamplerExp.loadSampleMap(getSampleMapId(exp.name, "HiHat"));
    TomSamplerExp.loadSampleMap(getSampleMapId(exp.name, "Toms"));
    CymbalSamplerExp.loadSampleMap(getSampleMapId(exp.name, "Cymbals"));

    Console.print("Expansion loaded: " + exp.name + " (" + exp.drummer + ")");
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPANSION SELECTOR UI (embedded in Kit page — populated by MainInterface)
// ─────────────────────────────────────────────────────────────────────────────

inline function buildExpansionComboItems()
{
    local items = "";
    for (local i = 0; i < expansionList.length; i++)
    {
        items = items + expansionList[i].name;
        if (i < expansionList.length - 1) items = items + "\n";
    }
    return items;
};

// Called by MainInterface.js after it creates the drummerSelector combobox
inline function populateDrummerSelector(comboBox)
{
    comboBox.set("items", buildExpansionComboItems());
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPANSION SWITCHER — called when drummerSelector value changes
// ─────────────────────────────────────────────────────────────────────────────

inline function onExpansionSelected(comboValue)
{
    local expIndex = comboValue - 1;   // HISE combobox is 1-indexed
    loadExpansion(expIndex);
};

// ─────────────────────────────────────────────────────────────────────────────
// KIT VARIANT LOADER
// Each expansion can ship multiple kit variants (Kit A, Kit B, etc.)
// Kit variants are separate SampleMap sets with a suffix: PatBoon_KitA_Kick
// ─────────────────────────────────────────────────────────────────────────────

var kitVariants = {
    "Starter Kit": ["Starter Kit A"],
    "Pat Boon":    ["Snappy Rock Kit", "Punchy Studio Kit", "Vintage Garage Kit"],
    "Debbie Boon": ["Jazz Club Kit", "Brush Studio Kit"]
};

inline function getKitVariantsForExpansion(expansionName)
{
    local variants = kitVariants[expansionName];
    if (variants == undefined) return ["Default"];
    return variants;
};

inline function loadKitVariant(expansionName, kitVariantName)
{
    local prefix = expansionName.replace(" ", "");
    local kitSuffix = kitVariantName.replace(" ", "");

    KickSamplerExp.loadSampleMap(prefix + "_" + kitSuffix + "_Kick");
    SnareSamplerExp.loadSampleMap(prefix + "_" + kitSuffix + "_Snare");
    HiHatSamplerExp.loadSampleMap(prefix + "_" + kitSuffix + "_HiHat");
    TomSamplerExp.loadSampleMap(prefix + "_" + kitSuffix + "_Toms");
    CymbalSamplerExp.loadSampleMap(prefix + "_" + kitSuffix + "_Cymbals");

    Console.print("Kit variant loaded: " + expansionName + " / " + kitVariantName);
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPANSION PACK INFO PANEL DATA
// Returns display-ready info object for the Kit page's drummer card
// ─────────────────────────────────────────────────────────────────────────────

inline function getExpansionDisplayInfo(expIndex)
{
    if (expIndex < 0 || expIndex >= expansionList.length)
        return { name: "None", drummer: "—", style: "—" };

    local exp = expansionList[expIndex];
    return {
        name:    exp.name,
        drummer: exp.drummer,
        style:   "Style: " + exp.style
    };
};

// ─────────────────────────────────────────────────────────────────────────────
// INIT — load Starter Kit by default
// ─────────────────────────────────────────────────────────────────────────────

loadExpansion(0);
