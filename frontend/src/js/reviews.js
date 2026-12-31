async function getMediaReviews(mediaId) {
    const result = await apiFetch(`/media/${mediaId}/reviews`);
    return result.data || [];
}

async function createReview(mediaId, content) {
    const result = await apiFetch(`/media/${mediaId}/reviews`, {
        method: "POST",
        body: JSON.stringify({ content }),
    });

    return result.data || result;
}

async function updateReview(reviewId, content) {
    const result = await apiFetch(`/reviews/${reviewId}`, {
        method: "PUT",
        body: JSON.stringify({ content }),
    });

    return result.data || result;
}

async function deleteReview(reviewId) {
    return await apiFetch(`/reviews/${reviewId}`, {
        method: "DELETE",
    });
}
