
const AUTH_URL = "http://localhost:8081/api/auth";
const API_URL = "http://localhost:8080/api/employees";
const LEAVE_URL = "http://localhost:8083/api/leaves";

let employees = [];
let currentUser = null;
let leaves = [];

/* COMMON FUNCTIONS */

async function readResponse(response) {
    const text = await response.text();

    try {
        return text ? JSON.parse(text) : {};
    } catch {
        return { message: text };
    }
}

function getToken() {
    return sessionStorage.getItem("token");
}

function authHeaders() {
    return {
        "Authorization": `Bearer ${getToken()}`,
        "Content-Type": "application/json"
    };
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getElement(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const element = getElement(id);
    if (element) element.textContent = value;
}

function setDisplay(id, value) {
    const element = getElement(id);
    if (element) element.style.display = value;
}

function addListener(id, eventName, handler) {
    const element = getElement(id);
    if (element) {
        element.addEventListener(eventName, handler);
    }
}

function isAdminUser() {
    const role = (
        currentUser?.role ||
        sessionStorage.getItem("userRole") ||
        ""
    ).toUpperCase();

    return role === "ROLE_ADMIN" || role === "ADMIN";
}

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

/* DASHBOARD */

function openDashboard() {
    setDisplay("authSection", "none");
    setDisplay("dashboardSection", "flex");

    const userName =
        currentUser?.name ||
        sessionStorage.getItem("userName") ||
        "User";

    const isAdmin = isAdminUser();

    setText("loggedInUser", userName);
    setText("welcomeUser", userName);

    const avatar = document.querySelector(".user-avatar");

    if (avatar) {
        avatar.textContent = userName.charAt(0).toUpperCase();
    }

    setText("loggedInRole", isAdmin ? "Administrator" : "Employee");

    setText(
        "welcomeTag",
        isAdmin ? "ADMINISTRATOR WORKSPACE" : "EMPLOYEE WORKSPACE"
    );

    setText(
        "welcomeMessage",
        isAdmin
            ? "Manage your workforce, departments and employee activities from one central place."
            : "Welcome to your employee workspace. View your profile, manage leave requests and stay updated."
    );

    setDisplay("adminDashboard", isAdmin ? "block" : "none");

    setDisplay("employeeNav", isAdmin ? "flex" : "none");
    setDisplay("departmentNav", isAdmin ? "flex" : "none");
    setDisplay("recentNav", isAdmin ? "flex" : "none");

    setDisplay("profileNav", isAdmin ? "none" : "flex");

    setDisplay("employeeModule", isAdmin ? "block" : "none");
    setDisplay("departmentModule", isAdmin ? "block" : "none");

    setDisplay("employeeLeaveSection", isAdmin ? "none" : "block");
    setDisplay("adminLeaveSection", isAdmin ? "block" : "none");

    setDisplay("addEmployeeWelcome", isAdmin ? "inline-block" : "none");

    updateCurrentDate();

    showSection("homeSection", getElement("dashboardNav"));

    if (isAdmin) {
        loadEmployees();
        loadAllLeaves();
    } else {
        loadEmployeeProfile();
        loadMyLeaves();
    }
}

/* PAGE NAVIGATION */

function showSection(sectionId, clickedLink) {
    const isAdmin = isAdminUser();

    const adminOnlySections = [
        "employeesSection",
        "departmentSection",
        "recentSection"
    ];

    if (!isAdmin && adminOnlySections.includes(sectionId)) {
        sectionId = "homeSection";
        clickedLink = getElement("dashboardNav");
    }

    document.querySelectorAll(".app-page").forEach(section => {
        section.style.display = "none";
    });

    const selectedSection = getElement(sectionId);

    if (selectedSection) {
        selectedSection.style.display = "block";
    }

    document.querySelectorAll(".sidebar-nav a").forEach(link => {
        link.classList.remove("active");
    });

    if (clickedLink) {
        clickedLink.classList.add("active");
    }

    const pageDetails = {
        homeSection: {
            title: "Dashboard",
            subtitle: "Overview of your workspace"
        },
        employeesSection: {
            title: "Employee Management",
            subtitle: "View and manage employee records"
        },
        departmentSection: {
            title: "Departments",
            subtitle: "View employee distribution by department"
        },
        recentSection: {
            title: "Recent Employees",
            subtitle: "Recently added employees"
        },
        profileSection: {
            title: "My Profile",
            subtitle: "View your personal and employment details"
        },
        leaveManagement: {
            title: "Leave Management",
            subtitle: "Apply for leave and manage leave requests"
        },
        notificationPanel: {
            title: "Notifications",
            subtitle: "Stay updated with important information"
        }
    };

    const details = pageDetails[sectionId];

    if (details) {
        setText("pageTitle", details.title);
        setText("pageSubtitle", details.subtitle);
    }

    if (sectionId === "leaveManagement") {
        if (isAdmin) {
            loadAllLeaves();
        } else {
            loadMyLeaves();
        }
    }

    if (sectionId === "employeesSection") {
        displayEmployees(employees);
    }

    if (sectionId === "recentSection") {
        updateRecentEmployees();
    }
}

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

/* CURRENT DATE */

function updateCurrentDate() {
    setText(
        "currentDate",
        new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        })
    );
}

