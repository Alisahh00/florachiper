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
  void overlay.offsetWidth; // reflow agar animasi overlay & kelopak selalu terulang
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