import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-database.js";
import { getAuth, signOut } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAboG9Ejs8NfReO2AuS7gLSaXXboYlLqIw",
  authDomain: "voting-app-3cf68.firebaseapp.com",
  databaseURL: "https://voting-app-3cf68-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "voting-app-3cf68",
  storageBucket: "voting-app-3cf68.firebasestorage.app",
  messagingSenderId: "97205545273",
  appId: "1:97205545273:web:f560ce59c3fd862d1e20e8"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

const resultsDiv = document.getElementById("results");
const logoutBtn = document.getElementById("logoutBtn");

// Logout button
logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

// Fixed position order
const positions = [
  "Chairman",
  "Vice-Chairman",
  "Secretariat",
  "1st Finance",
  "2nd Finance",
  "Information",
  "Special Projects",
  "Ways and Means"
];

// Listen for live vote updates
onValue(ref(db, "votes"), (snapshot) => {
  const votes = snapshot.val() || {};
  const counts = {};

  // Count votes
  Object.values(votes).forEach(entry => {
    const choices = entry.choices || {};
    Object.entries(choices).forEach(([position, candidate]) => {
      if (!counts[position]) counts[position] = {};
      if (!counts[position][candidate]) counts[position][candidate] = 0;
      counts[position][candidate]++;
    });
  });

  // Display results by defined order
  resultsDiv.innerHTML = "";

  positions.forEach(position => {
    const candidatesObj = counts[position] || {};
    const entries = Object.entries(candidatesObj);

    const section = document.createElement("div");
    section.innerHTML = `<h3>${position}</h3>`;

    if (entries.length === 0) {
      section.innerHTML += `<p>No votes yet.</p>`;
    } else {
      const top3 = entries.sort((a, b) => b[1] - a[1]).slice(0, 3);
      const listHtml = top3
        .map(([name, cnt], i) => `<li>${i + 1}. ${name} — ${cnt} vote${cnt > 1 ? "s" : ""}</li>`)
        .join("");
      section.innerHTML += `<ul>${listHtml}</ul>`;
    }

    resultsDiv.appendChild(section);
  });
});
