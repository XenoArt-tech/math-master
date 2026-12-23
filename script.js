// ==================================
// MATH MASTER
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
// QUESTION GENERATION
// ==================================

function generateQuestion() {
    const a = Math.floor(Math.random() * 12) + 1;
    const b = Math.floor(Math.random() * 12) + 1;

    currentAnswer = a * b;

    $("question").textContent = `${a} × ${b} = ?`;

    showAnswers(currentAnswer);
}

function showAnswers(answer) {
    const options = [answer];

    while (options.length < 4) {
        const wrong = answer + Math.floor(Math.random() * 21) - 10;

        if (wrong > 0 && !options.includes(wrong)) {
            options.push(wrong);
        }
    }

    for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
    }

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
// NORMAL GAME
// ==================================

function startGame() {
    if (playing) return;

    dailyMode = false;
    score = 0;
    time = 60;
    questionCount = 0;
    correctAnswers = 0;

    playing = true;

    $("score").textContent = score;
    $("time").textContent = time;
    $("message").textContent = "Game started! Good luck.";

    $("start").disabled = true;
    $("dailyBtn").disabled = true;

    $("addTime").disabled = false;
    $("skip").disabled = false;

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
    score = 0;
    time = 120;
    questionCount = 0;
    correctAnswers = 0;
    dailyIndex = 0;

    playing = true;

    $("score").textContent = 0;
    $("time").textContent = 120;
    $("message").textContent = "Daily Challenge started!";

    $("start").disabled = true;
    $("dailyBtn").disabled = true;

    $("addTime").disabled = true;
    $("skip").disabled = true;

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

    $("start").disabled = false;
    $("addTime").disabled = false;
    $("skip").disabled = false;

    const isNewBest = score > data.best;

    if (isNewBest) {
        data.best = score;
        addCoins(15);
    }

    addCoins(10);

    if (dailyMode && dailyCompleted) {
        data.lastDaily = today();
        addCoins(20);

        $("message").textContent =
            `Daily Challenge completed! Score: ${score}. +20 bonus coins!`;
    } else {
        $("message").textContent =
            `Final score: ${score}. ` +
            (isNewBest ? "New personal best! +15 coins." : "Well played!");
    }

    saveData();
    updateDailyStatus();

    dailyMode = false;
}

// ==================================
// POWER-UPS
// ==================================

$("addTime").addEventListener("click", () => {
    if (!playing || dailyMode) return;

    if ((data.inventory.time || 0) <= 0) {
        $("message").textContent = "You need a Time Pack from the shop.";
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
        $("message").textContent = "You need a Skip Pack from the shop.";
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

    $("message").textContent = "Power-up added to your inventory!";
}

function updateShop() {
    const items = [
        "oceanTheme",
        "crimsonTheme",
        "goldTheme",
        "purpleEffect",
        "goldEffect",
        "iceEffect",
        "brainBadge",
        "legendBadge"
    ];

    items.forEach(id => {
        const button = $(id);

        if (data.inventory[id]) {
            button.classList.add("owned");
            button.textContent =
                button.textContent.split(" · ")[0] + " · OWNED";
        }
    });
}

$("oceanTheme").onclick = () =>
    buyCosmetic("oceanTheme", 150, "theme", "ocean");

$("crimsonTheme").onclick = () =>
    buyCosmetic("crimsonTheme", 200, "theme", "crimson");

$("goldTheme").onclick = () =>
    buyCosmetic("goldTheme", 350, "theme", "gold");

$("purpleEffect").onclick = () =>
    buyCosmetic("purpleEffect", 120, "effect", "purple-effect");

$("goldEffect").onclick = () =>
    buyCosmetic("goldEffect", 180, "effect", "gold-effect");

$("iceEffect").onclick = () =>
    buyCosmetic("iceEffect", 180, "effect", "ice-effect");

$("brainBadge").onclick = () =>
    buyCosmetic("brainBadge", 250, "badge", "Brain Master");

$("legendBadge").onclick = () =>
    buyCosmetic("legendBadge", 500, "badge", "Math Legend");

$("timePack").onclick = () =>
    buyPowerup("time", 50);

$("skipPack").onclick = () =>
    buyPowerup("skip", 40);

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
// BUTTONS AND INITIALIZATION
// ==================================

$("start").addEventListener("click", startGame);
$("dailyBtn").addEventListener("click", startDaily);

updateDisplay();
applyCosmetics();
updateShop();
updateDailyStatus();