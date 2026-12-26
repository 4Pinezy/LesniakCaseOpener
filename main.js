
const btn = document.querySelector("#losuj");
const track = document.querySelector("#rouletteTrack");
const rouletteWindow = document.querySelector(".roulette-window");

const inventoryGrid = document.querySelector("#inventoryGrid");
const winnerSection = document.querySelector("#winnerSection");

const folder = "./img/";

const pliki = [
    { file: "cirko.jpg", name: "Cirko", rarity: "common" },
    { file: "tritsus.jpg", name: "Tritsus", rarity: "common" },
    { file: "inf1.jpg", name: "Inf1", rarity: "common" },

    { file: "-_-.jpg", name: "Tajemniczy", rarity: "rare" },
    { file: "lean.jpg", name: "Lean", rarity: "rare" },
    { file: "mega_luz.jpg", name: "Mega Luz", rarity: "rare" },

    { file: "mlody.png", name: "Młody", rarity: "epic" },
    { file: "pywko.png", name: "Pywko", rarity: "epic" },

    { file: "speed.jpg", name: "Speed", rarity: "legendary" },
    { file: "banger.jpg", name: "Banger", rarity: "legendary" },

    { file: "gryphek.jpg", name: "Gryphek", rarity: "special" }
];

// Szanse poszczególnych kategorii
const rarityChances = {
    common: 49,
    rare: 30,
    epic: 15,
    legendary: 5,
    special: 1
};

const rarityNames = {
    common: "ZWYKŁY",
    rare: "RZADKI",
    epic: "EPICKI",
    legendary: "LEGENDARNY",
    special: "SPECJALNY"
};

// EKWIPUNEK
let inventory = JSON.parse(
    localStorage.getItem("caseInventory")
) || {};

let openCount = Number(
    localStorage.getItem("caseOpenCount")
) || 0;

let activeFilter = "all";
let isRolling = false;

// AUDIO – dźwięki generowane przez przeglądarkę
let audioContext;

function getAudio() {
    if (!audioContext) {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (AudioContextClass) {
            audioContext = new AudioContextClass();
        }
    }

    if (audioContext?.state === "suspended") {
        audioContext.resume();
    }

    return audioContext;
}

function playTone(frequency, duration = 0.06, volume = 0.08) {
    const audio = getAudio();
    if (!audio) return;

    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audio.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
}

function playWin(rarity) {
    const sounds = {
        common: [440, 550],
        rare: [500, 650, 750],
        epic: [550, 700, 900],
        legendary: [600, 800, 1000, 1200],
        special: [700, 900, 1100, 1400, 1700]
    };

    const notes = sounds[rarity];

    notes.forEach((note, index) => {
        setTimeout(() => playTone(note, 0.3, 0.1), index * 130);
    });
}

// LOSOWANIE RZADKOŚCI
function randomRarity() {
    const roll = Math.random() * 100;

    if (roll < 1) return "special";
    if (roll < 6) return "legendary";
    if (roll < 21) return "epic";
    if (roll < 51) return "rare";

    return "common";
}

// LOSOWANIE ZDJĘCIA Z WYBRANEJ RZADKOŚCI
function randomPhoto() {
    const rarity = randomRarity();

    const available = pliki.filter(
        item => item.rarity === rarity
    );

    const index = Math.floor(Math.random() * available.length);

    return available[index];
}

// ZAPIS
function saveProgress() {
    localStorage.setItem(
        "caseInventory",
        JSON.stringify(inventory)
    );

    localStorage.setItem(
        "caseOpenCount",
        openCount
    );
}

// LICZNIKI
function updateStats() {
    const unlocked = pliki.filter(
        item => inventory[item.file]?.count > 0
    ).length;

    const duplicates = Object.values(inventory).reduce(
        (sum, item) => sum + Math.max(0, item.count - 1),
        0
    );

    document.querySelector("#openCount").textContent = openCount;

    document.querySelector("#unlockedCount").textContent =
        `${unlocked} / ${pliki.length}`;

    document.querySelector("#duplicateCount").textContent =
        duplicates;
}

// ODKRYWANIE ZDJĘCIA
function unlockPhoto(photo) {
    if (!inventory[photo.file]) {
        inventory[photo.file] = {
            count: 0,
            unlocked: true
        };
    }

    inventory[photo.file].count++;

    openCount++;

    saveProgress();
    updateStats();
    renderInventory();
}

// KARTA ZDJĘCIA
function createCard(photo, locked = false) {
    const card = document.createElement("div");

    card.className = `inventory-card ${photo.rarity}`;

    if (locked) {
        card.classList.add("locked");

        card.innerHTML = `
            <div class="locked-icon">?</div>
            <h3>???</h3>
            <p class="rarity-label">
                ${rarityNames[photo.rarity]}
            </p>
            <span class="lock-label">NIEODKRYTE</span>
        `;

    } else {
        const count = inventory[photo.file].count;

        card.innerHTML = `
            <div class="card-image">
                <img src="${folder + photo.file}" alt="${photo.name}">
            </div>

            <h3>${photo.name}</h3>

            <p class="rarity-label">
                ${rarityNames[photo.rarity]}
            </p>

            <span class="item-count">ILOŚĆ: ${count}</span>
        `;

        card.querySelector("img").addEventListener("click", () => {
            openLightbox(folder + photo.file);
        });
    }

    return card;
}

