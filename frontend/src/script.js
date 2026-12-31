document.addEventListener("DOMContentLoaded", async () => {
    const creatorLink = document.getElementById("creator-nav-link");
    const mobileCreatorLink = document.getElementById("mobile-creator-nav-link");
    const loginLink = document.getElementById("login-nav-link");
    const logoutButton = document.getElementById("logout-button");

    const token = getToken();

    if (!token) {
        if (logoutButton) logoutButton.classList.add("hidden");
        if (loginLink) loginLink.classList.remove("hidden");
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
        if (loginLink) {
            loginLink.classList.add("hidden");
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

                    <div class="mt-auto pt-4">
                        <button
                            type="button"
                            onclick="openReviewModal(${media.id})"
                            class="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs font-semibold text-white hover:border-red-500 hover:bg-red-600 transition cursor-pointer">
                            Lihat &amp; Tulis Review
                        </button>
                    </div>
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
// REVIEW MODAL & INTERACTION
// ==========================================

const reviewModal = document.getElementById("review-modal");
const closeReviewModalButton = document.getElementById("close-review-modal");
const reviewModalCategory = document.getElementById("review-modal-category");
const reviewModalTitle = document.getElementById("review-modal-title");
const reviewModalMeta = document.getElementById("review-modal-meta");
const reviewStatusEl = document.getElementById("review-status");
const reviewFormSection = document.getElementById("review-form-section");
const reviewContentInput = document.getElementById("review-content-input");
const reviewCharCount = document.getElementById("review-char-count");
const reviewFormErrors = document.getElementById("review-form-errors");
const submitReviewButton = document.getElementById("submit-review-button");
const reviewGuestPrompt = document.getElementById("review-guest-prompt");
const reviewAlreadyNotice = document.getElementById("review-already-notice");
const reviewsHeading = document.getElementById("reviews-heading");
const reviewsLoading = document.getElementById("reviews-loading");
const reviewsEmpty = document.getElementById("reviews-empty");
const reviewsListEl = document.getElementById("reviews-list");

let activeReviewMediaId = null;
let currentReviews = [];
let editingReviewId = null;

function showReviewStatus(message, isError = false) {
    if (!reviewStatusEl) return;

    reviewStatusEl.textContent = message;
    reviewStatusEl.classList.remove("hidden");
    reviewStatusEl.className = isError
        ? "mt-4 rounded-lg border border-red-700 bg-red-950/60 px-4 py-3 text-sm text-red-200"
        : "mt-4 rounded-lg border border-green-700 bg-green-950/50 px-4 py-3 text-sm text-green-200";
}

function hideReviewStatus() {
    reviewStatusEl?.classList.add("hidden");
}

function formatReviewDate(dateString) {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function updateCreateCharCounter() {
    if (!reviewContentInput || !reviewCharCount) return;
    reviewCharCount.textContent = `${reviewContentInput.value.length} / 500`;
}

reviewContentInput?.addEventListener("input", updateCreateCharCounter);

function updateReviewFormVisibility() {
    const loggedIn = isLoggedIn();
    const currentUser = getCurrentUser();
    const userHasReviewed = Boolean(
        loggedIn &&
        currentUser &&
        currentReviews.some(review => review.user_id === currentUser.id)
    );

    reviewGuestPrompt?.classList.toggle("hidden", loggedIn);
    reviewFormSection?.classList.toggle("hidden", !loggedIn || userHasReviewed);
    reviewAlreadyNotice?.classList.toggle("hidden", !loggedIn || !userHasReviewed);
}

function renderReviewsList() {
    if (!reviewsListEl) return;

    const currentUser = getCurrentUser();
    if (reviewsHeading) {
        reviewsHeading.textContent = `Ulasan Pengguna (${currentReviews.length})`;
    }

    if (!currentReviews.length) {
        reviewsListEl.innerHTML = "";
        reviewsEmpty?.classList.remove("hidden");
        return;
    }

    reviewsEmpty?.classList.add("hidden");

    reviewsListEl.innerHTML = currentReviews.map(review => {
        const isOwner = Boolean(currentUser && currentUser.id === review.user_id);
        const authorName = escapeHTML(review.user?.name || "Pengguna");
        const content = escapeHTML(review.content);
        const createdLabel = formatReviewDate(review.created_at);
        const isEdited = review.updated_at && review.created_at && review.updated_at !== review.created_at;

        if (isOwner && editingReviewId === review.id) {
            return `
                <div class="rounded-xl border border-red-500/60 bg-[#101014] p-4">
                    <div class="flex items-center justify-between gap-2 mb-2">
                        <span class="text-sm font-bold text-white">${authorName} <span class="text-xs font-normal text-red-400">(Ulasan Kamu)</span></span>
                    </div>
                    <textarea
                        id="edit-review-textarea-${review.id}"
                        rows="3"
                        maxlength="500"
                        oninput="updateEditCharCounter(${review.id})"
                        class="w-full rounded-lg border border-neutral-700 bg-[#1a1a22] p-3 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition">${content}</textarea>
                    <div class="mt-2 flex items-center justify-between text-xs text-neutral-400">
                        <span>Minimal 10 karakter, maksimal 500 karakter.</span>
                        <span id="edit-review-count-${review.id}">${review.content.length} / 500</span>
                    </div>
                    <div id="edit-review-errors-${review.id}" class="mt-2"></div>
                    <div class="mt-3 flex items-center justify-end gap-2">
                        <button
                            type="button"
                            onclick="cancelEditReview()"
                            class="rounded-lg border border-neutral-700 px-3 py-1.5 text-xs font-semibold text-neutral-300 hover:bg-neutral-800 transition cursor-pointer">
                            Batal
                        </button>
                        <button
                            type="button"
                            onclick="handleUpdateReview(${review.id})"
                            class="rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700 transition cursor-pointer">
                            Simpan Perubahan
                        </button>
                    </div>
                </div>
            `;
        }

        return `
            <div class="rounded-xl border border-neutral-800 bg-[#101014] p-4">
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <p class="text-sm font-bold text-white">
                            ${authorName}
                            ${isOwner ? '<span class="ml-1.5 rounded bg-red-600/20 px-2 py-0.5 text-[11px] font-semibold text-red-400">Milik Kamu</span>' : ""}
                        </p>
                        <p class="text-xs text-neutral-500 mt-0.5">
                            ${escapeHTML(createdLabel)}${isEdited ? " • Diedit" : ""}
                        </p>
                    </div>

                    ${isOwner ? `
                        <div class="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onclick="startEditReview(${review.id})"
                                class="rounded-md border border-neutral-700 px-2.5 py-1 text-xs font-semibold text-neutral-200 hover:border-white hover:bg-neutral-800 transition cursor-pointer">
                                Edit
                            </button>
                            <button
                                type="button"
                                onclick="handleDeleteReview(${review.id})"
                                class="rounded-md border border-red-800/70 px-2.5 py-1 text-xs font-semibold text-red-300 hover:bg-red-950/60 transition cursor-pointer">
                                Hapus
                            </button>
                        </div>
                    ` : ""}
                </div>

                <p class="mt-3 text-sm text-neutral-200 leading-relaxed whitespace-pre-line">${content}</p>
            </div>
        `;
    }).join("");
}

async function loadReviewsForModal(mediaId) {
    reviewsLoading?.classList.remove("hidden");
    reviewsEmpty?.classList.add("hidden");
    if (reviewsListEl) reviewsListEl.innerHTML = "";

    try {
        currentReviews = await getMediaReviews(mediaId);
        reviewsLoading?.classList.add("hidden");
        updateReviewFormVisibility();
        renderReviewsList();
    } catch (error) {
        reviewsLoading?.classList.add("hidden");
        showReviewStatus(error.message || "Gagal memuat ulasan.", true);
    }
}

async function openReviewModal(mediaId) {
    const media = mediaData.find(item => item.id === mediaId);
    if (!media || !reviewModal) return;

    activeReviewMediaId = mediaId;
    editingReviewId = null;

    if (reviewModalCategory) {
        reviewModalCategory.textContent = media.category?.name || "Uncategorized";
    }
    if (reviewModalTitle) {
        reviewModalTitle.textContent = media.title || "";
    }
    if (reviewModalMeta) {
        reviewModalMeta.textContent = `${media.genre || "-"} • ${media.year || "-"}`;
    }

    hideReviewStatus();
    if (reviewFormErrors) reviewFormErrors.innerHTML = "";
    if (reviewContentInput) {
        reviewContentInput.value = "";
        updateCreateCharCounter();
    }

    reviewModal.classList.remove("hidden");
    document.body.classList.add("overflow-hidden");

    await loadReviewsForModal(mediaId);
}

function closeReviewModal() {
    if (!reviewModal) return;

    reviewModal.classList.add("hidden");
    document.body.classList.remove("overflow-hidden");
    activeReviewMediaId = null;
    editingReviewId = null;
    currentReviews = [];
}

closeReviewModalButton?.addEventListener("click", closeReviewModal);

reviewModal?.addEventListener("click", event => {
    if (event.target === reviewModal) {
        closeReviewModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && reviewModal && !reviewModal.classList.contains("hidden")) {
        closeReviewModal();
    }
});

reviewFormSection?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!activeReviewMediaId || !reviewContentInput) return;

    if (reviewFormErrors) reviewFormErrors.innerHTML = "";
    hideReviewStatus();

    const content = reviewContentInput.value;

    if (submitReviewButton) {
        submitReviewButton.disabled = true;
        submitReviewButton.textContent = "Mengirim...";
    }

    try {
        await createReview(activeReviewMediaId, content);
        reviewContentInput.value = "";
        updateCreateCharCounter();
        showReviewStatus("Ulasan berhasil ditambahkan.");
        await loadReviewsForModal(activeReviewMediaId);
    } catch (error) {
        showValidationErrors(error, reviewFormErrors);
    } finally {
        if (submitReviewButton) {
            submitReviewButton.disabled = false;
            submitReviewButton.textContent = "Kirim Ulasan";
        }
    }
});

function updateEditCharCounter(reviewId) {
    const textarea = document.getElementById(`edit-review-textarea-${reviewId}`);
    const counter = document.getElementById(`edit-review-count-${reviewId}`);
    if (textarea && counter) {
        counter.textContent = `${textarea.value.length} / 500`;
    }
}

function startEditReview(reviewId) {
    editingReviewId = reviewId;
    hideReviewStatus();
    renderReviewsList();
}

function cancelEditReview() {
    editingReviewId = null;
    renderReviewsList();
}

async function handleUpdateReview(reviewId) {
    const textarea = document.getElementById(`edit-review-textarea-${reviewId}`);
    const errorContainer = document.getElementById(`edit-review-errors-${reviewId}`);
    if (!textarea) return;

    if (errorContainer) errorContainer.innerHTML = "";
    hideReviewStatus();

    try {
        await updateReview(reviewId, textarea.value);
        editingReviewId = null;
        showReviewStatus("Ulasan berhasil diperbarui.");
        await loadReviewsForModal(activeReviewMediaId);
    } catch (error) {
        showValidationErrors(error, errorContainer);
    }
}

async function handleDeleteReview(reviewId) {
    if (!confirm("Yakin ingin menghapus ulasan ini?")) {
        return;
    }

    hideReviewStatus();

    try {
        await deleteReview(reviewId);
        if (editingReviewId === reviewId) {
            editingReviewId = null;
        }
        showReviewStatus("Ulasan berhasil dihapus.");
        await loadReviewsForModal(activeReviewMediaId);
    } catch (error) {
        showReviewStatus(error.message || "Gagal menghapus ulasan.", true);
    }
}

// ==========================================
// INITIALIZE
// ==========================================

fetchMedia();
