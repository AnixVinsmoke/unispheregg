/* =====================================================
   JIS CAMPUS — ADMIN DASHBOARD
===================================================== */
 
/* =====================================================
   ADMIN ACCESS CHECK
===================================================== */

const isAdmin =
    sessionStorage.getItem("isAdmin");

const loggedIn =
    sessionStorage.getItem("loggedIn");


if (
    loggedIn !== "true" ||
    isAdmin !== "true"
) {

    alert(
        "Access denied. Administrator access required."
    );

    window.location.href =
        "../index.html";
}


/* =====================================================
   ELEMENTS
===================================================== */

const pendingList =
    document.getElementById("pendingList");

const studentList =
    document.getElementById("studentList");

const pendingCount =
    document.getElementById("pendingCount");

const totalStudents =
    document.getElementById("totalStudents");

const pendingStudents =
    document.getElementById("pendingStudents");

const approvedStudents =
    document.getElementById("approvedStudents");

const refreshButton =
    document.getElementById("refreshButton");


/* =====================================================
   LOAD DASHBOARD
===================================================== */

async function loadDashboard() {

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/users"
        );


        const data = await response.json();


        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                "Unable to load students."
            );

        }


        /* ---------- UPDATE STATISTICS ---------- */

        totalStudents.textContent =
            data.stats.total;

        pendingStudents.textContent =
            data.stats.pending;

        approvedStudents.textContent =
            data.stats.approved;

        pendingCount.textContent =
            data.stats.pending;


        /* ---------- DISPLAY STUDENTS ---------- */

        renderPendingStudents(
            data.pendingUsers
        );

        renderAllStudents(
            data.users
        );


    } catch (error) {

        console.error(
            "Dashboard error:",
            error
        );


        pendingList.innerHTML = `
            <div class="empty-state">
                <strong>Unable to load students</strong>
                <p>Make sure the JIS Campus server is running.</p>
            </div>
        `;


        studentList.innerHTML = `
            <div class="empty-state">
                <strong>Unable to load students</strong>
                <p>Make sure the JIS Campus server is running.</p>
            </div>
        `;

    }

}


/* =====================================================
   RENDER PENDING STUDENTS
===================================================== */

function renderPendingStudents(users) {

    if (!users || users.length === 0) {

        pendingList.innerHTML = `
            <div class="empty-state">
                <strong>No pending students</strong>
                <p>All student registrations have been reviewed.</p>
            </div>
        `;

        return;

    }


    pendingList.innerHTML =
        users.map(createStudentCard).join("");

}


/* =====================================================
   RENDER ALL STUDENTS
===================================================== */

function renderAllStudents(users) {

    if (!users || users.length === 0) {

        studentList.innerHTML = `
            <div class="empty-state">
                <strong>No students registered yet</strong>
                <p>New student registrations will appear here.</p>
            </div>
        `;

        return;

    }


    studentList.innerHTML =
        users.map(createStudentCard).join("");

}


/* =====================================================
   CREATE STUDENT CARD
===================================================== */

function createStudentCard(user) {

    const name =
        user.full_name ||
        "Profile not completed";

    const initial =
        name.charAt(0).toUpperCase();

    const department =
        user.department ||
        "Department not provided";

    const course =
        user.course ||
        "Course not provided";

    const semester =
        user.semester ||
        "Semester not provided";

    const section =
        user.section ||
        "Section not provided";


    let actions = "";


    if (user.account_status === "pending") {

        actions = `
            <div class="student-actions">

                <button
                    class="action-button approve-button"
                    onclick="updateUserStatus(${user.id}, 'approved')"
                >
                    Approve
                </button>

                <button
                    class="action-button reject-button"
                    onclick="updateUserStatus(${user.id}, 'rejected')"
                >
                    Reject
                </button>

            </div>
        `;

    }


    return `
        <div class="student-card">

            <div class="student-info">

                <div class="student-avatar">
                    ${initial}
                </div>

                <div class="student-details">

                    <div class="student-name">
                        ${escapeHTML(name)}
                    </div>

                    <div class="student-email">
                        ${escapeHTML(user.email)}
                    </div>

                    <div class="student-meta">
                        ${escapeHTML(user.student_id)}
                        •
                        ${escapeHTML(department)}
                        •
                        ${escapeHTML(course)}
                        •
                        Semester ${escapeHTML(String(semester))}
                        •
                        Section ${escapeHTML(section)}
                    </div>

                </div>

            </div>


            <div>

                <span
                    class="status ${user.account_status}"
                >
                    ${escapeHTML(user.account_status)}
                </span>

                ${actions}

            </div>

        </div>
    `;

}


/* =====================================================
   UPDATE USER STATUS
===================================================== */

async function updateUserStatus(userId, status) {

    const action =
        status === "approved"
            ? "approve"
            : "reject";


    const confirmed =
        confirm(
            `Are you sure you want to ${action} this student?`
        );


    if (!confirmed) return;


    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/users/status",
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    userId: userId,
                    status: status
                })
            }
        );


        const data =
            await response.json();


        if (!response.ok || !data.success) {

            alert(
                data.message ||
                "Unable to update student status."
            );

            return;

        }


        alert(
            status === "approved"
                ? "Student approved successfully."
                : "Student rejected successfully."
        );


        loadDashboard();


    } catch (error) {

        console.error(
            "Status update error:",
            error
        );


        alert(
            "Could not connect to the JIS Campus server."
        );

    }

}


/* =====================================================
   BASIC HTML ESCAPING
===================================================== */

function escapeHTML(value) {

    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


/* =====================================================
   REFRESH
===================================================== */

if (refreshButton) {

    refreshButton.addEventListener(
        "click",
        loadDashboard
    );

}


/* =====================================================
   INITIAL LOAD
===================================================== */

loadDashboard();