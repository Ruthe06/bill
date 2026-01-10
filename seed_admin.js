import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyDxqeLH70dJScx8bLSJLOIH7PjbwWvVIFU",
    authDomain: "billing-467fd.firebaseapp.com",
    projectId: "billing-467fd",
    storageBucket: "billing-467fd.firebasestorage.app",
    messagingSenderId: "318820117739",
    appId: "1:318820117739:web:11b846ca997df839f5a2ae",
    measurementId: "G-ZYHF7FK0KS"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const seed = async () => {
    const email = "admin@bii.com";
    const password = "admin123";

    console.log("Attempting to sign in admin...");
    try {
        await signInWithEmailAndPassword(auth, email, password);
        console.log("SUCCESS: Admin user already exists. Login successful.");
    } catch (e) {
        if (e.code === 'auth/invalid-credential' || e.code === 'auth/user-not-found' || e.code === 'auth/wrong-password') {
            console.log(`Login failed (${e.code}). Attempting to create user...`);
            try {
                const cred = await createUserWithEmailAndPassword(auth, email, password);
                console.log("Admin Authentication User Created.");

                await setDoc(doc(db, "users", cred.user.uid), {
                    username: 'admin',
                    role: 'admin',
                    createdAt: new Date().toISOString()
                });
                console.log("SUCCESS: Admin Firestore Profile Created.");
            } catch (createError) {
                console.error("FAILED to create admin:", createError.code, createError.message);
            }
        } else {
            console.error("Unexpected error:", e.code, e.message);
        }
    }
    process.exit(0);
};

seed();
