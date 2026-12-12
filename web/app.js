const VERSES = [
  { ref: "John 3:16", text: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
    quiz: { q: "What does John 3:16 say God gave?", options: ["His only begotten Son", "The Law of Moses", "Rain from heaven"], answer: 0 } },
  { ref: "Psalm 23:1", text: "The LORD is my shepherd; I shall not want.",
    quiz: { q: "In Psalm 23:1, the LORD is compared to what?", options: ["A fortress", "A shepherd", "A river"], answer: 1 } },
  { ref: "Philippians 4:13", text: "I can do all things through Christ which strengtheneth me.",
    quiz: { q: "According to Philippians 4:13, through whom can we do all things?", options: ["Ourselves", "The church", "Christ"], answer: 2 } },
  { ref: "Proverbs 3:5", text: "Trust in the LORD with all thine heart; and lean not unto thine own understanding.",
    quiz: { q: "Proverbs 3:5 says not to lean on what?", options: ["Your own understanding", "Your friends", "Riches"], answer: 0 } },
  { ref: "Romans 8:28", text: "And we know that all things work together for good to them that love God, to them who are the called according to his purpose.",
    quiz: { q: "Romans 8:28 says all things work together for good to whom?", options: ["Everyone on earth", "Them that love God", "The apostles only"], answer: 1 } },
  { ref: "Isaiah 41:10", text: "Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness.",
    quiz: { q: "Isaiah 41:10 begins with which command?", options: ["Go ye therefore", "Fear thou not", "Be strong"], answer: 1 } },
  { ref: "Matthew 6:33", text: "But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.",
    quiz: { q: "Matthew 6:33 says to seek FIRST what?", options: ["The kingdom of God", "Your daily bread", "Wisdom"], answer: 0 } },
  { ref: "Psalm 119:105", text: "Thy word is a lamp unto my feet, and a light unto my path.",
    quiz: { q: "In Psalm 119:105, God's word is called a what?", options: ["Sword", "Shield", "Lamp"], answer: 2 } },
  { ref: "Joshua 1:9", text: "Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.",
    quiz: { q: "Joshua 1:9 repeats which phrase three times in various forms?", options: ["Be strong", "Give thanks", "Praise the LORD"], answer: 0 } },
  { ref: "Jeremiah 29:11", text: "For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.",
    quiz: { q: "Jeremiah 29:11 describes God's thoughts toward you as thoughts of what?", options: ["Judgment", "Peace", "Mystery"], answer: 1 } }
];

const FILLER = new Set(["a", "an", "the", "and", "of", "uh", "um", "er", "ah", "so", "to", "o"]);
const REQUIRED_FRACTION = 0.8;
const NIGHT_SESSION = "21:30";

const $ = (id) => document.getElementById(id);

const screens = { onboarding: $("onboarding"), home: $("home"), session: $("session") };

const storage = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  },
  set(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
};

let user = storage.get("sw_user", null);
let sessionActive = false;
let sessionMode = null;
let currentVerseIdx = 0;
let sessionReason = "manual";
let stream = null;
let capturedPhoto = null;

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => el.classList.toggle("hidden", key !== name));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    setTimeout(() => ctx.close(), 600);
  } catch {}
}

function requestFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenElement && el.requestFullscreen) {
    el.requestFullscreen().catch(() => {});
  }
}

function exitFullscreen() {
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
}

function updateCloseGuard() {
  window.onbeforeunload = sessionActive
    ? (e) => { e.preventDefault(); e.returnValue = ""; return ""; }
    : null;
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && sessionActive) {
    $("nag").classList.remove("hidden");
    beep();
  }
});

$("nagBack").addEventListener("click", () => $("nag").classList.add("hidden"));

const OB_STEPS = 5;
let obStep = 0;
let obTimesList = [];
let obName = "";
let obConsistent = null;
let obCloser = null;

function showObStep(n) {
  obStep = n;
  document.querySelectorAll(".onboard-step").forEach(el => {
    el.classList.toggle("hidden", Number(el.dataset.step) !== n);
  });
}

function renderObTimes() {
  const box = $("obTimes");
  box.innerHTML = "";
  obTimesList.sort().forEach(t => {
    const chip = document.createElement("span");
    chip.className = "time-chip";
    chip.textContent = "🕒 " + t + "  ✕";
    chip.title = "Click to remove";
    chip.addEventListener("click", () => {
      obTimesList = obTimesList.filter(x => x !== t);
      renderObTimes();
    });
    box.appendChild(chip);
  });
  if (!obTimesList.length) box.innerHTML = '<span class="small muted">No times yet — add at least one.</span>';
}

