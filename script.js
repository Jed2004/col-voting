// script.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import {
    getDatabase,
    ref,
    get,
    set,
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-database.js";

/* ------------------ FIREBASE CONFIG ------------------ */
const firebaseConfig = {
    apiKey: "AIzaSyAboG9Ejs8NfReO2AuS7gLSaXXboYlLqIw",
    authDomain: "voting-app-3cf68.firebaseapp.com",
    databaseURL: "https://voting-app-3cf68-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "voting-app-3cf68",
    storageBucket: "voting-app-3cf68.firebasestorage.app",
    messagingSenderId: "97205545273",
    appId: "1:97205545273:web:f560ce59c3fd862d1e20e8"
};
/* ------------------------------------------------------ */

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const db = getDatabase(app);

/* ---------- Candidates ---------- */
const candidates = ["Daniel", "Rochelle", "Euly", "Ryan", "Julia", "Anri", "Shamilla", "Kin"];

/* ---------- Detect which page ---------- */
const path = window.location.pathname.split("/").pop();
const isIndex = path === "" || path === "index.html";
const isVote = path === "vote.html";

/* ---------------- INDEX (Login Page) ---------------- */
if (isIndex) {
    const googleSignInBtn = document.getElementById("googleSignIn");
    const loginStatus = document.getElementById("loginStatus");

    googleSignInBtn.addEventListener("click", async () => {
        loginStatus.textContent = "Opening Google sign-in…";
        try {
            await signInWithPopup(auth, provider);
        } catch (err) {
            console.error("Sign-in error:", err);
            loginStatus.textContent = "Sign-in failed: " + (err.message || err.code);
        }
    });

    onAuthStateChanged(auth, (user) => {
        if (user) {
            window.location.href = "vote.html";
        } else {
            loginStatus.textContent = "";
        }
    });
}

/* ---------------- VOTING PAGE ---------------- */
if (isVote) {
    const userEmailEl = document.getElementById("userEmail");
    const votingForm = document.getElementById("votingForm");
    const selects = Array.from(document.querySelectorAll(".select-candidate"));
    const voteMessage = document.getElementById("voteMessage");
    const logoutBtn = document.getElementById("logoutBtn");

    // --- Populate candidate options ---
    function populateAll() {
        selects.forEach(select => {
            select.innerHTML = "<option value=''>-- Select Candidate --</option>";
            candidates.forEach(c => {
                const opt = document.createElement("option");
                opt.value = c;
                opt.textContent = c;
                select.appendChild(opt);
            });
        });
    }
    populateAll();

    // --- Disable already selected candidates ---
    function refreshOptions() {
        const chosen = selects.map(s => s.value).filter(v => v);
        selects.forEach(s => {
            const current = s.value;
            Array.from(s.options).forEach(opt => {
                if (!opt.value) return;
                const disabled = chosen.includes(opt.value) && opt.value !== current;
                opt.disabled = disabled;
                opt.hidden = disabled;
            });
        });
    }
    selects.forEach(s => s.addEventListener("change", refreshOptions));

    // --- Auth & vote check ---
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            window.location.href = "index.html";
            return;
        }

        userEmailEl.textContent = `Signed in as: ${user.email}`;

        try {
            const snap = await get(ref(db, `votes/${user.uid}`));
            if (snap.exists()) {
                // Already voted → redirect to results
                window.location.href = "results.html";
            } else {
                // Show voting form
                votingForm.style.display = "block";
                voteMessage.textContent = "";
            }
        } catch (err) {
            console.error("DB read error:", err);
            voteMessage.textContent = "Error checking vote status.";
        }
    });

    // --- Submit Vote ---
    votingForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const user = auth.currentUser;
        if (!user) {
            voteMessage.textContent = "Not authenticated.";
            return;
        }

        const data = {};
        let allSelected = true;

        selects.forEach(s => {
            const pos = s.parentElement.dataset.pos;
            const val = s.value;
            data[pos] = val;
            if (!val) allSelected = false;
        });

        if (!allSelected) {
            voteMessage.textContent = "Please select a candidate for every position.";
            return;
        }

        try {
            await set(ref(db, `votes/${user.uid}`), {
                voterEmail: user.email,
                submittedAt: Date.now(),
                choices: data
            });
            voteMessage.textContent = "✅ Your vote has been submitted. Redirecting to results...";
            setTimeout(() => window.location.href = "results.html", 2000);
        } catch (err) {
            console.error("Write error:", err);
            voteMessage.textContent = "Error submitting vote. Try again.";
        }
    });

    // --- Logout ---
    logoutBtn.addEventListener("click", async () => {
        await signOut(auth);
        window.location.href = "index.html";
    });
}
