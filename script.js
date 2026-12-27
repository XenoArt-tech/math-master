"use strict";

// ==================================
// MATH MASTER 2.0
// ==================================

const $ = id => document.getElementById(id);

let score = 0;
let time = 60;
let playing = false;
let dailyMode = false;
let timer = null;
let questionCount = 0;
let correctAnswers = 0;
let currentAnswer = 0;
let dailyIndex = 0;
let activeMode = "multiplication";

// ==================================
// SAVED DATA
// ==================================

function loadData() {
    try {
        return JSON.parse(localStorage.getItem("mathMasterData")) || {};
    } catch {
        return {};
    }
}

const data = loadData();

data.coins = Number(data.coins) || 0;
data.best = Number(data.best) || 0;
data.inventory = data.inventory || {};
data.equipped = data.equipped || {};
data.lastDaily = data.lastDaily || "";

function saveData() {
    localStorage.setItem("mathMasterData", JSON.stringify(data));
    updateDisplay();
}

function updateDisplay() {
    $("coins").textContent = data.coins;
    $("best").textContent = data.best;
    $("timePacks").textContent = data.inventory.time || 0;
    $("skipPacks").textContent = data.inventory.skip || 0;

    $("equippedBadge").textContent =
        "Badge: " + (data.equipped.badge || "None equipped");
}

function addCoins(amount) {
    data.coins += amount;
    saveData();
}

// ==================================
// HELPERS
// ==================================

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = randomInt(0, i);
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// ==================================
// DATE
// ==================================

