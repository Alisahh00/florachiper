import { SLOT_COUNT, FLOWERS, RIBBONS, getFlowerById } from "./catalog.js";
import { encryptFloralMessage, decryptFloralMessage } from "./crypto-floral.js";
import { encodeFloraPayload, decodeFloraPayload } from "./payload.js";
import {
  spawnParticles,
  animateTieBouquet,
  triggerWiltedBouquetOverlay,
  clearWiltedBouquetOverlay,
} from "./animator.js";
import { renderBouquetCanvas, exportCanvasPng } from "./exporter.js";

const createEmptyBouquet = () => ({
  slots: Array(SLOT_COUNT).fill(null),
  activeSlot: 0,
  ribbonId: RIBBONS[0].id,
});

const state = {
  activeTab: "send",
  bouquets: {
    send: createEmptyBouquet(),
    open: createEmptyBouquet(),
  },
  tieProgress: 1,
  swayPhase: 0,
  lastInspect: {},
};

let pendingPlaintext = "";
let isLetterRevealed = false;

const getActiveBouquet = () =>
  state.activeTab === "open" ? state.bouquets.open : state.bouquets.send;

const els = {
  tabs: document.querySelectorAll(".tab"),
  sendControls: document.getElementById("sendControls"),
  openControls: document.getElementById("openControls"),
  inspectControls: document.getElementById("inspectControls"),
  catalogGrid: document.getElementById("catalogGrid"),
  slotStrip: document.getElementById("slotStrip"),
  ribbonSelect: document.getElementById("ribbonSelect"),
  secretMessage: document.getElementById("secretMessage"),
  strictOrder: document.getElementById("strictOrder"),
  encryptBtn: document.getElementById("encryptBtn"),
  clearBtn: document.getElementById("clearBtn"),
  openClearBtn: document.getElementById("openClearBtn"),
  copyPayloadBtn: document.getElementById("copyPayloadBtn"),
  payloadOutput: document.getElementById("payloadOutput"),
  payloadInput: document.getElementById("payloadInput"),
  decryptBtn: document.getElementById("decryptBtn"),
  decryptStatus: document.getElementById("decryptStatus"),
  letterStage: document.getElementById("letterStage"),
  letterEnvelope: document.getElementById("letterEnvelope"),
  letterText: document.getElementById("letterText"),
  closeLetterBtn: document.getElementById("closeLetterBtn"),
  inspectJson: document.getElementById("inspectJson"),
  bouquetCanvas: document.getElementById("bouquetCanvas"),
  fxLayer: document.getElementById("fxLayer"),
  tieBtn: document.getElementById("tieBtn"),
  exportBtn: document.getElementById("exportBtn"),
  bouquetPngInput: document.getElementById("bouquetPngInput"),
  uploadedPngBar: document.getElementById("uploadedPngBar"),
  uploadedPngThumb: document.getElementById("uploadedPngThumb"),
  uploadedPngName: document.getElementById("uploadedPngName"),
  clearPngBtn: document.getElementById("clearPngBtn"),
};

function bindLetterPaperClick() {
  const paper = els.letterEnvelope?.querySelector("#letterPaper");
  if (!paper) return;

  paper.setAttribute("role", "button");
  paper.setAttribute("tabindex", "0");
  paper.setAttribute("aria-expanded", "false");

  const reveal = () => {
    if (isLetterRevealed || !pendingPlaintext) return;
    isLetterRevealed = true;
    const textEl = els.letterEnvelope?.querySelector("#letterText");
    if (textEl) {
      textEl.textContent = pendingPlaintext;
    }
    els.letterEnvelope?.classList.add("is-revealed");
    paper.setAttribute("aria-expanded", "true");
  };

  paper.addEventListener("click", reveal);
  paper.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      reveal();
    }
  });
}