$("obNameNext").addEventListener("click", () => {
  const name = $("obName").value.trim();
  if (!name) { $("obName").focus(); return; }
  obName = name;
  showObStep(1);
});

document.querySelectorAll("[data-consistent]").forEach(btn => {
  btn.addEventListener("click", () => {
    obConsistent = btn.dataset.consistent;
    showObStep(2);
  });
});

document.querySelectorAll("[data-closer]").forEach(btn => {
  btn.addEventListener("click", () => {
    obCloser = btn.dataset.closer;
    showObStep(3);
  });
});

$("obAccept").addEventListener("change", (e) => {
  $("obWarningNext").disabled = !e.target.checked;
});

$("obWarningNext").addEventListener("click", () => {
  obTimesList = [];
  renderObTimes();
  showObStep(4);
  if (Notification && Notification.permission === "default") Notification.requestPermission();
});

$("obAddTime").addEventListener("click", () => {
  const t = $("obTimeInput").value;
  if (t && !obTimesList.includes(t)) obTimesList.push(t);
  renderObTimes();
});

$("obFinish").addEventListener("click", () => {
  if (!obTimesList.length) { $("obTimeInput").focus(); return; }
  if ($("obNight").checked && !obTimesList.includes(NIGHT_SESSION)) obTimesList.push(NIGHT_SESSION);
  user = {
    name: obName,
    consistent: obConsistent,
    closer: obCloser,
    acceptedWarning: true,
    times: obTimesList,
    night: $("obNight").checked,
    createdAt: Date.now()
  };
  storage.set("sw_user", user);
  storage.set("sw_friends", defaultFriends());
  startHome();
});

function defaultFriends() {
  return [
    { name: "Grace M.", streak: 12 },
    { name: "Daniel K.", streak: 7 },
    { name: "Ruth A.", streak: 4 }
  ];
}

function greeting() {
  const h = new Date().getHours();
  const part = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return `${part}, ${user.name}. Stay faithful.`;
}

function sessionsDoneToday() {
  return storage.get("sw_sessions", {})[todayKey()] || [];
}

function markSessionDone() {
  const all = storage.get("sw_sessions", {});
  const done = all[todayKey()] || [];
  if (sessionReason !== "manual" && !done.includes(sessionReason)) done.push(sessionReason);
  all[todayKey()] = done;
  storage.set("sw_sessions", all);
}

function sessionsLeftToday() {
  return user.times.filter(t => !sessionsDoneToday().includes(t)).length;
}

function nextScheduled() {
  const now = new Date();
  const candidates = user.times.map(t => {
    const [h, m] = t.split(":").map(Number);
    const d = new Date(now);
    d.setHours(h, m, 0, 0);
    if (d <= now || sessionsDoneToday().includes(t)) d.setDate(d.getDate() + 1);
    return d;
  });
  return candidates.sort((a, b) => a - b)[0] || null;
}

function renderHome() {
  $("homeGreeting").textContent = greeting();
  $("streak").textContent = storage.get("sw_streak", 0);
  $("total").textContent = storage.get("sw_total", 0);
  $("todayLeft").textContent = sessionsLeftToday();
  const next = nextScheduled();
  $("nextSessionTime").textContent = next
    ? next.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "—";
  renderLeaderboard();
}

function renderLeaderboard() {
  const friends = storage.get("sw_friends", []);
  const mine = { name: user.name + " (you)", streak: storage.get("sw_streak", 0), me: true };
  const rows = [...friends, mine].sort((a, b) => b.streak - a.streak);
  const list = $("leaderboard");
  list.innerHTML = "";
  rows.forEach((f, i) => {
    const li = document.createElement("li");
    li.className = f.me ? "me" : "";
    li.innerHTML = `<span><span class="rank">#${i + 1}</span>${escapeHtml(f.name)}</span><span class="streak">🔥 ${f.streak}</span>`;
    list.appendChild(li);
  });
}

function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

$("addFriend").addEventListener("click", () => {
  const name = $("friendName").value.trim();
  if (!name) return;
  const friends = storage.get("sw_friends", []);
  if (!friends.some(f => f.name.toLowerCase() === name.toLowerCase())) {
    friends.push({ name, streak: 0 });
    storage.set("sw_friends", friends);
  }
  $("friendName").value = "";
  renderLeaderboard();
});

$("startNow").addEventListener("click", () => startSession("manual"));

function checkSchedule() {
  if (!user || sessionActive) return;
  const now = new Date();
  const hhmm = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  if (user.times.includes(hhmm) && !sessionsDoneToday().includes(hhmm)) {
    startSession(hhmm);
  }
}

