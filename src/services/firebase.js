import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// TODO: Replace with your actual Firebase config keys
const firebaseConfig = {
    apiKey: "AIzaSyDxqeLH70dJScx8bLSJLOIH7PjbwWvVIFU",
    authDomain: "billing-467fd.firebaseapp.com",
    projectId: "billing-467fd",
    storageBucket: "billing-467fd.firebasestorage.app",
    messagingSenderId: "318820117739",
    appId: "1:318820117739:web:11b846ca997df839f5a2ae",
    measurementId: "G-ZYHF7FK0KS"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services
export const auth = getAuth(app);
export const db = getFirestore(app); // Note: variable name 'db' conflicts with local db.js but we will refactor imports
