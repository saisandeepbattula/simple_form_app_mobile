"use strict";

const STORAGE_KEY = "leo-lofts-mobile-data-v1";
const SEED_VERSION_KEY = `${STORAGE_KEY}-seed-version`;
const SEED_VERSION = "9";
const EMPTY_SAMPLE_RECORDS_VERSION = 6;
const MAX_EGGS_PER_CLUTCH = 36;
const FOSTERING_STATUS_LOCKED_MESSAGE = "Fostering status is locked. To correct this egg, update its original parent pair, clutch, or egg record.";
const FOSTERED_EGG_STATUS_LOCKED_MESSAGE = "This Foster egg's status is controlled by its original parent pair. To correct it, update the original parent pair, clutch, or egg record.";
const BIRD_NAME_FIRST_WORDS = [
    "Azure", "Amber", "Aqua", "Autumn", "Berry", "Bluebell", "Breezy", "Clover",
    "Cocoa", "Coral", "Daisy", "Dewdrop", "Ember", "Feather", "Fern", "Flora",
    "Hazel", "Ivy", "Jade", "Juniper", "Lavender", "Maple", "Marigold", "Misty",
    "Olive", "Opal", "Peaches", "Pearl", "Pebble", "Poppy", "Rain", "River",
    "Robin", "Rosie", "Sage", "Skye", "Snowdrop", "Sunny", "Violet", "Willow", "Wren",
    "Acorn", "Almond", "Apple", "Apricot", "Aster", "Bambi", "Bashful", "Blossom",
    "Bonbon", "Buttercup", "Button", "Candy", "Caramel", "Cherry", "Cinnamon",
    "Clementine", "Cotton", "Cricket", "Doodle", "Dottie", "Fawn", "Fizzy", "Fluffy",
    "Frizzle", "Goldie", "Honey", "Indigo", "Kiki", "Lemon", "Lily", "Luna", "Mango",
    "Mellow", "Merry", "Muffin", "Nectar", "Nibbles", "Nugget", "Orchid", "Peanut",
    "Pepper", "Pickles", "Plucky", "Pumpkin", "Quill", "Raspberry", "Rosy", "Saffron",
    "Shimmer", "Smokey", "Squeaky", "Sugar", "Taffy", "Tangerine", "Tinker", "Toffee",
    "Twinkle", "Velvet", "Zippy"
];
const BIRD_NAME_SECOND_WORDS = [
    "Breeze", "Chirp", "Cloud", "Comet", "Dove", "Dream", "Echo", "Feather",
    "Finch", "Flurry", "Glider", "Hopper", "Jewel", "Lark", "Littlewing", "Meadow",
    "Moonbeam", "Nestling", "Petal", "Pip", "Plume", "Ruffles", "Skipper", "Songbird",
    "Sparrow", "Starling", "Sunbeam", "Sweetpea", "Wanderer", "Whistle", "Wing", "Wish",
    "Acorn", "Angel", "Arrow", "Aviator", "Balloon", "Bard", "Beacon", "Biscuit",
    "Bluejay", "Bumble", "Butterfly", "Caper", "Carousel", "Castle", "Chatter",
    "Chickadee", "Chipper", "Cocoon", "Confetti", "Crumb", "Dancer", "Dandelion",
    "Dazzle", "Doodle", "Drifter", "Featherbed", "Firefly", "Firework", "Flapjack",
    "Flutter", "Frolic", "Galaxy", "Giggle", "Glitter", "Glimmer", "Gosling",
    "Harmony", "Heart", "Hummingbird", "Jingle", "Joy", "Kestrel", "Kite", "Lullaby",
    "Magic", "Marmalade", "Marshmallow", "Merrywing", "Mittens", "Murmur", "Mystery",
    "Noodle", "Owl", "Parade", "Parrot", "Peep", "Pigeon", "Puddle", "Quaver",
    "Rainbow", "Riddle", "Rocket", "Rover", "Sailor", "Sapphire", "Serenade", "Shuttle",
    "Skylark"
];
const EMPTY_DATA = {
    birds: [],
    pairs: [],
    clutches: [],
    lofts: [],
    breeds: [],
    eggStatuses: [],
    loftTypes: [],
    loftStatuses: [],
    birdTypes: ["Pigeons"],
    birdTypeIds: {},
    sexes: ["Cock", "Hen"],
    statuses: ["Active", "Breeding", "Retired", "Sold", "Deceased"]
};
const DEFAULT_DATA = {
    ...window.APP_SEED_DATA,
    birds: [],
    pairs: [],
    clutches: [],
    lofts: [],
    loftTypes: [
        "Community Loft", "Breeding Loft", "Show Pen", "Single Bird Loft",
        "Multi Bird Loft", "Flight Loft", "Nursery Loft", "Quarantine Loft", "Foster Loft"
    ],
    loftStatuses: ["In Possession", "In Maintenance", "Ordered", "In Transit", "Lost in shipment"],
    eggStatuses: ["Laid", "Hatched", "Dead in Egg", "Spoiled", "Transferred to Foster", "Fostering"]
};

function copyDefaultData() {
    return { ...copyEmptyData(), ...JSON.parse(JSON.stringify(DEFAULT_DATA)) };
}

function copyEmptyData() {
    return JSON.parse(JSON.stringify(EMPTY_DATA));
}

function copyEmptyDataWithCatalogs() {
    const empty = copyEmptyData();
    const bundled = copyDefaultData();
    empty.breeds = bundled.breeds;
    empty.eggStatuses = bundled.eggStatuses;
    empty.loftTypes = bundled.loftTypes;
    empty.loftStatuses = bundled.loftStatuses;
    empty.birdTypes = bundled.birdTypes;
    empty.sexes = bundled.sexes;
    empty.statuses = bundled.statuses;
    return empty;
}

function appendMissing(current, additions, getKey) {
    const result = [...current];
    const keys = new Set(current.map(getKey));
    for (const item of additions) {
        const key = getKey(item);
        if (!keys.has(key)) {
            result.push(item);
            keys.add(key);
        }
    }
    return result;
}

function mergeSeedData(saved) {
    const seed = copyDefaultData();
    saved.birds = appendMissing(saved.birds, seed.birds, bird => bird.id);
    saved.pairs = appendMissing(saved.pairs, seed.pairs, pair => pair.id);
    saved.clutches = appendMissing(saved.clutches, seed.clutches, clutch => clutch.id);
    saved.lofts = saved.lofts || [];
    saved.breeds = appendMissing(saved.breeds, seed.breeds, breed => `${breed.name.toLowerCase()}|${breed.bird_type.toLowerCase()}`);
    saved.eggStatuses = appendMissing(saved.eggStatuses || [], seed.eggStatuses, value => value.toLocaleLowerCase());
    saved.loftTypes = appendMissing(saved.loftTypes, seed.loftTypes, value => value.toLowerCase());
    saved.loftStatuses = appendMissing(saved.loftStatuses, seed.loftStatuses, value => value.toLowerCase());
    saved.birdTypes = appendMissing(saved.birdTypes, seed.birdTypes, value => value.toLowerCase());
    saved.sexes = appendMissing(saved.sexes, seed.sexes, value => value.toLowerCase());
    saved.statuses = appendMissing(saved.statuses, seed.statuses, value => value.toLowerCase());
    return saved;
}

let data;
let screen = "birds";
let pairBreedFilter = "";
let pairBirdTypeFilter = "";
let pairBreedSearch = "";
let pairSearch = "";
let pairBreedActiveIndex = -1;
let pairBreedSuggestionsOpen = false;
let pairFiltersOpen = false;
let pairToExpandAfterClutchSave = "";
let pairToExpandAfterDetails = "";
let birdBreedActiveIndex = -1;
let birdBreedSuggestionsOpen = false;
let pairCreationPageActive = false;
let pairBirdDetailsId = "";
let pairBirdDetailsFromPage = false;
let breedingPairDetailsId = "";
let pairChickDetailsId = "";
let inhabitedLoftId = "";
let inhabitedBirdId = "";
const loftGroupOpenStates = new Map();
let birdFormPageActive = false;
let loftFormPageActive = false;
let pendingBarcodeScanInput = null;
let toastTimer;

function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

function uid() {
    return typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

function generateLoftId() {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const usedIds = new Set(data.lofts.map(loft => String(loft.loft_id || "").toUpperCase()));
    let loftId;
    do {
        loftId = `LL${Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("")}`;
    } while (usedIds.has(loftId));
    return loftId;
}

function getBreed(breedName, birdType) {
    return data.breeds.find(breed =>
        sameBreed(breed.name, breed.bird_type, breedName, birdType)
    );
}

function ensureBreed(breedName, birdType) {
    const name = String(breedName || "").trim() || "Unspecified";
    const type = String(birdType || "").trim() || "Pigeons";
    let breed = getBreed(name, type);
    if (!breed) {
        breed = { name, bird_type: type };
        data.breeds.push(breed);
    }
    return breed;
}

function canonicalBirdType(value) {
    const type = String(value || "").trim() || "Pigeons";
    return data.birdTypes.find(option => option.toLocaleLowerCase() === type.toLocaleLowerCase()) || type;
}

function sequentialCode(index, length, alphabet) {
    let value = index;
    let code = "";
    do {
        code = alphabet[value % alphabet.length] + code;
        value = Math.floor(value / alphabet.length);
    } while (value > 0);
    return code.padStart(length, alphabet[0]);
}

function nextCode(prefix, suffixLength, alphabet, used) {
    for (let index = 0; index < Math.pow(alphabet.length, suffixLength); index += 1) {
        const code = `${prefix}${sequentialCode(index, suffixLength, alphabet)}`;
        if (!used.has(code)) {
            used.add(code);
            return code;
        }
    }
    throw new Error(`No unique ID remains for prefix ${prefix}.`);
}

function randomCode(prefix, suffixLength, alphabet, used) {
    const limit = Math.pow(alphabet.length, suffixLength);
    for (let attempt = 0; attempt < 1000; attempt += 1) {
        const code = `${prefix}${sequentialCode(Math.floor(Math.random() * limit), suffixLength, alphabet)}`;
        if (!used.has(code)) {
            used.add(code);
            return code;
        }
    }
    return nextCode(prefix, suffixLength, alphabet, used);
}

function ensureSystemIds() {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const savedBreeds = new Map(data.breeds.map(breed => [
        `${String(breed.name || "").toLocaleLowerCase()}|${String(breed.bird_type || "").toLocaleLowerCase()}`,
        breed
    ]));
    const bundledBreedKeys = new Set(DEFAULT_DATA.breeds.map(breed =>
        `${breed.name.toLocaleLowerCase()}|${breed.bird_type.toLocaleLowerCase()}`
    ));
    data.breeds = [
        ...DEFAULT_DATA.breeds.map(breed =>
            savedBreeds.get(`${breed.name.toLocaleLowerCase()}|${breed.bird_type.toLocaleLowerCase()}`) || { ...breed }
        ),
        ...data.breeds.filter(breed =>
            !bundledBreedKeys.has(`${String(breed.name || "").toLocaleLowerCase()}|${String(breed.bird_type || "").toLocaleLowerCase()}`)
        )
    ];
    for (const breed of data.breeds) {
        breed.bird_type = canonicalBirdType(breed.bird_type);
    }
    for (const bird of data.birds) {
        bird.breed = String(bird.breed || "").trim() || "Unspecified";
        bird.bird_type = canonicalBirdType(bird.bird_type);
        ensureBreed(bird.breed, bird.bird_type);
    }
    for (const pair of data.pairs) {
        pair.breed = String(pair.breed || "").trim() || "Unspecified";
        pair.bird_type = canonicalBirdType(pair.bird_type || getBird(pair.male_id)?.bird_type);
        ensureBreed(pair.breed, pair.bird_type);
    }
    const typeNames = new Set([
        ...DEFAULT_DATA.birdTypes,
        ...data.birdTypes,
        ...data.breeds.map(breed => breed.bird_type),
        ...data.birds.map(bird => bird.bird_type),
        ...data.pairs.map(pair => pair.bird_type)
    ].map(value => String(value || "").trim()).filter(Boolean));
    data.birdTypeIds = data.birdTypeIds || {};
    const usedTypeIds = new Set();
    for (const type of typeNames) {
        const current = String(data.birdTypeIds[type] || "").toUpperCase();
        if (/^[A-Z]{2}$/.test(current) && !usedTypeIds.has(current)) {
            data.birdTypeIds[type] = current;
            usedTypeIds.add(current);
        } else {
            data.birdTypeIds[type] = nextCode("", 2, "ABCDEFGHIJKLMNOPQRSTUVWXYZ", usedTypeIds);
        }
    }

    const usedBreedIds = new Set();
    for (const breed of data.breeds) {
        const prefix = data.birdTypeIds[breed.bird_type] || data.birdTypeIds.Pigeons;
        const current = String(breed.id || "").toUpperCase();
        if (new RegExp(`^${prefix}[A-Z0-9]{2}$`).test(current) && !usedBreedIds.has(current)) {
            breed.id = current;
            usedBreedIds.add(current);
        } else {
            breed.id = nextCode(prefix, 2, alphabet, usedBreedIds);
        }
    }

    const usedBirdIds = new Set();
    const bundledBirdIds = new Set(DEFAULT_DATA.birds.map(bird => bird.id));
    for (const bird of data.birds) {
        const breed = getBreed(bird.breed, bird.bird_type);
        const prefix = breed.id;
        const current = String(bird.unique_id || "").toUpperCase();
        if (new RegExp(`^${prefix}[A-Z0-9]{3}$`).test(current) && !usedBirdIds.has(current)) {
            bird.unique_id = current;
            usedBirdIds.add(current);
        } else {
            bird.unique_id = bundledBirdIds.has(bird.id)
                ? nextCode(prefix, 3, alphabet, usedBirdIds)
                : randomCode(prefix, 3, alphabet, usedBirdIds);
        }
    }

    const usedPairIds = new Set();
    const bundledPairIds = new Set(DEFAULT_DATA.pairs.map(pair => pair.id));
    for (const pair of data.pairs) {
        const prefix = getBreed(pair.breed, pair.bird_type).id;
        const current = String(pair.unique_id || "").toUpperCase();
        if (new RegExp(`^${prefix}[A-Z0-9]{2}$`).test(current) && !usedPairIds.has(current)) {
            pair.unique_id = current;
            usedPairIds.add(current);
        } else {
            pair.unique_id = bundledPairIds.has(pair.id)
                ? nextCode(prefix, 2, alphabet, usedPairIds)
                : randomCode(prefix, 2, alphabet, usedPairIds);
        }
        pair.history = Array.isArray(pair.history) ? pair.history : [];
    }
}

function loadData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
        localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION);
        const fresh = copyDefaultData();
        data = fresh;
        ensureSystemIds();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        return fresh;
    }
    const parsed = JSON.parse(saved);
    const loaded = { ...copyEmptyData(), ...parsed };
    const storedSeedVersion = Number(localStorage.getItem(SEED_VERSION_KEY));
    if (localStorage.getItem(SEED_VERSION_KEY) !== SEED_VERSION) {
        mergeSeedData(loaded);
        if (!Number.isFinite(storedSeedVersion) || storedSeedVersion < EMPTY_SAMPLE_RECORDS_VERSION) {
            loaded.birds = [];
            loaded.pairs = [];
            loaded.clutches = [];
            loaded.lofts = [];
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
        localStorage.setItem(SEED_VERSION_KEY, SEED_VERSION);
    }
    data = loaded;
    ensureSystemIds();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loaded));
    return loaded;
}

try {
    data = loadData();
} catch (error) {
    data = copyDefaultData();
    window.addEventListener("load", () => toast("Saved data could not be read. Import a workbook to restore it."));
}

function persist(message) {
    ensureSystemIds();
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        toast("Could not save: device storage is full. Remove large photos or free space.");
        throw error;
    }
    render();
    if (message) toast(message);
}

function toast(message) {
    const element = document.getElementById("toast");
    element.textContent = message;
    element.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove("show"), 2800);
}

function today() {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function generateBirdName(currentName = "") {
    const usedNames = new Set(data.birds.map(bird => String(bird.name || "").trim().toLocaleLowerCase()));
    if (currentName.trim()) usedNames.add(currentName.trim().toLocaleLowerCase());
    const availableNames = BIRD_NAME_FIRST_WORDS.flatMap(firstWord =>
        BIRD_NAME_SECOND_WORDS
            .map(secondWord => `${firstWord} ${secondWord}`)
            .filter(name => !usedNames.has(name.toLocaleLowerCase()))
    );
    if (availableNames.length) return availableNames[Math.floor(Math.random() * availableNames.length)];

    const firstWord = BIRD_NAME_FIRST_WORDS[Math.floor(Math.random() * BIRD_NAME_FIRST_WORDS.length)];
    const secondWord = BIRD_NAME_SECOND_WORDS[Math.floor(Math.random() * BIRD_NAME_SECOND_WORDS.length)];
    const baseName = `${firstWord} ${secondWord}`;
    let generatedName = `${baseName} 2`;
    let suffix = 2;
    while (usedNames.has(generatedName.toLocaleLowerCase())) {
        suffix += 1;
        generatedName = `${baseName} ${suffix}`;
    }
    return generatedName;
}

function setScreen(value) {
    screen = value;
    pairCreationPageActive = false;
    pairBirdDetailsId = "";
    pairBirdDetailsFromPage = false;
    breedingPairDetailsId = "";
    pairChickDetailsId = "";
    inhabitedLoftId = "";
    inhabitedBirdId = "";
    birdFormPageActive = false;
    loftFormPageActive = false;
    if (value !== "pairs") pairBreedSuggestionsOpen = false;
    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle("active", button.dataset.screen === value);
    });
    render();
}

function closePairCreationPage() {
    if (!pairCreationPageActive) return;
    setScreen("pairs");
}

function openPairBirdDetails(pairId) {
    if (!getPair(pairId)) {
        toast("This breeding pair is no longer available.");
        return;
    }
    pairBirdDetailsFromPage = Boolean(breedingPairDetailsId);
    pairBirdDetailsId = pairId;
    render();
}

function closePairBirdDetails() {
    if (!pairBirdDetailsId) return;
    if (pairBirdDetailsFromPage) {
        pairBirdDetailsId = "";
        pairBirdDetailsFromPage = false;
        render();
        return;
    }
    breedingPairDetailsId = pairBirdDetailsId;
    pairBirdDetailsId = "";
    render();
}

function openBreedingPairDetails(pairId) {
    if (!activePairs().some(pair => pair.id === pairId)) {
        toast("This breeding pair is no longer available.");
        return;
    }
    breedingPairDetailsId = pairId;
    render();
}

function closeBreedingPairDetails() {
    if (!breedingPairDetailsId) return;
    pairToExpandAfterDetails = breedingPairDetailsId;
    breedingPairDetailsId = "";
    render();
    pairToExpandAfterDetails = "";
}

function closeBirdFormPage() {
    if (!birdFormPageActive) return;
    birdFormPageActive = false;
    render();
}

function closeLoftFormPage() {
    if (!loftFormPageActive) return;
    loftFormPageActive = false;
    render();
}

function closeModal() {
    birdBreedSuggestionsOpen = false;
    birdBreedActiveIndex = -1;
    const root = document.getElementById("dialog-root");
    root.lastElementChild?.remove();
}

function showMessageDialog(title, message) {
    const root = document.getElementById("dialog-root");
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `<section class="dialog" role="alertdialog" aria-modal="true">
        <div class="dialog-header"><h2>${escapeHtml(title)}</h2><button class="icon-button" data-action="close" aria-label="Close">✕</button></div>
        <p>${escapeHtml(message)}</p>
        <div class="dialog-actions"><button class="button" type="button" data-action="close">OK</button></div>
    </section>`;
    overlay.addEventListener("click", event => {
        if (event.target === overlay) closeModal();
    });
    root.append(overlay);
    overlay.querySelector('[data-action="close"]').focus();
}

function modal(title, body) {
    const root = document.getElementById("dialog-root");
    root.innerHTML = `<div class="overlay"><section class="dialog" role="dialog" aria-modal="true">
        <div class="dialog-header"><h2>${escapeHtml(title)}</h2><button class="icon-button" data-action="close" aria-label="Close">✕</button></div>
        ${body}</section></div>`;
    root.querySelector('[data-action="close"]').addEventListener("click", closeModal);
    root.querySelector(".overlay").addEventListener("click", event => {
        if (event.target === event.currentTarget) closeModal();
    });
}

function showPhotoLightbox(title, source, alt, details = "") {
    const root = document.getElementById("dialog-root");
    root.innerHTML = `<div class="photo-overlay"><section class="photo-dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="photo-lightbox-header"><div class="photo-lightbox-caption"><h2>${escapeHtml(title)}</h2>${details ? `<p>${escapeHtml(details)}</p>` : ""}</div><button class="icon-button" data-action="close" aria-label="Close photo">✕</button></div>
        <img class="photo-lightbox" src="${escapeHtml(source)}" alt="${escapeHtml(alt)}">
    </section></div>`;
    root.querySelector(".photo-overlay").addEventListener("click", event => {
        if (event.target === event.currentTarget) closeModal();
    });
    root.querySelector('[data-action="close"]').focus();
}

function field(label, name, value = "", type = "text", required = false, extra = "") {
    return `<label class="field"><span>${escapeHtml(label)}</span><input name="${escapeHtml(name)}" type="${type}" value="${escapeHtml(value)}" ${required ? "required" : ""} ${extra}></label>`;
}

function barcodeScanButton(inputId, label = "Scan barcode or QR code") {
    return `<button type="button" class="scan-icon-button" data-action="scan-barcode" data-target-input="${escapeHtml(inputId)}" aria-label="${escapeHtml(label)}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v14M6 5v14M9 5v14M13 5v14M16 5v14M19 5v14M21 5v14" /></svg>
    </button>`;
}

