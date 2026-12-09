/* =====================================================
   JIS CAMPUS — MAIN WEBSITE JAVASCRIPT
===================================================== */


/* =====================================================
   ADMIN NAVIGATION
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    const adminNavLink =
        document.getElementById("adminNavLink");

    const loginNavLink =
        document.getElementById("loginNavLink");


    /* -------------------------------------------------
       CHECK LOGIN STATUS
    ------------------------------------------------- */

    const loggedIn =
        sessionStorage.getItem("loggedIn");

    const isAdmin =
        sessionStorage.getItem("isAdmin");


    /* -------------------------------------------------
       ADMIN USER
    ------------------------------------------------- */

    if (
        loggedIn === "true" &&
        isAdmin === "true"
    ) {

        /* Show Admin button */

        if (adminNavLink) {

            adminNavLink.style.display = "inline-block";

        }


        /* Hide Login button */

        if (loginNavLink) {

            loginNavLink.style.display = "none";

        }

    }


    /* -------------------------------------------------
       NORMAL LOGGED-IN STUDENT
    ------------------------------------------------- */

    else if (
        loggedIn === "true"
    ) {

        /* Keep Admin hidden */

        if (adminNavLink) {

            adminNavLink.style.display = "none";

        }


        /* Hide Login button */

        if (loginNavLink) {

            loginNavLink.style.display = "none";

        }

    }


    /* -------------------------------------------------
       LOGGED-OUT USER
    ------------------------------------------------- */

    else {

        /* Admin stays hidden */

        if (adminNavLink) {

            adminNavLink.style.display = "none";

        }


        /* Login stays visible */

        if (loginNavLink) {

            loginNavLink.style.display = "inline-block";

        }

    }

});


/* =====================================================
   PASSWORD SHOW / HIDE
   Kept here for compatibility if required elsewhere.
===================================================== */

const passwordToggle =
    document.getElementById("passwordToggle");

const passwordInput =
    document.getElementById("password");


if (
    passwordToggle &&
    passwordInput
) {

    passwordToggle.addEventListener(
        "click",
        () => {

            if (
                passwordInput.type === "password"
            ) {

                passwordInput.type = "text";

                passwordToggle.textContent =
                    "Hide";

            }

            else {

                passwordInput.type =
                    "password";

                passwordToggle.textContent =
                    "Show";

            }

        }
    );

}


/* =====================================================
   SIGNUP FORM
   Kept for compatibility.
===================================================== */

const signupForm =
    document.getElementById("signupForm");


if (signupForm) {

    signupForm.addEventListener(
        "submit",
        function (event) {

            event.preventDefault();


            const email =
                document
                    .getElementById("email")
                    ?.value
                    .trim();

            const studentId =
                document
                    .getElementById("studentId")
                    ?.value
                    .trim();

            const password =
                document
                    .getElementById("password")
                    ?.value;

            const confirmPassword =
                document
                    .getElementById("confirmPassword")
                    ?.value;


            if (
                !password ||
                password.length < 8
            ) {

                alert(
                    "Password must contain at least 8 characters."
                );

                return;

            }


            if (
                password !== confirmPassword
            ) {

                alert(
                    "Passwords do not match."
                );

                return;

            }


            if (
                !email ||
                !email.includes("@")
            ) {

                alert(
                    "Please enter a valid college email."
                );

                return;

            }


            if (
                !studentId ||
                studentId.length < 3
            ) {

                alert(
                    "Please enter a valid Student ID."
                );

                return;

            }


            sessionStorage.setItem(
                "signupEmail",
                email
            );

            sessionStorage.setItem(
                "signupStudentId",
                studentId
            );


            window.location.href =
                "verify.html";

        }
    );

}


/* =====================================================
   LOGIN FORM
   Kept for compatibility.
   
   NOTE:
   Your actual login system is handled by auth.js.
===================================================== */

const loginForm =
    document.getElementById("loginForm");


if (loginForm) {

    /*
       The real login functionality is handled
       by auth.js.

       We intentionally do not attach another
       submit handler here because that would
       interfere with the real authentication
       system.
    */

}