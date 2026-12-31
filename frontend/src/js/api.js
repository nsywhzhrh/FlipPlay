const API_BASE_URL = "http://127.0.0.1:8000/api";

const TOKEN_KEY = "flipplay_token";
const USER_KEY = "flipplay_user";

// Mengambil token JWT
function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

// Menyimpan token dan data pengguna
function saveAuth(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Mengambil data pengguna
function getCurrentUser() {
    const user = localStorage.getItem(USER_KEY);

    return user ? JSON.parse(user) : null;
}

// Menghapus data autentikasi
function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

// Fungsi utama untuk semua request API
async function apiFetch(endpoint, options = {}) {
    const token = getToken();

    const headers = {
        Accept: "application/json",
        ...options.headers,
    };

    // Tambahkan JWT jika tersedia
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    // Jangan menetapkan Content-Type untuk FormData.
    // Browser akan mengatur multipart boundary secara otomatis.
    if (!(options.body instanceof FormData) && options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers,
        });

        const result = await response.json().catch(() => ({}));

        // Token tidak valid atau kedaluwarsa
        if (response.status === 401 && token) {
            clearAuth();

            if (!window.location.pathname.includes("login.html")) {
                sessionStorage.setItem(
                    "flipplay_message",
                    "Sesi kamu telah berakhir. Silakan login kembali."
                );

                window.location.href = "login.html";
            }
        }

        if (!response.ok) {
            const error = new Error(
                result.message || "Terjadi kesalahan pada server."
            );

            error.status = response.status;
            error.errors = result.errors || {};
            error.data = result;

            throw error;
        }

        return result;

    } catch (error) {
        console.error("API Error:", error);
        throw error;
    }
}