function loftIdField(label, name, value = "", required = false, trailing = "") {
    return `<div class="field loft-combobox">
        <div class="field-heading-row"><label for="loft-id-input">${escapeHtml(label)}</label>${trailing}</div>
        <div class="scan-input-wrap">
            <input id="loft-id-input" name="${escapeHtml(name)}_display" type="text" value="${escapeHtml(loftNameAndId(value))}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="loft-id-suggestions" autocomplete="off" ${required ? "required" : ""}>
            ${barcodeScanButton("loft-id-input", "Scan Loft ID barcode or QR code")}
        </div>
        <input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}">
        <div class="loft-suggestions" id="loft-id-suggestions" role="listbox" aria-label="Available lofts" hidden></div>
    </div>`;
}

function setupLoftIdSuggestions(input) {
    const container = input.closest(".loft-combobox");
    const suggestions = container.querySelector("#loft-id-suggestions");
    const valueInput = container.querySelector('input[type="hidden"]');
    let activeIndex = -1;
    const matchingLoft = () => {
        const entered = input.value.trim().toLocaleUpperCase();
        return data.lofts.find(loft => [
            String(loft.loft_id || ""),
            loftNameAndId(loft.loft_id)
        ].some(value => String(value).trim().toLocaleUpperCase() === entered));
    };
    const syncLoftId = () => {
        const loft = matchingLoft();
        valueInput.value = loft ? loft.loft_id : input.value.trim();
    };

    const closeSuggestions = () => {
        suggestions.hidden = true;
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-activedescendant");
        activeIndex = -1;
    };
    const renderSuggestions = open => {
        const term = matchingLoft() ? "" : input.value.trim().toLocaleLowerCase();
        const matches = data.lofts
            .filter(loft => String(loft.loft_id || "").trim()
                && (loft.multi_birds_allowed || loftBirds(loft).length === 0)
                && (!term || `${loft.name || ""} ${loft.loft_type || ""} ${loft.loft_id}`.toLocaleLowerCase().includes(term)))
            .slice()
            .sort((first, second) => String(first.name || "").localeCompare(String(second.name || "")));
        suggestions.innerHTML = matches.length
            ? matches.map((loft, index) => `<button type="button" class="loft-suggestion${loft.multi_birds_allowed ? " multi-birds-allowed" : ""}${index === activeIndex ? " active" : ""}" role="option" aria-selected="${index === activeIndex}" id="loft-suggestion-${index}" data-loft-id="${escapeHtml(loft.loft_id)}">
                <span>${escapeHtml(loft.name || "Loft")}</span><small>${escapeHtml([loft.loft_type, loft.loft_id].filter(Boolean).join(" · "))}</small>
            </button>`).join("")
            : `<p class="breed-suggestions-empty">No matching lofts.</p>`;
        suggestions.hidden = !open;
        input.setAttribute("aria-expanded", String(open));
        if (open && activeIndex >= 0 && matches[activeIndex]) {
            input.setAttribute("aria-activedescendant", `loft-suggestion-${activeIndex}`);
        } else {
            input.removeAttribute("aria-activedescendant");
        }
    };
    const selectSuggestion = button => {
        const loftId = button.dataset.loftId;
        input.value = loftNameAndId(loftId);
        valueInput.value = loftId;
        closeSuggestions();
    };

    syncLoftId();
    input.addEventListener("focus", () => {
        syncLoftId();
        activeIndex = -1;
        renderSuggestions(true);
    });
    input.addEventListener("input", () => {
        syncLoftId();
        activeIndex = -1;
        renderSuggestions(true);
    });
    input.addEventListener("keydown", event => {
        const options = [...suggestions.querySelectorAll("[data-loft-id]")];
        if (event.key === "Escape") {
            closeSuggestions();
        } else if (event.key === "ArrowDown" && options.length) {
            event.preventDefault();
            activeIndex = (activeIndex + 1) % options.length;
            renderSuggestions(true);
        } else if (event.key === "ArrowUp" && options.length) {
            event.preventDefault();
            activeIndex = activeIndex <= 0 ? options.length - 1 : activeIndex - 1;
            renderSuggestions(true);
        } else if (event.key === "Enter" && !suggestions.hidden && options[activeIndex]) {
            event.preventDefault();
            selectSuggestion(options[activeIndex]);
        }
    });
    suggestions.addEventListener("click", event => {
        const option = event.target.closest("[data-loft-id]");
        if (option) selectSuggestion(option);
    });
    container.addEventListener("focusout", event => {
        if (!container.contains(event.relatedTarget)) closeSuggestions();
    });
}

function selectField(label, name, values, selected, required = false, trailing = "") {
    const options = values.map(value => `<option value="${escapeHtml(value)}" ${value === selected ? "selected" : ""}>${escapeHtml(value)}</option>`).join("");
    if (trailing) {
        return `<div class="field"><div class="field-heading-row"><label for="${escapeHtml(name)}">${escapeHtml(label)}</label>${trailing}</div>
            <select id="${escapeHtml(name)}" name="${escapeHtml(name)}" ${required ? "required" : ""}><option value="">Select</option>${options}</select></div>`;
    }
    return `<label class="field"><span>${escapeHtml(label)}</span><select name="${escapeHtml(name)}" ${required ? "required" : ""}><option value="">Select</option>${options}</select></label>`;
}

function getBird(id) {
    return data.birds.find(bird => bird.id === id);
}

function getPair(id) {
    return data.pairs.find(pair => pair.id === id);
}

function pairBirdType(pair) {
    return String(pair?.bird_type || getBird(pair?.male_id)?.bird_type || "").trim();
}

function sameBirdType(firstPair, secondPair) {
    const firstType = pairBirdType(firstPair);
    const secondType = pairBirdType(secondPair);
    return Boolean(firstType && secondType && firstType.toLocaleLowerCase() === secondType.toLocaleLowerCase());
}

function getLoft(id) {
    return data.lofts.find(loft => loft.id === id);
}

function existingBirdFieldValues(fieldName) {
    const values = new Map();
    for (const bird of data.birds) {
        const value = String(bird[fieldName] || "").trim();
        const key = value.toLocaleLowerCase();
        if (value && !values.has(key)) values.set(key, value);
    }
    return [...values.values()].sort((first, second) => first.localeCompare(second));
}

function loftNameAndId(loftId) {
    const id = String(loftId || "").trim();
    if (!id) return "";
    const loft = data.lofts.find(item => String(item.loft_id || "").trim().toLocaleUpperCase() === id.toLocaleUpperCase());
    return loft ? `${loft.name || "Loft"}, ${id}` : id;
}

function activePairs() {
    return data.pairs.filter(pair => !pair.unpaired_at);
}

function activePairForBird(birdId) {
    return activePairs().find(pair => pair.male_id === birdId || pair.female_id === birdId);
}

function loftBirds(loft) {
    const loftId = String(loft?.loft_id || "").toUpperCase();
    return data.birds.filter(bird => String(effectiveBirdLoftId(bird) || "").toUpperCase() === loftId);
}

function effectiveBirdLoftId(bird) {
    const pair = activePairForBird(bird.id);
    return pair ? String(pair.loft_id || "") : String(bird.loft_id || "");
}

function searchableText(...records) {
    const values = [];
    const visit = (value, key = "") => {
        if (value == null || key.toLocaleLowerCase() === "photo") return;
        if (Array.isArray(value)) {
            value.forEach(item => visit(item));
        } else if (typeof value === "object") {
            Object.entries(value).forEach(([childKey, childValue]) => visit(childValue, childKey));
        } else {
            values.push(String(value));
        }
    };
    records.forEach(record => visit(record));
    return values.join(" ").toLocaleLowerCase();
}

function matchesSearchQuery(query, ...records) {
    const terms = String(query || "").trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return true;
    const text = searchableText(...records);
    return terms.every(term => text.includes(term));
}

function relatedRecordsForBird(bird) {
    const pairs = data.pairs.filter(pair =>
        pair.male_id === bird.id || pair.female_id === bird.id || pair.id === bird.parent_pair_id
    );
    const pairIds = new Set(pairs.map(pair => pair.id));
    const clutches = data.clutches.filter(clutch => pairIds.has(clutch.pair_id));
    const relatedBirdIds = new Set(pairs.flatMap(pair => [pair.male_id, pair.female_id]));
    for (const clutch of clutches) {
        for (const egg of clutch.eggs || []) {
            if (egg.chick_bird_id) relatedBirdIds.add(egg.chick_bird_id);
        }
    }
    const relatedBirds = data.birds.filter(item => item.id !== bird.id && relatedBirdIds.has(item.id));
    const loftIds = new Set([effectiveBirdLoftId(bird), ...pairs.map(pair => pair.loft_id)]
        .map(id => String(id || "").trim().toLocaleUpperCase()).filter(Boolean));
    const lofts = data.lofts.filter(loft => loftIds.has(String(loft.loft_id || "").trim().toLocaleUpperCase()));
    return [pairs, clutches, relatedBirds, lofts];
}

function breedingBreeds() {
    const breeds = new Map();
    for (const entry of data.breeds) {
        const name = String(entry.name || "").trim();
        const birdType = String(entry.bird_type || "Pigeons").trim();
        if (!name) continue;
        const key = `${name.toLocaleLowerCase()}|${birdType.toLocaleLowerCase()}`;
        breeds.set(key, { key, name, bird_type: birdType, bird_count: 0 });
    }
    for (const bird of data.birds) {
        const name = String(bird.breed || "").trim();
        if (!name) continue;
        const birdType = String(bird.bird_type || "Pigeons").trim();
        const key = `${name.toLocaleLowerCase()}|${birdType.toLocaleLowerCase()}`;
        const entry = breeds.get(key) || { key, name, bird_type: birdType, bird_count: 0 };
        entry.bird_count += 1;
        breeds.set(key, entry);
    }
    return [...breeds.values()].sort((first, second) =>
        second.bird_count - first.bird_count
        || first.name.localeCompare(second.name)
        || first.bird_type.localeCompare(second.bird_type)
    );
}

function breedingBirdTypes() {
    const types = new Set([
        ...data.birdTypes,
        ...data.breeds.map(breed => breed.bird_type),
        ...data.birds.map(bird => bird.bird_type),
        ...data.pairs.map(pair => pair.bird_type)
    ].map(value => String(value || "").trim()).filter(Boolean));
    return [...types].sort((first, second) => first.localeCompare(second));
}

function topBreedsByBirdType(breeds, birdTypes) {
    return birdTypes.map(birdType => ({
        birdType,
        breeds: breeds.filter(breed => breed.bird_count > 0
            && breed.bird_type.toLocaleLowerCase() === birdType.toLocaleLowerCase()
        ).slice(0, 5)
    })).filter(group => group.breeds.length);
}

function sameBreed(firstBreed, firstType, secondBreed, secondType) {
    return String(firstBreed || "").trim().toLocaleLowerCase() === String(secondBreed || "").trim().toLocaleLowerCase()
        && String(firstType || "").trim().toLocaleLowerCase() === String(secondType || "").trim().toLocaleLowerCase();
}

function assignedBirdIds() {
    return new Set(activePairs().flatMap(pair => [pair.male_id, pair.female_id]));
}

function render() {
    const main = document.getElementById("app-main");
    if (pairChickDetailsId) main.innerHTML = renderPairChickDetails(pairChickDetailsId);
    else if (inhabitedBirdId) main.innerHTML = renderInhabitedBirdDetails(inhabitedBirdId, inhabitedLoftId);
    else if (inhabitedLoftId) main.innerHTML = renderInhabitedBirdsPage(inhabitedLoftId);
    else if (pairBirdDetailsId) main.innerHTML = renderPairBirdDetails(pairBirdDetailsId);
    else if (breedingPairDetailsId) main.innerHTML = renderBreedingPairDetails(breedingPairDetailsId);
    else if (screen === "birds") main.innerHTML = renderBirds();
    else if (screen === "lofts") {
        main.innerHTML = renderLofts();
        main.querySelectorAll("details.loft-type-group").forEach(panel => {
            panel.addEventListener("toggle", () => {
                loftGroupOpenStates.set(panel.dataset.loftType, panel.open);
            });
        });
    }
    else if (screen === "pairs") {
        main.innerHTML = renderPairs();
        const filterPanel = main.querySelector("#breeding-filter-panel");
        filterPanel?.addEventListener("toggle", () => {
            pairFiltersOpen = filterPanel.open;
        });
        if (pairBreedSuggestionsOpen) {
            updatePairBreedSuggestions(document.getElementById("pair-breed-search"), true);
        }
    }
    else if (screen === "catalog") main.innerHTML = renderCatalog();
    else main.innerHTML = renderData();
}

function renderBirds() {
    const term = document.getElementById("bird-search")?.value.trim().toLowerCase() || "";
    const birds = data.birds.filter(bird => {
        const loftId = effectiveBirdLoftId(bird);
        return matchesSearchQuery(term, bird, loftId, loftNameAndId(loftId), ...relatedRecordsForBird(bird));
    });
    const renderBirdTile = bird => `<article class="bird-square-tile${bird.photo ? " has-photo" : " has-placeholder"}">
        ${bird.photo ? `<img class="bird-square-photo" src="${escapeHtml(bird.photo)}" alt="${escapeHtml(bird.name)}" role="button" tabindex="0" data-action="enlarge-bird-photo" data-bird-name="${escapeHtml(bird.name)}" data-bird-id="${escapeHtml(bird.unique_id || "")}" data-bird-sex="${escapeHtml(bird.sex || "")}" aria-label="View larger image of ${escapeHtml(bird.name)}">` : `<div class="bird-square-placeholder" role="img" aria-label="No image available"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="8.5" cy="9" r="1.5"></circle><path d="m21 15-5-5L5 20"></path></svg><span>No image</span></div>`}
        <h3>${escapeHtml(bird.name)}</h3>
        <p class="bird-square-description">${escapeHtml([bird.unique_id, bird.sex].filter(Boolean).join(" · "))}</p>
        ${bird.ringid || bird.color ? `<p class="bird-square-meta">${escapeHtml([bird.ringid, bird.color].filter(Boolean).join(", "))}</p>` : ""}
        <div class="bird-square-actions">
            <button class="button-secondary" data-action="edit-bird" data-id="${escapeHtml(bird.id)}">Edit</button>
            <button class="button-danger" data-action="delete-bird" data-id="${escapeHtml(bird.id)}">Delete</button>
        </div>
    </article>`;
    const typeGroups = new Map();
    for (const bird of birds) {
        const birdType = String(bird.bird_type || "").trim() || "Unspecified type";
        const breed = String(bird.breed || "").trim() || "Unspecified breed";
        const typeKey = birdType.toLocaleLowerCase();
        const breedKey = breed.toLocaleLowerCase();
        let typeGroup = typeGroups.get(typeKey);
        if (!typeGroup) {
            typeGroup = { name: birdType, breeds: new Map() };
            typeGroups.set(typeKey, typeGroup);
        }
        let breedGroup = typeGroup.breeds.get(breedKey);
        if (!breedGroup) {
            breedGroup = { name: breed, birds: [] };
            typeGroup.breeds.set(breedKey, breedGroup);
        }
        breedGroup.birds.push(bird);
    }
    const groupedBirds = [...typeGroups.values()]
        .sort((first, second) => first.name.localeCompare(second.name))
        .map(typeGroup => {
            const breedGroups = [...typeGroup.breeds.values()]
                .sort((first, second) => first.name.localeCompare(second.name));
            const birdCount = breedGroups.reduce((count, breedGroup) => count + breedGroup.birds.length, 0);
            return `<details class="bird-type-group" ${term ? "open" : ""}>
                <summary class="bird-type-group-header"><h3>${escapeHtml(typeGroup.name)} <span class="bird-group-id">${escapeHtml(data.birdTypeIds[typeGroup.name] || "")}</span></h3><span class="bird-group-count">${birdCount} ${birdCount === 1 ? "bird" : "birds"}</span></summary>
                ${breedGroups.map(breedGroup => {
                    const breedCode = getBreed(breedGroup.name, typeGroup.name)?.id || "";
                    const sexGroups = new Map();
                    for (const bird of breedGroup.birds) {
                        const sex = String(bird.sex || "").trim() || "Unspecified sex";
                        const sexKey = sex.toLocaleLowerCase();
                        if (!sexGroups.has(sexKey)) sexGroups.set(sexKey, { name: sex, birds: [] });
                        sexGroups.get(sexKey).birds.push(bird);
                    }
                    const sortedSexGroups = [...sexGroups.values()].sort((first, second) => {
                        const firstIndex = data.sexes.findIndex(sex => sex.toLocaleLowerCase() === first.name.toLocaleLowerCase());
                        const secondIndex = data.sexes.findIndex(sex => sex.toLocaleLowerCase() === second.name.toLocaleLowerCase());
                        return (firstIndex < 0 ? data.sexes.length : firstIndex) - (secondIndex < 0 ? data.sexes.length : secondIndex)
                            || first.name.localeCompare(second.name);
                    });
                    return `<details class="bird-breed-group" ${term ? "open" : ""}>
                    <summary class="bird-breed-group-header"><h4>${escapeHtml(breedGroup.name)} <span class="bird-group-id">${escapeHtml(breedCode)}</span></h4><span class="bird-group-count">${breedGroup.birds.length}</span></summary>
                    ${sortedSexGroups.map(sexGroup => `<details class="bird-sex-group" ${term ? "open" : ""}>
                        <summary class="bird-sex-group-header"><h5>${escapeHtml(sexGroup.name)}</h5><span class="bird-group-count">${sexGroup.birds.length}</span></summary>
                        <div class="bird-square-grid">${sexGroup.birds.map(renderBirdTile).join("")}</div>
                    </details>`).join("")}
                </details>`;
                }).join("")}
            </details>`;
        }).join("");
    return `<div class="page-heading"><h2>Bird collection <span class="pill">${birds.length}</span></h2><button class="button" data-action="new-bird">＋ Add bird</button></div>
        <div class="search-with-scan"><input id="bird-search" class="search" type="search" placeholder="Search name, breed, ring, Loft name or ID" value="${escapeHtml(term)}">${barcodeScanButton("bird-search", "Scan to search birds")}</div>
        ${groupedBirds || `<div class="empty">${data.birds.length ? "No birds match your search." : "No birds yet. Add a bird or import an Excel workbook."}</div>`}`;
}

function renderLofts() {
    const term = document.getElementById("loft-search")?.value.trim().toLocaleLowerCase() || "";
    const lofts = data.lofts.filter(loft => {
        const loftId = String(loft.loft_id || "").trim().toLocaleUpperCase();
        const birds = loftBirds(loft);
        const birdIds = new Set(birds.map(bird => bird.id));
        const pairs = data.pairs.filter(pair => String(pair.loft_id || "").trim().toLocaleUpperCase() === loftId
            || birdIds.has(pair.male_id) || birdIds.has(pair.female_id));
        const pairIds = new Set(pairs.map(pair => pair.id));
        const clutches = data.clutches.filter(clutch => pairIds.has(clutch.pair_id));
        const relatedBirdIds = new Set(pairs.flatMap(pair => [pair.male_id, pair.female_id]));
        for (const clutch of clutches) {
            for (const egg of clutch.eggs || []) {
                if (egg.chick_bird_id) relatedBirdIds.add(egg.chick_bird_id);
            }
        }
        const relatedBirds = data.birds.filter(bird => !birdIds.has(bird.id) && relatedBirdIds.has(bird.id));
        return matchesSearchQuery(term, loft, loftNameAndId(loft.loft_id), birds, pairs, clutches, relatedBirds);
    });
    const groups = new Map();
    for (const loft of lofts) {
        const type = String(loft.loft_type || "").trim() || "Unspecified type";
        const key = type.toLocaleLowerCase();
        if (!groups.has(key)) groups.set(key, { name: type, lofts: [] });
        groups.get(key).lofts.push(loft);
    }
    const groupedLofts = [...groups.values()]
        .sort((first, second) => first.name.localeCompare(second.name))
        .map(group => {
            const groupKey = group.name.toLocaleLowerCase();
            return `<details class="bird-type-group loft-type-group" data-loft-type="${escapeHtml(groupKey)}" ${loftGroupOpenStates.get(groupKey) ? "open" : ""}>
            <summary class="bird-type-group-header"><h3>${escapeHtml(group.name)}</h3><span class="bird-group-count">${group.lofts.length} ${group.lofts.length === 1 ? "loft" : "lofts"}</span></summary>
            <div class="loft-card-grid">${group.lofts.slice().sort((first, second) => {
                const firstOccupied = loftBirds(first).length > 0;
                const secondOccupied = loftBirds(second).length > 0;
                return Number(firstOccupied) - Number(secondOccupied)
                    || first.name.localeCompare(second.name);
            }).map(loft => {
                const birdsInLoft = loftBirds(loft);
                const occupied = birdsInLoft.length > 0;
                const idAndStatus = [loft.loft_id, loft.loft_status || "Not set"].filter(Boolean).join(", ");
                return `<article class="bird-square-tile loft-square-tile ${occupied ? "occupied" : "vacant"} ${loft.multi_birds_allowed ? "multi-birds-allowed" : ""} ${loft.photo ? "has-photo" : "has-placeholder"}">
                    ${loft.photo ? `<img class="bird-square-photo loft-card-photo" src="${escapeHtml(loft.photo)}" alt="${escapeHtml(loft.name)}" role="button" tabindex="0" data-action="enlarge-loft-photo" aria-label="View larger image of ${escapeHtml(loft.name)}">` : `<div class="bird-square-placeholder" role="img" aria-label="No image available"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="8.5" cy="9" r="1.5"></circle><path d="m21 15-5-5L5 20"></path></svg><span>No image</span></div>`}
                    <h3>${escapeHtml(loft.name)}</h3>
                    <p class="bird-square-description">${escapeHtml(idAndStatus)}</p>
                    ${occupied ? `<div class="loft-occupancy-actions">
                        <button class="button-secondary loft-inhabited-button" data-action="inhabited" data-id="${escapeHtml(loft.id)}">Inhabited</button>
                        <button class="button-secondary loft-qr-button" data-action="loft-qr" data-id="${escapeHtml(loft.id)}" aria-label="Save QR code for ${escapeHtml(loft.name)}">QR Code</button>
                    </div>` : ""}
                    <div class="bird-square-actions">
                        <button class="button-secondary" data-action="edit-loft" data-id="${escapeHtml(loft.id)}">Edit</button>
                        <button class="button-danger" data-action="delete-loft" data-id="${escapeHtml(loft.id)}">Delete</button>
                    </div>
                </article>`;
            }).join("")}</div>
        </details>`;
        }).join("");
    return `<div class="page-heading"><h2>Loft collection <span class="pill">${lofts.length}</span></h2><button class="button" data-action="new-loft">＋ Add loft</button></div>
        <div class="search-with-scan"><input id="loft-search" class="search" type="search" placeholder="Search name, loft ID, type or status" value="${escapeHtml(term)}">${barcodeScanButton("loft-search", "Scan to search Lofts")}</div>
        ${groupedLofts || `<div class="empty">${data.lofts.length ? "No lofts match your search." : "No lofts yet. Add a loft to get started."}</div>`}`;
}

