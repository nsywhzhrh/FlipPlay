
document.addEventListener("DOMContentLoaded", async () => {
    const mediaList = document.getElementById("media-list");
    const loadingMessage = document.getElementById("creator-loading");
    const errorMessage = document.getElementById("creator-error");
    const emptyMessage = document.getElementById("creator-empty");

    const formSection = document.getElementById("media-form-section");
    const mediaForm = document.getElementById("media-form");
    const formTitle = document.getElementById("form-title");
    const formStatus = document.getElementById("form-status");
    const saveButton = document.getElementById("save-media-button");

    const mediaIdInput = document.getElementById("media-id");
    const titleInput = document.getElementById("media-title");
    const genreInput = document.getElementById("media-genre");
    const yearInput = document.getElementById("media-year");
    const categoryInput = document.getElementById("media-category");
    const fileInput = document.getElementById("media-file");

    const addButton = document.getElementById("add-media-button");
    const cancelButton = document.getElementById("cancel-form-button");
    const cancelBottomButton = document.getElementById("cancel-form-button-bottom");
    const logoutButton = document.getElementById("logout-button");

    let mediaData = [];

    // Memastikan hanya Creator yang dapat membuka halaman ini.
    const authorized = await requireCreator();

    if (!authorized) {
        return;
    }

    // Membersihkan teks agar aman ketika ditampilkan sebagai HTML.
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    function showLoading(show) {
        loadingMessage.hidden = !show;
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.hidden = false;
    }

    function hideError() {
        errorMessage.textContent = "";
        errorMessage.hidden = true;
    }

    function clearValidationErrors() {
        document.querySelectorAll(".field-error").forEach((element) => {
            element.textContent = "";
        });
    }

    function displayValidationErrors(errors) {
        clearValidationErrors();

        Object.entries(errors || {}).forEach(([field, messages]) => {
            const errorElement = document.querySelector(
                `[data-error="${field}"]`
            );

            if (errorElement) {
                errorElement.textContent = Array.isArray(messages)
                    ? messages[0]
                    : messages;
            }
        });
    }

    function showFormStatus(message, isError = false) {
        formStatus.textContent = message;
        formStatus.style.color = isError ? "#f87171" : "#86efac";
        formStatus.hidden = false;
    }

    function resetForm() {
        mediaForm.reset();
        mediaIdInput.value = "";
        formTitle.textContent = "Tambah Konten";
        saveButton.textContent = "Simpan Konten";
        clearValidationErrors();
        formStatus.hidden = true;
    }

    function openForm() {
        formSection.hidden = false;
        formSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    function closeForm() {
        formSection.hidden = true;
        resetForm();
    }

    // Mengambil dan menampilkan data media dari API.
    async function loadMedia() {
        showLoading(true);
        hideError();
        emptyMessage.hidden = true;

        try {
            mediaData = await getMedia();
            renderMedia();

        } catch (error) {
            console.error("Gagal mengambil media:", error);
            showError(
                error.status === 403
                    ? "Kamu tidak memiliki izin untuk melihat data ini."
                    : "Gagal memuat konten. Periksa koneksi ke server."
            );

        } finally {
            showLoading(false);
        }
    }

    // Menampilkan daftar media.
    function renderMedia() {
        if (!mediaData.length) {
            mediaList.innerHTML = "";
            emptyMessage.hidden = false;
            return;
        }

        emptyMessage.hidden = true;

        mediaList.innerHTML = mediaData.map((media) => {
            const imageUrl = getMediaImageUrl(media);
            const categoryName = media.category?.name || media.category || "-";

            return `
                <article class="creator-media-card">
                    ${
                        imageUrl
                            ? `<img src="${escapeHTML(imageUrl)}"
                                   alt="${escapeHTML(media.title)}"
                                   onerror="this.style.display='none'">`
                            : `<div class="creator-image-placeholder"
                                   style="height:180px;display:grid;place-items:center;color:#71717a;">
                                   Tidak ada gambar
                               </div>`
                    }

                    <div class="creator-media-info">
                        <h3>${escapeHTML(media.title)}</h3>
                        <p>Genre: ${escapeHTML(media.genre)}</p>
                        <p>Tahun: ${escapeHTML(media.year)}</p>
                        <p>Kategori: ${escapeHTML(categoryName)}</p>

                        <div class="creator-card-actions">
                            <button type="button"
                                data-action="edit"
                                data-id="${escapeHTML(media.id)}">
                                Edit
                            </button>

                            <button type="button"
                                class="delete-button"
                                data-action="delete"
                                data-id="${escapeHTML(media.id)}">
                                Hapus
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }).join("");
    }

    // Membuka form tambah konten.
    addButton.addEventListener("click", () => {
        resetForm();
        openForm();
    });

    // Menutup form.
    cancelButton.addEventListener("click", closeForm);
    cancelBottomButton.addEventListener("click", closeForm);

    // Menangani tombol Edit dan Hapus.
    mediaList.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (action === "edit") {
            const media = mediaData.find(
                (item) => String(item.id) === String(id)
            );

            if (!media) return;

            resetForm();

            mediaIdInput.value = media.id;
            titleInput.value = media.title || "";
            genreInput.value = media.genre || "";
            yearInput.value = media.year || "";
            categoryInput.value = media.category?.name || media.category || "";

            formTitle.textContent = "Edit Konten";
            saveButton.textContent = "Simpan Perubahan";

            openForm();
        }

        if (action === "delete") {
            const confirmed = confirm(
                "Apakah kamu yakin ingin menghapus konten ini?"
            );

            if (!confirmed) return;

            button.disabled = true;
            button.textContent = "Menghapus...";

            try {
                await deleteMedia(id);

                alert("Konten berhasil dihapus.");
                await loadMedia();

            } catch (error) {
                console.error("Gagal menghapus media:", error);
                alert(
                    error.status === 403
                        ? "Kamu tidak memiliki izin untuk menghapus konten."
                        : error.message || "Gagal menghapus konten."
                );

                button.disabled = false;
                button.textContent = "Hapus";
            }
        }
    });

    // Menangani proses tambah dan edit konten.
    mediaForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        clearValidationErrors();
        formStatus.hidden = true;

        const id = mediaIdInput.value;

        const formData = new FormData();

        formData.append("title", titleInput.value.trim());
        formData.append("genre", genreInput.value.trim());
        formData.append("year", yearInput.value);
        formData.append("category", categoryInput.value);

        if (fileInput.files.length > 0) {
            formData.append("file_path", fileInput.files[0]);
        }

        saveButton.disabled = true;
        saveButton.textContent = "Menyimpan...";

        try {
            if (id) {
                await updateMedia(id, formData);
                showFormStatus("Konten berhasil diperbarui!");
            } else {
                await createMedia(formData);
                showFormStatus("Konten berhasil ditambahkan!");
            }

            await loadMedia();

            setTimeout(() => {
                closeForm();
            }, 1000);

        } catch (error) {
            console.error("Gagal menyimpan media:", error);

            if (error.status === 422) {
                displayValidationErrors(error.errors);
                showFormStatus(
                    "Periksa kembali data yang kamu masukkan.",
                    true
                );
            } else if (error.status === 403) {
                showFormStatus(
                    "Akses ditolak. Hanya Creator yang dapat mengelola konten.",
                    true
                );
            } else {
                showFormStatus(
                    error.message || "Terjadi kesalahan saat menyimpan konten.",
                    true
                );
            }

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = id
                ? "Simpan Perubahan"
                : "Simpan Konten";
        }
    });

    // Logout.
    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "Logging out...";

        await logoutUser();
    });

    // Memuat daftar media saat halaman dibuka.
    await loadMedia();
});
