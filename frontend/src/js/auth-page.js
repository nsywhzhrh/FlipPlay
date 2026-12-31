document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");

    const messageBox = document.getElementById("auth-message");

    function showMessage(message, type = "error") {
        messageBox.textContent = message;
        messageBox.className = `auth-message ${type}`;
    }

    function clearErrors() {
        document.querySelectorAll(".auth-error").forEach(element => {
            element.textContent = "";
        });

        messageBox.textContent = "";
        messageBox.className = "auth-message";
    }

    function showFieldErrors(error) {
        clearErrors();

        if (error.status === 422 && error.errors) {
            Object.entries(error.errors).forEach(([field, messages]) => {
                const errorElement = document.querySelector(
                    `[data-error="${field}"]`
                );

                if (errorElement) {
                    errorElement.textContent = messages.join(", ");
                }
            });

            showMessage("Please check the form fields.");
            return;
        }

        showMessage(error.message || "Something went wrong.");
    }

    function setButtonLoading(button, loading, text) {
        button.disabled = loading;
        button.textContent = loading ? "Please wait..." : text;
    }

    // LOGIN
    
    // LOGIN
    loginForm?.addEventListener("submit", async event => {
        event.preventDefault();
        clearErrors();

        const button = document.getElementById("login-button");

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        setButtonLoading(button, true, "Sign In");

        try {
            // Simpan hasil login agar data user bisa digunakan.
            const result = await loginUser(email, password);

            showMessage("Login successful! Redirecting...", "success");

            // Arahkan pengguna berdasarkan role.
            setTimeout(() => {
                const user = result.user;

                if (user.role === "creator") {
                    window.location.href = "creator.html";
                } else {
                    window.location.href = "index.html";
                }
            }, 700);

        } catch (error) {
            console.error(error);
            showFieldErrors(error);

            setButtonLoading(button, false, "Sign In");
        }
    });


    // REGISTER
    registerForm?.addEventListener("submit", async event => {
        event.preventDefault();
        clearErrors();

        const button = document.getElementById("register-button");

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const passwordConfirmation =
            document.getElementById("password_confirmation").value;

        if (password !== passwordConfirmation) {
            const confirmationError = document.querySelector(
                '[data-error="password_confirmation"]'
            );

            confirmationError.textContent = "Password confirmation does not match.";
            showMessage("Please confirm your password correctly.");
            return;
        }

        setButtonLoading(button, true, "Create Account");

        try {
            await registerUser(
                name,
                email,
                password,
                passwordConfirmation
            );

            showMessage(
                "Account created successfully! Please sign in.",
                "success"
            );

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);

        } catch (error) {
            console.error(error);
            showFieldErrors(error);

        } finally {
            setButtonLoading(button, false, "Create Account");
        }
    });

    // Pesan setelah logout atau redirect
    const savedMessage = sessionStorage.getItem("flipplay_message");

    if (savedMessage) {
        showMessage(savedMessage, "success");
        sessionStorage.removeItem("flipplay_message");
    }
});
