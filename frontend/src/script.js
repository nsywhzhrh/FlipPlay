document.addEventListener("DOMContentLoaded", async () => {
    const creatorLink = document.getElementById("creator-nav-link");
    const mobileCreatorLink = document.getElementById("mobile-creator-nav-link");
    const logoutButton = document.getElementById("logout-button");

    const token = getToken();

    if (!token) {
        if (logoutButton) logoutButton.classList.add("hidden");
        return;
    }

    try {
        const user = await fetchCurrentUser();

        if (user.role === "creator") {
            creatorLink?.classList.remove("hidden");
            mobileCreatorLink?.classList.remove("hidden");
        }

        if (logoutButton) {
            logoutButton.classList.remove("hidden");
        }
    } catch (error) {
        console.error("Gagal memeriksa role pengguna:", error);
    }
});

// ==========================================
// FLIPPLAY - FRONTEND SCRIPT
// Data katalog terintegrasi dengan Laravel API
// ==========================================

let mediaData = [];
let currentGenre = "all";
let searchQuery = "";

const searchInput = document.getElementById("search-input");
const genreButtons = document.querySelectorAll(".genre-button");

const connectionStatus = document.getElementById("connection-status");
const loadingMessage = document.getElementById("loading-message");
const errorMessage = document.getElementById("error-message");
const emptyMessage = document.getElementById("empty-message");
const mediaGrid = document.getElementById("anime-grid");

// ==========================================
// HELPER
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function setLoading(isLoading) {
    loadingMessage.classList.toggle("hidden", !isLoading);

    if (isLoading) {
        loadingMessage.textContent = "Loading FlipPlay content...";
        errorMessage.classList.add("hidden");
        emptyMessage.classList.add("hidden");
    }
}

function showConnectionStatus(message, isError = false) {
    if (!connectionStatus) return;

    connectionStatus.textContent = message;
    connectionStatus.classList.remove("hidden");

    connectionStatus.className = isError
        ? "mb-5 rounded-xl border border-red-700 bg-red-950/80 px-4 py-3 text-center text-sm text-red-200"
        : "mb-5 rounded-xl border border-green-700 bg-green-950/50 px-4 py-3 text-center text-sm text-green-200";
}

function hideConnectionStatus() {
    connectionStatus?.classList.add("hidden");
}

// ==========================================
// RENDER MEDIA
// ==========================================


function renderCards(mediaList) {
    mediaGrid.innerHTML = "";

    if (!mediaList.length) {
        emptyMessage.classList.remove("hidden");
        return;
    }

    emptyMessage.classList.add("hidden");

    mediaGrid.innerHTML = mediaList.map(media => {
        const title = escapeHTML(media.title);
        const genre = escapeHTML(media.genre);
        const year = escapeHTML(media.year);
        const category = escapeHTML(media.category?.name || "Uncategorized");
        const imageUrl = getMediaImageUrl(media);

        return `
            <article class="group flex flex-col overflow-hidden rounded-xl border border-neutral-800 bg-[#1a1a22] transition duration-300 hover:-translate-y-1 hover:border-red-500 hover:shadow-lg">

                <div class="relative aspect-[3/4] w-full overflow-hidden bg-neutral-900">

                    ${
                        imageUrl
                        ? `
                            <img
                                src="${escapeHTML(imageUrl)}"
                                alt="${title}"
                                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                loading="lazy"
                                onerror="this.style.display='none'; this.nextElementSibling.classList.remove('hidden');"
                            >
                            <div class="hidden h-full w-full items-center justify-center p-4 text-center text-sm text-neutral-500">
                                Image unavailable
                            </div>
                        `
                        : `
                            <div class="flex h-full w-full items-center justify-center p-4 text-center text-sm text-neutral-500">
                                No image available
                            </div>
                        `
                    }

                    <span class="absolute left-3 top-3 rounded-md bg-red-600 px-3 py-1 text-xs font-bold text-white shadow">
                        ${category}
                    </span>
                </div>

                <div class="flex flex-1 flex-col p-4">
                    <h3 class="mb-2 line-clamp-2 min-h-12 font-bold text-white">
                        ${title}
                    </h3>

                    <p class="text-sm text-neutral-400">
                        ${genre}
                    </p>

                    <p class="mt-2 text-xs text-neutral-500">
                        ${year}
                    </p>
                </div>

            </article>
        `;
    }).join("");
}

// ==========================================
// SEARCH & FILTER
// ==========================================