function today() {
    const date = new Date();

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

// ==================================
// BASIC QUESTION GENERATORS
// ==================================

function generateBasicQuestion(mode) {
    let a, b, answer, expression;

    switch (mode) {
        case "addition":
            a = randomInt(1, 50);
            b = randomInt(1, 50);
            answer = a + b;
            expression = `${a} + ${b}`;
            break;

        case "subtraction":
            a = randomInt(1, 50);
            b = randomInt(1, 50);

            if (b > a) [a, b] = [b, a];

            answer = a - b;
            expression = `${a} − ${b}`;
            break;

        case "multiplication":
            a = randomInt(1, 12);
            b = randomInt(1, 12);
            answer = a * b;
            expression = `${a} × ${b}`;
            break;

        case "division":
            b = randomInt(1, 12);
            answer = randomInt(1, 12);
            a = b * answer;
            expression = `${a} ÷ ${b}`;
            break;

        default:
            return generateBasicQuestion("multiplication");
    }

    return { expression, answer };
}

// ==================================
// MASTER MODE
// ==================================

function calculateMaster(values, operators) {
    // First process multiplication and division.
    const numbers = [values[0]];
    const remainingOperators = [];

    for (let i = 0; i < operators.length; i++) {
        const operator = operators[i];
        const next = values[i + 1];

        if (operator === "×") {
            numbers[numbers.length - 1] *= next;
        } else if (operator === "÷") {
            numbers[numbers.length - 1] /= next;
        } else {
            remainingOperators.push(operator);
            numbers.push(next);
        }
    }

    // Then process addition and subtraction.
    let result = numbers[0];

    for (let i = 0; i < remainingOperators.length; i++) {
        if (remainingOperators[i] === "+") {
            result += numbers[i + 1];
        } else {
            result -= numbers[i + 1];
        }
    }

    return result;
}

function generateMasterQuestion() {
    const operators = ["+", "−", "×", "÷"];
    let values;
    let selectedOperators;
    let answer;

    // Retry until the equation has a whole-number answer.
    for (let attempt = 0; attempt < 100; attempt++) {
        const count = randomInt(3, 4);

        values = [randomInt(2, 12)];

        selectedOperators = [];

        for (let i = 0; i < count - 1; i++) {
            const operator = operators[randomInt(0, 3)];
            selectedOperators.push(operator);

            let next = randomInt(2, 12);

            if (operator === "÷") {
                const previous = values[values.length - 1];

                // Make division exact.
                const divisor = randomInt(2, 8);
                next = divisor;
                values[values.length - 1] = previous * divisor;
            }

            values.push(next);
        }

        answer = calculateMaster(values, selectedOperators);

        if (Number.isInteger(answer) && Math.abs(answer) <= 100000) {
            break;
        }
    }

    const symbols = selectedOperators;

    let expression = String(values[0]);

    for (let i = 0; i < symbols.length; i++) {
        expression += ` ${symbols[i]} ${values[i + 1]}`;
    }

    return {
        expression,
        answer
    };
}

// ==================================
// QUESTION GENERATION
// ==================================

function generateQuestion() {
    let question;

    if (activeMode === "master") {
        question = generateMasterQuestion();
    } else if (activeMode === "mixed") {
        const modes = [
            "addition",
            "subtraction",
            "multiplication",
            "division"
        ];

        const selected = modes[randomInt(0, modes.length - 1)];
        question = generateBasicQuestion(selected);
    } else {
        question = generateBasicQuestion(activeMode);
    }

    currentAnswer = question.answer;

    $("question").textContent =
        `${question.expression} = ?`;

    showAnswers(currentAnswer);
}

// ==================================
// ANSWER OPTIONS
// ==================================

function showAnswers(answer) {
    const options = [answer];
    const offset = Math.max(5, Math.ceil(Math.abs(answer) * 0.25));

    while (options.length < 4) {
        let wrong = answer + randomInt(-offset, offset);

        if (wrong !== answer && !options.includes(wrong)) {
            options.push(wrong);
        }
    }

    shuffle(options);

    $("answers").innerHTML = "";

    options.forEach(number => {
        const button = document.createElement("button");

        button.textContent = number;

        button.addEventListener("click", () => {
            if (dailyMode) {
                answerDaily(number);
            } else {
                answerNormal(number);
            }
        });

        $("answers").appendChild(button);
    });
}

// ==================================
// GAME CONTROLS
// ==================================

function setGameControls(active) {
    $("start").disabled = active;
    $("masterStart").disabled = active;
    $("gameMode").disabled = active;
    $("dailyBtn").disabled = active || data.lastDaily === today();

    $("addTime").disabled = !active || dailyMode;
    $("skip").disabled = !active || dailyMode;
}

function resetGame() {
    score = 0;
    questionCount = 0;
    correctAnswers = 0;

    $("score").textContent = 0;
    $("time").textContent = time;
}

// ==================================
// NORMAL GAME
// ==================================

function startGame() {
    if (playing) return;

    activeMode = $("gameMode").value;
    startNormalSession(60, false);
}

function startMaster() {
    if (playing) return;

    activeMode = "master";
    $("gameMode").value = "mixed";

    startNormalSession(60, false);
}

function startNormalSession(seconds, isDaily) {
    dailyMode = isDaily;
    time = seconds;

    resetGame();

    playing = true;

    $("time").textContent = time;

    $("message").textContent = isDaily
        ? "Daily Challenge started!"
        : activeMode === "master"
            ? "Master Mode activated! Think carefully."
            : `${activeMode.toUpperCase()} mode started!`;

    setGameControls(true);

    generateQuestion();
    startTimer();
}

function answerNormal(answer) {
    if (!playing || dailyMode) return;

    questionCount++;

    if (answer === currentAnswer) {
        score++;
        correctAnswers++;
        addCoins(2);

        $("message").textContent = "Correct! +2 coins";
    } else {
        $("message").textContent = "Incorrect! Next question.";
    }

    $("score").textContent = score;

    generateQuestion();
}

// ==================================
// DAILY CHALLENGE
// ==================================

const dailyQuestions = [
    [2, 8],
    [3, 7],
    [4, 9],
    [5, 6],
    [7, 8],
    [9, 9],
    [6, 12],
    [11, 4],
    [8, 8],
    [12, 12]
];

function updateDailyStatus() {
    const completed = data.lastDaily === today();

    $("dailyStatus").textContent = completed
        ? "Challenge completed today. Come back tomorrow!"
        : "Your daily challenge is ready.";

    $("dailyBtn").disabled = completed || playing;

    $("dailyBtn").textContent = completed
        ? "COMPLETED TODAY"
        : "START DAILY CHALLENGE";
}

function startDaily() {
    if (playing || data.lastDaily === today()) return;

    dailyMode = true;
    activeMode = "multiplication";
    time = 120;
    dailyIndex = 0;

    resetGame();

    playing = true;

    $("time").textContent = time;
    $("message").textContent = "Daily Challenge started!";

    setGameControls(true);

    showDailyQuestion();
    startTimer();
}

function showDailyQuestion() {
    const [a, b] = dailyQuestions[dailyIndex];

    currentAnswer = a * b;

    $("question").textContent =
        `Question ${dailyIndex + 1}/10: ${a} × ${b} = ?`;

    showAnswers(currentAnswer);
}

function answerDaily(answer) {
    if (!playing || !dailyMode) return;

    questionCount++;

    if (answer === currentAnswer) {
        score++;
        correctAnswers++;
        addCoins(2);

        $("message").textContent = "Correct! +2 coins";
    } else {
        $("message").textContent = "Incorrect! Keep going.";
    }

    $("score").textContent = score;

    dailyIndex++;

    if (dailyIndex >= dailyQuestions.length) {
        finishGame(true);
    } else {
        showDailyQuestion();
    }
}

// ==================================
// TIMER
// ==================================

function startTimer() {
    clearInterval(timer);

    timer = setInterval(() => {
        if (!playing) return;

        time--;
        $("time").textContent = time;

        if (time <= 0) {
            finishGame(false);
        }
    }, 1000);
}

// ==================================
// FINISH GAME
// ==================================

function finishGame(dailyCompleted = false) {
    if (!playing) return;

    playing = false;

    clearInterval(timer);
    timer = null;

    $("answers").innerHTML = "";
    $("question").textContent = "GAME OVER";

    const isNewBest = score > data.best;

    if (isNewBest) {
        data.best = score;
        data.coins += 15;
    }

    data.coins += 10;

    if (dailyMode && dailyCompleted) {
        data.lastDaily = today();
        data.coins += 20;

        $("message").textContent =
            `Daily Challenge completed! Score: ${score}. +20 bonus coins!`;
    } else {
        $("message").textContent =
            `Final score: ${score}. ` +
            (isNewBest ? "New personal best! +15 coins." : "Well played!");
    }

    if (!dailyCompleted && dailyMode) {
        $("message").textContent =
            `Daily Challenge ended! Score: ${score}.`;
    }

    saveData();

    dailyMode = false;
    setGameControls(false);
    updateDailyStatus();
}

// ==================================
// POWER-UPS
// ==================================

$("addTime").addEventListener("click", () => {
    if (!playing || dailyMode) return;

    if ((data.inventory.time || 0) <= 0) {
        $("message").textContent =
            "You need a Time Pack from the shop.";
        return;
    }

    data.inventory.time--;
    time += 10;

    $("time").textContent = time;
    $("message").textContent = "+10 seconds added!";

    saveData();
});

$("skip").addEventListener("click", () => {
    if (!playing || dailyMode) return;

    if ((data.inventory.skip || 0) <= 0) {
        $("message").textContent =
            "You need a Skip Pack from the shop.";
        return;
    }

    data.inventory.skip--;

    $("message").textContent = "Question skipped!";

    generateQuestion();
    saveData();
});

// ==================================
// SHOP
// ==================================

const shopItems = [
    ["oceanTheme", 150, "theme", "ocean"],
    ["crimsonTheme", 200, "theme", "crimson"],
    ["goldTheme", 350, "theme", "gold"],
    ["purpleEffect", 120, "effect", "purple-effect"],
    ["goldEffect", 180, "effect", "gold-effect"],
    ["iceEffect", 180, "effect", "ice-effect"],
    ["brainBadge", 250, "badge", "Brain Master"],
    ["legendBadge", 500, "badge", "Math Legend"]
];

function buyCosmetic(key, price, category, value) {
    if (data.inventory[key]) {
        data.equipped[category] = value;

        applyCosmetics();
        saveData();

        $("message").textContent = "Item equipped!";
        return;
    }

    if (data.coins < price) {
        $("message").textContent = "Not enough coins!";
        return;
    }

    data.coins -= price;
    data.inventory[key] = true;
    data.equipped[category] = value;

    applyCosmetics();
    updateShop();
    saveData();

    $("message").textContent = "Purchase successful!";
}

function buyPowerup(type, price) {
    if (data.coins < price) {
        $("message").textContent = "Not enough coins!";
        return;
    }

    data.coins -= price;
    data.inventory[type] =
        (data.inventory[type] || 0) + 1;

    saveData();

    $("message").textContent =
        "Power-up added to your inventory!";
}

shopItems.forEach(([id, price, category, value]) => {
    $(id).onclick = () =>
        buyCosmetic(id, price, category, value);
});

$("timePack").onclick = () => buyPowerup("time", 50);
$("skipPack").onclick = () => buyPowerup("skip", 40);

function updateShop() {
    shopItems.forEach(([id]) => {
        const button = $(id);
        const original = button.dataset.original ||
            button.textContent;

        button.dataset.original = original;

        if (data.inventory[id]) {
            button.classList.add("owned");
            button.textContent =
                original.split(" · ")[0] + " · OWNED";
        } else {
            button.classList.remove("owned");
            button.textContent = original;
        }
    });
}

// ==================================
// APPLY COSMETICS
// ==================================

function applyCosmetics() {
    document.body.classList.remove(
        "ocean",
        "crimson",
        "gold",
        "purple-effect",
        "gold-effect",
        "ice-effect"
    );

    if (data.equipped.theme) {
        document.body.classList.add(data.equipped.theme);
    }

    if (data.equipped.effect) {
        document.body.classList.add(data.equipped.effect);
    }
}

// ==================================
// SCORE SHARING
// ==================================

$("shareScore").addEventListener("click", async () => {
    const message =
        `I scored ${score} in Math Master! Can you beat me?`;

    if (navigator.share) {
        try {
            await navigator.share({
                title: "Math Master",
                text: message
            });
        } catch (error) {
            if (error.name !== "AbortError") {
                $("message").textContent = "Sharing failed.";
            }
        }
    } else {
        try {
            await navigator.clipboard.writeText(message);
            $("message").textContent = "Score copied!";
        } catch {
            $("message").textContent =
                "Sharing is unavailable in this browser.";
        }
    }
});

// ==================================
// BUTTONS
// ==================================

$("start").addEventListener("click", startGame);
$("masterStart").addEventListener("click", startMaster);
$("dailyBtn").addEventListener("click", startDaily);

// ==================================
// INITIALIZATION
// ==================================

updateDisplay();
applyCosmetics();
updateShop();
updateDailyStatus();