function startSession(reason) {
  sessionActive = true;
  sessionReason = reason;
  sessionMode = null;
  currentVerseIdx = Math.floor(Math.random() * VERSES.length);
  showScreen("session");
  showSessStep("sessCapture");
  requestFullscreen();
  updateCloseGuard();
  beep();
  if (reason === "manual") notifyUser("SpeakWord session started", "Keep your commitment.");
  loadCaptureStep();
}

function showSessStep(id) {
  ["sessCapture", "sessRead", "sessQuiz", "sessDone"].forEach(s => $(s).classList.toggle("hidden", s !== id));
}

function loadCaptureStep() {
  const verse = VERSES[currentVerseIdx];
  $("sessRef").textContent = verse.ref;
  $("sessPreview").textContent = "“" + verse.text + "”";
  $("noBibleCheck").checked = false;
  $("readOnScreenBtn").disabled = true;
  stopCamera();
  $("cameraArea").classList.add("hidden");
  $("photoPreview").classList.add("hidden");
  $("photoStartControls").classList.remove("hidden");
  capturedPhoto = null;
}

$("openCamBtn").addEventListener("click", async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    $("camera").srcObject = stream;
    $("photoStartControls").classList.add("hidden");
    $("cameraArea").classList.remove("hidden");
  } catch {
    alert("Camera access denied. You can tick 'I don't have my physical Bible' to read on screen instead.");
  }
});

$("snapBtn").addEventListener("click", () => {
  const video = $("camera");
  if (!video.videoWidth) return;
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);
  capturedPhoto = canvas.toDataURL("image/jpeg", 0.8);
  $("photoImg").src = capturedPhoto;
  $("cameraArea").classList.add("hidden");
  $("photoPreview").classList.remove("hidden");
});

$("retakeBtn").addEventListener("click", () => {
  $("photoPreview").classList.add("hidden");
  $("cameraArea").classList.remove("hidden");
});

$("usePhotoBtn").addEventListener("click", () => {
  stopCamera();
  startReadStep(true);
});

$("noBibleCheck").addEventListener("change", (e) => {
  $("readOnScreenBtn").disabled = !e.target.checked;
});

$("readOnScreenBtn").addEventListener("click", () => {
  stopCamera();
  startReadStep(false);
});

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let listening = false;
let readCompleted = false;
let words = [];
let spokenIdx = 0;

function startReadStep(photoTaken) {
  sessionMode = photoTaken ? "photo" : "onscreen";
  showSessStep("sessRead");
  const verse = VERSES[currentVerseIdx];
  $("readTitle").textContent = photoTaken
    ? "Now say it out loud too"
    : "Read the verse on screen — out loud";
  $("reference").textContent = verse.ref;
  $("verseText").innerHTML = "";
  words = verse.text.split(/\s+/);
  words.forEach((w, i) => {
    const span = document.createElement("span");
    span.className = "word" + (i === 0 ? " current" : "");
    span.textContent = w + " ";
    $("verseText").appendChild(span);
  });
  spokenIdx = 0;
  readCompleted = false;
  $("verseCard").classList.remove("complete");
  $("progressBar").style.width = "0%";
  $("micBtn").disabled = false;
  $("micBtn").textContent = "🎙️ Start reading";
  $("status").textContent = SpeechRecognition
    ? "Press the microphone and read the verse aloud."
    : "Use the timer below to read it aloud.";
  if (!SpeechRecognition) $("fallback").classList.remove("hidden");
}

function updateProgress() {
  const spans = $("verseText").querySelectorAll(".word");
  spans.forEach((span, i) => {
    span.classList.toggle("read", i < spokenIdx);
    span.classList.toggle("current", i === spokenIdx);
  });
  $("progressBar").style.width = Math.min(100, (spokenIdx / words.length) * 100) + "%";
}

