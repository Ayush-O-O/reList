
import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile,
    sendEmailVerification,
    reload,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


// ======================================
// DISPLAY MESSAGE FUNCTION
// ======================================

function showMessage(message, type) {

    const messageBox = document.getElementById("formMessage");

    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.className = "form-message " + type;

}


// ======================================
// SIGN UP FORM
// ======================================

const signupForm = document.getElementById("signupForm");

if (signupForm) {

    signupForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        // Validate HTML form fields

        if (!signupForm.checkValidity()) {

            signupForm.reportValidity();
            return;

        }

        // Get form values

        const name = document.getElementById("fullName").value.trim();

        const email = document.getElementById("signupEmail").value.trim();

        const password = document.getElementById("signupPassword").value;

        const confirmPassword = document.getElementById("confirmPassword").value;


        // Check password match

        if (password !== confirmPassword) {

            showMessage("Passwords do not match!", "error");
            return;

        }


        try {

            // CREATE FIREBASE ACCOUNT

            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = userCredential.user;


            // SAVE NAME IN FIREBASE AUTHENTICATION

            await updateProfile(user, {
                displayName: name
            });


            // SAVE USER PROFILE IN FIRESTORE

            await setDoc(doc(db, "users", user.uid), {

                uid: user.uid,
                name: name,
                email: email,
                createdAt: serverTimestamp()

            });


            // SEND VERIFICATION EMAIL

            try {

                await sendEmailVerification(user);

            }

            catch (verificationError) {

                console.log("Verification email error:", verificationError);

                await signOut(auth);

                showMessage(
                    "Account created, but verification email could not be sent. Please try logging in to request another link.",
                    "error"
                );

                return;

            }


            // SIGN OUT UNTIL EMAIL IS VERIFIED

            await signOut(auth);


            // SUCCESS MESSAGE

            showMessage(
                "Account created! A verification link has been sent to " +
                email +
                ". Please verify your email before logging in.",
                "success"
            );

            signupForm.reset();

        }


        // ERROR HANDLING

        catch (error) {

            console.log(error);

            if (error.code === "auth/email-already-in-use") {

                showMessage(
                    "This email is already registered.",
                    "error"
                );

            }

            else if (error.code === "auth/weak-password") {

                showMessage(
                    "Please choose a stronger password.",
                    "error"
                );

            }

            else if (error.code === "auth/invalid-email") {

                showMessage(
                    "Please enter a valid email address.",
                    "error"
                );

            }

            else if (error.code === "permission-denied") {

                showMessage(
                    "Database permission denied. Check Firestore rules.",
                    "error"
                );

            }

            else {

                showMessage(
                    "Registration failed. Please try again.",
                    "error"
                );

            }

        }

    });

}


// ======================================
// LOGIN FORM
// ======================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();


        // Validate form

        if (!loginForm.checkValidity()) {

            loginForm.reportValidity();
            return;

        }


        // Get login details

        const email = document.getElementById("loginEmail").value.trim();

        const password = document.getElementById("loginPassword").value;


        try {

            // SIGN IN WITH FIREBASE

            const userCredential = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = userCredential.user;


            // REFRESH USER INFORMATION

            await reload(user);


            // CHECK EMAIL VERIFICATION

            if (!user.emailVerified) {

                let message;


                // SEND ANOTHER VERIFICATION EMAIL

                try {

                    await sendEmailVerification(user);

                    message =
                        "Your email is not verified yet. We sent a new verification link to " +
                        email +
                        ". Please check your inbox and spam folder.";

                }

                catch (verificationError) {

                    console.log("Verification resend error:", verificationError);

                    if (verificationError.code === "auth/too-many-requests") {

                        message =
                            "Too many verification requests. Please wait and check your inbox.";

                    }

                    else {

                        message =
                            "Your email is not verified. Please check your inbox for the verification link.";

                    }

                }


                // DO NOT ALLOW UNVERIFIED LOGIN

                await signOut(auth);

                showMessage(message, "error");

                return;

            }


            // REFRESH TOKEN SO FIRESTORE RECEIVES UPDATED
            // EMAIL VERIFICATION STATUS

            await user.getIdToken(true);


            // VERIFIED USER - OPEN MARKETPLACE

            window.location.href = "marketplace.html";

        }


        // ERROR HANDLING

        catch (error) {

            console.log(error);

            if (error.code === "auth/too-many-requests") {

                showMessage(
                    "Too many attempts. Please try again later.",
                    "error"
                );

            }

            else if (error.code === "auth/network-request-failed") {

                showMessage(
                    "Network error. Please check your internet connection.",
                    "error"
                );

            }

            else {

                showMessage(
                    "Invalid email or password. Please try again.",
                    "error"
                );

            }

        }

    });

}