function showLetterAnimation(plaintext) {
  if (!els.letterStage || !els.letterEnvelope || !els.letterText) return;

  clearWiltedBouquetOverlay();
  pendingPlaintext = plaintext;
  isLetterRevealed = false;
  els.letterStage.classList.remove("hidden");

  const currentEnv = els.letterEnvelope;
  currentEnv.classList.remove("is-open", "is-revealed");

  const freshEnv = currentEnv.cloneNode(true);
  currentEnv.replaceWith(freshEnv);
  els.letterEnvelope = freshEnv;
  els.letterText = freshEnv.querySelector("#letterText");
  if (els.letterText) {
    els.letterText.textContent = "";
  }

  bindLetterPaperClick();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      els.letterEnvelope.classList.add("is-open");
    });
  });
}

function hideLetterAnimation() {
  pendingPlaintext = "";
  isLetterRevealed = false;
  els.letterEnvelope?.classList.remove("is-open", "is-revealed");
  els.letterStage?.classList.add("hidden");
}

function buildRibbonDropdown() {
  const select = els.ribbonSelect;
  if (!select || !select.parentElement) return null;

  select.innerHTML = "";
  RIBBONS.forEach((r) => {
    const opt = document.createElement("option");
    opt.value = r.id;
    opt.textContent = r.name;
    select.appendChild(opt);
  });
  select.value = state.bouquets.send.ribbonId;
  select.classList.add("sr-only-select");

  const wrapper = document.createElement("div");
  wrapper.className = "ribbon-dd";

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "ribbon-dd-trigger";
  trigger.setAttribute("aria-expanded", "false");

  const menu = document.createElement("div");
  menu.className = "ribbon-dd-menu hidden";

  const renderTrigger = () => {
    const cur =
      RIBBONS.find((r) => r.id === state.bouquets.send.ribbonId) || RIBBONS[0];
    trigger.innerHTML = `
      <span class="ribbon-dd-left">
        ${
          cur.asset
            ? `<img src="${cur.asset}" alt="${cur.name}" class="ribbon-dd-img" onerror="this.remove()" />`
            : `<span class="ribbon-dd-dot" style="background:${cur.color}"></span>`
        }
        <span class="ribbon-dd-label">${cur.name}</span>
      </span>
      <span class="ribbon-dd-chev" aria-hidden="true">▾</span>
    `;
  };

  const syncActive = () => {
    menu.querySelectorAll(".ribbon-dd-item").forEach((el) => {
      el.classList.toggle(
        "active",
        el.dataset.value === state.bouquets.send.ribbonId
      );
    });
  };

  RIBBONS.forEach((r) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "ribbon-dd-item";
    item.dataset.value = r.id;
    item.innerHTML = `
      ${
        r.asset
          ? `<img src="${r.asset}" alt="${r.name}" class="ribbon-dd-img" onerror="this.remove()" />`
          : `<span class="ribbon-dd-dot" style="background:${r.color}"></span>`
      }
      <span>${r.name}</span>
    `;
    item.addEventListener("click", () => {
      state.bouquets.send.ribbonId = r.id;
      select.value = r.id;
      renderTrigger();
      syncActive();
      menu.classList.add("hidden");
      trigger.setAttribute("aria-expanded", "false");
      clearWiltedBouquetOverlay();
      draw();
    });
    menu.appendChild(item);
  });

  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = menu.classList.toggle("hidden");
    trigger.setAttribute("aria-expanded", String(!isHidden));
  });

  document.addEventListener("click", () => {
    menu.classList.add("hidden");
    trigger.setAttribute("aria-expanded", "false");
  });

  select.insertAdjacentElement("afterend", wrapper);
  wrapper.append(trigger, menu);
  renderTrigger();
  syncActive();

  return {
    syncFromState() {
      select.value = state.bouquets.send.ribbonId;
      renderTrigger();
      syncActive();
    },
  };
}