/* EMPLOYEE PROFILE */

function loadEmployeeProfile() {
    const profile = currentUser?.employeeDetails;
    const container = getElement("employeeProfileDetails");

    if (!container) return;

    if (!profile) {
        container.innerHTML = "<p>Employee details are not available.</p>";
        return;
    }

    container.innerHTML = `
        <div class="workforce-summary">
            <div class="summary-row">
                <span>Employee ID</span>
                <strong>${escapeHTML(profile.id)}</strong>
            </div>
            <div class="summary-row">
                <span>Name</span>
                <strong>${escapeHTML(profile.firstName)} ${escapeHTML(profile.lastName)}</strong>
            </div>
            <div class="summary-row">
                <span>Email</span>
                <strong>${escapeHTML(profile.email)}</strong>
            </div>
            <div class="summary-row">
                <span>Phone</span>
                <strong>${escapeHTML(profile.phone || "-")}</strong>
            </div>
            <div class="summary-row">
                <span>Department</span>
                <strong>${escapeHTML(profile.department || "-")}</strong>
            </div>
        </div>
    `;
}

/* LOAD EMPLOYEES */

async function loadEmployees() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load employees");
        }

        employees = await response.json();

        displayEmployees(employees);
        updateDashboard();

    } catch (error) {
        const table = getElement("employeeTable");

        if (table) {
            table.innerHTML =
                `<tr><td colspan="7">${escapeHTML(error.message)}. Check whether the backend is running.</td></tr>`;
        }

        console.error(error);
    }
}

/* DISPLAY EMPLOYEE TABLE */

function displayEmployees(data) {
    const table = getElement("employeeTable");

    if (!table) return;

    if (!Array.isArray(data) || data.length === 0) {
        table.innerHTML = '<tr><td colspan="7">No employees found</td></tr>';
        return;
    }

    table.innerHTML = data.map(employee => `
        <tr>
            <td>${escapeHTML(employee.id)}</td>
            <td>${escapeHTML(employee.firstName)} ${escapeHTML(employee.lastName)}</td>
            <td>${escapeHTML(employee.email)}</td>
            <td>${escapeHTML(employee.phone || "-")}</td>
            <td>${escapeHTML(employee.department || "-")}</td>
            <td>₹${Number(employee.salary || 0).toLocaleString("en-IN")}</td>
            <td>
                <button class="edit-btn" onclick="editEmployee(${Number(employee.id)})">Edit</button>
                <button class="delete-btn" onclick="deleteEmployee(${Number(employee.id)})">Delete</button>
            </td>
        </tr>
    `).join("");
}

/* UPDATE DASHBOARD STATISTICS */


function updateDashboard() {
    const total = employees.length;
    const departments = {};

    employees.forEach(employee => {
        const department = employee.department?.trim() || "Unassigned";
        const key = department.toLowerCase();

        if (!departments[key]) {
            departments[key] = {
                name: department,
                count: 0
            };
        }

        departments[key].count++;
    });

    const departmentCount = Object.keys(departments).length;

    const totalSalary = employees.reduce(
        (sum, employee) => sum + Number(employee.salary || 0),
        0
    );

    const averageSalary = total ? totalSalary / total : 0;
    const formattedSalary =
        "₹" + Math.round(averageSalary).toLocaleString("en-IN");

    setText("totalEmployees", total);
    setText("totalDepartments", departmentCount);
    setText("averageSalary", formattedSalary);

    setText("summaryTotal", total);
    setText("summaryDepartments", departmentCount);
    setText("summarySalary", formattedSalary);

    setText("departmentTotalEmployees", total);
    setText("departmentTotalCount", departmentCount);

    updateDepartmentChart(departments, total);
    updateRecentEmployees();
}


/* DEPARTMENT OVERVIEW */

