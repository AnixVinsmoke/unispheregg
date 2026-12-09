/* =====================================================
   JIS CAMPUS - AUTHENTICATION
===================================================== */

console.log("JIS CAMPUS AUTH.JS LOADED");


/* =====================================================
   PASSWORD SHOW / HIDE
===================================================== */

const passwordToggles =
    document.querySelectorAll(".password-toggle");

passwordToggles.forEach(toggle => {

    toggle.addEventListener("click", () => {

        const input =
            toggle.parentElement.querySelector("input");

        if (!input) return;

        if (input.type === "password") {

            input.type = "text";
            toggle.textContent = "Hide";

        } else {

            input.type = "password";
            toggle.textContent = "Show";

        }

    });

});


/* =====================================================
   SIGNUP
===================================================== */

const signupForm =
    document.getElementById("signupForm");

if (signupForm) {

    signupForm.addEventListener("submit", async (event) => {

        event.preventDefault();


        const email =
            document.getElementById("email")?.value.trim();

        const studentId =
            document.getElementById("studentId")?.value.trim();

        const password =
            document.getElementById("password")?.value;

        const confirmPassword =
            document.getElementById("confirmPassword")?.value;


        /* ---------- VALIDATION ---------- */

        if (!email || !email.includes("@")) {

            alert(
                "Please enter a valid college email address."
            );

            return;
        }


        if (!studentId || studentId.length < 3) {

            alert(
                "Please enter a valid Student ID."
            );

            return;
        }


        if (!password || password.length < 8) {

            alert(
                "Password must be at least 8 characters long."
            );

            return;
        }


        if (password !== confirmPassword) {

            alert(
                "Passwords do not match."
            );

            return;
        }


        /* ---------- SAVE TEMPORARY DATA ---------- */

        sessionStorage.setItem(
            "signupEmail",
            email
        );

        sessionStorage.setItem(
            "signupStudentId",
            studentId
        );


        /* ---------- CREATE DATABASE ACCOUNT ---------- */

        try {

            console.log(
                "Creating JIS Campus account..."
            );


            const registerResponse =
                await fetch(
                    "/api/register",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            email: email,
                            studentId: studentId,
                            password: password
                        })
                    }
                );


            const registerData =
                await registerResponse.json();


            console.log(
                "Registration response:",
                registerResponse.status
            );


            if (
                !registerResponse.ok ||
                !registerData.success
            ) {

                alert(
                    registerData.message ||
                    "Unable to create account."
                );

                return;
            }


            /* ---------- SAVE USER ID ---------- */

            sessionStorage.setItem(
                "userId",
                String(registerData.userId)
            );


            /* ---------- SEND OTP ---------- */

            console.log(
                "Sending verification OTP..."
            );


            const otpResponse =
                await fetch(
                    "/api/send-otp",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            email: email
                        })
                    }
                );


            const otpData =
                await otpResponse.json();


            if (
                !otpResponse.ok ||
                !otpData.success
            ) {

                alert(
                    otpData.message ||
                    "Account was created, but the verification email could not be sent."
                );

                return;
            }


            alert(
                "Verification code sent to your email!"
            );


            window.location.href =
                "verify.html";


        } catch (error) {

            console.error(
                "Signup error:",
                error
            );


            alert(
                "Could not connect to the JIS Campus server.\n\n" +
                "Please make sure the server is running."
            );

        }

    });

}


/* =====================================================
   RESEND OTP
===================================================== */

const resendCode =
    document.getElementById("resendCode");

if (resendCode) {

    resendCode.addEventListener("click", async (event) => {

        event.preventDefault();


        const email =
            sessionStorage.getItem("signupEmail");


        if (!email) {

            alert(
                "Your email session has expired. " +
                "Please sign up again."
            );

            return;
        }


        try {

            resendCode.textContent =
                "Sending...";

            resendCode.style.pointerEvents =
                "none";


            const response =
                await fetch(
                    "/api/send-otp",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            email: email
                        })
                    }
                );


            const data =
                await response.json();


            if (
                !response.ok ||
                !data.success
            ) {

                alert(
                    data.message ||
                    "Unable to resend verification code."
                );

                return;
            }


            alert(
                "A new verification code has been sent!"
            );


        } catch (error) {

            console.error(
                "Resend error:",
                error
            );


            alert(
                "Could not connect to the JIS Campus server."
            );


        } finally {

            resendCode.textContent =
                "Resend code";

            resendCode.style.pointerEvents =
                "auto";

        }

    });

}


/* =====================================================
   VERIFY OTP
===================================================== */

const verifyForm =
    document.getElementById("verifyForm");

if (verifyForm) {

    verifyForm.addEventListener("submit", async (event) => {

        event.preventDefault();


        const code =
            document
                .getElementById("verificationCode")
                ?.value.trim();

        const email =
            sessionStorage.getItem("signupEmail");


        /* ---------- VALIDATION ---------- */

        if (
            !code ||
            !/^\d{6}$/.test(code)
        ) {

            alert(
                "Please enter the 6-digit verification code."
            );

            return;
        }


        if (!email) {

            alert(
                "Your signup session has expired. " +
                "Please start the signup process again."
            );

            window.location.href =
                "signup.html";

            return;
        }


        /* ---------- VERIFY WITH SERVER ---------- */

        try {

            console.log(
                "Verifying OTP..."
            );


            const response =
                await fetch(
                    "/api/verify-otp",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            email: email,
                            otp: code
                        })
                    }
                );


            const data =
                await response.json();


            console.log(
                "OTP verification response:",
                response.status
            );


            if (
                !response.ok ||
                !data.success
            ) {

                alert(
                    data.message ||
                    "Verification failed."
                );

                return;
            }


            /* ---------- VERIFIED ---------- */

            sessionStorage.setItem(
                "emailVerified",
                "true"
            );


            alert(
                "Email verified successfully!"
            );


            window.location.href =
                "profile-setup.html";


        } catch (error) {

            console.error(
                "OTP verification error:",
                error
            );


            alert(
                "Could not connect to the JIS Campus server."
            );

        }

    });

}