function buildLoftQrPayload(loft) {
    const birds = loftBirds(loft);
    const cleanValue = value => String(value).replace(/\s+/g, " ").trim();
    const presentBirdIds = new Set(birds.map(bird => bird.id));
    const pairedBirdIds = new Set();
    const breedGroups = new Map();
    const getBreedGroup = breedValue => {
        const breed = cleanValue(breedValue || "Unspecified breed");
        const key = breed.toLocaleLowerCase();
        if (!breedGroups.has(key)) breedGroups.set(key, { breed, pairs: [], birds: [] });
        return breedGroups.get(key);
    };
    for (const pair of activePairs()) {
        const pairBirds = [getBird(pair.male_id), getBird(pair.female_id)]
            .filter(bird => bird && presentBirdIds.has(bird.id));
        if (!pairBirds.length) continue;
        const group = getBreedGroup(pair.breed || pairBirds[0].breed);
        group.pairs.push({ pair, birds: pairBirds });
        pairBirds.forEach(bird => pairedBirdIds.add(bird.id));
    }
    for (const bird of birds) {
        if (!pairedBirdIds.has(bird.id)) getBreedGroup(bird.breed).birds.push(bird);
    }
    const lines = [
        `Loft: ${cleanValue(loft.name || "Unnamed")}`,
        `Loft ID: ${cleanValue(loft.loft_id || "Not set")}`,
        `Birds present: ${birds.length}`
    ];

    [...breedGroups.values()]
        .sort((first, second) => first.breed.localeCompare(second.breed))
        .forEach(group => {
            lines.push("", group.breed);
            group.pairs
                .sort((first, second) => String(first.pair.unique_id || "").localeCompare(String(second.pair.unique_id || "")))
                .forEach(({ pair, birds: pairBirds }) => {
                    lines.push(`Pair ID: ${cleanValue(pair.unique_id || "Not assigned")}`);
                    pairBirds.forEach(bird => lines.push(`- ${cleanValue(bird.unique_id || "Not assigned")}`));
                });
            if (group.birds.length) {
                if (group.pairs.length) lines.push("Other birds:");
                group.birds.forEach(bird => lines.push(`- ${cleanValue(bird.unique_id || "Not assigned")}`));
            }
        });

    return lines.join("\n");
}

function renderPairBirdCard(bird, role, pair) {
    const loftId = bird ? effectiveBirdLoftId(bird) : pair.loft_id;
    const details = [
        ["Unique ID", bird?.unique_id],
        ["Date of birth", bird?.dob],
        ["Sex", bird?.sex],
        ["Bird type", bird?.bird_type],
        ["Breed", bird?.breed],
        ["Ring ID", bird?.ringid],
        ["Color", bird?.color],
        ["Pattern", bird?.pattern],
        ["Club name", bird?.club_name],
        ["Bird status", bird?.bird_status],
        ["Loft", loftNameAndId(loftId)],
        ["Comment", bird?.address]
    ].filter(([, value]) => value);
    return `<article class="pair-bird-detail-card">
        <div class="pair-bird-detail-heading"><span>${role}</span><h3>${escapeHtml(bird?.name || "Unknown bird")}</h3></div>
        ${bird?.photo
            ? `<img class="pair-bird-detail-photo" src="${escapeHtml(bird.photo)}" alt="${escapeHtml(bird.name)}" role="button" tabindex="0" data-action="enlarge-bird-photo" data-bird-name="${escapeHtml(bird.name)}" data-bird-id="${escapeHtml(bird.unique_id || "")}" data-bird-sex="${escapeHtml(bird.sex || "")}" aria-label="View larger image of ${escapeHtml(bird.name)}">`
            : `<div class="pair-bird-detail-placeholder">No photo available</div>`}
        <dl class="pair-bird-detail-list">${details.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>
    </article>`;
}

function renderPairBirdDetails(pairId) {
    const pair = getPair(pairId);
    if (!pair) {
        pairBirdDetailsId = "";
        return renderPairs();
    }
    const male = getBird(pair.male_id);
    const female = getBird(pair.female_id);
    const fosterLoftLabel = pair.loft_id
        ? `${loftNameAndId(pair.loft_id)}${pair.is_foster ? " · Foster pair" : ""}`
        : pair.is_foster ? "Foster pair" : "";
    const subtitle = [pair.unique_id, pair.bird_type, pair.breed, fosterLoftLabel]
        .filter(Boolean).join(" · ");
    return `<div class="page-heading"><h2>Pair details</h2><button class="button-secondary" type="button" data-action="close-pair-bird-details">Back</button></div>
        ${subtitle ? `<p class="subheading">${escapeHtml(subtitle)}</p>` : ""}
        <section class="pair-bird-detail-grid" aria-label="Bird details">
            ${renderPairBirdCard(male, "Cock", pair)}
            ${renderPairBirdCard(female, "Hen", pair)}
        </section>`;
}

function renderBreedingPairDetails(pairId) {
    const pair = activePairs().find(item => item.id === pairId);
    if (!pair) {
        breedingPairDetailsId = "";
        return renderPairs();
    }
    const male = getBird(pair.male_id);
    const female = getBird(pair.female_id);
    const birdIds = `${escapeHtml(male?.unique_id || "Unknown cock")} ♡ ${escapeHtml(female?.unique_id || "Unknown hen")}`;
    const fosterLoftLabel = pair.loft_id
        ? `${loftNameAndId(pair.loft_id)}${pair.is_foster ? " · Foster pair" : ""}`
        : pair.is_foster ? "Foster pair" : "";
    const subtitle = [pair.unique_id, pair.bird_type, pair.breed, fosterLoftLabel]
        .filter(Boolean).join(" · ");
    return `<div class="page-heading"><h2>Breeding pair details</h2><button class="button-secondary" type="button" data-action="close-breeding-pair-details">Back to pairs</button></div>
        ${subtitle ? `<p class="subheading">${escapeHtml(subtitle)}</p>` : ""}
        <article class="card pair-card pair-detail-page-card">
            <div class="pair-card-heading"><h3><button type="button" class="pair-bird-details-link" data-action="view-pair-birds" data-id="${escapeHtml(pair.id)}">${birdIds}</button></h3></div>
            ${renderBreedingPairContent(pair)}
        </article>`;
}

function renderPairChickDetails(birdId) {
    const bird = getBird(birdId);
    if (!bird) {
        pairChickDetailsId = "";
        toast("This chick is no longer available.");
        return renderBreedingPairDetails(breedingPairDetailsId);
    }
    const pair = getPair(bird.parent_pair_id) || { loft_id: effectiveBirdLoftId(bird) };
    return `<div class="page-heading"><h2>Bird details</h2><button class="button-secondary" type="button" data-action="back-to-breeding-pair-details">Back to breeding pair</button></div>
        <section class="pair-bird-detail-grid" aria-label="Bird details">${renderPairBirdCard(bird, "Chick", pair)}</section>`;
}

function renderInhabitedBirdsPage(loftId) {
    const loft = getLoft(loftId);
    if (!loft) {
        inhabitedLoftId = "";
        return renderLofts();
    }
    const birds = loftBirds(loft);
    return birds.length
        ? `<div class="page-heading"><h2>Birds in ${escapeHtml(loft.name)}</h2><button class="button-secondary" type="button" data-action="close-inhabited-birds">Back to Lofts</button></div>
            <div class="bird-square-grid inhabited-bird-grid">${birds.map(bird => `<article class="bird-square-tile${bird.photo ? " has-photo" : " has-placeholder"}">
                ${bird.photo ? `<img class="bird-square-photo" src="${escapeHtml(bird.photo)}" alt="${escapeHtml(bird.name)}" role="button" tabindex="0" data-action="enlarge-bird-photo" data-bird-name="${escapeHtml(bird.name)}" data-bird-id="${escapeHtml(bird.unique_id || "")}" data-bird-sex="${escapeHtml(bird.sex || "")}" aria-label="View larger image of ${escapeHtml(bird.name)}">` : `<div class="bird-square-placeholder" role="img" aria-label="No image available"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="8.5" cy="9" r="1.5"></circle><path d="m21 15-5-5L5 20"></path></svg><span>No image</span></div>`}
                <h3><button type="button" class="pair-bird-details-link" data-action="view-inhabited-bird" data-id="${escapeHtml(bird.id)}">${escapeHtml(bird.name)}</button></h3>
                <p class="bird-square-description">${escapeHtml([bird.unique_id, bird.sex].filter(Boolean).join(" · "))}</p>
                ${bird.ringid || bird.color ? `<p class="bird-square-meta">${escapeHtml([bird.ringid, bird.color].filter(Boolean).join(", "))}</p>` : ""}
                <div class="bird-square-actions">
                    <button class="button-secondary" data-action="edit-bird" data-id="${escapeHtml(bird.id)}">Edit</button>
                    <button class="button-danger" data-action="delete-bird" data-id="${escapeHtml(bird.id)}">Delete</button>
                </div>
            </article>`).join("")}</div>`
        : `<div class="page-heading"><h2>Birds in ${escapeHtml(loft.name)}</h2><button class="button-secondary" type="button" data-action="close-inhabited-birds">Back to Lofts</button></div><div class="empty">No birds are currently assigned to this loft.</div>`;
}

function renderInhabitedBirdDetails(birdId, loftId) {
    const bird = getBird(birdId);
    const loft = getLoft(loftId);
    if (!bird || !loft || !loftBirds(loft).some(item => item.id === bird.id)) {
        inhabitedBirdId = "";
        return renderInhabitedBirdsPage(loftId);
    }
    return `<div class="page-heading"><h2>Bird details</h2><button class="button-secondary" type="button" data-action="back-inhabited-birds">Back to birds in loft</button></div>
        <section class="pair-bird-detail-grid" aria-label="Bird details">${renderPairBirdCard(bird, "Bird", { loft_id: loft.loft_id })}</section>`;
}

function openLoftForm(loft = null) {
    const item = loft || {};
    const loftId = item.loft_id || generateLoftId();
    let multiBirdsAllowed = Boolean(item.multi_birds_allowed);
    const multiBirdToggleMarkup = `<button id="loft-multi-birds-toggle" class="form-toast-toggle${multiBirdsAllowed ? " selected" : ""}" type="button" aria-pressed="${multiBirdsAllowed}">Multi Bird</button>`;
    const formMarkup = `<form id="loft-form">
        <div class="card-top">
            <label class="field" style="flex:1"><span>Photo (optional)</span><input name="photo_file" type="file" accept="image/*"></label>
            <img id="loft-photo-preview" class="photo-preview" alt="Loft photo preview" role="button" tabindex="0" data-action="enlarge-loft-photo" data-loft-name="${escapeHtml(item.name || "")}" aria-label="View larger Loft photo${item.name ? ` of ${escapeHtml(item.name)}` : ""}" ${item.photo ? `src="${escapeHtml(item.photo)}"` : "hidden"}>
        </div>
        ${field("Name", "name", item.name || "", "text", true)}
        ${field("Loft ID", "loft_id", loftId, "text", true, "readonly")}
        ${selectField("Loft type", "loft_type", data.loftTypes, item.loft_type || "", true, multiBirdToggleMarkup)}
        ${field("Loft material", "material", item.material || "")}
        ${field("Location", "location", item.location || "")}
        ${field("Possession date", "possession_date", item.possession_date || (loft ? "" : today()), "date")}
        ${selectField("Loft status", "loft_status", data.loftStatuses, item.loft_status || (loft ? "" : data.loftStatuses.find(status => status.toLocaleLowerCase() === "in possession") || ""), true)}
        <label class="field"><span>Comment</span><textarea name="comment" rows="3">${escapeHtml(item.comment || "")}</textarea></label>
        ${data.loftTypes.length && data.loftStatuses.length ? "" : `<p class="hint">Add Loft Type and Loft Status options in Catalog before saving a loft.</p>`}
        <div class="dialog-actions"><button type="button" class="button-secondary" data-action="close-loft-page">Cancel</button><button class="button" type="submit">Save loft</button></div>
    </form>`;
    loftFormPageActive = true;
    document.getElementById("app-main").innerHTML = `<div class="page-heading"><h2>${loft ? "Edit loft" : "Add loft"}</h2><button class="button-secondary" type="button" data-action="close-loft-page">Back</button></div><div class="record-form-page">${formMarkup}</div>`;
    const form = document.getElementById("loft-form");
    const multiBirdsToggle = form.querySelector("#loft-multi-birds-toggle");
    multiBirdsToggle.addEventListener("click", () => {
        multiBirdsAllowed = !multiBirdsAllowed;
        multiBirdsToggle.setAttribute("aria-pressed", String(multiBirdsAllowed));
        multiBirdsToggle.classList.toggle("selected", multiBirdsAllowed);
    });
    const photoPreview = form.querySelector("#loft-photo-preview");
    form.dataset.photo = item.photo || "";
    form.querySelector('[name="photo_file"]').addEventListener("change", async event => {
        const file = event.target.files[0];
        if (!file) return;
        try {
            form.dataset.photo = await resizePhoto(file);
            photoPreview.src = form.dataset.photo;
            photoPreview.hidden = false;
        } catch (error) {
            toast(error.message || "Could not load the selected image.");
        }
    });
    form.addEventListener("submit", event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const name = String(values.get("name") || "").trim();
        const loftType = String(values.get("loft_type") || "");
        const loftStatus = String(values.get("loft_status") || "");
        const normalizedLoftId = loftId.toUpperCase();
        if (!name || !loftType || !loftStatus) {
            toast("Enter a name and choose a loft type and status.");
            return;
        }
        if (!/^LL[A-Z0-9]{6}$/.test(normalizedLoftId)) {
            toast("The Loft ID must contain LL followed by six letters or numbers.");
            return;
        }
        if (data.lofts.some(existing =>
            existing.id !== item.id && String(existing.loft_id || "").toUpperCase() === normalizedLoftId
        )) {
            toast("This Loft ID is already in use.");
            return;
        }
        const savedLoft = {
            id: item.id || uid(),
            name,
            loft_id: normalizedLoftId,
            loft_type: loftType,
            multi_birds_allowed: multiBirdsAllowed,
            material: String(values.get("material") || "").trim(),
            location: String(values.get("location") || "").trim(),
            possession_date: String(values.get("possession_date") || ""),
            loft_status: loftStatus,
            comment: String(values.get("comment") || "").trim(),
            photo: form.dataset.photo || ""
        };
        const index = data.lofts.findIndex(existing => existing.id === savedLoft.id);
        if (index >= 0) data.lofts[index] = savedLoft;
        else data.lofts.push(savedLoft);
        loftFormPageActive = false;
        persist(index >= 0 ? "Loft updated." : "Loft added.");
    });
}

function normalizeEggStatus(status) {
    return String(status || "").trim().replace(/[_\s]+/g, " ").toLocaleLowerCase();
}

function eggStatusCatalogValue(status) {
    const key = normalizeEggStatus(status);
    return data.eggStatuses.find(option => normalizeEggStatus(option) === key) || "";
}

function isHatchedEggStatus(status) {
    return normalizeEggStatus(status) === "hatched";
}

function isTransferredToFosterStatus(status) {
    return normalizeEggStatus(status) === "transferred to foster";
}

function isFosteringEggStatus(status) {
    return normalizeEggStatus(status) === "fostering";
}

function eggStatusLabel(status) {
    return eggStatusCatalogValue(status) || String(status || "").replace(/_/g, " ");
}

function renderBreedingPairContent(pair) {
    const clutches = data.clutches.filter(clutch => clutch.pair_id === pair.id).slice().reverse();
    const clutchLines = clutches.map(clutch => {
        const eggCount = clutch.eggs.length;
        const hatched = clutch.eggs.filter(egg => isHatchedEggStatus(egg.status)).length;
        const eggSummary = clutch.eggs.map((egg, index) => {
            const chick = egg.chick_bird_id ? getBird(egg.chick_bird_id) : null;
            const fosterTarget = egg.foster_pair_id ? getPair(egg.foster_pair_id) : null;
            const fosteredStatusPrefix = egg.fostered_from_pair_id && !isFosteringEggStatus(egg.status)
                ? "Fostering · "
                : "";
            const statusDescription = isHatchedEggStatus(egg.status)
                ? `${fosteredStatusPrefix}Hatched${egg.hatched_date ? ` ${egg.hatched_date}` : ""}`
                : isTransferredToFosterStatus(egg.status)
                    ? `Transferred to Foster${fosterTarget ? ` · ${fosterTarget.unique_id || fosterTarget.id}` : ""}`
                    : `${fosteredStatusPrefix}${eggStatusLabel(egg.status)}`;
            const details = [
                egg.laid_date && `Laid ${egg.laid_date}`,
                egg.status && normalizeEggStatus(egg.status) !== "laid" && statusDescription
            ].filter(Boolean);
            const chickValues = chick ? [chick.unique_id, chick.sex].filter(Boolean) : [];
            const chickLine = chick
                ? `<div class="clutch-chick-line"><button type="button" class="chick-name-link" data-action="view-chick" data-id="${escapeHtml(chick.id)}">${escapeHtml(chick.name || "Unnamed chick")}</button>${chickValues.length ? ` · ${escapeHtml(chickValues.join(" · "))}` : ""}</div>`
                : "";
            const originPair = egg.fostered_from_pair_id ? getPair(egg.fostered_from_pair_id) : null;
            const fosteringOrigin = egg.fostered_from_pair_id
                ? `<div class="clutch-foster-origin">Fostering on behalf of Pair ${escapeHtml(originPair?.unique_id || originPair?.id || egg.fostered_from_pair_id)}</div>`
                : "";
            return `<div class="clutch-egg-entry"><div class="clutch-egg-line">${escapeHtml(egg.code || `Egg ${index + 1}`)}${details.length ? ` · ${escapeHtml(details.join(" · "))}` : ""}</div>${fosteringOrigin}${chickLine}</div>`;
        }).join("");
        return `<div class="egg-card"><div class="card-top"><strong>${escapeHtml(clutch.code || "Clutch")} · ${eggCount} ${eggCount === 1 ? "egg" : "eggs"}</strong><span class="pill">${hatched} hatched</span></div>
            <div class="clutch-egg-summary">${eggSummary}</div>
            <button class="button-secondary" data-action="edit-clutch" data-pair="${escapeHtml(pair.id)}" data-clutch="${escapeHtml(clutch.id)}">Edit clutch</button></div>`;
    }).join("");

    return `<div class="pair-card-content"><div class="card-actions pair-card-actions">
        <button class="button-secondary" data-action="add-clutch" data-pair="${escapeHtml(pair.id)}">＋ Add clutch</button>
        <button class="button-secondary" data-action="edit-pair-loft" data-id="${escapeHtml(pair.id)}">Change Loft</button>
        <button class="button-secondary" data-action="unpair" data-id="${escapeHtml(pair.id)}">Unpair</button>
    </div><div class="pair-foster-toggle-row"><span class="hint">${pair.is_foster ? "Can receive Foster transfers" : "Not a Foster pair"}</span><button type="button" class="form-toast-toggle${pair.is_foster ? " selected" : ""}" data-action="toggle-foster-pair" data-id="${escapeHtml(pair.id)}" aria-pressed="${Boolean(pair.is_foster)}">Foster pair</button></div>
    <p class="pair-history-line">Current pairing: ${escapeHtml(pair.paired_at || "Unknown date")}${pair.unpaired_at ? ` - ${pair.unpaired_at}` : " · Active"}</p>
    ${pair.history.length ? `<details class="pair-previous-history"><summary>Previous pairings <span>${pair.history.length}</span></summary>${pair.history.map(cycle => `<p class="pair-history-line">Previous pairing: ${escapeHtml(cycle.paired_at || "Unknown date")} - ${escapeHtml(cycle.unpaired_at || "Unknown end date")}</p>`).join("")}</details>` : ""}
    ${clutchLines}</div>`;
}

