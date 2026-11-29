document.addEventListener("DOMContentLoaded", () => {
  // Navigation par onglets
  const navButtons = document.querySelectorAll(".nav-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      navButtons.forEach((b) => b.classList.toggle("active", b === btn));
      tabPanels.forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${target}`);
      });
    });
  });

  // Recherche dans les dossiers (sans section Audiences Programmées)
  const dossierSearch = document.getElementById("dossierSearch");
  const dossiersBody = document.getElementById("dossiersBody");

  if (dossierSearch && dossiersBody) {
    dossierSearch.addEventListener("input", () => {
      const q = dossierSearch.value.trim().toLowerCase();
      Array.from(dossiersBody.querySelectorAll("tr")).forEach((row) => {
        row.style.display = row.textContent.toLowerCase().includes(q) ? "" : "none";
      });
    });
  }

  // Messagerie & signature (tracé libre OU ajout d'une image)
  const btnSigDraw = document.getElementById("btnSigDraw");
  const btnSigImage = document.getElementById("btnSigImage");
  const btnSigNone = document.getElementById("btnSigNone");
  const panelSigDraw = document.getElementById("panelSigDraw");
  const panelSigImage = document.getElementById("panelSigImage");
  const panelSigNone = document.getElementById("panelSigNone");

  const sigCanvas = document.getElementById("sigCanvas");
  const ctx = sigCanvas ? sigCanvas.getContext("2d") : null;
  const clearSigBtn = document.getElementById("clearSigBtn");

  const sigImageInput = document.getElementById("sigImageInput");
  const removeSigImageBtn = document.getElementById("removeSigImageBtn");
  const sigImagePreviewWrap = document.getElementById("sigImagePreviewWrap");
  const sigImagePreview = document.getElementById("sigImagePreview");

  const messageForm = document.getElementById("messageForm");
  const senderNameInput = document.getElementById("senderName");
  const messageTextInput = document.getElementById("messageText");
  const messagesList = document.getElementById("messagesList");
  const formStatus = document.getElementById("formStatus");

  let sigMode = "draw"; // "draw" | "image" | "none"
  let hasDrawn = false;
  let isDrawing = false;
  let uploadedImageDataUrl = null;

  function resetCanvas() {
    if (!ctx || !sigCanvas) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sigCanvas.width, sigCanvas.height);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    hasDrawn = false;
  }

  function setSigMode(mode) {
    sigMode = mode;
    btnSigDraw.classList.toggle("active", mode === "draw");
    btnSigImage.classList.toggle("active", mode === "image");
    btnSigNone.classList.toggle("active", mode === "none");

    panelSigDraw.classList.toggle("hidden", mode !== "draw");
    panelSigImage.classList.toggle("hidden", mode !== "image");
    panelSigNone.classList.toggle("hidden", mode !== "none");
  }

  btnSigDraw.addEventListener("click", () => setSigMode("draw"));
  btnSigImage.addEventListener("click", () => setSigMode("image"));
  btnSigNone.addEventListener("click", () => setSigMode("none"));

  if (sigCanvas && ctx) {
    resetCanvas();

    const getCoords = (e) => {
      const rect = sigCanvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) * sigCanvas.width) / rect.width,
        y: ((e.clientY - rect.top) * sigCanvas.height) / rect.height
      };
    };

    sigCanvas.addEventListener("pointerdown", (e) => {
      isDrawing = true;
      sigCanvas.setPointerCapture(e.pointerId);
      const pt = getCoords(e);
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    });

    sigCanvas.addEventListener("pointermove", (e) => {
      if (!isDrawing) return;
      const pt = getCoords(e);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      hasDrawn = true;
    });

    const endDraw = (e) => {
      if (!isDrawing) return;
      isDrawing = false;
      if (sigCanvas.hasPointerCapture(e.pointerId)) {
        sigCanvas.releasePointerCapture(e.pointerId);
      }
    };

    sigCanvas.addEventListener("pointerup", endDraw);
    sigCanvas.addEventListener("pointercancel", endDraw);
  }

  if (clearSigBtn) {
    clearSigBtn.addEventListener("click", () => {
      resetCanvas();
      formStatus.textContent = "Tracé effacé.";
    });
  }

  if (sigImageInput) {
    sigImageInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      if (!file.type.startsWith("image/")) {
        formStatus.textContent = "Veuillez sélectionner un fichier image.";
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        uploadedImageDataUrl = reader.result;
        sigImagePreview.src = uploadedImageDataUrl;
        sigImagePreviewWrap.classList.remove("hidden");
        removeSigImageBtn.classList.remove("hidden");
        formStatus.textContent = `Image ajoutée : ${file.name}`;
      };
      reader.readAsDataURL(file);
    });
  }

  if (removeSigImageBtn) {
    removeSigImageBtn.addEventListener("click", () => {
      uploadedImageDataUrl = null;
      sigImageInput.value = "";
      sigImagePreview.removeAttribute("src");
      sigImagePreviewWrap.classList.add("hidden");
      removeSigImageBtn.classList.add("hidden");
      formStatus.textContent = "Image de signature supprimée.";
    });
  }

  function getSignatureForMessage() {
    if (sigMode === "image" && uploadedImageDataUrl) {
      return { type: "image", src: uploadedImageDataUrl };
    }
    if (sigMode === "draw" && hasDrawn && sigCanvas) {
      return { type: "draw", src: sigCanvas.toDataURL("image/png") };
    }
    return null;
  }

  messageForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const author = (senderNameInput.value || "Utilisateur").trim();
    const content = messageTextInput.value.trim();
    const sig = getSignatureForMessage();

    if (!content && !sig) {
      formStatus.textContent = "Ajoutez un texte ou une signature avant d'envoyer.";
      return;
    }

    const emptyEl = messagesList.querySelector(".empty-msg");
    if (emptyEl) emptyEl.remove();

    const item = document.createElement("div");
    item.className = "message-item";

    const meta = document.createElement("div");
    meta.className = "message-meta";
    const now = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    meta.innerHTML = `<strong>${escapeHtml(author)}</strong><span>${escapeHtml(now)}</span>`;
    item.appendChild(meta);

    if (content) {
      const p = document.createElement("p");
      p.className = "message-text";
      p.textContent = content;
      item.appendChild(p);
    }

    if (sig) {
      const sigBox = document.createElement("div");
      sigBox.className = "message-sig-box";
      const label = document.createElement("span");
      label.className = "message-sig-label";
      label.textContent = sig.type === "image" ? "Signature (image)" : "Signature (tracé)";
      const img = document.createElement("img");
      img.src = sig.src;
      img.alt = "Signature";
      sigBox.appendChild(label);
      sigBox.appendChild(img);
      item.appendChild(sigBox);
    }

    messagesList.appendChild(item);
    messagesList.scrollTop = messagesList.scrollHeight;

    messageTextInput.value = "";
    if (sigMode === "draw") {
      resetCanvas();
    }
    formStatus.textContent = "Message envoyé.";
  });

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }
});
