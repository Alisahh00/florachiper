export function spawnParticles(fxLayer, x, y, color, count = 12) {
  if (!fxLayer) return;
  for (let i = 0; i < count; i++) {
    const el = document.createElement("span");
    el.className = "fx-particle";
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 28 + Math.random() * 44;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.background = color;
    el.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    el.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
    fxLayer.appendChild(el);
    el.addEventListener("animationend", () => el.remove(), { once: true });
  }
}

export function animateTieBouquet(renderFn, durationMs = 650) {
  const start = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - start) / durationMs);
    const ease = 1 - Math.pow(1 - t, 3);
    renderFn(ease);
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

let wiltTimer = null;

export function triggerWiltedBouquetOverlay(durationMs = 3400) {
  const frame = document.querySelector(".canvas-frame");
  const overlay = document.getElementById("wiltOverlay");
  if (!overlay) return;

  clearTimeout(wiltTimer);
  overlay.querySelectorAll(".wilt-petal").forEach((el) => el.remove());

  overlay.classList.remove("hidden", "is-active");
  frame?.classList.remove("is-wilted");
  void overlay.offsetWidth;
  overlay.classList.add("is-active");
  frame?.classList.add("is-wilted");

  const count = 26;
  for (let i = 0; i < count; i++) {
    const petal = document.createElement("span");
    petal.className = "wilt-petal";
    const pw = 12 + Math.random() * 10;
    const ph = 18 + Math.random() * 12;
    petal.style.left = `${2 + Math.random() * 96}%`;
    petal.style.setProperty("--pw", `${pw.toFixed(1)}px`);
    petal.style.setProperty("--ph", `${ph.toFixed(1)}px`);
    petal.style.setProperty("--rot0", `${(Math.random() * 120 - 60).toFixed(1)}deg`);
    petal.style.setProperty("--drift", `${((Math.random() - 0.5) * 160).toFixed(1)}px`);
    petal.style.setProperty("--dur", `${(2.8 + Math.random() * 1.6).toFixed(2)}s`);
    petal.style.setProperty("--delay", `${(Math.random() * 0.9).toFixed(2)}s`);
    overlay.appendChild(petal);
  }

  wiltTimer = setTimeout(() => {
    frame?.classList.remove("is-wilted");
    overlay.classList.remove("is-active");
    overlay.classList.add("hidden");
    overlay.querySelectorAll(".wilt-petal").forEach((el) => el.remove());
  }, durationMs);
}

export function clearWiltedBouquetOverlay() {
  const frame = document.querySelector(".canvas-frame");
  const overlay = document.getElementById("wiltOverlay");
  clearTimeout(wiltTimer);
  frame?.classList.remove("is-wilted");
  if (overlay) {
    overlay.classList.remove("is-active");
    overlay.classList.add("hidden");
    overlay.querySelectorAll(".wilt-petal").forEach((el) => el.remove());
  }
}

/* ===== Letter Modal: Envelope -> Dismiss -> Fit-Content Parchment Sheet ===== */
let hideEnvelopeTimer = null;
let letterListenersBound = false;

function getLetterElements() {
  return {
    stage: document.getElementById("letterStage"),
    envelope: document.getElementById("letterEnvelope"),
    paper: document.getElementById("letterPaper"),
    text: document.getElementById("letterText"),
    sparkles: document.getElementById("envSparkles"),
    closeBtn: document.getElementById("closeLetterBtn"),
  };
}

function populateEnvelopeSparkles(sparklesEl) {
  if (!sparklesEl) return;
  sparklesEl.innerHTML = "";

  const stars = [
    { left: "12%", top: "14%", size: "18px", dur: "2.1s", delay: "0.1s" },
    { left: "84%", top: "18%", size: "22px", dur: "2.4s", delay: "0.5s" },
    { left: "22%", top: "68%", size: "14px", dur: "1.9s", delay: "0.8s" },
    { left: "78%", top: "64%", size: "16px", dur: "2.3s", delay: "0.3s" },
  ];
  for (const s of stars) {
    const el = document.createElement("span");
    el.className = "fx-star";
    el.style.left = s.left;
    el.style.top = s.top;
    el.style.setProperty("--size", s.size);
    el.style.setProperty("--dur", s.dur);
    el.style.setProperty("--delay", s.delay);
    sparklesEl.appendChild(el);
  }

  for (let i = 0; i < 6; i++) {
    const dot = document.createElement("span");
    dot.className = "fx-dot-spark";
    dot.style.left = `${14 + Math.random() * 72}%`;
    dot.style.top = `${16 + Math.random() * 64}%`;
    dot.style.setProperty("--size", `${6 + Math.random() * 6}px`);
    dot.style.setProperty("--dur", `${(1.8 + Math.random() * 1.2).toFixed(2)}s`);
    dot.style.setProperty("--delay", `${(Math.random() * 0.9).toFixed(2)}s`);
    sparklesEl.appendChild(dot);
  }

  for (let i = 0; i < 3; i++) {
    const leaf = document.createElement("span");
    leaf.className = "fx-falling-leaf";
    leaf.style.left = `${20 + i * 28}%`;
    leaf.style.setProperty("--drift", `${((Math.random() - 0.5) * 70).toFixed(1)}px`);
    leaf.style.setProperty("--dur", `${(3.1 + Math.random() * 1.1).toFixed(2)}s`);
    leaf.style.setProperty("--delay", `${(i * 0.55).toFixed(2)}s`);
    sparklesEl.appendChild(leaf);
  }
}

function bindLetterListenersOnce() {
  if (letterListenersBound) return;
  const { stage, envelope, closeBtn } = getLetterElements();
  if (!stage || !envelope) return;

  envelope.addEventListener("click", revealLetterSheet);
  envelope.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      revealLetterSheet();
    }
  });

  closeBtn?.addEventListener("click", closeLetterStage);
  stage.querySelectorAll('[data-close-letter="true"]').forEach((el) => {
    el.addEventListener("click", closeLetterStage);
  });

  letterListenersBound = true;
}

export function revealLetterSheet() {
  const { envelope, paper } = getLetterElements();
  if (!envelope || !paper || envelope.classList.contains("is-hidden")) return;

  clearTimeout(hideEnvelopeTimer);
  envelope.classList.add("is-open", "is-hidden");

  hideEnvelopeTimer = setTimeout(() => {
    envelope.classList.add("hidden");
    paper.classList.remove("hidden");
    paper.scrollTop = 0;
  }, 220);
}

export function showLetterEnvelope(plaintext) {
  bindLetterListenersOnce();
  const { stage, envelope, paper, text, sparkles } = getLetterElements();
  if (!stage || !envelope || !paper || !text) return;

  clearTimeout(hideEnvelopeTimer);
  text.textContent = plaintext;

  paper.classList.add("hidden");
  paper.scrollTop = 0;

  envelope.classList.remove("hidden", "is-hidden", "is-open");
  void envelope.offsetWidth;
  populateEnvelopeSparkles(sparkles);

  stage.classList.remove("hidden");
}

export function closeLetterStage() {
  const { stage, envelope, paper } = getLetterElements();
  if (!stage) return;

  clearTimeout(hideEnvelopeTimer);
  stage.classList.add("hidden");
  paper?.classList.add("hidden");
  envelope?.classList.remove("hidden", "is-hidden", "is-open");
}
