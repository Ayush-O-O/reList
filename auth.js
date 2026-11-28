
import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


// CHECK FIREBASE CONNECTION

console.log("Firebase auth.js loaded!");
console.log("Firebase connected:", !!auth);


// DISPLAY MESSAGE FUNCTION

function showMessage(message, type) {

    const messageBox = document.getElementById("formMessage");

    messageBox.textContent = message;
    messageBox.className = "form-message " + type;

}


// ======================================
// SIGN UP FORM
// ======================================

const signupForm = document.getElementById("signupForm");

console.log("Signup form found:", !!signupForm);


if (signupForm) {

    signupForm.addEventListener("submit", function(event) {

        // Stop page refresh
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


        // CREATE FIREBASE ACCOUNT

        createUserWithEmailAndPassword(auth, email, password)

            .then(function(userCredential) {

                // Get registered user
                const user = userCredential.user;


                // Save name in Firebase Authentication
                return updateProfile(user, {

                    displayName: name

                }).then(function() {


                    // SAVE USER PROFILE IN FIRESTORE

                    return setDoc(doc(db, "users", user.uid), {

                        uid: user.uid,
                        name: name,
                        email: email,
                        createdAt: serverTimestamp()

                    });

                });

            })


            // SUCCESS MESSAGE

           .then(function() {

    window.location.href = "marketplace.html";

})

            // ERROR HANDLING

            .catch(function(error) {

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

            });

    });

} // END SIGNUP FORM



// ======================================
// LOGIN FORM
// ======================================

const loginForm = document.getElementById("loginForm");


if (loginForm) {

    loginForm.addEventListener("submit", function(event) {

        // Stop page refresh
        event.preventDefault();


        // Validate form
        if (!loginForm.checkValidity()) {

            loginForm.reportValidity();
            return;

        }


        // Get login details
        const email = document.getElementById("loginEmail").value.trim();

        const password = document.getElementById("loginPassword").value;


        // SIGN IN WITH FIREBASE

        signInWithEmailAndPassword(auth, email, password)

            .then(function(userCredential) {

    window.location.href = "marketplace.html";

})



            // ERROR HANDLING

            .catch(function(error) {

                console.log(error);

                showMessage(
                    "Invalid email or password. Please try again.",
                    "error"
                );

            });

    });

} // END LOGIN FORM