/* =====================================================
   PROFILE SETUP
===================================================== */

const profileForm =
    document.getElementById("profileForm");

if (profileForm) {

    profileForm.addEventListener("submit", async (event) => {

        event.preventDefault();


        const fullName =
            document
                .getElementById("fullName")
                ?.value.trim();

        const department =
            document
                .getElementById("department")
                ?.value;

        const course =
            document
                .getElementById("course")
                ?.value;

        const semester =
            document
                .getElementById("semester")
                ?.value;

        const section =
            document
                .getElementById("section")
                ?.value.trim();

        const bio =
            document
                .getElementById("bio")
                ?.value.trim();


        /* ---------- VALIDATION ---------- */

        if (
            !fullName ||
            !department ||
            !course ||
            !semester ||
            !section
        ) {

            alert(
                "Please complete all required fields."
            );

            return;
        }


        /* ---------- GET REGISTERED USER ---------- */

        const userId =
            sessionStorage.getItem("userId");


        if (!userId) {

            alert(
                "Your registration session has expired. " +
                "Please sign up again."
            );

            window.location.href =
                "signup.html";

            return;
        }


        /* ---------- SAVE PROFILE TO DATABASE ---------- */

        try {

            const response =
                await fetch(
                    "/api/profile-setup",
                    {
                        method: "PATCH",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({

                            userId: userId,

                            fullName: fullName,

                            department: department,

                            course: course,

                            semester: semester,

                            section: section,

                            bio: bio

                        })
                    }
                );


            const data =
                await response.json();


            if (
                !response.ok ||
                !data.success
            ) {

                alert(
                    data.message ||
                    "Failed to save your profile."
                );

                return;
            }


            /* ---------- KEEP LOCAL SESSION DATA ---------- */

            sessionStorage.setItem(
                "profileFullName",
                fullName
            );

            sessionStorage.setItem(
                "profileDepartment",
                department
            );

            sessionStorage.setItem(
                "profileCourse",
                course
            );

            sessionStorage.setItem(
                "profileSemester",
                semester
            );

            sessionStorage.setItem(
                "profileSection",
                section
            );

            sessionStorage.setItem(
                "profileBio",
                bio || ""
            );

            sessionStorage.setItem(
                "accountStatus",
                "pending"
            );


            /* ---------- SUCCESS ---------- */

            alert(
                "Profile submitted successfully!\n\n" +
                "Your account is now waiting for administrator verification."
            );


            window.location.href =
                "../index.html";


        } catch (error) {

            console.error(
                "Profile setup error:",
                error
            );


            alert(
                "Could not connect to the server. " +
                "Please make sure the JIS Campus server is running."
            );

        }

    });

}


/* =====================================================
   LOGIN
===================================================== */

const loginForm =
    document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();


        const email =
            document
                .getElementById("email")
                ?.value.trim();

        const password =
            document
                .getElementById("password")
                ?.value;


        /* ---------- VALIDATION ---------- */

        if (!email || !password) {

            alert(
                "Please enter your email and password."
            );

            return;
        }


        /* ---------- LOGIN ---------- */

        try {

            console.log(
                "Logging into JIS Campus..."
            );


            const response =
                await fetch(
                    "/api/login",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            email: email,
                            password: password
                        })
                    }
                );


            const data =
                await response.json();


            console.log(
                "Login response:",
                response.status
            );


            /* ---------- LOGIN FAILED ---------- */

            if (
                !response.ok ||
                !data.success
            ) {

                alert(
                    data.message ||
                    "Login failed."
                );

                return;
            }


            /* =================================================
               SAVE USER SESSION
            ================================================= */

            sessionStorage.setItem(
                "userId",
                String(data.user.id)
            );

            sessionStorage.setItem(
                "userEmail",
                data.user.email
            );

            sessionStorage.setItem(
                "studentId",
                data.user.studentId
            );

            sessionStorage.setItem(
                "fullName",
                data.user.fullName || ""
            );

            sessionStorage.setItem(
                "department",
                data.user.department || ""
            );

            sessionStorage.setItem(
                "course",
                data.user.course || ""
            );

            sessionStorage.setItem(
                "semester",
                data.user.semester || ""
            );

            sessionStorage.setItem(
                "section",
                data.user.section || ""
            );

            sessionStorage.setItem(
                "bio",
                data.user.bio || ""
            );


            /* ---------- ADMIN STATUS ---------- */

            sessionStorage.setItem(
                "isAdmin",
                data.user.isAdmin
                    ? "true"
                    : "false"
            );


            sessionStorage.setItem(
                "loggedIn",
                "true"
            );


            /* =================================================
               ADMIN / STUDENT ROUTING
            ================================================= */

            if (data.user.isAdmin) {

                alert(
                    "Welcome back, Administrator!"
                );

                window.location.href =
                    "../index.html";

            } else {

                alert(
                    "Welcome to JIS Campus!"
                );

                window.location.href =
                    "../campus.html";

            }


        } catch (error) {

            console.error(
                "Login error:",
                error
            );


            alert(
                "Could not connect to the JIS Campus server.\n\n" +
                "Please make sure the server is running."
            );

        }

    });

}