/* LOGIN AND REGISTRATION */

function showLogin() {
    setDisplay("loginForm", "block");
    setDisplay("registerForm", "none");
    setDisplay("loginLink", "block");
    setDisplay("registerLink", "none");

    setText("authTitle", "Welcome Back");
    setText("authSubtitle", "Login to your account");
    setText("authMessage", "");
}

function showRegister() {
    setDisplay("loginForm", "none");
    setDisplay("registerForm", "block");
    setDisplay("loginLink", "none");
    setDisplay("registerLink", "block");

    setText("authTitle", "Create Account");
    setText("authSubtitle", "Register to get started");
    setText("authMessage", "");
}

/* LOAD CURRENT USER PROFILE */

async function loadCurrentUser() {
    const response = await fetch(`${AUTH_URL}/profile`, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${getToken()}`
        }
    });

    const data = await readResponse(response);

    if (!response.ok) {
        throw new Error(data.message || "Unable to load user profile");
    }

    currentUser = data;

    sessionStorage.setItem("userRole", currentUser.role);
    sessionStorage.setItem("employeeId", currentUser.employeeId ?? "");

    return currentUser;
}

/* LOGIN */

addListener("loginForm", "submit", async function(event) {
    event.preventDefault();

    const email = getElement("loginEmail").value.trim();
    const password = getElement("loginPassword").value;

    setText("authMessage", "Logging in...");

    try {
        const response = await fetch(`${AUTH_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Invalid email or password");
        }

        if (!data.token) {
            throw new Error("Login response did not contain a JWT token");
        }

        sessionStorage.setItem("token", data.token);
        sessionStorage.setItem("userId", data.id ?? data.userId ?? "");
        sessionStorage.setItem("userName", data.name ?? "");
        sessionStorage.setItem("userEmail", data.email ?? email);

        await loadCurrentUser();
        openDashboard();

    } catch (error) {
        sessionStorage.clear();
        setText("authMessage", error.message);
        console.error(error);
    }
});

/* REGISTRATION */

addListener("registerForm", "submit", async function(event) {
    event.preventDefault();

    const name = getElement("registerName").value.trim();
    const email = getElement("registerEmail").value.trim();
    const password = getElement("registerPassword").value;

    try {
        const response = await fetch(`${AUTH_URL}/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, email, password })
        });

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        alert("Registration successful! Please login.");

        getElement("registerForm").reset();
        getElement("loginEmail").value = email;

        showLogin();

    } catch (error) {
        setText("authMessage", error.message);
        console.error(error);
    }
});

/* LOGOUT */

function logout() {
    sessionStorage.clear();

    employees = [];
    leaves = [];
    currentUser = null;

    setDisplay("dashboardSection", "none");
    setDisplay("authSection", "flex");

    if (getElement("loginForm")) {
        getElement("loginForm").reset();
    }

    if (getElement("registerForm")) {
        getElement("registerForm").reset();
    }

    showLogin();
}