function initUI() {
  const ribbonDropdown = buildRibbonDropdown();
  let uploadedPngUrl = null;

  const setUploadedPng = (file) => {
    if (uploadedPngUrl) {
      URL.revokeObjectURL(uploadedPngUrl);
      uploadedPngUrl = null;
    }
    if (!file) {
      els.uploadedPngBar?.classList.add("hidden");
      if (els.bouquetPngInput) els.bouquetPngInput.value = "";
      return;
    }
    uploadedPngUrl = URL.createObjectURL(file);
    if (els.uploadedPngThumb) els.uploadedPngThumb.src = uploadedPngUrl;
    if (els.uploadedPngName) els.uploadedPngName.textContent = file.name;
    els.uploadedPngBar?.classList.remove("hidden");
  };

  FLOWERS.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "stem-btn";
    btn.dataset.flowerId = f.id;
    btn.style.setProperty("--flower-accent", f.color);

    btn.innerHTML = `
      <span class="stem-icon-wrap">
        <img
          src="${f.asset || ""}"
          alt="${f.name}"
          class="stem-icon"
          loading="lazy"
        />
        <span class="stem-dot" style="background:${f.color}"></span>
      </span>
      <span class="stem-label">${f.name}</span>
    `;

    const img = btn.querySelector(".stem-icon");
    const dot = btn.querySelector(".stem-dot");
    if (!f.asset) {
      img.style.display = "none";
    } else {
      dot.style.display = "none";
      img.addEventListener("load", () => {
        img.style.display = "block";
        dot.style.display = "none";
      });
      img.addEventListener("error", () => {
        img.style.display = "none";
        dot.style.display = "block";
      });
    }

    btn.addEventListener("click", () => {
      const current = getActiveBouquet();
      current.slots[current.activeSlot] = f.id;
      const rect = els.bouquetCanvas.getBoundingClientRect();
      spawnParticles(els.fxLayer, rect.width * 0.5, rect.height * 0.45, f.color);
      current.activeSlot = (current.activeSlot + 1) % SLOT_COUNT;
      clearWiltedBouquetOverlay();
      renderSlots();
      draw();
    });
    els.catalogGrid.appendChild(btn);
  });

  const syncStageActions = (mode) => {
    els.exportBtn?.classList.toggle("hidden", mode === "open");
  };

  els.tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      els.tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const mode = tab.dataset.tab;
      state.activeTab = mode;
      els.sendControls.classList.toggle("hidden", mode !== "send");
      els.openControls.classList.toggle("hidden", mode !== "open");
      els.inspectControls.classList.toggle("hidden", mode !== "inspect");
      if (mode !== "open") hideLetterAnimation();
      clearWiltedBouquetOverlay();
      syncStageActions(mode);
      ribbonDropdown?.syncFromState();
      renderSlots();
      draw();
    });
  });

  const resetActiveBouquet = () => {
    const current = getActiveBouquet();
    current.slots.fill(null);
    current.activeSlot = 0;
    if (state.activeTab === "open") hideLetterAnimation();
    clearWiltedBouquetOverlay();
    renderSlots();
    draw();
  };

  els.clearBtn?.addEventListener("click", resetActiveBouquet);
  els.openClearBtn?.addEventListener("click", resetActiveBouquet);

  els.bouquetPngInput?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedPng(file);
    state.bouquets.open.slots.fill(null);
    state.bouquets.open.activeSlot = 0;
    hideLetterAnimation();
    clearWiltedBouquetOverlay();
    renderSlots();
    draw();
  });

  els.clearPngBtn?.addEventListener("click", () => setUploadedPng(null));

  els.closeLetterBtn?.addEventListener("click", hideLetterAnimation);
  els.letterStage?.addEventListener("click", (e) => {
    if (e.target?.dataset?.closeLetter === "true") {
      hideLetterAnimation();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hideLetterAnimation();
  });

  els.tieBtn.addEventListener("click", () => {
    clearWiltedBouquetOverlay();
    animateTieBouquet((ease) => {
      state.tieProgress = ease;
      draw();
    });
  });

  els.exportBtn?.addEventListener("click", () => {
    if (state.activeTab === "open") return;
    exportCanvasPng(els.bouquetCanvas);
  });

  els.copyPayloadBtn.addEventListener("click", async () => {
    if (!els.payloadOutput.value) return;
    await navigator.clipboard?.writeText(els.payloadOutput.value);
    els.copyPayloadBtn.textContent = "Tersalin";
    setTimeout(() => (els.copyPayloadBtn.textContent = "Salin"), 1200);
  });

  els.encryptBtn.addEventListener("click", async () => {
    const sendBouquet = state.bouquets.send;
    const plaintext = els.secretMessage.value.trim();
    if (!plaintext) return alert("Isi pesan rahasia terlebih dahulu.");
    if (sendBouquet.slots.some((s) => !s)) {
      return alert("Lengkapi semua 5 slot bunga terlebih dahulu.");
    }

    const bundle = await encryptFloralMessage({
      plaintext,
      slots: sendBouquet.slots,
      ribbonId: sendBouquet.ribbonId,
      strictOrder: els.strictOrder.checked,
      passphrase: "",
    });
    const encoded = encodeFloraPayload(bundle);
    els.payloadOutput.value = encoded;
    state.lastInspect = {
      action: "encrypt",
      strictOrder: bundle.strictOrder,
      ribbonId: bundle.ribbonId,
      slots: [...sendBouquet.slots],
      kdfMaterial: bundle.materialPreview,
      payloadLength: encoded.length,
    };
    els.inspectJson.textContent = JSON.stringify(state.lastInspect, null, 2);
  });

  els.decryptBtn.addEventListener("click", async () => {
    const openBouquet = state.bouquets.open;
    if (openBouquet.slots.some((s) => !s)) {
      hideLetterAnimation();
      els.decryptStatus.textContent =
        "Lengkapi semua 5 slot bunga terlebih dahulu untuk membuka pesan.";
      triggerWiltedBouquetOverlay(2600);
      return;
    }

    try {
      const bundle = decodeFloraPayload(els.payloadInput.value);
      openBouquet.ribbonId = bundle.ribbonId;
      draw();
      const { plaintext, materialPreview } = await decryptFloralMessage({
        bundle,
        slots: openBouquet.slots,
        passphrase: "",
      });
      els.decryptStatus.textContent =
        "Dekripsi berhasil — klik kertas surat di tengah layar untuk membaca pesan.";
      showLetterAnimation(plaintext);
      state.lastInspect = {
        action: "decrypt_success",
        strictOrder: bundle.strictOrder,
        ribbonId: bundle.ribbonId,
        kdfMaterial: materialPreview,
      };
      els.inspectJson.textContent = JSON.stringify(state.lastInspect, null, 2);
    } catch {
      hideLetterAnimation();
      els.decryptStatus.textContent =
        "Gagal mendekripsi — susunan bunga atau pita tidak cocok.";
      triggerWiltedBouquetOverlay(3400);
    }
  });

  syncStageActions(state.activeTab);
  renderSlots();
  draw();
  setInterval(() => {
    state.swayPhase += 0.08;
    draw();
  }, 80);
}

function renderSlots() {
  const current = getActiveBouquet();
  els.slotStrip.innerHTML = "";
  current.slots.forEach((flowerId, idx) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `slot-chip ${idx === current.activeSlot ? "active" : ""}`;
    const f = getFlowerById(flowerId);

    if (f) {
      chip.innerHTML = `
        <span class="slot-chip-inner">
          ${f.asset ? `<img src="${f.asset}" alt="${f.name}" class="slot-thumb" onerror="this.remove()" />` : ""}
          <span>Slot ${idx + 1}: ${f.name}</span>
        </span>
      `;
    } else {
      chip.textContent = `Slot ${idx + 1}: Kosong`;
    }

    chip.addEventListener("click", () => {
      current.activeSlot = idx;
      renderSlots();
    });
    els.slotStrip.appendChild(chip);
  });
}

function draw() {
  const current = getActiveBouquet();
  renderBouquetCanvas(els.bouquetCanvas, {
    slots: current.slots,
    ribbonId: current.ribbonId,
    tieProgress: state.tieProgress,
    swayPhase: state.swayPhase,
  });
}

initUI();