// RENDEROWANIE EKWIPUNKU
function renderInventory() {
    inventoryGrid.innerHTML = "";

    pliki.forEach(photo => {
        const unlocked = inventory[photo.file]?.count > 0;

        if (activeFilter === "unlocked" && !unlocked) return;
        if (activeFilter === "locked" && unlocked) return;

        if (activeFilter === "legendary" &&
            !["legendary", "special"].includes(photo.rarity)) {
            return;
        }

        inventoryGrid.appendChild(
            createCard(photo, !unlocked)
        );
    });
}

// FILTRY
document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".filter").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        activeFilter = button.dataset.filter;

        renderInventory();
    });
});

// TWORZENIE ELEMENTU RULETKI
function createRouletteItem(photo) {
    const item = document.createElement("div");

    item.className = `roulette-item ${photo.rarity}`;

    item.innerHTML = `
        <img src="${folder + photo.file}" alt="">
        <span>${photo.name}</span>
    `;

    return item;
}

// ANIMACJA LOSOWANIA
function startRoulette() {
    if (isRolling) return;

    isRolling = true;
    btn.disabled = true;

    winnerSection.classList.remove("show");

    document.querySelector("#status").textContent =
        "Otwieranie skrzynki...";

    const winner = randomPhoto();

    track.innerHTML = "";

    const totalItems = 35;
    const winnerIndex = 29;

    const rouletteItems = [];

    for (let i = 0; i < totalItems; i++) {
        const photo = i === winnerIndex
            ? winner
            : randomPhoto();

        rouletteItems.push(photo);
        track.appendChild(createRouletteItem(photo));
    }

    // Czekamy aż zdjęcia się załadują
    const images = [...track.querySelectorAll("img")];

    Promise.all(images.map(img => {
        if (img.complete) return Promise.resolve();

        return new Promise(resolve => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
        });
    })).then(() => {

        track.style.transition = "none";
        track.style.transform = "translateX(0)";

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {

                const winnerElement =
                    track.children[winnerIndex];

                const windowWidth =
                    rouletteWindow.clientWidth;

                const winnerCenter =
                    winnerElement.offsetLeft +
                    winnerElement.offsetWidth / 2;

                const distance =
                    winnerCenter - windowWidth / 2;

                track.style.transition =
                    "transform 7s cubic-bezier(0.08, 0.75, 0.12, 1)";

                track.style.transform =
                    `translateX(-${distance}px)`;

                startTickSound(7);

                setTimeout(() => {
                    finishRoulette(winner);
                }, 7200);

            });
        });
    });
}

// DŹWIĘKI PRZESUWANIA
function startTickSound(duration) {
    const start = Date.now();
    const end = start + duration * 1000;

    function tick() {
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / (duration * 1000), 1);

        playTone(300 + progress * 350, 0.035, 0.045);

        if (Date.now() < end) {
            const delay = 45 + progress * 190;
            setTimeout(tick, delay);
        }
    }

    tick();
}

// KONIEC LOSOWANIA
function finishRoulette(winner) {
    unlockPhoto(winner);

    document.querySelector("#winnerCard").innerHTML = `
        <div class="winner-image ${winner.rarity}">
            <img src="${folder + winner.file}" alt="${winner.name}">
        </div>
    `;

    document.querySelector("#winnerName").textContent =
        winner.name;

    document.querySelector("#winnerRarity").textContent =
        rarityNames[winner.rarity];

    document.querySelector("#winnerRarity").className =
        `rarity-label ${winner.rarity}`;

    document.querySelector("#status").textContent =
        "Skrzynka została otwarta!";

    winnerSection.classList.add("show");

    playWin(winner.rarity);

    btn.disabled = false;
    isRolling = false;
}

// LIGHTBOX
function openLightbox(src) {
    document.querySelector("#powiekszone").src = src;

    document.querySelector("#lightbox").classList.add("active");
}

function closeLightbox() {
    document.querySelector("#lightbox").classList.remove("active");
}

document.querySelector("#closeLightbox").addEventListener(
    "click", closeLightbox
);

document.querySelector("#lightbox").addEventListener(
    "click", e => {
        if (e.target.id === "lightbox") {
            closeLightbox();
        }
    }
);

document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeLightbox();
});

// RESET
document.querySelector("#resetProgress").addEventListener(
    "click", () => {
        const confirmReset = confirm(
            "Czy na pewno chcesz usunąć całą kolekcję?"
        );

        if (!confirmReset) return;

        inventory = {};
        openCount = 0;

        saveProgress();
        updateStats();
        renderInventory();

        winnerSection.classList.remove("show");

        document.querySelector("#status").textContent =
            "Kolekcja została wyczyszczona.";
    }
);

// START
updateStats();
renderInventory();
btn.addEventListener("click", startRoulette);