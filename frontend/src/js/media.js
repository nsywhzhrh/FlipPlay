
async function getMedia(params = {}) {
    const query = new URLSearchParams(params).toString();
    const endpoint = query ? `/media?${query}` : "/media";

    const result = await apiFetch(endpoint);
    return result.data || [];
}

async function getMediaDetail(id) {
    const result = await apiFetch(`/media/${id}`);
    return result.data || result;
}

async function createMedia(mediaData) {
    const body = mediaData instanceof FormData
        ? mediaData
        : JSON.stringify(mediaData);

    const result = await apiFetch("/media", {
        method: "POST",
        body
    });

    return result.data || result;
}

async function updateMedia(id, mediaData) {
    let body = mediaData;

    if (mediaData instanceof FormData) {
        mediaData.set("_method", "PUT");
    } else {
        body = JSON.stringify(mediaData);
    }

    const result = await apiFetch(`/media/${id}`, {
        method: "POST",
        body
    });

    return result.data || result;
}

async function deleteMedia(id) {
    return await apiFetch(`/media/${id}`, {
        method: "DELETE"
    });
}

function getMediaImageUrl(media) {
    if (!media || !media.file_url) return "";

    return new URL(
        media.file_url,
        API_BASE_URL.replace(/\/api\/?$/, "/")
    ).href;
}

function showValidationErrors(error, container) {
    if (!container) return;

    container.innerHTML = "";

    if (error.status === 422 && error.errors) {
        Object.entries(error.errors).forEach(([field, messages]) => {
            const message = document.createElement("p");
            message.className = "text-red-400 text-sm mt-1";
            message.textContent = `${field}: ${messages.join(", ")}`;
            container.appendChild(message);
        });

        return;
    }

    const message = document.createElement("p");
    message.className = "text-red-400 text-sm";
    message.textContent = error.message || "Terjadi kesalahan.";
    container.appendChild(message);
}
