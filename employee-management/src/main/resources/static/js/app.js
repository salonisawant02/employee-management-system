/* APPLICATION START */

window.addEventListener("DOMContentLoaded", async function() {
    const token = getToken();

    if (token) {
        try {
            await loadCurrentUser();
            openDashboard();
        } catch (error) {
            console.error(error);
            logout();
        }
    } else {
        showLogin();
    }
});