function renderPairs() {
    const breeds = breedingBreeds();
    const birdTypes = breedingBirdTypes();
    let selectedBreed = breeds.find(breed => breed.key === pairBreedFilter);
    if (pairBreedFilter && (!selectedBreed || (pairBirdTypeFilter && selectedBreed.bird_type !== pairBirdTypeFilter))) {
        pairBreedFilter = "";
        pairBreedSearch = "";
        selectedBreed = null;
    }
    if (pairBirdTypeFilter && !birdTypes.some(birdType => birdType.toLocaleLowerCase() === pairBirdTypeFilter.toLocaleLowerCase())) {
        pairBirdTypeFilter = "";
        pairBreedSearch = "";
        pairBreedFilter = "";
        selectedBreed = null;
    }
    const topBreedGroups = topBreedsByBirdType(breeds, birdTypes)
        .filter(group => !pairBirdTypeFilter || group.birdType.toLocaleLowerCase() === pairBirdTypeFilter.toLocaleLowerCase());
    const breedQuery = pairBreedSearch.trim().toLocaleLowerCase();
    const pairQuery = pairSearch.trim().toLocaleLowerCase();
    const seenBirdPairs = new Set();
    const pairs = activePairs().filter(pair => {
        const key = pair.male_id && pair.female_id
            ? JSON.stringify([pair.male_id, pair.female_id].sort())
            : pair.id;
        if (seenBirdPairs.has(key)) return false;
        seenBirdPairs.add(key);
        return true;
    }).filter(pair => {
        const male = getBird(pair.male_id);
        const female = getBird(pair.female_id);
        const birdType = pair.bird_type || male?.bird_type || "";
        const matchesType = !pairBirdTypeFilter || birdType.toLocaleLowerCase() === pairBirdTypeFilter.toLocaleLowerCase();
        const matchesBreed = selectedBreed
            ? sameBreed(pair.breed, birdType, selectedBreed.name, selectedBreed.bird_type)
            : !breedQuery || String(pair.breed || "").toLocaleLowerCase().includes(breedQuery);
        const loftId = pair.loft_id || (male && effectiveBirdLoftId(male)) || (female && effectiveBirdLoftId(female)) || "";
        const loft = data.lofts.find(item => String(item.loft_id || "").trim().toLocaleUpperCase()
            === String(loftId).trim().toLocaleUpperCase());
        const clutches = data.clutches.filter(clutch => clutch.pair_id === pair.id);
        const chickIds = new Set(clutches.flatMap(clutch =>
            (clutch.eggs || []).map(egg => egg.chick_bird_id).filter(Boolean)
        ));
        const chicks = data.birds.filter(bird => chickIds.has(bird.id));
        const birdRelatedRecords = [male, female].filter(Boolean).flatMap(relatedRecordsForBird);
        const searchableRecords = [pair, male, female, loft, loftId, loftNameAndId(loftId), clutches, chicks, birdRelatedRecords];
        return matchesType && matchesBreed && matchesSearchQuery(pairQuery, ...searchableRecords);
    });
    const hasPairFilter = Boolean(pairBirdTypeFilter || pairBreedFilter || pairBreedSearch.trim() || pairQuery);
    const pairGroups = new Map();
    for (const pair of pairs) {
        const male = getBird(pair.male_id);
        const birdType = String(pair.bird_type || male?.bird_type || "").trim() || "Unspecified type";
        const breed = String(pair.breed || male?.breed || "").trim() || "Unspecified breed";
        const typeKey = birdType.toLocaleLowerCase();
        if (!pairGroups.has(typeKey)) pairGroups.set(typeKey, { name: birdType, pairCount: 0, breeds: new Map() });
        const typeGroup = pairGroups.get(typeKey);
        const breedKey = breed.toLocaleLowerCase();
        if (!typeGroup.breeds.has(breedKey)) typeGroup.breeds.set(breedKey, { name: breed, pairs: [] });
        typeGroup.breeds.get(breedKey).pairs.push(pair);
        typeGroup.pairCount += 1;
    }
    const pairCards = new Map();
    pairs.forEach(pair => {
        const male = getBird(pair.male_id);
        const female = getBird(pair.female_id);
        const maleBirdId = escapeHtml(male?.unique_id || "Unknown cock");
        const femaleBirdId = escapeHtml(female?.unique_id || "Unknown hen");
        const birdIds = `${maleBirdId} ♡ ${femaleBirdId}`;
        const loftId = pair.loft_id || (male && effectiveBirdLoftId(male)) || (female && effectiveBirdLoftId(female)) || "";
        const loft = loftId ? loftNameAndId(loftId) : "Not assigned";
        pairCards.set(pair.id, `<article class="bird-square-tile pair-square-tile">
            <div class="pair-card-summary">
                <div class="pair-card-heading"><h3><button type="button" class="pair-bird-details-link" data-action="view-pair-birds" data-id="${escapeHtml(pair.id)}" aria-label="View bird details for pair ${birdIds}">${birdIds}</button></h3>
                <p class="pair-tile-meta">${escapeHtml(pair.unique_id || "Not assigned")}</p>
                <p class="pair-tile-meta">${escapeHtml(loft)}${pair.is_foster ? " · Foster pair" : ""}</p></div>
                <button type="button" class="pair-expand-button" data-action="open-breeding-pair" data-id="${escapeHtml(pair.id)}" aria-label="Open breeding pair ${birdIds}"><span aria-hidden="true"></span></button>
            </div>
        </article>`);
    });
    const pairGroupsMarkup = [...pairGroups.values()]
        .sort((first, second) => first.name.localeCompare(second.name))
        .map(typeGroup => {
            const typeContainsExpandedPair = [...typeGroup.breeds.values()]
                .some(breedGroup => breedGroup.pairs.some(pair => pair.id === pairToExpandAfterClutchSave || pair.id === pairToExpandAfterDetails));
            const breedGroupsMarkup = [...typeGroup.breeds.values()]
                .sort((first, second) => first.name.localeCompare(second.name))
                .map(breedGroup => {
                    const containsExpandedPair = breedGroup.pairs.some(pair => pair.id === pairToExpandAfterClutchSave || pair.id === pairToExpandAfterDetails);
                    return `<details class="pair-breed-group" ${hasPairFilter || containsExpandedPair ? "open" : ""}>
                        <summary class="pair-breed-summary"><h4>${escapeHtml(breedGroup.name)}</h4><span>${breedGroup.pairs.length} ${breedGroup.pairs.length === 1 ? "pair" : "pairs"}</span></summary>
                        <div class="bird-square-grid pair-square-grid">${breedGroup.pairs.map(pair => pairCards.get(pair.id)).join("")}</div>
                    </details>`;
                }).join("");
            return `<details class="pair-type-group" ${hasPairFilter || typeContainsExpandedPair ? "open" : ""}>
                <summary class="pair-type-summary"><h3>${escapeHtml(typeGroup.name)}</h3><span>${typeGroup.pairCount} ${typeGroup.pairCount === 1 ? "pair" : "pairs"}</span></summary>
                ${breedGroupsMarkup}
            </details>`;
        }).join("");
    const birdTypeOptions = birdTypes.map(birdType =>
        `<option value="${escapeHtml(birdType)}" ${birdType === pairBirdTypeFilter ? "selected" : ""}>${escapeHtml(birdType)}</option>`
    ).join("");
    const topBreedButtons = topBreedGroups.map(group => {
        const chips = group.breeds.map(breed => {
            const selected = breed.key === pairBreedFilter;
            return `<button type="button" class="breed-chip${selected ? " selected" : ""}" data-action="filter-pair-breed" data-breed-key="${escapeHtml(breed.key)}" aria-pressed="${selected}">
                <span class="breed-chip-name">${escapeHtml(breed.name)}</span>
            </button>`;
        }).join("");
        return `<div class="top-breed-group"><h4>${escapeHtml(group.birdType)}</h4><div class="breed-chip-list">${chips}</div></div>`;
    }).join("");
    const emptyMessage = activePairs().length
        ? `No current pairs${pairQuery ? ` matching "${escapeHtml(pairSearch.trim())}"` : selectedBreed ? ` for ${escapeHtml(selectedBreed.name)}` : breedQuery ? ` matching "${escapeHtml(pairBreedSearch.trim())}"` : pairBirdTypeFilter ? ` for ${escapeHtml(pairBirdTypeFilter)}` : ""}.`
        : "There are no current pairs. Pair an available cock and hen to begin.";
    const emptyTopBreedsMessage = pairBirdTypeFilter
        ? `No birds of type ${escapeHtml(pairBirdTypeFilter)} have been recorded yet.`
        : breeds.length ? "" : "No breeds are available yet.";
    const pairList = pairGroupsMarkup || `<div class="empty">${emptyMessage}</div>`;
    return `<div class="page-heading"><h2>Breeding pairs</h2><button class="button" data-action="new-pair">＋ Pair birds</button></div>
        <div class="search-with-scan"><input id="pair-search" class="search" type="search" placeholder="Search pair ID, birds, breed, Loft name or ID" value="${escapeHtml(pairSearch)}">${barcodeScanButton("pair-search", "Scan to search breeding pairs")}</div>
        <details id="breeding-filter-panel" class="breed-filter-panel collapsible-filter-panel" aria-label="Filter breeding pairs by breed" ${pairFiltersOpen ? "open" : ""}>
            <summary><h3>Filters</h3></summary>
            <div class="collapsible-filter-content">
                <div class="breed-filter-grid">
                    <label class="field"><span>Bird type</span><select id="pair-bird-type-filter"><option value="">All types</option>${birdTypeOptions}</select></label>
                    <div class="field breed-combobox">
                        <label for="pair-breed-search">Breed</label>
                        <input id="pair-breed-search" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="pair-breed-suggestions" autocomplete="off" placeholder="Type to find a breed" value="${escapeHtml(selectedBreed?.name || pairBreedSearch)}">
                        <div class="breed-suggestions" id="pair-breed-suggestions" role="listbox" aria-label="Matching breeds" hidden></div>
                    </div>
                </div>
                ${topBreedButtons ? `<div class="top-breeds"><h3>Top breeds</h3>${topBreedButtons}</div>` : emptyTopBreedsMessage ? `<p class="hint">${emptyTopBreedsMessage}</p>` : ""}
                ${(pairBirdTypeFilter || pairBreedFilter || pairBreedSearch || pairQuery) ? `<button type="button" class="clear-breed-filters" data-action="clear-pair-filters">Clear filters</button>` : ""}
            </div>
        </details>
        ${pairList}`;
}

function updatePairBreedSuggestions(input, open) {
    const suggestions = document.getElementById("pair-breed-suggestions");
    if (!input || !suggestions) return;
    const term = input.value.trim().toLocaleLowerCase();
    const matches = breedingBreeds()
        .filter(breed => (!pairBirdTypeFilter || breed.bird_type.toLocaleLowerCase() === pairBirdTypeFilter.toLocaleLowerCase())
            && (!term || breed.name.toLocaleLowerCase().includes(term)))
        .sort((first, second) => {
            const firstStarts = term && first.name.toLocaleLowerCase().startsWith(term);
            const secondStarts = term && second.name.toLocaleLowerCase().startsWith(term);
            return Number(secondStarts) - Number(firstStarts)
                || second.bird_count - first.bird_count
                || first.name.localeCompare(second.name);
        })
        .slice(0, 10);
    suggestions.innerHTML = matches.length
        ? matches.map(breed => `<button type="button" class="breed-suggestion" role="option" aria-selected="false" data-action="select-pair-breed" data-breed-key="${escapeHtml(breed.key)}">
            <span>${escapeHtml(breed.name)}</span><small>${escapeHtml(breed.bird_type)} · ${breed.bird_count} ${breed.bird_count === 1 ? "bird" : "birds"}</small>
        </button>`).join("")
        : `<p class="breed-suggestions-empty">No matching breeds.</p>`;
    suggestions.hidden = !open;
    input.setAttribute("aria-expanded", String(open));
    input.removeAttribute("aria-activedescendant");
    pairBreedActiveIndex = -1;
}

function selectPairBreed(breedKey) {
    const breed = breedingBreeds().find(entry => entry.key === breedKey);
    if (!breed) return;
    pairBreedFilter = breed.key;
    pairBirdTypeFilter = breed.bird_type;
    pairBreedSearch = breed.name;
    pairBreedSuggestionsOpen = false;
    render();
    toast(`Showing ${breed.name} pairs.`);
}

function closePairBreedSuggestions() {
    pairBreedSuggestionsOpen = false;
    pairBreedActiveIndex = -1;
    const input = document.getElementById("pair-breed-search");
    const suggestions = document.getElementById("pair-breed-suggestions");
    if (input) {
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-activedescendant");
    }
    if (suggestions) suggestions.hidden = true;
}

function updateBirdBreedSuggestions(input, open) {
    const suggestions = document.getElementById("bird-breed-suggestions");
    const birdType = input?.form?.elements.namedItem("bird_type")?.value || "";
    if (!input || !suggestions) return;
    const term = input.value.trim().toLocaleLowerCase();
    const matches = data.breeds
        .filter(breed => breed.bird_type === birdType && (!term || breed.name.toLocaleLowerCase().includes(term)))
        .sort((first, second) => {
            const firstStarts = term && first.name.toLocaleLowerCase().startsWith(term);
            const secondStarts = term && second.name.toLocaleLowerCase().startsWith(term);
            return Number(secondStarts) - Number(firstStarts) || first.name.localeCompare(second.name);
        })
        .slice(0, 10);
    suggestions.innerHTML = matches.length
        ? matches.map(breed => `<button type="button" class="breed-suggestion" role="option" aria-selected="false" data-action="select-bird-breed" data-breed="${escapeHtml(breed.name)}">
            <span>${escapeHtml(breed.name)}</span><small>${escapeHtml(breed.bird_type)}</small>
        </button>`).join("")
        : `<p class="breed-suggestions-empty">No matching breeds.</p>`;
    suggestions.hidden = !open;
    input.setAttribute("aria-expanded", String(open));
    input.removeAttribute("aria-activedescendant");
    birdBreedActiveIndex = -1;
}

function selectBirdBreed(breedName) {
    const input = document.getElementById("bird-breed-search");
    if (!input) return;
    input.value = breedName;
    const topBreedsPopup = document.getElementById("bird-top-breeds-popup");
    const topBreedsToggle = document.getElementById("bird-top-breeds-toggle");
    if (topBreedsPopup) topBreedsPopup.hidden = true;
    if (topBreedsToggle) topBreedsToggle.setAttribute("aria-expanded", "false");
    birdBreedSuggestionsOpen = false;
    birdBreedActiveIndex = -1;
    updateBirdBreedSuggestions(input, false);
    updateParentPairOptions();
}

function renderCatalog() {
    return `<div class="page-heading"><h2>Reference lists</h2></div>
        ${catalogSection("Bird types", "birdTypes", data.birdTypes.map(type => `${type} · ${data.birdTypeIds[type] || ""}`), true, false, true)}
        ${renderBreedCatalogSection()}
        ${catalogSection("Loft types", "loftTypes", data.loftTypes, true, true)}
        ${catalogSection("Loft statuses", "loftStatuses", data.loftStatuses, true, true)}
        ${catalogSection("Egg statuses", "eggStatuses", data.eggStatuses, true, true)}
        ${catalogSection("Bird statuses", "statuses", data.statuses, true, false, true)}
        ${catalogSection("Sex options", "sexes", data.sexes, true, false, true)}`;
}

function renderBreedCatalogSection() {
    const groups = new Map();
    for (const breed of data.breeds) {
        const type = String(breed.bird_type || "").trim() || "Unspecified type";
        const key = type.toLocaleLowerCase();
        if (!groups.has(key)) groups.set(key, { name: type, breeds: [] });
        groups.get(key).breeds.push(breed);
    }
    const groupMarkup = [...groups.values()]
        .sort((first, second) => first.name.localeCompare(second.name))
        .map(group => `<details class="catalog-breed-group">
            <summary class="catalog-breed-summary">
                <h4>${escapeHtml(group.name)}</h4>
                <span>${group.breeds.length} ${group.breeds.length === 1 ? "breed" : "breeds"}</span>
            </summary>
            <div class="catalog-breed-items">${group.breeds.slice().sort((first, second) => first.name.localeCompare(second.name))
                .map(breed => `<div class="catalog-item"><span>${escapeHtml(breed.name)} · ${escapeHtml(breed.id)}</span></div>`).join("")}</div>
        </details>`).join("");
    return `<details class="card catalog-section">
        <summary><h3>Breeds</h3></summary>
        <button class="button-secondary catalog-add-button" data-action="add-catalog" data-key="breeds">＋ Add</button>
        <div class="catalog-section-content">${groupMarkup || `<p>No entries yet.</p>`}</div>
    </details>`;
}

function catalogSection(title, key, values, isStatic = false, allowCustom = false, allowAdd = false) {
    const bundledValues = allowCustom
        ? new Set((DEFAULT_DATA[key] || []).map(value => String(value).toLocaleLowerCase()))
        : new Set();
    const canAdd = !isStatic || allowCustom || allowAdd;
    return `<details class="card catalog-section">
        <summary><h3>${escapeHtml(title)}</h3></summary>
        ${canAdd ? `<button class="button-secondary catalog-add-button" data-action="add-catalog" data-key="${key}">＋ Add</button>` : `<span class="static-catalog-label">Bundled in this APK</span>`}
        <div class="catalog-section-content">
            ${values.length ? values.map((value, index) => {
                const isBundled = bundledValues.has(String(value).toLocaleLowerCase());
                const canRemove = !isStatic || (allowCustom && !isBundled);
                return `<div class="catalog-item"><span>${escapeHtml(value)}</span>${canRemove ? `<button class="button-danger catalog-remove-button" data-action="remove-catalog" data-key="${key}" data-index="${index}" aria-label="Remove ${escapeHtml(value)}">×</button>` : ""}</div>`;
            }).join("") : `<p>No entries yet.</p>`}
        </div>
    </details>`;
}

function renderData() {
    return `<div class="page-heading"><h2>Local data</h2></div>
        <p class="subheading">Your records are stored privately on this device. Importing an Excel workbook replaces bird and breeding records, including lofts when the workbook has a Lofts sheet.</p>
        <section class="data-tile"><h3>Export all data</h3><p>Save birds, unique IDs, breeding history, clutches, eggs, lofts, and catalog lists to an Excel workbook that can be imported again. Photos stay on this device and are not embedded.</p>
            <button class="button" data-action="export-workbook">Download Excel workbook</button>
        </section>
        <section class="data-tile"><h3>Import Excel workbook</h3><p>Choose an .xlsx workbook from your device to replace bird, breeding, and loft records and import catalog lists.</p>
            <button class="button" data-action="import-workbook">Choose Excel workbook</button>
        </section>
        <section class="data-tile"><h3>Local summary</h3><p>${data.birds.length} birds · ${activePairs().length} current pairs · ${data.lofts.length} lofts · ${data.clutches.length} clutches</p>
            <button class="button-danger" data-action="clear-data">Clear all local records</button>
        </section>
        <p class="hint">This APK works offline. It does not connect to the Flask project or share data with another device.</p>`;
}

function updateParentPairOptions() {
    const form = document.getElementById("bird-form");
    const breedInput = form?.querySelector("#bird-breed-search");
    const birdTypeSelect = form?.elements.namedItem("bird_type");
    const parentSelect = form?.querySelector('select[name="parent_pair_id"]');
    if (!form || !breedInput || !birdTypeSelect || !parentSelect) return;
    const selectedId = parentSelect.value;
    const parentPairs = data.pairs.filter(pair =>
        (!pair.unpaired_at || pair.id === form.dataset.parentPairId)
        && sameBreed(pair.breed, pair.bird_type, breedInput.value, birdTypeSelect.value)
    );
    parentSelect.innerHTML = `<option value="">No parent pair</option>${parentPairs.map(pair => {
        const male = getBird(pair.male_id);
        const female = getBird(pair.female_id);
        const label = `${male?.name || "Cock"} & ${female?.name || "Hen"} · ${pair.breed || "No breed"}`;
        return `<option value="${escapeHtml(pair.id)}">${escapeHtml(label)}</option>`;
    }).join("")}`;
    if (parentPairs.some(pair => pair.id === selectedId)) parentSelect.value = selectedId;
}