function updateDepartmentChart(departments, total) {
    const chart = getElement("departmentChart");

    if (!chart) return;

    const departmentList = Object.values(departments)
        .sort((a, b) => b.count - a.count);

    const colors = [
        "#3979d2",
        "#20a779",
        "#8b65d6",
        "#ed9b35",
        "#e56883",
        "#16a6b6",
        "#64748b"
    ];

    if (total === 0) {
        chart.innerHTML = `
            <div class="department-chart-empty">
                No employee data available.
            </div>
        `;
    } else {
        const departmentMetrics = `
            <div class="department-analytics">
                <div class="department-metric">
                    <span>Total Employees</span>
                    <strong>${total}</strong>
                </div>
                <div class="department-metric">
                    <span>Total Departments</span>
                    <strong>${departmentList.length}</strong>
                </div>
            </div>
        `;

        const departmentBars = `
            <div class="department-chart-list">
                ${departmentList.map((department, index) => {
                    const percentage =
                        (department.count / total) * 100;

                    return `
                        <div class="department-chart-item">
                            <span class="department-chart-name">
                                ${escapeHTML(department.name)}
                            </span>

                            <div class="department-chart-track">
                                <div
                                    class="department-chart-bar"
                                    style="
                                        width: ${percentage}%;
                                        background: ${colors[index % colors.length]};
                                    ">
                                </div>
                            </div>

                            <span class="department-chart-value">
                                ${department.count} (${percentage.toFixed(1)}%)
                            </span>
                        </div>
                    `;
                }).join("")}
            </div>
        `;

        chart.innerHTML = departmentMetrics + departmentBars;
    }

    const departmentPageChart = getElement("departmentChartPage");

    if (departmentPageChart) {
        departmentPageChart.innerHTML = chart.innerHTML;
    }
}

/* RECENT EMPLOYEES */

function updateRecentEmployees() {
    const recentList = getElement("recentEmployeeList");

    if (!recentList) return;

    const recentEmployees = [...employees]
        .sort((a, b) => Number(b.id) - Number(a.id))
        .slice(0, 3);

    setText("recentEmployeeCount", recentEmployees.length);

    if (recentEmployees.length === 0) {
        recentList.innerHTML = "<p>No employees have been added yet.</p>";
        return;
    }

    recentList.innerHTML = recentEmployees.map(employee => {
        const fullName =
            `${employee.firstName || ""} ${employee.lastName || ""}`.trim();

        const initial = fullName.charAt(0).toUpperCase() || "E";

        return `
            <div class="recent-employee-card">
                <div class="recent-avatar">${escapeHTML(initial)}</div>
                <div class="recent-details">
                    <strong>${escapeHTML(fullName)}</strong>
                    <small>${escapeHTML(employee.department || "Unassigned")}</small>
                    <small>${escapeHTML(employee.email)}</small>
                </div>
            </div>
        `;
    }).join("");
}

/* SEARCH EMPLOYEES */

function searchEmployees() {
    const searchInput = getElement("searchInput");

    if (!searchInput) return;

    const keyword = searchInput.value.toLowerCase().trim();

    const filtered = employees.filter(employee =>
        `${employee.firstName} ${employee.lastName} ${employee.email} ${employee.department || ""}`
            .toLowerCase()
            .includes(keyword)
    );

    displayEmployees(filtered);
}

/* ADD EMPLOYEE */

function openModal() {
    if (!getElement("employeeForm")) return;

    getElement("employeeForm").reset();
    getElement("employeeId").value = "";

    setText("modalTitle", "Add Employee");
    setText("saveButton", "Save Employee");

    setDisplay("employeeModal", "flex");
}

function closeModal() {
    setDisplay("employeeModal", "none");
}

/* EDIT EMPLOYEE */

function editEmployee(id) {
    const employee = employees.find(e => String(e.id) === String(id));

    if (!employee) return;

    getElement("employeeId").value = employee.id;
    getElement("firstName").value = employee.firstName;
    getElement("lastName").value = employee.lastName;
    getElement("email").value = employee.email;
    getElement("phone").value = employee.phone || "";
    getElement("department").value = employee.department || "";
    getElement("salary").value = employee.salary;

    setText("modalTitle", "Edit Employee");
    setText("saveButton", "Update Employee");

    setDisplay("employeeModal", "flex");
}

/* SAVE OR UPDATE EMPLOYEE */

addListener("employeeForm", "submit", async function(event) {
    event.preventDefault();

    const id = getElement("employeeId").value;

    const employee = {
        firstName: getElement("firstName").value.trim(),
        lastName: getElement("lastName").value.trim(),
        email: getElement("email").value.trim(),
        phone: getElement("phone").value.trim(),
        department: getElement("department").value.trim(),
        salary: Number(getElement("salary").value)
    };

    try {
        const response = await fetch(
            id ? `${API_URL}/${id}` : API_URL,
            {
                method: id ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(employee)
            }
        );

        if (!response.ok) {
            throw new Error("Unable to save employee. Check email uniqueness and server logs.");
        }

        alert(id ? "Employee updated successfully!" : "Employee added successfully!");

        closeModal();
        await loadEmployees();

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
});

/* DELETE EMPLOYEE */

async function deleteEmployee(id) {
    const confirmed = confirm("Are you sure you want to delete this employee?");

    if (!confirmed) return;

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete employee");
        }

        alert("Employee deleted successfully!");
        await loadEmployees();

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
}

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