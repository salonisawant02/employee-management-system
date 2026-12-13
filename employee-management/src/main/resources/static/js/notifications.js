
const NOTIFICATION_API = "http://localhost:8082/api/notifications";

async function loadNotifications() {
    const notificationList = document.getElementById("notificationList");

    if (!notificationList) return;

    notificationList.innerHTML = "<p>Loading notifications...</p>";

    try {
        const userId = 8;
		
        if (!userId) {
            notificationList.innerHTML =
                "<p>Unable to identify the logged-in user.</p>";
            return;
        }

        const token = sessionStorage.getItem("token");

        const response = await fetch(
            `${NOTIFICATION_API}/user/${userId}`,
            {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                }
            }
        );

        if (!response.ok) {
            throw new Error("Unable to load notifications.");
        }

        const notifications = await response.json();

        displayNotifications(notifications);

    } catch (error) {
        notificationList.innerHTML =
            `<p>${error.message}</p>`;
    }
}

function displayNotifications(notifications) {
    const notificationList = document.getElementById("notificationList");
    const totalElement = document.getElementById("totalNotifications");
    const unreadElement = document.getElementById("unreadNotifications");

    const unreadCount = notifications.filter(
        notification => !notification.read
    ).length;

    totalElement.textContent = notifications.length;
    unreadElement.textContent = unreadCount;

    if (notifications.length === 0) {
        notificationList.innerHTML =
            "<p>No notifications available.</p>";
        return;
    }

    notificationList.innerHTML = notifications.map(notification => `
        <div class="notification-card">
            <div class="notification-details">
                <h3>${escapeNotificationText(notification.title)}</h3>

                <p>${escapeNotificationText(notification.message)}</p>

                <small>
                    ${escapeNotificationText(notification.type || "INFO")}
                    |
                    ${notification.createdAt
                        ? new Date(notification.createdAt).toLocaleString()
                        : ""}
                </small>

                <p>
                    Status:
                    <strong>${notification.read ? "Read" : "Unread"}</strong>
                </p>
            </div>

            <div class="notification-actions">
                ${!notification.read ? `
                    <button type="button"
                        onclick="markNotificationAsRead(${notification.id})">
                        Mark as Read
                    </button>
                ` : ""}

                <button type="button"
                    onclick="deleteNotification(${notification.id})">
                    Delete
                </button>
            </div>
        </div>
    `).join("");
}

function escapeNotificationText(value) {
    const element = document.createElement("div");
    element.textContent = value ?? "";
    return element.innerHTML;
}

async function markNotificationAsRead(id) {
    try {
        const token = sessionStorage.getItem("token");

        const response = await fetch(
            `${NOTIFICATION_API}/${id}/read`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                }
            }
        );

        if (!response.ok) {
            throw new Error("Unable to mark notification as read.");
        }

        await loadNotifications();

    } catch (error) {
        alert(error.message);
    }
}

async function deleteNotification(id) {
    if (!confirm("Are you sure you want to delete this notification?")) {
        return;
    }

    try {
        const token = sessionStorage.getItem("token");

        const response = await fetch(
            `${NOTIFICATION_API}/${id}`,
            {
                method: "DELETE",
                headers: {
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                }
            }
        );

        if (!response.ok) {
            throw new Error("Unable to delete notification.");
        }

        await loadNotifications();

    } catch (error) {
        alert(error.message);
    }
}