function applyFilter() {
    let filteredMedia = [...mediaData];

    if (searchQuery) {
        filteredMedia = filteredMedia.filter(media =>
            (media.title || "").toLowerCase().includes(searchQuery)
        );
    }

    if (currentGenre !== "all") {
        filteredMedia = filteredMedia.filter(media =>
            (media.genre || "").toLowerCase().includes(currentGenre)
        );
    }

    renderCards(filteredMedia);
}

searchInput?.addEventListener("input", event => {
    searchQuery = event.target.value.trim().toLowerCase();
    applyFilter();
});

genreButtons.forEach(button => {
    button.addEventListener("click", () => {
        currentGenre = button.dataset.genre || "all";

        genreButtons.forEach(item => {
            item.classList.remove(
                "bg-white",
                "text-black",
                "border-white",
                "font-bold"
            );

            item.classList.add(
                "bg-neutral-800",
                "text-neutral-300",
                "border-neutral-700",
                "font-semibold"
            );
        });

        button.classList.remove(
            "bg-neutral-800",
            "text-neutral-300",
            "border-neutral-700",
            "font-semibold"
        );

        button.classList.add(
            "bg-white",
            "text-black",
            "border-white",
            "font-bold"
        );

        applyFilter();
    });
});

// ==========================================
// FETCH MEDIA FROM LARAVEL
// ==========================================

async function fetchMedia() {
    setLoading(true);
    mediaGrid.innerHTML = "";
    hideConnectionStatus();

    try {
        mediaData = await getMedia();

        setLoading(false);
        applyFilter();

        if (mediaData.length > 0) {
            showConnectionStatus(
                `Connected to FlipPlay API. ${mediaData.length} media loaded.`
            );
        } else {
            showConnectionStatus(
                "Connected to FlipPlay API, but no media is available yet."
            );
        }
    } catch (error) {
        console.error("Failed to load media:", error);

        setLoading(false);
        mediaGrid.innerHTML = "";
        emptyMessage.classList.add("hidden");

        errorMessage.textContent =
            error.message || "Unable to connect to FlipPlay API.";

        errorMessage.classList.remove("hidden");

        showConnectionStatus(
            "Unable to connect to the server. Please try again.",
            true
        );
    }
}

// ==========================================
// ONLINE / OFFLINE STATUS
// ==========================================

window.addEventListener("online", () => {
    fetchMedia();
});

window.addEventListener("offline", () => {
    showConnectionStatus(
        "You are currently offline.",
        true
    );
});

// ==========================================
// CONTACT FORM
// ==========================================

const contactForm = document.getElementById("contact-form");
const contactStatus = document.getElementById("contact-status");

contactForm?.addEventListener("submit", event => {
    event.preventDefault();

    if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
    }

    if (contactStatus) {
        contactStatus.textContent =
            "Thank you! Your message has been received.";

        contactStatus.classList.remove("hidden");
    }

    contactForm.reset();
});

// ==========================================
// MOBILE NAVIGATION
// ==========================================

const mobileMenuButton = document.getElementById("mobile-menu-button");
const mobileMenu = document.getElementById("mobile-menu");
const menuOpenIcon = document.getElementById("menu-open-icon");
const menuCloseIcon = document.getElementById("menu-close-icon");

mobileMenuButton?.addEventListener("click", () => {
    const isHidden = mobileMenu.classList.toggle("hidden");

    menuOpenIcon?.classList.toggle("hidden", !isHidden);
    menuCloseIcon?.classList.toggle("hidden", isHidden);

    mobileMenuButton.setAttribute(
        "aria-expanded",
        String(!isHidden)
    );
});

// ==========================================
// INITIALIZE
// ==========================================

fetchMedia();


// Mengatur navigasi berdasarkan role pengguna.
document.addEventListener("DOMContentLoaded", async () => {
    const creatorLink = document.getElementById("creator-nav-link");
    const mobileCreatorLink = document.getElementById("mobile-creator-nav-link");
    const logoutButton = document.getElementById("logout-button");

    // Jika belum login, sembunyikan tombol Logout.
    if (!getToken()) {
        logoutButton?.classList.add("hidden");
        return;
    }

    try {
        // Memeriksa akun langsung ke API Laravel.
        const user = await fetchCurrentUser();

        // Tampilkan menu khusus Creator.
        if (user && user.role === "creator") {
            creatorLink?.classList.remove("hidden");
            mobileCreatorLink?.classList.remove("hidden");
        }

        // Tampilkan tombol Logout untuk pengguna yang login.
        logoutButton?.classList.remove("hidden");

    } catch (error) {
        console.error("Gagal memeriksa role pengguna:", error);
    }
});