function openBirdForm(bird = null, defaults = {}, afterSave = null) {
    const item = bird || {};
    const birdFormPage = !afterSave;
    const identityLocked = Boolean(bird && item.breed && item.bird_type);
    const clubNames = existingBirdFieldValues("club_name");
    const colors = existingBirdFieldValues("color");
    const patterns = existingBirdFieldValues("pattern");
    const pairedPair = bird ? activePairForBird(bird.id) : null;
    const birdType = item.bird_type || defaults.bird_type || "Pigeons";
    birdBreedSuggestionsOpen = false;
    birdBreedActiveIndex = -1;
    const parentPairId = defaults.parent_pair_id || item.parent_pair_id || "";
    const breed = item.breed || defaults.breed || "";
    const parentPairs = data.pairs.filter(pair =>
        (!pair.unpaired_at || pair.id === parentPairId) && sameBreed(pair.breed, pair.bird_type, breed, birdType)
    );
    const parentOptions = parentPairs.map(pair => {
        const male = getBird(pair.male_id);
        const female = getBird(pair.female_id);
        const label = `${male?.name || "Cock"} & ${female?.name || "Hen"} · ${pair.breed || "No breed"}`;
        return `<option value="${escapeHtml(pair.id)}" ${pair.id === parentPairId ? "selected" : ""}>${escapeHtml(label)}</option>`;
    }).join("");
    const formMarkup = `<form id="bird-form">
        <div class="card-top"><label class="field" style="flex:1"><span>Photo (optional)</span><input name="photo_file" type="file" accept="image/*"></label>
            <img id="bird-photo-preview" class="photo-preview" alt="Selected bird photo preview" role="button" tabindex="0" data-action="enlarge-bird-photo" data-bird-name="${escapeHtml(item.name || "")}" data-bird-id="${escapeHtml(item.unique_id || "")}" data-bird-sex="${escapeHtml(item.sex || "")}" aria-label="View larger image of ${escapeHtml(item.name || "selected bird")}" ${item.photo ? `src="${escapeHtml(item.photo)}"` : "hidden"}></div>
        <div class="field">
            <div class="field-heading-row"><label for="bird-name">Name</label>${bird ? "" : `<button type="button" class="button-secondary generate-name-button" id="generate-bird-name">Generate name</button>`}</div>
            <input id="bird-name" name="name" type="text" value="${escapeHtml(item.name || "")}" ${item.name ? "readonly" : ""} required>
        </div>
        ${field("Date of birth", "dob", item.dob || defaults.dob || (bird ? "" : today()), "date", true)}
        ${selectField("Sex", "sex", data.sexes, item.sex || defaults.sex || "", true)}
        ${identityLocked
            ? `<label class="field"><span>Bird type</span><input type="text" value="${escapeHtml(birdType)}" readonly><input type="hidden" name="bird_type" value="${escapeHtml(birdType)}"></label>`
            : selectField("Bird type", "bird_type", data.birdTypes, birdType, true)}
        ${identityLocked
            ? `<label class="field"><span>Breed</span><input type="text" value="${escapeHtml(breed)}" readonly><input type="hidden" name="breed" value="${escapeHtml(breed)}"></label>`
            : `<div class="field breed-combobox">
                <div class="field-heading-row"><label for="bird-breed-search">Breed</label><button type="button" class="button-secondary generate-name-button" id="bird-top-breeds-toggle" aria-controls="bird-top-breeds-popup" aria-expanded="false">Top breeds</button></div>
                <input id="bird-breed-search" name="breed" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="bird-breed-suggestions" autocomplete="off" placeholder="Type to find a breed" value="${escapeHtml(breed)}" required>
                <div class="breed-suggestions" id="bird-top-breeds-popup" role="listbox" aria-label="Top breeds" hidden></div>
                <div class="breed-suggestions" id="bird-breed-suggestions" role="listbox" aria-label="Matching breeds" hidden></div>
            </div>`}
        ${field("Ring ID", "ringid", item.ringid || "")}
        ${field("Color", "color", item.color || "", "text", false, 'list="bird-color-options" autocomplete="on"')}
        <datalist id="bird-color-options">${colors.map(color => `<option value="${escapeHtml(color)}"></option>`).join("")}</datalist>
        ${field("Pattern", "pattern", item.pattern || "", "text", false, 'list="bird-pattern-options" autocomplete="on"')}
        <datalist id="bird-pattern-options">${patterns.map(pattern => `<option value="${escapeHtml(pattern)}"></option>`).join("")}</datalist>
        ${field("Club name", "club_name", item.club_name || "", "text", false, 'list="club-name-options" autocomplete="on"')}
        <datalist id="club-name-options">${clubNames.map(name => `<option value="${escapeHtml(name)}"></option>`).join("")}</datalist>
        <label class="field"><span>Parent pair (optional)</span><select name="parent_pair_id" ${defaults.parent_pair_id ? "disabled" : ""}>
            <option value="">No parent pair</option>${parentOptions}
        </select></label>
        ${defaults.parent_pair_id ? `<input type="hidden" name="parent_pair_id" value="${escapeHtml(defaults.parent_pair_id)}">` : ""}
        ${pairedPair
            ? `<label class="field"><span>Loft / cage ID</span><input name="loft_id" type="text" value="${escapeHtml(loftNameAndId(pairedPair.loft_id))}" readonly></label>`
            : loftIdField("Loft / cage ID", "loft_id", item.loft_id || "")}
        ${selectField("Bird status", "bird_status", data.statuses, item.bird_status || (bird ? "" : data.statuses.find(status => status.toLocaleLowerCase() === "in loft") || ""))}
        <label class="field"><span>Comment</span><textarea name="address" rows="3">${escapeHtml(item.address || "")}</textarea></label>
        <div class="dialog-actions"><button type="button" class="button-secondary" data-action="${birdFormPage ? "close-bird-page" : "close"}">Cancel</button><button class="button" type="submit">Save bird</button></div>
    </form>`;
    if (birdFormPage) {
        birdFormPageActive = true;
        document.getElementById("app-main").innerHTML = `<div class="page-heading"><h2>${bird ? "Edit bird" : "Add bird"}</h2><button class="button-secondary" type="button" data-action="close-bird-page">Back</button></div><div class="record-form-page">${formMarkup}</div>`;
    } else {
        modal(bird ? "Edit bird" : "Add bird", formMarkup);
    }
    const form = document.getElementById("bird-form");
    const birdTypeSelect = form.elements.namedItem("bird_type");
    const breedInput = form.elements.namedItem("breed");
    const nameInput = form.elements.namedItem("name");
    const photoPreview = form.querySelector("#bird-photo-preview");
    form.dataset.parentPairId = parentPairId;
    if (!pairedPair) setupLoftIdSuggestions(form.querySelector("#loft-id-input"));
    if (pairedPair) {
        const partner = getBird(pairedPair.male_id === item.id ? pairedPair.female_id : pairedPair.male_id);
        const pairLoftInput = form.elements.namedItem("loft_id");
        const showPairLoftNotice = () => {
            showMessageDialog("Paired bird",
                `${item.name || "This bird"} is paired with ${partner?.name || "an unknown bird"} and is breeding in ${loftNameAndId(pairedPair.loft_id) || "a loft/cage with no ID"}. Unpair these birds before changing the loft ID.`
            );
        };
        pairLoftInput.addEventListener("click", showPairLoftNotice);
        pairLoftInput.addEventListener("keydown", event => {
            if (event.key.length === 1 || event.key === "Backspace" || event.key === "Delete") {
                showPairLoftNotice();
            }
        });
    }
    if (!bird) {
        form.querySelector("#generate-bird-name").addEventListener("click", () => {
            nameInput.value = generateBirdName(nameInput.value);
            nameInput.dispatchEvent(new Event("input", { bubbles: true }));
        });
    }
    if (!identityLocked) {
        const topBreedsToggle = form.querySelector("#bird-top-breeds-toggle");
        const topBreedsPopup = form.querySelector("#bird-top-breeds-popup");
        const closeTopBreedsPopup = () => {
            topBreedsPopup.hidden = true;
            topBreedsToggle.setAttribute("aria-expanded", "false");
        };
        topBreedsToggle.addEventListener("click", () => {
            if (!topBreedsPopup.hidden) {
                closeTopBreedsPopup();
                return;
            }
            birdBreedSuggestionsOpen = false;
            updateBirdBreedSuggestions(breedInput, false);
            const topBreeds = topBreedsByBirdType(breedingBreeds(), [birdTypeSelect.value])
                .flatMap(group => group.breeds);
            topBreedsPopup.innerHTML = topBreeds.length
                ? topBreeds.map(entry => `<button type="button" class="breed-suggestion" role="option" data-bird-breed="${escapeHtml(entry.name)}">
                    <span>${escapeHtml(entry.name)}</span><small>${entry.bird_count} ${entry.bird_count === 1 ? "bird" : "birds"}</small>
                </button>`).join("")
                : `<p class="breed-suggestions-empty">No top breeds for this bird type yet.</p>`;
            topBreedsPopup.hidden = false;
            topBreedsToggle.setAttribute("aria-expanded", "true");
        });
        breedInput.addEventListener("focus", closeTopBreedsPopup);
        topBreedsPopup.addEventListener("click", event => {
            const option = event.target.closest("[data-bird-breed]");
            if (!option) return;
            selectBirdBreed(option.dataset.birdBreed);
        });
        birdTypeSelect.addEventListener("change", () => {
            closeTopBreedsPopup();
            const selectedBreed = data.breeds.some(entry =>
                entry.name === breedInput.value && entry.bird_type === birdTypeSelect.value
            ) ? breedInput.value : "";
            breedInput.value = selectedBreed;
            birdBreedSuggestionsOpen = false;
            updateBirdBreedSuggestions(breedInput, false);
            updateParentPairOptions();
        });
        breedInput.addEventListener("input", updateParentPairOptions);
    }
    form.dataset.birdId = item.id || "";
    form.dataset.photo = item.photo || "";
    form.dataset.afterSave = afterSave ? "chick" : "";
    form.dataset.eggId = defaults.egg_id || "";
    form.querySelector('[name="photo_file"]').addEventListener("change", async event => {
        const file = event.target.files[0];
        if (file) {
            try {
                form.dataset.photo = await resizePhoto(file);
                photoPreview.src = form.dataset.photo;
                photoPreview.hidden = false;
            } catch (error) {
                toast(error.message || "Could not load the selected image.");
            }
        }
    });
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(form).entries());
        const existingBird = getBird(form.dataset.birdId);
        const savedIdentityLocked = Boolean(existingBird?.breed && existingBird?.bird_type);
        const savedBird = {
            id: form.dataset.birdId || uid(),
            name: existingBird?.name || values.name.trim(),
            dob: values.dob,
            sex: values.sex,
            bird_type: savedIdentityLocked ? existingBird.bird_type : values.bird_type || "",
            breed: savedIdentityLocked ? existingBird.breed : values.breed || "",
            ringid: values.ringid.trim(),
            color: values.color.trim(),
            pattern: values.pattern.trim(),
            club_name: values.club_name.trim(),
            loft_id: pairedPair && existingBird
                ? existingBird.loft_id
                : String(values.loft_id || "").trim(),
            bird_status: values.bird_status || "",
            address: values.address.trim(),
            parent_pair_id: String(values.parent_pair_id || ""),
            photo: form.dataset.photo || ""
        };
        if (!savedBird.name || !savedBird.dob || !savedBird.sex) {
            toast("Enter a name, date of birth, and sex.");
            return;
        }
        if (!savedBird.bird_type || !savedBird.breed) {
            toast("Choose a bird type and breed.");
            return;
        }
        if (savedBird.breed && !data.breeds.some(entry => entry.name === savedBird.breed && entry.bird_type === savedBird.bird_type)) {
            toast("Add this breed to the catalog first.");
            return;
        }
        const parentPair = savedBird.parent_pair_id ? getPair(savedBird.parent_pair_id) : null;
        if (savedBird.parent_pair_id && (!parentPair ||
            parentPair.breed.toLowerCase() !== savedBird.breed.toLowerCase() ||
            parentPair.bird_type.toLowerCase() !== savedBird.bird_type.toLowerCase())) {
            toast("The parent pair must match the bird's breed and type.");
            return;
        }
        const index = data.birds.findIndex(entry => entry.id === savedBird.id);
        if (index >= 0) data.birds[index] = savedBird;
        else data.birds.push(savedBird);
        if (form.dataset.afterSave === "chick") {
            const egg = findEgg(form.dataset.eggId);
            if (egg) egg.chick_bird_id = savedBird.id;
        }
        if (birdFormPage) birdFormPageActive = false;
        else closeModal();
        persist(index >= 0 ? "Bird updated." : "Bird saved.");
        if (afterSave) afterSave(savedBird);
    });
}

function findEgg(eggId) {
    for (const clutch of data.clutches) {
        const egg = clutch.eggs.find(item => item.id === eggId);
        if (egg) return egg;
    }
    return null;
}

