const pokemonImage = document.getElementById("pokemonImage");
const pokemonName = document.getElementById("pokemonName");
const options = document.getElementById("options");
const result = document.getElementById("result");
const nextBtn = document.getElementById("nextBtn");
const scoreElement = document.getElementById("score");
const difficulty = document.getElementById("difficulty");
const timer = document.getElementById("timer");
const livesElement = document.getElementById("lives");
const barElement = document.getElementById("bar");
const loadingElement = document.getElementById("loading");
const errorElement = document.getElementById("error");
const restartBtn = document.getElementById("restartBtn");
const highScoreElement = document.getElementById("highScore");

let score = 0;
let correctType = "";
let timeLeft = 15;
let lives = 3;
let interval;
let gameOver = false;

let highScore = Number(localStorage.getItem("highScore")) || 0;

const allTypes = [
    "normal", "fire", "water", "electric", "grass", "ice",
    "fighting", "poison", "ground", "flying", "psychic", "bug",
    "rock", "ghost", "dragon", "dark", "steel", "fairy"
];

const difficultyRanges = {
    easy: [1, 151],
    medium: [1, 386],
    hard: [1, 898]
};

function updateHud() {
    scoreElement.textContent = "Score: " + score;
    highScoreElement.textContent = "High Score: " + highScore;
    livesElement.textContent = "❤️".repeat(Math.max(lives, 0));
    barElement.style.width = Math.min(score * 10, 100) + "%";
}

function setLoading(isLoading) {
    loadingElement.style.display = isLoading ? "block" : "none";
}

function showError(message) {
    if (message) {
        errorElement.textContent = message;
        errorElement.style.display = "block";
    } else {
        errorElement.textContent = "";
        errorElement.style.display = "none";
    }
}

function resetTimer() {
    clearInterval(interval);
    timeLeft = 15;
    timer.textContent = `Time Left: ${timeLeft}`;
}

function startTimer() {
    clearInterval(interval);
    interval = setInterval(() => {
        timeLeft -= 1;
        timer.textContent = `Time Left: ${timeLeft}`;

        if (timeLeft <= 0) {
            clearInterval(interval);
            handleAnswer(null, true);
        }
    }, 1000);
}

function getRandomPokemonId() {
    const range = difficultyRanges[difficulty.value] || difficultyRanges.easy;
    const [min, max] = range;
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function createOptionButtons(types) {
    return types.map((type) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "option-btn";
        button.dataset.type = type;
        button.textContent = capitalize(type);
        return button;
    });
}

function renderOptions() {
    const wrongTypes = allTypes.filter((type) => type !== correctType);
    const choices = [correctType];

    while (choices.length < 4) {
        const randomType = wrongTypes[Math.floor(Math.random() * wrongTypes.length)];
        if (!choices.includes(randomType)) {
            choices.push(randomType);
        }
    }

    shuffle(choices);
    options.innerHTML = "";
    createOptionButtons(choices).forEach((button) => options.appendChild(button));
    enableOptions();
}

function disableOptions() {
    options.querySelectorAll("button").forEach((button) => {
        button.disabled = true;
    });
}

function enableOptions() {
    options.querySelectorAll("button").forEach((button) => {
        button.disabled = false;
    });
}

options.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled) {
        return;
    }

    const selectedType = button.dataset.type;
    if (!selectedType) {
        return;
    }

    handleAnswer(selectedType, false);
});

function handleAnswer(selectedType, timedOut) {
    if (gameOver) {
        return;
    }

    clearInterval(interval);
    disableOptions();
    nextBtn.disabled = false;

    if (timedOut) {
        loseLife(`Time's up! The correct type was ${capitalize(correctType)}.`);
        result.textContent = `Time's up! The correct type was ${capitalize(correctType)}.`;
        return;
    }

    if (selectedType === correctType) {
        score += 1;
        result.textContent = `Correct! ${capitalize(correctType)} is right.`;
    } else {
        loseLife(`Wrong! ${capitalize(selectedType)} is not the correct type.`);
        result.textContent = `Wrong! The correct type was ${capitalize(correctType)}.`;
    }

    if (score > highScore) {
        highScore = score;
        localStorage.setItem("highScore", String(highScore));
    }

    updateHud();
}

function loseLife(message) {
    lives -= 1;
    updateHud();

    if (lives <= 0) {
        gameOver = true;
        nextBtn.disabled = true;
        options.innerHTML = "";
        result.textContent = message || "Game over!";
    }
}

async function loadPokemon() {
    if (gameOver) {
        return;
    }

    showError("");
    setLoading(true);
    result.textContent = "";
    nextBtn.disabled = true;
    options.innerHTML = "";

    const pokemonId = getRandomPokemonId();
    const apiUrl = `https://pokeapi.co/api/v2/pokemon/${pokemonId}/`;

    try {
        const response = await fetch(apiUrl, { mode: "cors" });
        if (!response.ok) {
            throw new Error(`API error: ${response.status}`);
        }

        const pokemon = await response.json();
        const artwork = pokemon.sprites?.other?.["official-artwork"]?.front_default;
        const sprite = artwork || pokemon.sprites?.front_default || "";

        pokemonImage.src = sprite;
        pokemonImage.alt = pokemon.name ? `Image of ${pokemon.name}` : "Pokémon image";
        pokemonName.textContent = pokemon.name ? capitalize(pokemon.name) : "Unknown Pokémon";

        const typeList = pokemon.types.map((typeInfo) => typeInfo.type.name);
        correctType = typeList[Math.floor(Math.random() * typeList.length)];

        if (!correctType) {
            throw new Error("Unable to determine the Pokémon's type.");
        }

        renderOptions();
        resetTimer();
        startTimer();
    } catch (error) {
        console.error(error);
        const fileHint = window.location.protocol === "file:" ? " Please open this page via a local server (http:// or https://) instead of file://." : "";
        showError(`Unable to load Pokémon data: ${error.message || error}.${fileHint}`);
    } finally {
        setLoading(false);
    }
}

function restartGame() {
    score = 0;
    lives = 3;
    gameOver = false;
    updateHud();
    showError("");
    result.textContent = "";
    loadPokemon();
}

nextBtn.addEventListener("click", loadPokemon);
restartBtn.addEventListener("click", restartGame);
difficulty.addEventListener("change", () => {
    if (!gameOver) {
        loadPokemon();
    }
});

window.addEventListener("load", () => {
    updateHud();
    loadPokemon();
});
