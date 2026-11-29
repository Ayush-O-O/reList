import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";


// Firebase configuration

const firebaseConfig = {

  apiKey: "AIzaSyCx0FkuZTNVa6V6K47P7RKMfuoGFMpBwkc",

  authDomain: "relist-cff83.firebaseapp.com",

  projectId: "relist-cff83",

  storageBucket: "relist-cff83.firebasestorage.app",

  messagingSenderId: "416224819107",

  appId: "1:416224819107:web:90f24cc7dc66609ab00c16"

};


// Initialize Firebase

const app = initializeApp(firebaseConfig);


// Initialize Authentication

export const auth = getAuth(app);

export const db = getFirestore(app);