function resizePhoto(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read the selected image."));
        reader.onload = () => {
            const image = new Image();
            image.onerror = () => reject(new Error("The selected file is not a valid image."));
            image.onload = () => {
                const scale = Math.min(1, 900 / Math.max(image.width, image.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(image.width * scale));
                canvas.height = Math.max(1, Math.round(image.height * scale));
                canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/jpeg", 0.78));
            };
            image.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function openPairLoftEditor(pairId) {
    const pair = getPair(pairId);
    if (!pair || pair.unpaired_at) {
        toast("Only current pairs can be edited.");
        return;
    }
    modal("Edit pair loft / cage ID", `<form id="pair-loft-form">
        ${loftIdField("Loft / cage ID", "loft_id", pair.loft_id || "", true)}
        <p class="hint">This ID is used for both birds while they are in this pair.</p>
        <div class="dialog-actions"><button type="button" class="button-secondary" data-action="close">Cancel</button><button class="button" type="submit">Save loft ID</button></div>
    </form>`);
    const form = document.getElementById("pair-loft-form");
    setupLoftIdSuggestions(form.querySelector("#loft-id-input"));
    form.addEventListener("submit", event => {
        event.preventDefault();
        const loftId = String(new FormData(event.currentTarget).get("loft_id") || "").trim();
        if (!loftId) {
            toast("Enter a loft / cage ID.");
            event.currentTarget.querySelector("#loft-id-input").focus();
            return;
        }
        pair.loft_id = loftId;
        closeModal();
        persist("Pair loft / cage ID updated.");
    });
}

function openPairForm() {
    const assigned = assignedBirdIds();
    const breeds = breedingBreeds();
    const birdTypes = breedingBirdTypes();
    const defaultBirdTypeFilter = "";
    let birdTypeFilter = defaultBirdTypeFilter;
    let breedFilter = "";
    let breedSearch = "";
    let birdSearch = "";
    let breedSuggestionsOpen = false;
    let activeBreedIndex = -1;
    let selectedMaleId = "";
    let selectedFemaleId = "";
    const topBreedGroups = () => topBreedsByBirdType(breeds, birdTypes)
        .filter(group => !birdTypeFilter || group.birdType.toLocaleLowerCase() === birdTypeFilter.toLocaleLowerCase());
    const selectedBreed = () => breeds.find(breed => breed.key === breedFilter);
    const matchesBirdFilters = bird => {
        const breed = selectedBreed();
        const query = breedSearch.trim().toLocaleLowerCase();
        const matchesType = !birdTypeFilter
            || String(bird.bird_type || "").toLocaleLowerCase() === birdTypeFilter.toLocaleLowerCase();
        const matchesBreed = breed
            ? sameBreed(bird.breed, bird.bird_type, breed.name, breed.bird_type)
            : !query || String(bird.breed || "").toLocaleLowerCase().includes(query);
        return !assigned.has(bird.id) && matchesType && matchesBreed;
    };
    const availableBirdsForFilters = () => data.birds.filter(matchesBirdFilters);
    const filteredBirds = () => {
        const query = birdSearch.trim().toLocaleLowerCase();
        return availableBirdsForFilters().filter(bird => {
            if (!query) return true;
            const loftId = effectiveBirdLoftId(bird);
            return [
                bird.name, bird.unique_id, bird.ringid, bird.breed, bird.bird_type, bird.sex,
                bird.color, bird.pattern, bird.club_name, bird.bird_status, loftId, loftNameAndId(loftId)
            ].some(value => String(value || "").toLocaleLowerCase().includes(query));
        });
    };
    const unfilteredAvailable = data.birds.filter(bird => !assigned.has(bird.id));
    if (!unfilteredAvailable.some(bird => bird.sex.toLowerCase() === "cock")
        || !unfilteredAvailable.some(bird => bird.sex.toLowerCase() === "hen")) {
        toast("You need an available cock and hen before creating a pair.");
        return;
    }
    const birdTypeOptions = birdTypes.map(birdType =>
        `<option value="${escapeHtml(birdType)}" ${birdType === birdTypeFilter ? "selected" : ""}>${escapeHtml(birdType)}</option>`
    ).join("");
    pairCreationPageActive = true;
    document.getElementById("app-main").innerHTML = `<div class="page-heading"><h2>Pair birds</h2><button class="button-secondary" type="button" data-action="close-pair-page">Back</button></div>
        <form id="pair-form" class="pair-form">
        <section class="pair-bird-search-panel" aria-label="Search available birds">
            <label for="pair-create-bird-search">Search available birds</label>
            <div class="pair-bird-search-field">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
                <input id="pair-create-bird-search" type="search" autocomplete="off" placeholder="Name, bird ID, ring, breed, Loft or color">
            </div>
            <div id="pair-selection-status" class="pair-selection-status" aria-live="polite"></div>
        </section>
        <details class="breed-filter-panel collapsible-filter-panel" aria-label="Filter available birds">
            <summary><h3>Filters</h3></summary>
            <div class="collapsible-filter-content">
                <div class="breed-filter-grid">
                    <label class="field"><span>Bird type</span><select id="pair-create-bird-type"><option value="">All types</option>${birdTypeOptions}</select></label>
                    <div class="field breed-combobox">
                        <label for="pair-create-breed-search">Breed</label>
                        <input id="pair-create-breed-search" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="pair-create-breed-suggestions" autocomplete="off" placeholder="Type to find a breed" value="${escapeHtml(selectedBreed()?.name || breedSearch)}">
                        <div class="breed-suggestions" id="pair-create-breed-suggestions" role="listbox" aria-label="Matching breeds" hidden></div>
                    </div>
                </div>
                <div id="pair-create-top-breeds"></div>
                <button type="button" class="clear-breed-filters" id="pair-create-clear-filters" ${birdTypeFilter || breedFilter || breedSearch || birdSearch ? "" : "hidden"}>Clear filters</button>
            </div>
        </details>
        <div id="pair-available-birds"></div>
        <div id="pair-loft-field" class="pair-creation-fields" hidden>
            ${loftIdField("Loft / cage ID", "loft_id", "", true, '<button id="pair-foster-toggle" class="form-toast-toggle" type="button" aria-pressed="false">Foster pair</button>')}
        </div>
        <div class="dialog-actions"><button type="button" class="button-secondary" data-action="close-pair-page">Cancel</button><button class="button" type="submit">Create pair</button></div>
    </form>`;
    const form = document.getElementById("pair-form");
    setupLoftIdSuggestions(form.querySelector("#loft-id-input"));
    const pairLoftField = document.getElementById("pair-loft-field");
    const pairLoftInput = form.querySelector("#loft-id-input");
    const pairLoftValue = form.elements.namedItem("loft_id");
    const pairFosterToggle = form.querySelector("#pair-foster-toggle");
    let isFosterPair = false;
    const updatePairLoftField = () => {
        const hasSelectedPair = Boolean(selectedMaleId && selectedFemaleId);
        pairLoftField.hidden = !hasSelectedPair;
        pairLoftInput.disabled = !hasSelectedPair;
        pairLoftValue.disabled = !hasSelectedPair;
        pairFosterToggle.disabled = !hasSelectedPair;
        if (!hasSelectedPair) isFosterPair = false;
        pairFosterToggle.setAttribute("aria-pressed", String(isFosterPair));
        pairFosterToggle.classList.toggle("selected", isFosterPair);
    };
    pairFosterToggle.addEventListener("click", () => {
        isFosterPair = !isFosterPair;
        updatePairLoftField();
    });
    const typeSelect = document.getElementById("pair-create-bird-type");
    const breedInput = document.getElementById("pair-create-breed-search");
    const birdSearchInput = document.getElementById("pair-create-bird-search");
    const breedSuggestions = document.getElementById("pair-create-breed-suggestions");
    const topBreedFilters = document.getElementById("pair-create-top-breeds");
    const clearFiltersButton = document.getElementById("pair-create-clear-filters");
    const updateClearFiltersVisibility = () => {
        clearFiltersButton.hidden = !(birdTypeFilter !== defaultBirdTypeFilter || breedFilter || breedSearch || birdSearch);
    };
    const renderPairSelectionStatus = () => {
        const selectedMale = getBird(selectedMaleId);
        const selectedFemale = getBird(selectedFemaleId);
        const selectionStatus = form.querySelector("#pair-selection-status");
        selectionStatus.hidden = !selectedMale && !selectedFemale;
        selectionStatus.innerHTML = selectionStatus.hidden ? "" : `<div class="pair-selection-slots">
            <div><span>Cock</span><strong>${escapeHtml(selectedMale?.name || "Choose a cock")}</strong></div>
            <div><span>Hen</span><strong>${escapeHtml(selectedFemale?.name || "Choose a hen")}</strong></div>
        </div>`;
    };
    const renderTopBreedFilters = () => {
        const groups = topBreedGroups();
        const groupMarkup = groups.length ? groups.map(group => `<div class="top-breed-group"><h4>${escapeHtml(group.birdType)}</h4><div class="breed-chip-list">
            ${group.breeds.map(breed => {
                const selected = breedFilter === breed.key;
                return `<button type="button" class="breed-chip${selected ? " selected" : ""}" data-breed-key="${escapeHtml(breed.key)}" aria-pressed="${selected}">
                    <span class="breed-chip-name">${escapeHtml(breed.name)}</span>
                </button>`;
            }).join("")}
        </div></div>`).join("") : `<p class="hint">No top breeds for ${escapeHtml(birdTypeFilter || "any bird type")} yet.</p>`;
        topBreedFilters.innerHTML = `<div class="top-breeds"><h3>Top breeds</h3>${groupMarkup}</div>`;
    };
    const renderBirdSquares = (birds, fieldName, groupLabel, selectedId) => `<fieldset class="available-bird-picker pair-sex-picker">
        <legend>${groupLabel} · ${birds.length}</legend>
        ${birds.length ? `<div class="available-bird-grid">${birds.map(bird => `<label class="available-bird-square${bird.id === selectedId ? " selected" : ""}">
            <input type="radio" name="${fieldName}" value="${escapeHtml(bird.id)}" ${bird.id === selectedId ? "checked" : ""}>
            <span class="available-bird-content">
                ${bird.photo ? `<img class="available-bird-photo" src="${escapeHtml(bird.photo)}" alt="">` : `<span class="available-bird-photo-placeholder" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"></rect><circle cx="8.5" cy="9" r="1.5"></circle><path d="m21 15-5-5L5 20"></path></svg></span>`}
                <strong>${escapeHtml(bird.name)}</strong>
                <small>${escapeHtml([bird.ringid && `Ring ${bird.ringid}`, bird.breed, bird.bird_type].filter(Boolean).join(" · "))}</small>
            </span>
        </label>`).join("")}</div>` : `<p class="hint">No available ${groupLabel} match these filters.</p>`}
    </fieldset>`;
    const renderBirdChoices = () => {
        selectedMaleId = availableBirdsForFilters().some(bird => bird.id === selectedMaleId && bird.sex.toLowerCase() === "cock") ? selectedMaleId : "";
        selectedFemaleId = availableBirdsForFilters().some(bird => bird.id === selectedFemaleId && bird.sex.toLowerCase() === "hen") ? selectedFemaleId : "";
        const available = filteredBirds().filter(bird =>
            bird.sex.toLowerCase() === "cock" || bird.sex.toLowerCase() === "hen"
        );
        const typeGroups = new Map();
        for (const bird of available) {
            const type = String(bird.bird_type || "Unspecified type").trim();
            const breed = String(bird.breed || "Unspecified breed").trim();
            const typeKey = type.toLocaleLowerCase();
            const breedKey = breed.toLocaleLowerCase();
            if (!typeGroups.has(typeKey)) typeGroups.set(typeKey, { name: type, breeds: new Map() });
            const typeGroup = typeGroups.get(typeKey);
            if (!typeGroup.breeds.has(breedKey)) {
                typeGroup.breeds.set(breedKey, { name: breed, cocks: [], hens: [] });
            }
            const breedGroup = typeGroup.breeds.get(breedKey);
            if (bird.sex.toLowerCase() === "cock") breedGroup.cocks.push(bird);
            else if (bird.sex.toLowerCase() === "hen") breedGroup.hens.push(bird);
        }
        const groups = [...typeGroups.values()]
            .sort((first, second) => first.name.localeCompare(second.name))
            .map(typeGroup => {
                const breedGroups = [...typeGroup.breeds.values()]
                    .sort((first, second) => first.name.localeCompare(second.name));
                const typeCocks = breedGroups.reduce((count, breed) => count + breed.cocks.length, 0);
                const typeHens = breedGroups.reduce((count, breed) => count + breed.hens.length, 0);
                const sexCountLabel = (count, singular) => `${count} ${singular}${count === 1 ? "" : "s"}`;
                return `<details class="pair-type-group" ${birdSearch.trim() ? "open" : ""}>
                    <summary class="pair-type-summary">
                        <h3>${escapeHtml(typeGroup.name)}</h3>
                        <span>${sexCountLabel(typeCocks, "cock")} · ${sexCountLabel(typeHens, "hen")}</span>
                    </summary>
                    ${breedGroups.map(breed => `<details class="pair-breed-group" ${birdSearch.trim() ? "open" : ""}>
                        <summary class="pair-breed-summary">
                            <h4>${escapeHtml(breed.name)}</h4>
                            <span>${sexCountLabel(breed.cocks.length, "cock")} · ${sexCountLabel(breed.hens.length, "hen")}</span>
                        </summary>
                        <div class="pair-sex-pickers">
                            ${renderBirdSquares(breed.cocks, "male_id", "Cocks", selectedMaleId)}
                            ${renderBirdSquares(breed.hens, "female_id", "Hens", selectedFemaleId)}
                        </div>
                    </details>`).join("")}
                </details>`;
            }).join("");
        form.querySelector("#pair-available-birds").innerHTML = groups
            || `<p class="empty">No available birds match your search and filters.</p>`;
        updatePairLoftField();
        renderPairSelectionStatus();
        updateClearFiltersVisibility();
    };
    const updateBreedSuggestions = open => {
        const term = breedInput.value.trim().toLocaleLowerCase();
        const matches = breeds
            .filter(breed => (!birdTypeFilter || breed.bird_type.toLocaleLowerCase() === birdTypeFilter.toLocaleLowerCase())
                && (!term || breed.name.toLocaleLowerCase().includes(term)))
            .sort((first, second) => {
                const firstStarts = term && first.name.toLocaleLowerCase().startsWith(term);
                const secondStarts = term && second.name.toLocaleLowerCase().startsWith(term);
                return Number(secondStarts) - Number(firstStarts)
                    || second.bird_count - first.bird_count
                    || first.name.localeCompare(second.name);
            })
            .slice(0, 10);
        breedSuggestions.innerHTML = matches.length
            ? matches.map((breed, index) => `<button type="button" class="breed-suggestion" role="option" aria-selected="${index === activeBreedIndex}" id="pair-create-breed-option-${index}" data-breed-key="${escapeHtml(breed.key)}">
                <span>${escapeHtml(breed.name)}</span><small>${escapeHtml(breed.bird_type)} · ${breed.bird_count} ${breed.bird_count === 1 ? "bird" : "birds"}</small>
            </button>`).join("")
            : `<p class="breed-suggestions-empty">No matching breeds.</p>`;
        breedSuggestions.hidden = !open;
        breedInput.setAttribute("aria-expanded", String(open));
        if (open && activeBreedIndex >= 0 && matches[activeBreedIndex]) {
            breedInput.setAttribute("aria-activedescendant", `pair-create-breed-option-${activeBreedIndex}`);
        } else {
            breedInput.removeAttribute("aria-activedescendant");
        }
        breedSuggestionsOpen = open;
    };
    const clearBreedFilter = () => {
        breedFilter = "";
        breedSearch = "";
        activeBreedIndex = -1;
        breedInput.value = "";
        updateBreedSuggestions(false);
        renderBirdChoices();
        renderTopBreedFilters();
        updateClearFiltersVisibility();
    };
    renderBirdChoices();
    renderTopBreedFilters();
    typeSelect.addEventListener("change", () => {
        birdTypeFilter = typeSelect.value;
        if (selectedBreed() && birdTypeFilter && selectedBreed().bird_type !== birdTypeFilter) {
            breedFilter = "";
            breedSearch = "";
            breedInput.value = "";
        }
        activeBreedIndex = -1;
        updateBreedSuggestions(false);
        renderBirdChoices();
        renderTopBreedFilters();
        updateClearFiltersVisibility();
    });
    birdSearchInput.addEventListener("input", () => {
        birdSearch = birdSearchInput.value;
        renderBirdChoices();
    });
    breedInput.addEventListener("focus", () => updateBreedSuggestions(true));
    breedInput.addEventListener("input", () => {
        breedSearch = breedInput.value;
        breedFilter = "";
        activeBreedIndex = -1;
        updateBreedSuggestions(true);
        renderBirdChoices();
        renderTopBreedFilters();
        updateClearFiltersVisibility();
    });
    breedInput.addEventListener("keydown", event => {
        const options = [...breedSuggestions.querySelectorAll('[role="option"]')];
        if (event.key === "Escape") {
            updateBreedSuggestions(false);
        } else if (event.key === "ArrowDown" && options.length) {
            event.preventDefault();
            activeBreedIndex = (activeBreedIndex + 1) % options.length;
            updateBreedSuggestions(true);
        } else if (event.key === "ArrowUp" && options.length) {
            event.preventDefault();
            activeBreedIndex = activeBreedIndex <= 0 ? options.length - 1 : activeBreedIndex - 1;
            updateBreedSuggestions(true);
        } else if (event.key === "Enter" && breedSuggestionsOpen) {
            const exactMatch = options.find(option =>
                option.querySelector("span")?.textContent.trim().toLocaleLowerCase() === breedInput.value.trim().toLocaleLowerCase()
            );
            const selected = options[activeBreedIndex] || exactMatch;
            if (selected) {
                event.preventDefault();
                selected.click();
            }
        }
    });
    form.addEventListener("click", event => {
        const topBreedChip = event.target.closest("#pair-create-top-breeds [data-breed-key]");
        if (topBreedChip) {
            const breed = breeds.find(entry => entry.key === topBreedChip.dataset.breedKey);
            if (!breed) return;
            breedFilter = breed.key;
            birdTypeFilter = breed.bird_type;
            typeSelect.value = birdTypeFilter;
            breedSearch = breed.name;
            breedInput.value = breed.name;
            activeBreedIndex = -1;
            updateBreedSuggestions(false);
            renderBirdChoices();
            renderTopBreedFilters();
            document.getElementById("pair-create-clear-filters").hidden = false;
            return;
        }
        const option = event.target.closest("#pair-create-breed-suggestions [data-breed-key]");
        if (option) {
            const breed = breeds.find(entry => entry.key === option.dataset.breedKey);
            if (!breed) return;
            breedFilter = breed.key;
            birdTypeFilter = breed.bird_type;
            typeSelect.value = birdTypeFilter;
            breedSearch = breed.name;
            breedInput.value = breed.name;
            activeBreedIndex = -1;
            updateBreedSuggestions(false);
            renderBirdChoices();
            renderTopBreedFilters();
            document.getElementById("pair-create-clear-filters").hidden = false;
        } else if (!event.target.closest(".breed-combobox") && breedSuggestionsOpen) {
            updateBreedSuggestions(false);
        }
        const clearButton = event.target.closest("#pair-create-clear-filters");
        if (clearButton) {
            birdTypeFilter = defaultBirdTypeFilter;
            typeSelect.value = defaultBirdTypeFilter;
            birdSearch = "";
            birdSearchInput.value = "";
            clearBreedFilter();
        }
    });
    form.addEventListener("change", event => {
        if (!event.target.matches('input[type="radio"]')) return;
        if (event.target.name === "male_id") selectedMaleId = event.target.value;
        if (event.target.name === "female_id") selectedFemaleId = event.target.value;
        form.querySelectorAll(`input[name="${event.target.name}"]`).forEach(input => {
            input.closest(".available-bird-square").classList.toggle("selected", input.checked);
        });
        updatePairLoftField();
        renderPairSelectionStatus();
    });
    form.addEventListener("submit", event => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const male = getBird(selectedMaleId || formData.get("male_id"));
        const female = getBird(selectedFemaleId || formData.get("female_id"));
        const loftId = String(formData.get("loft_id") || "").trim();
        if (!male || !female || !sameBreed(male.breed, male.bird_type, female.breed, female.bird_type)) {
            toast("Choose a cock and hen with the same breed and bird type.");
            return;
        }
        if (!loftId) {
            toast("Enter a loft / cage ID.");
            form.querySelector("#loft-id-input").focus();
            return;
        }
        const existingPair = data.pairs
            .filter(pair => pair.unpaired_at
                && ((pair.male_id === male.id && pair.female_id === female.id)
                    || (pair.male_id === female.id && pair.female_id === male.id))
                && sameBreed(pair.breed, pair.bird_type, male.breed, male.bird_type))
            .sort((first, second) => String(second.paired_at || "").localeCompare(String(first.paired_at || "")))[0] || null;
        if (existingPair) {
            const matchingPairIds = new Set(data.pairs
                .filter(pair => pair.unpaired_at
                    && ((pair.male_id === male.id && pair.female_id === female.id)
                        || (pair.male_id === female.id && pair.female_id === male.id))
                    && sameBreed(pair.breed, pair.bird_type, male.breed, male.bird_type))
                .map(pair => pair.id));
            const cycles = [];
            for (const historicalPair of data.pairs.filter(pair => matchingPairIds.has(pair.id))) {
                const history = [
                    ...(Array.isArray(historicalPair.history) ? historicalPair.history : []),
                    { paired_at: historicalPair.paired_at || "", unpaired_at: historicalPair.unpaired_at || "", loft_id: historicalPair.loft_id || "" }
                ];
                for (const cycle of history) {
                    if (!cycle.paired_at && !cycle.unpaired_at) continue;
                    cycles.push({
                        paired_at: cycle.paired_at || "",
                        unpaired_at: cycle.unpaired_at || "",
                        loft_id: cycle.loft_id || ""
                    });
                }
            }
            existingPair.history = cycles
                .sort((first, second) => String(first.paired_at).localeCompare(String(second.paired_at)));
            const mergedPairIds = new Set([...matchingPairIds].filter(pairId => pairId !== existingPair.id));
            for (const clutch of data.clutches) {
                if (mergedPairIds.has(clutch.pair_id)) clutch.pair_id = existingPair.id;
            }
            for (const bird of data.birds) {
                if (mergedPairIds.has(bird.parent_pair_id)) bird.parent_pair_id = existingPair.id;
            }
            data.pairs = data.pairs.filter(pair => !mergedPairIds.has(pair.id));
            existingPair.male_id = male.id;
            existingPair.female_id = female.id;
            existingPair.breed = male.breed;
            existingPair.bird_type = male.bird_type;
            existingPair.loft_id = loftId;
            existingPair.is_foster = isFosterPair;
            existingPair.paired_at = today();
            existingPair.unpaired_at = "";
        } else {
            data.pairs.push({
                id: uid(), male_id: male.id, female_id: female.id, breed: male.breed,
                bird_type: male.bird_type, loft_id: loftId,
                paired_at: today(), unpaired_at: "", history: [],
                is_foster: isFosterPair
            });
        }
        closePairCreationPage();
        persist("Breeding pair created.");
    });
}

function generateCode(length, existing) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code;
    do {
        code = Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    } while (existing.has(code));
    return code;
}

function openClutchEditor(pairId, clutchId = "") {
    const pair = getPair(pairId);
    if (!pair) return;
    const clutch = data.clutches.find(item => item.id === clutchId);
    const initialEggs = clutch ? clutch.eggs.map(egg => ({ ...egg })) : [{ temp: true, laid_date: today(), status: eggStatusCatalogValue("Laid"), hatched_date: "", comment: "", foster_pair_id: "" }];
    renderClutchEditor(pair, clutch, initialEggs);
}

function renderClutchEditor(pair, clutch, eggs) {
    const clutchCode = clutch?.code || "";
    const male = getBird(pair.male_id);
    const female = getBird(pair.female_id);
    modal(clutch ? `Clutch ${clutchCode}` : "Add clutch", `<p class="subheading">${escapeHtml(male?.name || "Cock")} & ${escapeHtml(female?.name || "Hen")}</p>
        <div id="clutch-eggs">${eggs.map((egg, index) => eggEditorHtml(egg, index, pair.id, clutch?.id || "")).join("")}</div>
        <button class="button-secondary" data-action="append-egg" data-pair="${escapeHtml(pair.id)}" data-clutch="${escapeHtml(clutch?.id || "")}">＋ Add egg</button>
        <div class="dialog-actions"><button class="button-secondary" data-action="close">Close</button><button class="button" data-action="save-clutch" data-pair="${escapeHtml(pair.id)}" data-clutch="${escapeHtml(clutch?.id || "")}">Save clutch</button></div>`);
    const rows = [...document.querySelectorAll(".egg-editor")];
    rows.forEach((row, index) => {
        row.dataset.savedSnapshot = snapshotEgg(eggs[index]);
        row.addEventListener("input", () => updateEggActions(row));
        row.addEventListener("change", event => handleEggEditorChange(row, event));
        updateEggActions(row);
    });
}

function snapshotEgg(egg) {
    return JSON.stringify([
        egg.laid_date || "",
        eggStatusCatalogValue(egg.status),
        isHatchedEggStatus(egg.status) ? egg.hatched_date || "" : "",
        egg.comment || "",
        isTransferredToFosterStatus(egg.status) ? egg.foster_pair_id || "" : ""
    ]);
}

function handleEggEditorChange(row, event) {
    if (event.target.matches('[data-field="status"]')) {
        const lockedStatus = eggStatusCatalogValue(row.dataset.lockedStatus);
        if (row.dataset.statusLocked === "true" && normalizeEggStatus(event.target.value) !== normalizeEggStatus(lockedStatus)) {
            event.target.value = lockedStatus;
            toast(isFosteringEggStatus(lockedStatus) ? FOSTERING_STATUS_LOCKED_MESSAGE : FOSTERED_EGG_STATUS_LOCKED_MESSAGE);
        } else {
            const hatchDate = row.querySelector('[data-field="hatched"]');
            if (isHatchedEggStatus(event.target.value)) {
                if (!hatchDate.value) hatchDate.value = today();
            } else {
                hatchDate.value = "";
            }
        }
    }
    updateEggActions(row);
}

function fosterPairOptionsHtml(parentPairId, selectedPairId) {
    const parentPair = getPair(parentPairId);
    const fosterPairs = data.pairs
        .filter(pair => pair.is_foster && pair.id !== parentPairId && sameBirdType(pair, parentPair))
        .sort((first, second) => String(first.unique_id || "").localeCompare(String(second.unique_id || "")));
    const selectedPair = getPair(selectedPairId);
    const hasSelectedOption = fosterPairs.some(pair => pair.id === selectedPairId);
    const unavailableSelected = selectedPairId && selectedPair && !hasSelectedOption
        ? `<option value="${escapeHtml(selectedPair.id)}" selected>Pair ${escapeHtml(selectedPair.unique_id || selectedPair.id)} (not eligible as Foster)</option>`
        : "";
    return `<option value="">${fosterPairs.length ? "Select Foster pair" : "No Foster-marked pairs available"}</option>${unavailableSelected}${fosterPairs.map(pair =>
        `<option value="${escapeHtml(pair.id)}" ${pair.id === selectedPairId ? "selected" : ""}>Pair ${escapeHtml(pair.unique_id || pair.id)}</option>`
    ).join("")}`;
}

function eggEditorHtml(egg, index, pairId, clutchId) {
    const hasChick = Boolean(egg.chick_bird_id);
    const chick = hasChick ? getBird(egg.chick_bird_id) : null;
    const savedId = egg.id || "";
    const status = eggStatusCatalogValue(egg.status);
    const hasFosterOrigin = Boolean(egg.fostered_from_pair_id && egg.fostered_from_egg_id);
    const statusLocked = Boolean(savedId) && (isFosteringEggStatus(egg.status) || hasFosterOrigin);
    const eggStatusOptions = data.eggStatuses.filter(option =>
        !isFosteringEggStatus(option) || isFosteringEggStatus(status)
    );
    return `<section class="egg-editor card" data-egg-id="${escapeHtml(savedId)}" data-code="${escapeHtml(egg.code || "")}" data-chick="${escapeHtml(egg.chick_bird_id || "")}" data-status-locked="${statusLocked}" data-locked-status="${escapeHtml(status)}" data-fostered-from-pair-id="${escapeHtml(egg.fostered_from_pair_id || "")}">
        <div class="card-top"><h3>Egg ${index + 1} ${egg.code ? `· ${escapeHtml(egg.code)}` : ""}</h3><span class="pill">${egg.code ? "Saved" : "New"}</span></div>
        <label class="field"><span>Laid date</span><input data-field="laid" type="date" value="${escapeHtml(egg.laid_date || today())}" required></label>
        <label class="field"><span>Status</span><select data-field="status" required ${hasChick ? "disabled" : ""}>
            <option value="" ${status ? "" : "selected"} disabled>Select status</option>
            ${eggStatusOptions.map(option => `<option value="${escapeHtml(option)}" ${status === option ? "selected" : ""} ${isFosteringEggStatus(option) ? "disabled" : ""}>${escapeHtml(option)}</option>`).join("")}
        </select><span class="pill fostered-status-pill" data-fostered-status hidden></span></label>
        <label class="field foster-pair-field" ${isTransferredToFosterStatus(status) ? "" : "hidden"}><span>Foster pair</span><select data-field="foster-pair" ${isTransferredToFosterStatus(status) ? "required" : ""}>${fosterPairOptionsHtml(pairId, egg.foster_pair_id || "")}</select></label>
        <label class="field hatch-field" ${isHatchedEggStatus(status) ? "" : "hidden"}><span>Hatched date</span><input data-field="hatched" type="date" value="${escapeHtml(egg.hatched_date || "")}"></label>
        <label class="field"><span>Comment</span><div class="egg-foster-details" hidden><span class="hint" data-foster-details-label></span><textarea class="foster-parent-details" data-foster-details aria-label="Foster pair details" rows="7" readonly></textarea></div><textarea data-field="comment" rows="2">${escapeHtml(egg.comment || "")}</textarea></label>
        ${hasChick
            ? `<div class="egg-card"><strong>${escapeHtml(chick?.name || "Saved chick")}</strong><p>${escapeHtml([chick?.dob && `DOB: ${chick.dob}`, chick?.sex, chick?.ringid && `Ring ${chick.ringid}`].filter(Boolean).join(" · "))}</p></div>`
            : hasFosterOrigin
                ? `<p class="hint">Record this chick on the original parent egg.</p>`
                : `<button class="button-secondary record-chick" data-action="record-chick" data-pair="${escapeHtml(pairId)}" data-clutch="${escapeHtml(clutchId)}" data-egg="${escapeHtml(savedId)}" hidden>Record chick</button>`}
    </section>`;
}

function updateEggActions(row) {
    const status = row.querySelector('[data-field="status"]').value;
    const hatched = isHatchedEggStatus(status);
    const transferred = isTransferredToFosterStatus(status);
    const hatchField = row.querySelector(".hatch-field");
    hatchField.hidden = !hatched;
    const hatchDate = row.querySelector('[data-field="hatched"]');
    hatchDate.required = hatched;
    const fosterPairField = row.querySelector(".foster-pair-field");
    const fosterPairSelect = row.querySelector('[data-field="foster-pair"]');
    fosterPairField.hidden = !transferred;
    fosterPairSelect.required = transferred;
    const fosterDetailsBox = row.querySelector(".egg-foster-details");
    const fosterDetailsLabel = row.querySelector("[data-foster-details-label]");
    const fosterDetailsInput = row.querySelector("[data-foster-details]");
    const sourcePairDetails = row.dataset.fosteredFromPairId
        ? fosterParentPairDetails(getPair(row.dataset.fosteredFromPairId))
        : "";
    const targetPairDetails = transferred
        ? fosterParentPairDetails(getPair(fosterPairSelect.value))
        : "";
    const fosterDetails = sourcePairDetails || targetPairDetails;
    fosterDetailsBox.hidden = !fosterDetails;
    fosterDetailsLabel.textContent = sourcePairDetails ? "Original parent pair details" : "Foster parent details";
    fosterDetailsInput.value = fosterDetails;
    fosterDetailsInput.setAttribute("aria-label", fosterDetailsLabel.textContent);
    const fosteredStatus = row.querySelector("[data-fostered-status]");
    fosteredStatus.hidden = !row.dataset.fosteredFromPairId || isFosteringEggStatus(status);
    fosteredStatus.textContent = fosteredStatus.hidden ? "" : `Fostering · ${eggStatusLabel(status)}`;
    const currentSnapshot = JSON.stringify([
        row.querySelector('[data-field="laid"]').value,
        eggStatusCatalogValue(status),
        hatched ? hatchDate.value : "",
        row.querySelector('[data-field="comment"]').value,
        transferred ? fosterPairSelect.value : ""
    ]);
    const dirty = currentSnapshot !== row.dataset.savedSnapshot;
    const statusPill = row.querySelector(".card-top .pill");
    if (statusPill) statusPill.textContent = dirty ? "Unsaved" : row.dataset.eggId ? "Saved" : "New";
    const button = row.querySelector(".record-chick");
    if (button) button.hidden = !hatched;
}

function appendEgg(pairId, clutchId) {
    const container = document.getElementById("clutch-eggs");
    const rows = container.querySelectorAll(".egg-editor");
    if (rows.length >= MAX_EGGS_PER_CLUTCH) {
        toast("A clutch cannot have more than 36 eggs.");
        return;
    }
    const egg = { temp: true, laid_date: today(), status: eggStatusCatalogValue("Laid"), hatched_date: "", comment: "", foster_pair_id: "" };
    const section = document.createElement("div");
    section.innerHTML = eggEditorHtml(egg, rows.length, pairId, clutchId);
    const row = section.firstElementChild;
    row.dataset.savedSnapshot = snapshotEgg(egg);
    row.addEventListener("input", () => updateEggActions(row));
    row.addEventListener("change", event => handleEggEditorChange(row, event));
    container.append(row);
}

function findEggLocation(eggId) {
    for (const clutch of data.clutches) {
        const index = clutch.eggs.findIndex(egg => egg.id === eggId);
        if (index >= 0) return { clutch, egg: clutch.eggs[index], index };
    }
    return null;
}

function findFosterEggForSource(pairId, sourceEgg) {
    const linked = sourceEgg.foster_egg_id ? findEggLocation(sourceEgg.foster_egg_id) : null;
    if (linked
        && (!linked.egg.fostered_from_pair_id || linked.egg.fostered_from_pair_id === pairId)
        && (!linked.egg.fostered_from_egg_id || linked.egg.fostered_from_egg_id === sourceEgg.id)) {
        return linked;
    }
    for (const clutch of data.clutches) {
        const index = clutch.eggs.findIndex(egg =>
            egg.fostered_from_pair_id === pairId && egg.fostered_from_egg_id === sourceEgg.id
        );
        if (index >= 0) return { clutch, egg: clutch.eggs[index], index };
    }
    return null;
}

function removeFosterEggForSource(pairId, sourceEgg) {
    const linked = findFosterEggForSource(pairId, sourceEgg);
    if (!linked) return;
    linked.clutch.eggs.splice(linked.index, 1);
    if (!linked.clutch.eggs.length) {
        data.clutches = data.clutches.filter(clutch => clutch.id !== linked.clutch.id);
    }
}

function addFosterEgg(targetPairId, sourcePair, sourceEgg) {
    let targetClutch = [...data.clutches].reverse().find(clutch =>
        clutch.pair_id === targetPairId && clutch.eggs.length < MAX_EGGS_PER_CLUTCH
    );
    if (!targetClutch) {
        const usedClutchCodes = new Set(data.clutches.map(clutch => clutch.code));
        targetClutch = { id: uid(), pair_id: targetPairId, code: generateCode(3, usedClutchCodes), eggs: [] };
        data.clutches.push(targetClutch);
    }
    const usedSuffixes = new Set(targetClutch.eggs.map(egg => egg.code.slice(3)));
    const suffix = [..."0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find(value => !usedSuffixes.has(value));
    if (!suffix) {
        toast("No unique egg codes remain in the Foster pair's clutch.");
        return null;
    }
    const fosterEgg = {
        id: uid(),
        code: `${targetClutch.code}${suffix}`,
        laid_date: sourceEgg.laid_date,
        status: eggStatusCatalogValue("Fostering"),
        hatched_date: "",
        chick_bird_id: "",
        comment: "",
        fostered_from_pair_id: sourcePair.id,
        fostered_from_egg_id: sourceEgg.id
    };
    targetClutch.eggs.push(fosterEgg);
    return fosterEgg;
}

function fosterParentPairDetails(pair) {
    if (!pair) return "";
    const birdDetails = (label, birdId) => {
        const bird = getBird(birdId);
        if (!bird) return `${label}: Unknown`;
        const values = [
            bird.name || "Unnamed",
            bird.unique_id && `ID ${bird.unique_id}`,
            bird.sex,
            bird.ringid && `Ring ${bird.ringid}`,
            bird.breed,
            bird.bird_type,
            bird.color && `Color ${bird.color}`,
            bird.pattern && `Pattern ${bird.pattern}`,
            (bird.loft_id || effectiveBirdLoftId(bird)) && `Loft ${bird.loft_id || effectiveBirdLoftId(bird)}`
        ].filter(Boolean);
        return `${label}: ${values.join(" · ")}`;
    };
    const values = [
        `Parent pair ID: ${pair.unique_id || pair.id}`,
        `Bird type: ${pairBirdType(pair) || "Unknown"}`,
        `Breed: ${pair.breed || "Unknown"}`,
        birdDetails("Cock", pair.male_id),
        birdDetails("Hen", pair.female_id),
        `Pair Loft / cage ID: ${pair.loft_id || "Not set"}`,
        `Paired: ${pair.paired_at || "Unknown"}`
    ];
    if (pair.unpaired_at) values.push(`Unpaired: ${pair.unpaired_at}`);
    return values.join("\n");
}

function synchronizeFosterEggs(sourcePair, eggs, existing) {
    let fosterEggUpdatedStatus = "";
    for (const egg of eggs) {
        const previous = existing.get(egg.id);
        const transferred = isTransferredToFosterStatus(egg.status);
        const previousFosterEgg = previous && findFosterEggForSource(sourcePair.id, previous);
        if (previousFosterEgg && transferred && previousFosterEgg.clutch.pair_id !== egg.foster_pair_id) {
            removeFosterEggForSource(sourcePair.id, previous);
            egg.foster_egg_id = "";
        }
        if (!transferred) {
            if (previousFosterEgg) {
                const fosterEgg = previousFosterEgg.egg;
                fosterEgg.laid_date = egg.laid_date;
                const sourceStatus = eggStatusCatalogValue(egg.status);
                if (normalizeEggStatus(fosterEgg.status) !== normalizeEggStatus(sourceStatus)) {
                    fosterEggUpdatedStatus = sourceStatus;
                }
                fosterEgg.status = sourceStatus;
                fosterEgg.hatched_date = isHatchedEggStatus(sourceStatus) ? egg.hatched_date : "";
                fosterEgg.chick_bird_id = egg.chick_bird_id || fosterEgg.chick_bird_id || "";
            }
            egg.foster_pair_id = previousFosterEgg?.clutch.pair_id || "";
            egg.foster_egg_id = previousFosterEgg?.egg.id || "";
            continue;
        }
        const existingFosterEgg = findFosterEggForSource(sourcePair.id, egg);
        if (existingFosterEgg) {
            egg.foster_egg_id = existingFosterEgg.egg.id;
            existingFosterEgg.egg.fostered_from_pair_id = sourcePair.id;
            existingFosterEgg.egg.fostered_from_egg_id = egg.id;
            if (!existingFosterEgg.egg.chick_bird_id) {
                existingFosterEgg.egg.laid_date = egg.laid_date;
                existingFosterEgg.egg.status = eggStatusCatalogValue("Fostering");
                existingFosterEgg.egg.hatched_date = "";
            }
            if (egg.chick_bird_id) existingFosterEgg.egg.chick_bird_id = egg.chick_bird_id;
        } else {
            const fosterEgg = addFosterEgg(egg.foster_pair_id, sourcePair, egg);
            if (fosterEgg) egg.foster_egg_id = fosterEgg.id;
        }
    }
    return fosterEggUpdatedStatus;
}

function saveClutch(pairId, clutchId) {
    const pair = getPair(pairId);
    let clutch = data.clutches.find(item => item.id === clutchId);
    const rows = [...document.querySelectorAll(".egg-editor")];
    if (!pair || !rows.length || rows.length > MAX_EGGS_PER_CLUTCH) {
        toast("A clutch must contain between 1 and 36 eggs.");
        return null;
    }
    const existing = new Map((clutch?.eggs || []).map(egg => [egg.id, egg]));
    const eggs = [];
    for (const row of rows) {
        const laid = row.querySelector('[data-field="laid"]').value;
        const status = row.querySelector('[data-field="status"]').value;
        const catalogStatus = eggStatusCatalogValue(status);
        const hatchedStatus = isHatchedEggStatus(status);
        const transferredStatus = isTransferredToFosterStatus(status);
        const hatched = row.querySelector('[data-field="hatched"]').value;
        const comment = row.querySelector('[data-field="comment"]').value.trim();
        const fosterPairId = transferredStatus ? row.querySelector('[data-field="foster-pair"]').value : "";
        if (!laid) {
            toast("Enter a laid date for every egg.");
            return null;
        }
        if (!catalogStatus) {
            toast("Select a status for every egg.");
            return null;
        }
        const fosterPair = getPair(fosterPairId);
        if (transferredStatus && (!fosterPair
            || fosterPair.id === pair.id
            || !fosterPair.is_foster
            || !sameBirdType(fosterPair, pair))) {
            toast("Select a different Foster-marked pair from the same bird type.");
            return null;
        }
        if (hatchedStatus && (!hatched || hatched < laid)) {
            toast("Enter a hatch date on or after the laid date for hatched eggs.");
            return null;
        }
        const old = existing.get(row.dataset.eggId);
        if (isFosteringEggStatus(catalogStatus) && !isFosteringEggStatus(old?.status)) {
            toast("Fostering status is assigned automatically when an egg is transferred to a Foster pair.");
            return null;
        }
        const oldHasFosterOrigin = Boolean(old?.fostered_from_pair_id && old?.fostered_from_egg_id);
        if (old
            && (isFosteringEggStatus(old.status) || oldHasFosterOrigin)
            && normalizeEggStatus(old.status) !== normalizeEggStatus(catalogStatus)) {
            toast(isFosteringEggStatus(old.status) ? FOSTERING_STATUS_LOCKED_MESSAGE : FOSTERED_EGG_STATUS_LOCKED_MESSAGE);
            return null;
        }
        const linkedFosterEgg = old && findFosterEggForSource(pair.id, old);
        if (linkedFosterEgg
            && (!transferredStatus || linkedFosterEgg.clutch.pair_id !== fosterPairId)
            && linkedFosterEgg.egg.chick_bird_id) {
            toast("This egg cannot be moved or returned because its Foster entry already has a recorded chick.");
            return null;
        }
        if (old?.chick_bird_id && !hatchedStatus) {
            toast("An egg with a recorded chick must remain marked as hatched.");
            return null;
        }
        const chick = old?.chick_bird_id ? getBird(old.chick_bird_id) : null;
        if (chick && old.hatched_date !== hatched) chick.dob = hatched;
        eggs.push({
            id: old?.id || uid(),
            code: old?.code || "",
            laid_date: laid,
            status: catalogStatus,
            hatched_date: hatchedStatus ? hatched : "",
            comment,
            foster_pair_id: fosterPairId,
            foster_egg_id: old?.foster_egg_id || "",
            chick_bird_id: old?.chick_bird_id || "",
            fostered_from_pair_id: old?.fostered_from_pair_id || "",
            fostered_from_egg_id: old?.fostered_from_egg_id || ""
        });
    }
    if (!clutch) {
        const usedCodes = new Set(data.clutches.map(item => item.code));
        clutch = { id: uid(), pair_id: pair.id, code: generateCode(3, usedCodes), eggs: [] };
        data.clutches.push(clutch);
    }
    const suffixes = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const usedSuffixes = new Set();
    for (const egg of eggs) {
        if (!egg.code || !egg.code.startsWith(clutch.code) || usedSuffixes.has(egg.code.slice(3))) {
            const suffix = [...suffixes].find(value => !usedSuffixes.has(value));
            if (!suffix) {
                toast("No unique egg codes remain in this clutch.");
                return null;
            }
            egg.code = `${clutch.code}${suffix}`;
        }
        usedSuffixes.add(egg.code.slice(3));
    }
    clutch.eggs = eggs;
    const fosterEggUpdatedStatus = synchronizeFosterEggs(pair, eggs, existing);
    pairToExpandAfterClutchSave = pair.id;
    try {
        persist();
    } catch (error) {
        return null;
    } finally {
        pairToExpandAfterClutchSave = "";
    }
    closeModal();
    toast(fosterEggUpdatedStatus
        ? `Clutch saved. Foster egg updated to ${fosterEggUpdatedStatus}.`
        : "Clutch saved.");
    return clutch;
}

function recordChickFromEditor(button) {
    const row = button.closest(".egg-editor");
    const pairId = button.dataset.pair;
    const clutchId = button.dataset.clutch;
    const eggId = button.dataset.egg;
    if (!row || !pairId) {
        toast("Could not find this egg in the clutch.");
        return;
    }
    const currentSnapshot = JSON.stringify([
        row.querySelector('[data-field="laid"]').value,
        eggStatusCatalogValue(row.querySelector('[data-field="status"]').value),
        isHatchedEggStatus(row.querySelector('[data-field="status"]').value)
            ? row.querySelector('[data-field="hatched"]').value
            : "",
        row.querySelector('[data-field="comment"]').value,
        isTransferredToFosterStatus(row.querySelector('[data-field="status"]').value)
            ? row.querySelector('[data-field="foster-pair"]').value
            : ""
    ]);
    if (eggId && currentSnapshot === row.dataset.savedSnapshot) {
        recordChick(eggId);
        return;
    }
    const rowIndex = [...row.parentElement.querySelectorAll(".egg-editor")].indexOf(row);
    const savedClutch = saveClutch(pairId, clutchId);
    const savedEgg = savedClutch?.eggs[rowIndex];
    if (savedEgg) recordChick(savedEgg.id);
}

function recordChick(eggId) {
    const egg = findEgg(eggId);
    if (!egg || !isHatchedEggStatus(egg.status) || !egg.hatched_date || egg.chick_bird_id) return;
    const clutch = data.clutches.find(item => item.eggs.includes(egg));
    const pair = clutch && getPair(clutch.pair_id);
    if (!pair) {
        toast("The parent pair for this egg is unavailable.");
        return;
    }
    openBirdForm(null, {
        parent_pair_id: pair.id,
        egg_id: egg.id,
        dob: egg.hatched_date,
        sex: "",
        breed: pair.breed,
        bird_type: pair.bird_type
    }, () => {
        screen = "pairs";
        render();
        const updatedClutch = data.clutches.find(item => item.id === clutch.id);
        if (updatedClutch) renderClutchEditor(pair, updatedClutch, updatedClutch.eggs.map(item => ({ ...item })));
    });
}

function addCatalogItem(key) {
    const labels = {
        birdTypes: "Bird type", breeds: "Breed name", loftTypes: "Loft type",
        loftStatuses: "Loft status", eggStatuses: "Egg status", statuses: "Bird status", sexes: "Sex option"
    };
    const label = labels[key];
    if (!label) return;
    const body = `<form id="catalog-form">${field(label, "name", "", "text", true)}
        ${key === "breeds" ? selectField("Bird type", "bird_type", data.birdTypes, data.birdTypes[0] || "", true) : ""}
        <div class="dialog-actions"><button type="button" class="button-secondary" data-action="close">Cancel</button><button class="button" type="submit">Add</button></div>
    </form>`;
    modal(`Add ${label.toLowerCase()}`, body);
    document.getElementById("catalog-form").addEventListener("submit", event => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const name = String(values.get("name") || "").trim();
        if (!name) return;
        if (key === "breeds") {
            const item = { name, bird_type: String(values.get("bird_type") || "") };
            if (data.breeds.some(old => old.name.toLowerCase() === name.toLowerCase() && old.bird_type === item.bird_type)) {
                toast("This breed already exists for the selected bird type.");
                return;
            }
            data.breeds.push(item);
        } else {
            if (data[key].some(old => String(old).toLowerCase() === name.toLowerCase())) {
                toast(`This ${label.toLowerCase()} already exists.`);
                return;
            }
            data[key].push(name);
        }
        closeModal();
        persist(`${label} added.`);
    });
}

function importedState(imported) {
    const result = copyEmptyData();
    result.birds = (imported.birds || []).map(bird => ({
        id: String(bird.id || uid()), name: String(bird.name || ""), dob: String(bird.dob || ""),
        address: String(bird.address || ""), sex: String(bird.sex || ""),
        photo: data.birds.find(existing => existing.id === String(bird.id || ""))?.photo || "",
        breed: String(bird.breed || ""), bird_type: String(bird.bird_type || ""),
        ringid: String(bird.ringid || ""), color: String(bird.color || ""), pattern: String(bird.pattern || ""),
        club_name: String(bird.club_name || ""), parent_pair_id: String(bird.parent_pair_id || ""),
        bird_status: String(bird.bird_status || ""), loft_id: String(bird.loft_id || ""),
        unique_id: String(bird.unique_id || "")
    }));
    result.pairs = (imported.pairs || []).map(pair => ({
        id: String(pair.id || uid()), male_id: String(pair.male_id || ""), female_id: String(pair.female_id || ""),
        breed: String(pair.breed || ""), bird_type: String(pair.bird_type || ""), loft_id: String(pair.loft_id || ""),
        paired_at: String(pair.paired_at || ""), unpaired_at: String(pair.unpaired_at || ""),
        unique_id: String(pair.unique_id || ""), history: Array.isArray(pair.history) ? pair.history : [],
        is_foster: pair.is_foster === true || String(pair.is_foster || "").toLocaleLowerCase() === "true"
    }));
    const clutches = new Map();
    for (const row of imported.clutches || []) {
        if (!row.clutch_id || !row.pair_id || !row.egg_id) continue;
        if (!clutches.has(row.clutch_id)) {
            clutches.set(row.clutch_id, { id: String(row.clutch_id), pair_id: String(row.pair_id), code: String(row.clutch_code || ""), eggs: [] });
        }
        clutches.get(row.clutch_id).eggs.push({
            id: String(row.egg_id), code: String(row.egg_code || ""), laid_date: String(row.laid_date || ""),
            status: String(row.status || "laid"), hatched_date: String(row.hatched_date || ""),
            chick_bird_id: String(row.chick_bird_id || ""), comment: String(row.comment || ""),
            foster_pair_id: String(row.foster_pair_id || ""), foster_egg_id: String(row.foster_egg_id || ""),
            fostered_from_pair_id: String(row.fostered_from_pair_id || ""),
            fostered_from_egg_id: String(row.fostered_from_egg_id || "")
        });
    }
    result.clutches = [...clutches.values()];
    result.lofts = Array.isArray(imported.lofts)
        ? imported.lofts.map(loft => ({
            id: String(loft.id || uid()), name: String(loft.name || ""),
            loft_id: String(loft.loft_id || ""), loft_type: String(loft.loft_type || ""),
            multi_birds_allowed: loft.multi_birds_allowed === true,
            material: String(loft.material || ""), location: String(loft.location || ""),
            possession_date: String(loft.possession_date || ""), loft_status: String(loft.loft_status || ""),
            comment: String(loft.comment || ""),
            photo: data.lofts.find(existing => existing.id === String(loft.id || ""))?.photo || ""
        }))
        : data.lofts.map(loft => ({ ...loft }));
    const knownClutchCodes = new Set();
    for (const clutch of result.clutches) {
        if (clutch.eggs.length > MAX_EGGS_PER_CLUTCH) {
            throw new Error(`Clutch ${clutch.id} has more than 36 eggs and cannot be assigned unique egg codes.`);
        }
        if (!/^[A-Z0-9]{3}$/.test(clutch.code) || knownClutchCodes.has(clutch.code)) {
            clutch.code = generateCode(3, knownClutchCodes);
        }
        knownClutchCodes.add(clutch.code);
        const usedSuffixes = new Set();
        for (const egg of clutch.eggs) {
            const suffix = egg.code.slice(3);
            if (!egg.code.startsWith(clutch.code) || !/^[0-9A-Z]$/.test(suffix) || usedSuffixes.has(suffix)) {
                const availableSuffix = [..."0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"].find(value => !usedSuffixes.has(value));
                if (!availableSuffix) throw new Error(`Clutch ${clutch.code} has no unused egg codes.`);
                egg.code = `${clutch.code}${availableSuffix}`;
            }
            usedSuffixes.add(egg.code.slice(3));
        }
    }
    result.breeds = appendMissing(
        copyDefaultData().breeds,
        (imported.breeds || []).map(item => ({
            name: String(item.name || ""), bird_type: String(item.bird_type || "Pigeons"),
            id: String(item.id || "")
        })),
        item => `${item.name.toLocaleLowerCase()}|${item.bird_type.toLocaleLowerCase()}`
    );
    result.birdTypes = appendMissing(
        copyDefaultData().birdTypes,
        imported.bird_types?.map(String) || [],
        value => value.toLocaleLowerCase()
    );
    result.birdTypeIds = { ...data.birdTypeIds, ...(imported.bird_type_ids || {}) };
    result.statuses = appendMissing(
        copyDefaultData().statuses,
        imported.statuses?.map(String) || [],
        value => value.toLocaleLowerCase()
    );
    result.eggStatuses = appendMissing(
        [...data.eggStatuses],
        imported.egg_statuses?.map(String) || [],
        value => value.toLocaleLowerCase()
    );
    result.sexes = appendMissing(
        copyDefaultData().sexes,
        imported.sexes?.map(String) || [],
        value => value.toLocaleLowerCase()
    );
    result.loftTypes = [...data.loftTypes];
    result.loftStatuses = [...data.loftStatuses];
    if (Array.isArray(imported.loft_types)) result.loftTypes = appendMissing(result.loftTypes, imported.loft_types.map(String), value => value.toLocaleLowerCase());
    if (Array.isArray(imported.loft_statuses)) result.loftStatuses = appendMissing(result.loftStatuses, imported.loft_statuses.map(String), value => value.toLocaleLowerCase());
    return result;
}

window.receiveWorkbook = json => {
    try {
        const imported = typeof json === "string" ? JSON.parse(json) : json;
        if (!Array.isArray(imported.birds)) throw new Error("The workbook has no bird records sheet.");
        const replacement = importedState(imported);
        if (!replacement.birds.length) throw new Error("No bird records were found in the workbook.");
        data = replacement;
        persist(`Imported ${data.birds.length} birds and ${data.pairs.length} pairs.`);
    } catch (error) {
        toast(error.message || "Could not import this workbook.");
    }
};

function workbookDataForExport() {
    const mergeCatalog = (current, bundled, keyFor) =>
        appendMissing([...(current || [])], bundled || [], keyFor);
    return {
        ...data,
        birds: data.birds.map(({ photo, ...bird }) => bird),
        lofts: data.lofts.map(({ photo, ...loft }) => loft),
        breeds: mergeCatalog(data.breeds, DEFAULT_DATA.breeds, breed =>
            `${breed.name.toLocaleLowerCase()}|${breed.bird_type.toLocaleLowerCase()}`),
        birdTypes: mergeCatalog(data.birdTypes, DEFAULT_DATA.birdTypes, value => String(value).toLocaleLowerCase()),
        birdTypeIds: { ...(DEFAULT_DATA.birdTypeIds || {}), ...(data.birdTypeIds || {}) },
        statuses: mergeCatalog(data.statuses, DEFAULT_DATA.statuses, value => String(value).toLocaleLowerCase()),
        eggStatuses: mergeCatalog(data.eggStatuses, DEFAULT_DATA.eggStatuses, value => String(value).toLocaleLowerCase()),
        sexes: mergeCatalog(data.sexes, DEFAULT_DATA.sexes, value => String(value).toLocaleLowerCase()),
        loftTypes: mergeCatalog(data.loftTypes, DEFAULT_DATA.loftTypes, value => String(value).toLocaleLowerCase()),
        loftStatuses: mergeCatalog(data.loftStatuses, DEFAULT_DATA.loftStatuses, value => String(value).toLocaleLowerCase())
    };
}

window.showImportError = message => toast(message);
window.showExportMessage = message => toast(message);
window.onBarcodeScanned = value => {
    const input = pendingBarcodeScanInput;
    pendingBarcodeScanInput = null;
    if (!input || !input.isConnected) return;
    const scanned = String(value || "").trim();
    if (!scanned) return;
    const isLoftField = Boolean(input.closest(".loft-combobox"));
    if (isLoftField) {
        const loft = data.lofts.find(item => [
            String(item.loft_id || ""),
            loftNameAndId(item.loft_id)
        ].some(candidate => String(candidate).trim().toLocaleUpperCase() === scanned.toLocaleUpperCase()));
        input.value = loft ? loftNameAndId(loft.loft_id) : scanned;
    } else {
        input.value = scanned;
    }
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (isLoftField) {
        const suggestions = input.closest(".loft-combobox").querySelector("#loft-id-suggestions");
        suggestions.hidden = true;
        input.setAttribute("aria-expanded", "false");
        input.removeAttribute("aria-activedescendant");
    }
};
window.onBarcodeScanCancelled = () => {
    pendingBarcodeScanInput = null;
};
window.showBarcodeScanError = message => toast(message);
window.handleAndroidBack = () => {
    if (document.getElementById("dialog-root").firstElementChild) {
        closeModal();
        return true;
    }
    if (pairChickDetailsId) {
        pairChickDetailsId = "";
        render();
        return true;
    }
    if (inhabitedBirdId) {
        inhabitedBirdId = "";
        render();
        return true;
    }
    if (inhabitedLoftId) {
        inhabitedLoftId = "";
        render();
        return true;
    }
    if (pairCreationPageActive) {
        closePairCreationPage();
        return true;
    }
    if (pairBirdDetailsId) {
        closePairBirdDetails();
        return true;
    }
    if (breedingPairDetailsId) {
        closeBreedingPairDetails();
        return true;
    }
    if (birdFormPageActive) {
        closeBirdFormPage();
        return true;
    }
    if (loftFormPageActive) {
        closeLoftFormPage();
        return true;
    }
    return false;
};

document.addEventListener("click", event => {
    const nav = event.target.closest("[data-screen]");
    if (nav) {
        setScreen(nav.dataset.screen);
        return;
    }
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id, key, index, pair, clutch, egg, breedKey } = button.dataset;
    if (action === "inhabited") event.preventDefault();
    if (action === "close") closeModal();
    else if (action === "open-breeding-pair") {
        event.preventDefault();
        openBreedingPairDetails(id);
    }
    else if (action === "close-breeding-pair-details") closeBreedingPairDetails();
    else if (action === "view-chick") {
        if (!getBird(id)) {
            toast("This chick is no longer available.");
            return;
        }
        pairChickDetailsId = id;
        render();
    }
    else if (action === "back-to-breeding-pair-details") {
        pairChickDetailsId = "";
        render();
    }
    else if (action === "view-pair-birds") {
        event.preventDefault();
        event.stopPropagation();
        openPairBirdDetails(id);
    }
    else if (action === "close-pair-bird-details") closePairBirdDetails();
    else if (action === "scan-barcode") {
        const input = document.getElementById(button.dataset.targetInput);
        if (!input) return;
        if (window.AndroidBridge && typeof window.AndroidBridge.scanBarcode === "function") {
            pendingBarcodeScanInput = input;
            window.AndroidBridge.scanBarcode();
        } else {
            toast("Barcode and QR scanning is available in the Android app.");
        }
    }
    else if (action === "close-pair-page") closePairCreationPage();
    else if (action === "close-bird-page") closeBirdFormPage();
    else if (action === "close-loft-page") closeLoftFormPage();
    else if (action === "enlarge-bird-photo") {
        const photo = button;
        const form = photo.closest("#bird-form");
        const bird = form?.dataset.birdId ? getBird(form.dataset.birdId) : null;
        const details = [
            bird?.unique_id || photo.dataset.birdId,
            form?.elements.namedItem("sex")?.value || photo.dataset.birdSex
        ].filter(Boolean).join(" · ");
        const birdName = form?.elements.namedItem("name")?.value || photo.dataset.birdName || photo.alt;
        showPhotoLightbox(birdName, photo.getAttribute("src"), birdName, details);
    }
    else if (action === "enlarge-loft-photo") {
        const photo = button;
        const form = photo.closest("#loft-form");
        const loftName = form?.elements.namedItem("name")?.value || photo.dataset.loftName || photo.alt;
        showPhotoLightbox(loftName, photo.getAttribute("src"), loftName);
    }
    else if (action === "loft-qr") {
        const loft = getLoft(id);
        if (!loft) {
            toast("This Loft is no longer available.");
            return;
        }
        if (!loftBirds(loft).length) {
            toast("This Loft has no birds to include in a QR code.");
            return;
        }
        if (window.AndroidBridge && typeof window.AndroidBridge.generateLoftQr === "function") {
            window.AndroidBridge.generateLoftQr(buildLoftQrPayload(loft));
        } else {
            toast("QR code generation is available in the installed Android app.");
        }
    }
    else if (action === "inhabited") {
        const loft = getLoft(id);
        if (!loft) return;
        inhabitedLoftId = loft.id;
        inhabitedBirdId = "";
        render();
    }
    else if (action === "view-inhabited-bird") {
        if (!inhabitedLoftId || !getBird(id)) {
            toast("This bird is no longer assigned to the loft.");
            return;
        }
        inhabitedBirdId = id;
        render();
    }
    else if (action === "back-inhabited-birds") {
        inhabitedBirdId = "";
        render();
    }
    else if (action === "close-inhabited-birds") {
        inhabitedBirdId = "";
        inhabitedLoftId = "";
        render();
    }
    else if (action === "new-bird") openBirdForm();
    else if (action === "edit-bird") openBirdForm(getBird(id));
    else if (action === "new-loft") openLoftForm();
    else if (action === "edit-loft") openLoftForm(getLoft(id));
    else if (action === "delete-loft") {
        const selected = getLoft(id);
        if (!selected) return;
        const normalizedLoftId = selected.loft_id.toUpperCase();
        const inUseByBird = data.birds.some(bird => String(bird.loft_id || "").toUpperCase() === normalizedLoftId);
        const inUseByPair = activePairs().some(pair => String(pair.loft_id || "").toUpperCase() === normalizedLoftId);
        if (inUseByBird || inUseByPair) {
            toast("This loft is assigned to a bird or current breeding pair. Change its loft ID before deleting it.");
            return;
        }
        if (!confirm(`Delete loft "${selected.name}"?`)) return;
        data.lofts = data.lofts.filter(loft => loft.id !== id);
        persist("Loft deleted.");
    }
    else if (action === "delete-bird") {
        if (!confirm("Delete this bird and its linked breeding records?")) return;
        data.birds = data.birds.filter(bird => bird.id !== id);
        const pairIds = data.pairs.filter(item => item.male_id === id || item.female_id === id).map(item => item.id);
        data.pairs = data.pairs.filter(item => !pairIds.includes(item.id));
        data.clutches = data.clutches.filter(item => !pairIds.includes(item.pair_id));
        for (const clutchItem of data.clutches) {
            for (const eggItem of clutchItem.eggs) if (eggItem.chick_bird_id === id) eggItem.chick_bird_id = "";
        }
        persist("Bird and linked records deleted.");
    } else if (action === "select-bird-breed") {
        selectBirdBreed(button.dataset.breed);
    } else if (action === "filter-pair-breed" || action === "select-pair-breed") {
        selectPairBreed(breedKey);
    } else if (action === "clear-pair-filters") {
        pairBreedFilter = "";
        pairBirdTypeFilter = "";
        pairBreedSearch = "";
        pairSearch = "";
        pairBreedSuggestionsOpen = false;
        render();
    } else if (action === "new-pair") openPairForm();
    else if (action === "toggle-foster-pair") {
        const selected = getPair(id);
        if (!selected) {
            toast("This breeding pair is no longer available.");
            return;
        }
        selected.is_foster = !Boolean(selected.is_foster);
        persist(selected.is_foster ? "Pair marked as Foster." : "Pair removed from Foster pairs.");
    }
    else if (action === "edit-pair-loft") openPairLoftEditor(id);
    else if (action === "unpair") {
        if (!confirm("Unpair these birds? Existing clutches will be kept.")) return;
        const selected = getPair(id);
        if (!selected) {
            toast("This breeding pair is no longer available.");
            return;
        }
        selected.unpaired_at = today();
        for (const birdId of [selected.male_id, selected.female_id]) {
            const bird = getBird(birdId);
            if (bird) bird.loft_id = "";
        }
        persist("Pair ended. Both birds' Loft assignments were cleared; clutch history was kept.");
    } else if (action === "add-clutch") openClutchEditor(pair);
    else if (action === "edit-clutch") openClutchEditor(pair, clutch);
    else if (action === "append-egg") appendEgg(pair, clutch);
    else if (action === "save-clutch") saveClutch(pair, clutch);
    else if (action === "record-chick") recordChickFromEditor(button);
    else if (action === "add-catalog") addCatalogItem(key);
    else if (action === "remove-catalog") {
        const value = data[key][Number(index)];
        if ((key === "loftTypes" || key === "loftStatuses" || key === "eggStatuses")
            && DEFAULT_DATA[key].some(item => item.toLocaleLowerCase() === String(value).toLocaleLowerCase())) {
            toast("Bundled catalog items cannot be removed.");
            return;
        }
        if (key === "loftTypes" && data.lofts.some(loft => loft.loft_type === value)) {
            toast("This loft type is used by a loft and cannot be removed.");
            return;
        }
        if (key === "loftStatuses" && data.lofts.some(loft => loft.loft_status === value)) {
            toast("This loft status is used by a loft and cannot be removed.");
            return;
        }
        if (key === "eggStatuses" && data.clutches.some(clutch =>
            clutch.eggs.some(egg => normalizeEggStatus(egg.status) === normalizeEggStatus(value))
        )) {
            toast("This egg status is used by an egg and cannot be removed.");
            return;
        }
        if (!confirm("Remove this catalog entry?")) return;
        if (key === "breeds") data.breeds.splice(Number(index), 1);
        else data[key].splice(Number(index), 1);
        persist("Catalog entry removed.");
    } else if (action === "import-workbook") {
        if (window.AndroidBridge) window.AndroidBridge.chooseWorkbook();
        else toast("Excel import is available in the installed Android app.");
    } else if (action === "export-workbook") {
        if (window.AndroidBridge) {
            window.AndroidBridge.createWorkbook(JSON.stringify(workbookDataForExport()));
        }
        else toast("Excel export is available in the installed Android app.");
    } else if (action === "clear-data") {
        if (!confirm("Permanently remove all local records saved on this device?")) return;
        data = copyEmptyDataWithCatalogs();
        persist("Local records cleared.");
    }
});

document.addEventListener("change", event => {
    if (event.target.id === "pair-bird-type-filter") {
        pairBirdTypeFilter = event.target.value;
        const selectedBreed = breedingBreeds().find(breed => breed.key === pairBreedFilter);
        if (selectedBreed && pairBirdTypeFilter && selectedBreed.bird_type !== pairBirdTypeFilter) {
            pairBreedFilter = "";
            pairBreedSearch = "";
        }
        pairBreedSuggestionsOpen = false;
        render();
    }
});

document.addEventListener("focusin", event => {
    if (event.target.id === "pair-breed-search") {
        pairBreedSuggestionsOpen = true;
        updatePairBreedSuggestions(event.target, true);
    } else if (event.target.id === "bird-breed-search") {
        const topBreedsPopup = document.getElementById("bird-top-breeds-popup");
        const topBreedsToggle = document.getElementById("bird-top-breeds-toggle");
        if (topBreedsPopup) topBreedsPopup.hidden = true;
        if (topBreedsToggle) topBreedsToggle.setAttribute("aria-expanded", "false");
        birdBreedSuggestionsOpen = true;
        updateBirdBreedSuggestions(event.target, true);
    } else {
        if (pairBreedSuggestionsOpen && !event.target.closest(".breed-combobox")) closePairBreedSuggestions();
        if (birdBreedSuggestionsOpen && !event.target.closest(".breed-combobox")) {
            birdBreedSuggestionsOpen = false;
            birdBreedActiveIndex = -1;
            const input = document.getElementById("bird-breed-search");
            if (input) updateBirdBreedSuggestions(input, false);
        }
        if (!event.target.closest(".breed-combobox")) {
            const topBreedsPopup = document.getElementById("bird-top-breeds-popup");
            const topBreedsToggle = document.getElementById("bird-top-breeds-toggle");
            if (topBreedsPopup) topBreedsPopup.hidden = true;
            if (topBreedsToggle) topBreedsToggle.setAttribute("aria-expanded", "false");
        }
    }
});

document.addEventListener("keydown", event => {
    if (event.target.matches(".bird-square-photo[data-action='enlarge-bird-photo'], .loft-card-photo[data-action='enlarge-loft-photo'], .photo-preview[data-action='enlarge-bird-photo'], .photo-preview[data-action='enlarge-loft-photo']")
        && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        event.target.click();
        return;
    }
    if (event.target.id === "bird-breed-search") {
        const suggestions = document.getElementById("bird-breed-suggestions");
        const options = [...(suggestions?.querySelectorAll('[role="option"]') || [])];
        if (event.key === "Escape") {
            birdBreedSuggestionsOpen = false;
            updateBirdBreedSuggestions(event.target, false);
        } else if (event.key === "ArrowDown" && options.length) {
            event.preventDefault();
            birdBreedActiveIndex = (birdBreedActiveIndex + 1) % options.length;
        } else if (event.key === "ArrowUp" && options.length) {
            event.preventDefault();
            birdBreedActiveIndex = birdBreedActiveIndex <= 0 ? options.length - 1 : birdBreedActiveIndex - 1;
        } else if (event.key === "Enter" && birdBreedSuggestionsOpen) {
            const exactMatch = options.find(option =>
                option.querySelector("span")?.textContent.trim().toLocaleLowerCase() === event.target.value.trim().toLocaleLowerCase()
            );
            const selected = options[birdBreedActiveIndex] || exactMatch;
            if (selected) {
                event.preventDefault();
                selectBirdBreed(selected.dataset.breed);
            }
            return;
        } else {
            return;
        }
        options.forEach((option, index) => {
            const active = index === birdBreedActiveIndex;
            option.setAttribute("aria-selected", String(active));
            option.classList.toggle("active", active);
        });
        const activeOption = options[birdBreedActiveIndex];
        if (activeOption) {
            event.target.setAttribute("aria-activedescendant", `bird-breed-option-${birdBreedActiveIndex}`);
            activeOption.id = `bird-breed-option-${birdBreedActiveIndex}`;
            activeOption.scrollIntoView({ block: "nearest" });
        } else {
            event.target.removeAttribute("aria-activedescendant");
        }
        return;
    }
    if (event.target.id !== "pair-breed-search") return;
    const suggestions = document.getElementById("pair-breed-suggestions");
    const options = [...(suggestions?.querySelectorAll('[role="option"]') || [])];
    if (event.key === "Escape") {
        closePairBreedSuggestions();
    } else if (event.key === "ArrowDown" && options.length) {
        event.preventDefault();
        pairBreedSuggestionsOpen = true;
        pairBreedActiveIndex = (pairBreedActiveIndex + 1) % options.length;
    } else if (event.key === "ArrowUp" && options.length) {
        event.preventDefault();
        pairBreedSuggestionsOpen = true;
        pairBreedActiveIndex = pairBreedActiveIndex <= 0 ? options.length - 1 : pairBreedActiveIndex - 1;
    } else if (event.key === "Enter" && pairBreedSuggestionsOpen) {
        const exactMatch = options.find(option =>
            option.querySelector("span")?.textContent.trim().toLocaleLowerCase() === event.target.value.trim().toLocaleLowerCase()
        );
        const selected = options[pairBreedActiveIndex] || exactMatch;
        if (selected) {
            event.preventDefault();
            selectPairBreed(selected.dataset.breedKey);
        }
        return;
    } else {
        return;
    }
    options.forEach((option, index) => {
        const active = index === pairBreedActiveIndex;
        option.setAttribute("aria-selected", String(active));
        option.classList.toggle("active", active);
    });
    const activeOption = options[pairBreedActiveIndex];
    if (activeOption) {
        event.target.setAttribute("aria-activedescendant", `pair-breed-option-${pairBreedActiveIndex}`);
        activeOption.id = `pair-breed-option-${pairBreedActiveIndex}`;
        activeOption.scrollIntoView({ block: "nearest" });
    } else {
        event.target.removeAttribute("aria-activedescendant");
    }
});

document.addEventListener("click", event => {
    if (!event.target.closest(".breed-combobox")) {
        const topBreedsPopup = document.getElementById("bird-top-breeds-popup");
        const topBreedsToggle = document.getElementById("bird-top-breeds-toggle");
        if (topBreedsPopup) topBreedsPopup.hidden = true;
        if (topBreedsToggle) topBreedsToggle.setAttribute("aria-expanded", "false");
    }
    if (!event.target.closest(".breed-combobox") && pairBreedSuggestionsOpen) {
        closePairBreedSuggestions();
    }
    if (!event.target.closest(".breed-combobox") && birdBreedSuggestionsOpen) {
        birdBreedSuggestionsOpen = false;
        birdBreedActiveIndex = -1;
        const input = document.getElementById("bird-breed-search");
        if (input) updateBirdBreedSuggestions(input, false);
    }
});

document.addEventListener("input", event => {
    if (event.target.id === "pair-search") {
        const cursor = event.target.selectionStart;
        pairSearch = event.target.value;
        render();
        const search = document.getElementById("pair-search");
        search.focus();
        search.setSelectionRange(cursor, cursor);
    } else if (event.target.id === "pair-breed-search") {
        const cursor = event.target.selectionStart;
        pairBreedSearch = event.target.value;
        pairBreedFilter = "";
        pairBreedSuggestionsOpen = true;
        render();
        const search = document.getElementById("pair-breed-search");
        search.focus();
        search.setSelectionRange(cursor, cursor);
        updatePairBreedSuggestions(search, true);
    } else if (event.target.id === "bird-breed-search") {
        birdBreedSuggestionsOpen = true;
        updateBirdBreedSuggestions(event.target, true);
    } else if (event.target.id === "bird-search") {
        const cursor = event.target.selectionStart;
        render();
        const search = document.getElementById("bird-search");
        search.focus();
        search.setSelectionRange(cursor, cursor);
    } else if (event.target.id === "loft-search") {
        const cursor = event.target.selectionStart;
        render();
        const search = document.getElementById("loft-search");
        search.focus();
        search.setSelectionRange(cursor, cursor);
    }
});

function setupTextCodeActions() {
    const toolbar = document.createElement("div");
    toolbar.id = "selection-code-actions";
    toolbar.className = "selection-code-actions";
    toolbar.setAttribute("role", "toolbar");
    toolbar.setAttribute("aria-label", "Generate code from selected text");
    toolbar.innerHTML = `<button type="button" data-code-format="QR_CODE">Generate QR</button>
        <button type="button" data-code-format="CODE_128">Generate Barcode</button>`;
    toolbar.hidden = true;
    document.body.append(toolbar);

    let selectedCodeText = "";
    let hideTimer = 0;
    const selectedContent = () => {
        const active = document.activeElement;
        if (active && typeof active.selectionStart === "number" && active.selectionEnd > active.selectionStart) {
            return {
                text: active.value.substring(active.selectionStart, active.selectionEnd),
                rect: active.getBoundingClientRect()
            };
        }
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed || !selection.toString().trim()) return null;
        return { text: selection.toString(), rect: selection.getRangeAt(0).getBoundingClientRect() };
    };
    const hideToolbar = () => {
        clearTimeout(hideTimer);
        toolbar.hidden = true;
        selectedCodeText = "";
    };
    const updateToolbar = () => {
        const current = selectedContent();
        if (!current) {
            if (!toolbar.hidden) {
                clearTimeout(hideTimer);
                hideTimer = setTimeout(() => {
                    if (!selectedContent()) hideToolbar();
                }, 500);
            }
            return;
        }

        clearTimeout(hideTimer);
        selectedCodeText = current.text;
        toolbar.hidden = false;
        const toolbarRect = toolbar.getBoundingClientRect();
        const left = Math.max(8, Math.min(window.innerWidth - toolbarRect.width - 8,
            current.rect.left + (current.rect.width - toolbarRect.width) / 2));
        let top = current.rect.bottom + 8;
        if (top + toolbarRect.height > window.innerHeight) {
            top = Math.max(8, current.rect.top - toolbarRect.height - 8);
        }
        toolbar.style.left = `${left}px`;
        toolbar.style.top = `${top}px`;
    };

    document.addEventListener("selectionchange", updateToolbar);
    document.addEventListener("select", updateToolbar, true);
    document.addEventListener("pointerdown", event => {
        if (!toolbar.hidden && !toolbar.contains(event.target)) hideToolbar();
    });
    toolbar.addEventListener("click", event => {
        const button = event.target.closest("[data-code-format]");
        if (!button) return;
        const text = selectedCodeText;
        const format = button.dataset.codeFormat;
        hideToolbar();
        if (window.AndroidBridge && typeof window.AndroidBridge.generateCode === "function") {
            window.AndroidBridge.generateCode(format, text);
        } else {
            toast("QR and barcode generation is available in the Android app.");
        }
    });
    window.addEventListener("resize", hideToolbar);
    window.addEventListener("scroll", hideToolbar, true);
}

setupTextCodeActions();
render();
