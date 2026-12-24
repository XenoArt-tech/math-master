
const searchInput = document.getElementById("gameSearch");
const gameCards = document.querySelectorAll(".game-card");
const emptyMessage = document.getElementById("emptyMessage");
const toast = document.getElementById("toast");

let toastTimer;

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

// Search games
searchInput.addEventListener("input", () => {
    const search = searchInput.value.toLowerCase().trim();

    let visibleGames = 0;

    gameCards.forEach(card => {
        const name = card.dataset.name;

        const matches = name.includes(search);

        card.style.display = matches ? "" : "none";

        if (matches) visibleGames++;
    });

    emptyMessage.hidden = visibleGames !== 0;
});

// Play buttons
document.querySelectorAll("[data-game]").forEach(button => {
    button.addEventListener("click", () => {
        const game = button.dataset.game;
        
        if (game === "math-master") {
            window.location.href =
                "https://xenoart-tech.github.io/math-master/";
        }
    });
});

console.log("KEJA GAMES HUB loaded successfully!");
