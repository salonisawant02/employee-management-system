let employees = [];
let currentUser = null;
let leaves = [];

async function readResponse(response) {
    const text = await response.text();

    let data = {};

    try {
        data = text ? JSON.parse(text) : {};
    } catch (error) {
        data = { message: text };
    }

    if (!response.ok) {
        throw new Error(data.message || data.error || "Something went wrong");
    }

    return data;
}

function getToken() {
    return sessionStorage.getItem("token");
}

function authHeaders() {
    return {
        "Authorization": "Bearer " + getToken(),
        "Content-Type": "application/json"
    };
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[character];
    });
}

function getElement(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const element = getElement(id);

    if (element) {
        element.textContent = value;
    }
}

function setDisplay(id, value) {
    const element = getElement(id);

    if (element) {
        element.style.display = value;
    }
}

function addListener(id, eventName, handler) {
    const element = getElement(id);

    if (element) {
        element.addEventListener(eventName, handler);
    }
}

function isAdminUser() {
    return currentUser &&
        (currentUser.role === "ROLE_ADMIN" || currentUser.role === "ADMIN");
}