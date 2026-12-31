/**
 * FLIPPLAY - AUTHENTICATION
 * Mengelola register, login, session, role, dan logout.
 */

// Register pengguna
async function registerUser(name, email, password, passwordConfirmation) {
    try {
        const result = await apiFetch("/auth/register", {
            method: "POST",
            body: JSON.stringify({
                name,
                email,
                password,
                password_confirmation: passwordConfirmation,
            }),
        });

        return result;
    } catch (error) {
        throw error;
    }
}

// Login pengguna
async function loginUser(email, password) {
    try {
        const result = await apiFetch("/auth/login", {
            method: "POST",
            body: JSON.stringify({
                email,
                password,
            }),
        });

        // Backend mengembalikan token dan user secara langsung.
        saveAuth(result.token, result.user);

        return result;
    } catch (error) {
        throw error;
    }
}

// Mengambil profil pengguna yang sedang login
async function fetchCurrentUser() {
    try {
        const result = await apiFetch("/auth/me");

        if (result.user) {
            localStorage.setItem(
                "flipplay_user",
                JSON.stringify(result.user)
            );
        }

        return result.user;
    } catch (error) {
        throw error;
    }
}

// Memeriksa apakah pengguna sudah login
function isLoggedIn() {
    return Boolean(getToken());
}

// Memeriksa role pengguna
function hasRole(role) {
    const user = getCurrentUser();

    return Boolean(user && user.role === role);
}

// Logout pengguna
async function logoutUser() {
    try {
        if (getToken()) {
            await apiFetch("/auth/logout", {
                method: "POST"
            });
        }
    } catch (error) {
        console.error("Logout API Error:", error);
    } finally {
        clearAuth();
        window.location.href = "login.html";
    }
}

// Melindungi halaman yang membutuhkan login
async function requireAuth() {
    if (!isLoggedIn()) {
        window.location.href = "login.html";
        return false;
    }

    try {
        await fetchCurrentUser();
        return true;
    } catch (error) {
        return false;
    }
}

// Melindungi halaman khusus creator
async function requireCreator() {
    const authenticated = await requireAuth();

    if (!authenticated) {
        return false;
    }

    if (!hasRole("creator")) {
        alert("Akses ditolak. Halaman ini khusus Creator.");
        window.location.href = "index.html";
        return false;
    }

    return true;
}
