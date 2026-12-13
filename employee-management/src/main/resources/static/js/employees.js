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