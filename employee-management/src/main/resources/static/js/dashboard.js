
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

    if (sectionId === "notificationPanel") {

        loadNotifications();

    }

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
