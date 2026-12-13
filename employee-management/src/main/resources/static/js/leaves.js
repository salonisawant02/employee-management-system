/* APPLY FOR LEAVE */

addListener("leaveForm", "submit", async function(event) {
    event.preventDefault();

    const leave = {
        leaveType: getElement("leaveType").value,
        startDate: getElement("leaveStartDate").value,
        endDate: getElement("leaveEndDate").value,
        reason: getElement("leaveReason").value.trim()
    };

    if (leave.endDate < leave.startDate) {
        alert("End date cannot be before start date.");
        return;
    }

    try {
        const response = await fetch(LEAVE_URL, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify(leave)
        });

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Unable to submit leave request");
        }

        alert("Leave application submitted successfully!");

        getElement("leaveForm").reset();

        await loadMyLeaves();

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
});

/* EMPLOYEE LEAVE HISTORY */

async function loadMyLeaves() {
    const employeeId = currentUser?.employeeId;
    const table = getElement("myLeaveTable");

    if (!table) return;

    if (!employeeId) {
        table.innerHTML =
            '<tr><td colspan="6">Employee ID is not available.</td></tr>';
        return;
    }

    try {
        const response = await fetch(
            `${LEAVE_URL}/employee/${encodeURIComponent(employeeId)}`,
            {
                headers: {
                    "Authorization": `Bearer ${getToken()}`
                }
            }
        );

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Unable to load leave history");
        }

        leaves = Array.isArray(data) ? data : [];

        displayMyLeaves(leaves);
        updateLeaveOverview();

    } catch (error) {
        table.innerHTML =
            `<tr><td colspan="6">${escapeHTML(error.message)}</td></tr>`;

        console.error(error);
    }
}

function displayMyLeaves(data) {
    const table = getElement("myLeaveTable");

    if (!table) return;

    if (!Array.isArray(data) || data.length === 0) {
        table.innerHTML =
            '<tr><td colspan="6">No leave applications found.</td></tr>';
        return;
    }

    table.innerHTML = data.map(leave => `
        <tr>
            <td>${escapeHTML(leave.leaveType)}</td>
            <td>${escapeHTML(leave.startDate)}</td>
            <td>${escapeHTML(leave.endDate)}</td>
            <td>${escapeHTML(leave.reason)}</td>
            <td>${escapeHTML(leave.status)}</td>
            <td>${escapeHTML(leave.rejectionReason || "-")}</td>
        </tr>
    `).join("");
}

/* ADMIN: LOAD ALL LEAVE REQUESTS */

async function loadAllLeaves() {
    const table = getElement("allLeaveTable");

    if (!table) return;

    try {
        const response = await fetch(LEAVE_URL, {
            headers: {
                "Authorization": `Bearer ${getToken()}`
            }
        });

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Unable to load leave requests");
        }

        leaves = Array.isArray(data) ? data : [];

        displayAllLeaves(leaves);
        updateLeaveOverview();

    } catch (error) {
        table.innerHTML =
            `<tr><td colspan="8">${escapeHTML(error.message)}</td></tr>`;

        console.error(error);
    }
}

/* ADMIN: DISPLAY ALL LEAVE REQUESTS */

function displayAllLeaves(data) {
    const table = getElement("allLeaveTable");

    if (!table) return;

    if (!Array.isArray(data) || data.length === 0) {
        table.innerHTML =
            '<tr><td colspan="8">No leave requests found.</td></tr>';
        return;
    }

    table.innerHTML = data.map(leave => {
        const pending = leave.status === "PENDING";

        return `
            <tr>
                <td>${escapeHTML(leave.id)}</td>
                <td>${escapeHTML(leave.employeeId)}</td>
                <td>${escapeHTML(leave.leaveType)}</td>
                <td>${escapeHTML(leave.startDate)}</td>
                <td>${escapeHTML(leave.endDate)}</td>
                <td>${escapeHTML(leave.reason)}</td>
                <td>${escapeHTML(leave.status)}</td>
                <td>
                    ${
                        pending
                        ? `
                            <button class="edit-btn"
                                onclick="approveLeave(${Number(leave.id)})">
                                Approve
                            </button>
                            <button class="delete-btn"
                                onclick="rejectLeave(${Number(leave.id)})">
                                Reject
                            </button>
                        `
                        : "-"
                    }
                </td>
            </tr>
        `;
    }).join("");
}

/* ADMIN: APPROVE LEAVE */

async function approveLeave(id) {
    const confirmed = confirm(
        "Are you sure you want to approve this leave request?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(`${LEAVE_URL}/${id}/approve`, {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${getToken()}`
            }
        });

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Unable to approve leave");
        }

        alert("Leave approved successfully!");

        await loadAllLeaves();

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
}

/* ADMIN: REJECT LEAVE */

async function rejectLeave(id) {
    const rejectionReason = prompt(
        "Enter the reason for rejecting this leave:"
    );

    if (rejectionReason === null) return;

    if (!rejectionReason.trim()) {
        alert("Rejection reason is required.");
        return;
    }

    try {
        const response = await fetch(`${LEAVE_URL}/${id}/reject`, {
            method: "PUT",
            headers: authHeaders(),
            body: JSON.stringify({
                rejectionReason: rejectionReason.trim()
            })
        });

        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data.message || "Unable to reject leave");
        }

        alert("Leave rejected successfully!");

        await loadAllLeaves();

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
}

/* LEAVE OVERVIEW */

function updateLeaveOverview() {
    const pending = leaves.filter(
        leave => String(leave.status || "").toUpperCase() === "PENDING"
    ).length;

    const approved = leaves.filter(
        leave => String(leave.status || "").toUpperCase() === "APPROVED"
    ).length;

    const rejected = leaves.filter(
        leave => String(leave.status || "").toUpperCase() === "REJECTED"
    ).length;

    setText("pendingLeaveCount", pending);
    setText("approvedLeaveCount", approved);
    setText("rejectedLeaveCount", rejected);
}