function normalize(w) {
  return w.toLowerCase().replace(/[^a-z']/g, "").replace(/'/g, "");
}

function wordMatches(spoken, expected) {
  const s = normalize(spoken);
  const e = normalize(expected);
  if (!s || !e) return false;
  if (s === e) return true;
  if (s.startsWith(e) || e.startsWith(s)) return Math.min(s.length, e.length) >= 3;
  if (e.length > 3 && s.length > 3) {
    let diff = 0;
    for (let i = 0; i < Math.max(s.length, e.length); i++) if (s[i] !== e[i]) diff++;
    return diff <= Math.floor(e.length / 4);
  }
  return false;
}

function handleSpoken(transcript) {
  if (readCompleted) return;
  for (const w of transcript.split(/\s+/)) {
    if (spokenIdx >= words.length) break;
    if (FILLER.has(normalize(w))) continue;
    if (wordMatches(w, words[spokenIdx])) { spokenIdx++; continue; }
    for (let look = 1; look <= 3 && spokenIdx + look < words.length; look++) {
      if (wordMatches(w, words[spokenIdx + look])) { spokenIdx += look + 1; break; }
    }
  }
  updateProgress();
  if (!readCompleted && spokenIdx / words.length >= REQUIRED_FRACTION) completeRead();
}

function startListening() {
  if (!SpeechRecognition || readCompleted) return;
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.onresult = (event) => {
    let transcript = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript + " ";
    }
    handleSpoken(transcript);
  };
  recognition.onerror = (event) => {
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      $("status").textContent = "Microphone denied. Use the 10s honor timer below.";
    } else if (event.error === "no-speech") {
      $("status").textContent = "I didn't hear anything — speak up a little.";
    }
  };
  recognition.onend = () => {
    if (listening && !readCompleted) {
      try { recognition.start(); } catch { listening = false; }
    }
  };
  try {
    recognition.start();
    listening = true;
    $("micBtn").textContent = "🔴 Listening… read aloud";
    $("micBtn").classList.add("listening");
    $("status").textContent = `Reading — start with: "${words[0]}"`;
  } catch {
    $("status").textContent = "Could not start the microphone.";
  }
}

function stopListening() {
  listening = false;
  if (recognition) {
    recognition.onend = null;
    try { recognition.stop(); } catch {}
    recognition = null;
  }
  $("micBtn").classList.remove("listening");
}

$("micBtn").addEventListener("click", () => {
  if (listening) {
    stopListening();
    $("micBtn").textContent = "🎙️ Resume reading";
    $("status").textContent = "Paused. Press to keep reading.";
  } else {
    startListening();
  }
});

$("honorBtn").addEventListener("click", () => {
  const btn = $("honorBtn");
  btn.disabled = true;
  let seconds = 10;
  btn.textContent = `⏳ Read aloud now… ${seconds}s`;
  const tick = setInterval(() => {
    seconds--;
    btn.textContent = `⏳ Read aloud now… ${seconds}s`;
    if (seconds <= 0) {
      clearInterval(tick);
      btn.disabled = false;
      btn.textContent = "⏱️ Start 10s read-aloud timer";
      spokenIdx = words.length;
      updateProgress();
      completeRead();
    }
  }, 1000);
});

function completeRead() {
  if (readCompleted) return;
  readCompleted = true;
  stopListening();
  $("verseCard").classList.add("complete");
  $("progressBar").style.width = "100%";
  $("verseText").querySelectorAll(".word").forEach(span => {
    span.classList.add("read");
    span.classList.remove("current");
  });
  $("status").textContent = "Well read.";
  setTimeout(loadQuiz, 700);
}

function loadQuiz() {
  showSessStep("sessQuiz");
  const quiz = VERSES[currentVerseIdx].quiz;
  $("quizQuestion").textContent = quiz.q;
  $("quizStatus").textContent = "";
  const box = $("quizOptions");
  box.innerHTML = "";
  quiz.options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "btn option";
    btn.textContent = opt;
    btn.addEventListener("click", () => answerQuiz(btn, i === quiz.answer));
    box.appendChild(btn);
  });
}

function answerQuiz(btn, correct) {
  if (correct) {
    btn.classList.add("correct");
    $("quizStatus").textContent = "Correct. You may go.";
    setTimeout(finishSession, 900);
  } else {
    btn.classList.add("wrong");
    btn.disabled = true;
    $("quizStatus").textContent = "Wrong — re-read the verse and try again.";
  }
}

function finishSession() {
  sessionActive = false;
  updateCloseGuard();
  exitFullscreen();
  markSessionDone();
  const total = storage.get("sw_total", 0) + 1;
  storage.set("sw_total", total);
  const today = new Date().toDateString();
  const streak = storage.get("sw_streak", { last: null, count: 0 });
  if (streak.last !== today) {
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    streak.count = streak.last === yesterday ? streak.count + 1 : 1;
    streak.last = today;
    storage.set("sw_streak", streak);
  }
  notifyUser("Session complete 🔥", `Streak: ${streak.count} day(s). See you at the next time.`);
  showScreen("home");
  renderHome();
}

$("doneBtn").addEventListener("click", () => {
  showScreen("home");
  renderHome();
});

function notifyUser(title, body) {
  if (window.Notification && Notification.permission === "granted") {
    try { new Notification(title, { body }); } catch {}
  }
}

setInterval(checkSchedule, 15000);
setInterval(() => {
  if (!sessionActive && screens.home && !$("home").classList.contains("hidden")) renderHome();
}, 30000);

if (user && user.acceptedWarning) {
  startHome();
} else {
  showObStep(0);
}

function startHome() {
  showScreen("home");
  renderHome();
  if (Notification && Notification.permission === "default") Notification.requestPermission();
}
