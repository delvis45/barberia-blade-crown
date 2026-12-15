/* =========================================================
   CONTROLADOR PRINCIPAL — BLADE & CROWN BARBER CLUB
   ========================================================= */
(function () {
  const B = window.BarberStore;

  const CLIENT_TABS = [
    { id: "reservar", label: "💈 Programar Corte" },
    { id: "cuenta", label: "👤 Mi Cuenta & Registro" },
    { id: "estilos", label: "✂️ Estilos & Tienda" },
    { id: "vip", label: "👑 Mi Tarjeta VIP (6=1)" },
    { id: "opinar", label: "⭐ Calificar mi Corte" }
  ];

  const OWNER_TABS = [
    { id: "dashboard", label: "📊 Dashboard Ventas" },
    { id: "agenda", label: "📅 Agenda & Caja Hoy" },
    { id: "barberos", label: "💰 Liquidación Barberos" },
    { id: "rescate", label: "🎯 Rescate Clientes (21+d)" },
    { id: "escudo", label: "🛡️ Escudo Reputación" }
  ];

  let mode = "client"; // "client" | "owner"
  let activeTab = "reservar";
  let clientOnlyLocked = B.isClientOnlyUrl();
  let ownerUnlocked = !clientOnlyLocked && sessionStorage.getItem("bc_owner_unlocked") === "1";
  let pendingOwnerAction = null; // "owner" | "settings"

  function populateCurrencySelects() {
    const hdrSel = document.getElementById("hdrCurrencySelect");
    const modalSel = document.getElementById("setCurrencyCode");
    if (hdrSel && !hdrSel.options.length) {
      hdrSel.innerHTML = B.CURRENCIES.map(
        (c) => `<option value="${c.code}">${c.flag} ${c.code}</option>`
      ).join("");
    }
    if (modalSel && !modalSel.options.length) {
      modalSel.innerHTML = B.CURRENCIES.map(
        (c) => `<option value="${c.code}">${c.flag} ${c.name}</option>`
      ).join("");
    }
  }

  function render() {
    const state = B.get();
    populateCurrencySelects();
    document.body.setAttribute("data-mode", mode);
    document.body.setAttribute("data-client-only", clientOnlyLocked && !ownerUnlocked ? "true" : "false");
    document.title = `${state.shop.name} · Web App Interactiva`;

    const hdrSel = document.getElementById("hdrCurrencySelect");
    if (hdrSel) hdrSel.value = state.shop.currencyCode || "USD";

    document.getElementById("hdrShopName").textContent = state.shop.name;
    document.getElementById("hdrShopMeta").textContent = `${state.shop.tagline} · ${state.shop.hours}`;

    document.getElementById("btnModeClient").classList.toggle("active", mode === "client");
    document.getElementById("btnModeOwner").classList.toggle("active", mode === "owner");

    // Alert badge on Owner button
    const alerts =
      state.reviews.filter((r) => r.rating <= 3 && !r.handled).length +
      state.bookings.filter((bk) => bk.status === "Pendiente").length;
    const badge = document.getElementById("ownerAlertBadge");
    if (alerts > 0) {
      badge.hidden = false;
      badge.textContent = alerts;
    } else {
      badge.hidden = true;
    }

    // Subnav tabs
    const tabs = mode === "client" ? CLIENT_TABS : OWNER_TABS;
    if (!tabs.some((t) => t.id === activeTab)) activeTab = tabs[0].id;

    const nav = document.getElementById("subnavBar");
    nav.innerHTML = tabs
      .map(
        (t) => `<button class="tab-pill ${t.id === activeTab ? "active" : ""}" data-tab-id="${t.id}">${t.label}</button>`
      )
      .join("");
    nav.querySelectorAll(".tab-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tabId;
        render();
      });
    });

    const root = document.getElementById("mainRoot");
    if (mode === "client") {
      window.renderClientView(root, activeTab, setTab);
    } else {
      window.renderOwnerView(root, activeTab, setTab);
    }
  }

  function setTab(tabId) {
    activeTab = tabId;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setMode(newMode) {
    if (newMode === "owner" && !ownerUnlocked) {
      openPinModal("owner");
      return;
    }
    mode = newMode;
    activeTab = newMode === "client" ? "reservar" : "dashboard";
    closeInlineNameEditor();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Owner PIN Gate Modal
  const pinModal = document.getElementById("ownerPinModal");
  function openPinModal(targetAction) {
    pendingOwnerAction = targetAction || "owner";
    const pinInp = document.getElementById("ownerPinInput");
    const errEl = document.getElementById("pinErrorMsg");
    const hintEl = document.getElementById("pinDefaultHint");
    const currentPin = String(B.get().shop.ownerPin || "1234");
    if (hintEl) hintEl.hidden = currentPin !== "1234";
    if (errEl) errEl.hidden = true;
    pinInp.value = "";
    pinModal.hidden = false;
    setTimeout(() => pinInp.focus(), 40);
  }

  function closePinModal() {
    pinModal.hidden = true;
    pendingOwnerAction = null;
  }

  function submitOwnerPin() {
    const entered = document.getElementById("ownerPinInput").value.trim();
    const expected = String(B.get().shop.ownerPin || "1234");
    const errEl = document.getElementById("pinErrorMsg");
    if (entered !== expected) {
      if (errEl) errEl.hidden = false;
      document.getElementById("ownerPinInput").select();
      return;
    }
    ownerUnlocked = true;
    clientOnlyLocked = false;
    sessionStorage.setItem("bc_owner_unlocked", "1");
    const act = pendingOwnerAction;
    closePinModal();
    B.toast("🔓 Acceso de Dueño desbloqueado");
    if (act === "settings") {
      openSettings();
    } else {
      setMode("owner");
    }
  }

  document.getElementById("btnClosePinModal").addEventListener("click", closePinModal);
  document.getElementById("btnCancelPinModal").addEventListener("click", closePinModal);
  document.getElementById("btnSubmitPin").addEventListener("click", submitOwnerPin);
  document.getElementById("ownerPinInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitOwnerPin();
    if (e.key === "Escape") closePinModal();
  });

  // Lock owner panel immediately
  document.getElementById("btnLockOwner").addEventListener("click", () => {
    ownerUnlocked = false;
    sessionStorage.removeItem("bc_owner_unlocked");
    mode = "client";
    activeTab = "reservar";
    closeInlineNameEditor();
    render();
    B.toast("🔒 Panel Dueño bloqueado (ahora estás en Vista Cliente)");
  });

  // Secret 5-tap on the 💈 emblem to open Owner PIN even on ?vista=cliente
  let logoTapCount = 0;
  let logoTapTimer = null;
  document.querySelector(".brand-emblem").addEventListener("click", () => {
    logoTapCount += 1;
    clearTimeout(logoTapTimer);
    logoTapTimer = setTimeout(() => (logoTapCount = 0), 1500);
    if (logoTapCount >= 5) {
      logoTapCount = 0;
      openPinModal("owner");
    }
  });

  // Inline editable shop name right in the header (Owner mode)
  function openInlineNameEditor() {
    if (mode !== "owner") return;
    const viewEl = document.getElementById("brandTitleView");
    const editEl = document.getElementById("inlineNameEditor");
    const inp = document.getElementById("inlineNameInput");
    if (!viewEl || !editEl || !inp) return;
    inp.value = B.get().shop.name;
    viewEl.hidden = true;
    editEl.hidden = false;
    inp.focus();
    inp.select();
  }

  function closeInlineNameEditor() {
    const viewEl = document.getElementById("brandTitleView");
    const editEl = document.getElementById("inlineNameEditor");
    if (viewEl) viewEl.hidden = false;
    if (editEl) editEl.hidden = true;
  }

  function saveInlineShopName() {
    const inp = document.getElementById("inlineNameInput");
    if (!inp) return;
    const newName = inp.value.trim();
    if (!newName) {
      B.toast("Escribe el nombre de tu barbería.");
      return;
    }
    B.get().shop.name = newName;
    closeInlineNameEditor();
    B.save();
    B.toast(`Nombre actualizado a "${newName}" 💈`);
  }

  document.getElementById("btnInlineEditName").addEventListener("click", openInlineNameEditor);
  document.getElementById("hdrShopName").addEventListener("click", () => {
    if (mode === "owner") openInlineNameEditor();
  });
  document.getElementById("btnSaveInlineName").addEventListener("click", saveInlineShopName);
  document.getElementById("btnCancelInlineName").addEventListener("click", closeInlineNameEditor);
  document.getElementById("inlineNameInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") saveInlineShopName();
    if (e.key === "Escape") closeInlineNameEditor();
  });

  // Mode buttons
  document.querySelectorAll("[data-mode-btn]").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.modeBtn));
  });

  // Header instant currency switcher
  document.getElementById("hdrCurrencySelect").addEventListener("change", (e) => {
    const code = e.target.value;
    const cur = B.CURRENCIES.find((c) => c.code === code) || B.CURRENCIES[0];
    const s = B.get().shop;
    s.currencyCode = cur.code;
    s.currency = cur.symbol;
    B.save();
    B.toast(`Moneda cambiada a ${cur.flag} ${cur.name} 💱`);
  });

  // Settings Modal (White-Label Demo Switcher)
  const modal = document.getElementById("settingsModal");
  function openSettings() {
    if (!ownerUnlocked) {
      openPinModal("settings");
      return;
    }
    populateCurrencySelects();
    const s = B.get().shop;
    document.getElementById("setShopName").value = s.name;
    document.getElementById("setTagline").value = s.tagline || "";
    document.getElementById("setWhatsapp").value = s.whatsapp;
    document.getElementById("setCurrencyCode").value = s.currencyCode || "USD";
    document.getElementById("setCommission").value = s.commissionPct;
    document.getElementById("setOwnerPin").value = s.ownerPin || "1234";
    document.getElementById("setHours").value = s.hours;
    document.getElementById("setAddress").value = s.address;
    const brs = B.get().barbers;
    if (brs[0]) document.getElementById("setBarber1").value = brs[0].name;
    if (brs[1]) document.getElementById("setBarber2").value = brs[1].name;
    if (brs[2]) document.getElementById("setBarber3").value = brs[2].name;
    modal.hidden = false;
  }
  function closeSettings() {
    modal.hidden = true;
  }

  document.getElementById("btnOpenSettings").addEventListener("click", openSettings);
  document.getElementById("btnCloseSettings").addEventListener("click", closeSettings);
  document.getElementById("btnCancelSettings").addEventListener("click", closeSettings);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeSettings();
  });
  pinModal.addEventListener("click", (e) => {
    if (e.target === pinModal) closePinModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!modal.hidden) closeSettings();
      if (!pinModal.hidden) closePinModal();
    }
  });
  document.getElementById("btnSaveSettings").addEventListener("click", () => {
    const s = B.get().shop;
    const code = document.getElementById("setCurrencyCode").value || "USD";
    const cur = B.CURRENCIES.find((c) => c.code === code) || B.CURRENCIES[0];
    s.name = document.getElementById("setShopName").value.trim() || s.name;
    s.tagline = document.getElementById("setTagline").value.trim() || s.tagline;
    s.whatsapp = document.getElementById("setWhatsapp").value.trim() || s.whatsapp;
    s.currencyCode = cur.code;
    s.currency = cur.symbol;
    s.commissionPct = Math.min(90, Math.max(10, Number(document.getElementById("setCommission").value) || 50));
    const newPin = document.getElementById("setOwnerPin").value.replace(/[^\d]/g, "");
    if (newPin.length >= 4) {
      s.ownerPin = newPin;
    }
    s.hours = document.getElementById("setHours").value.trim() || s.hours;
    s.address = document.getElementById("setAddress").value.trim() || s.address;
    const brs = B.get().barbers;
    const makeInitials = (name) =>
      name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("") || "BR";
    ["setBarber1", "setBarber2", "setBarber3"].forEach((id, idx) => {
      const val = document.getElementById(id).value.trim();
      if (val && brs[idx]) {
        brs[idx].name = val;
        brs[idx].initials = makeInitials(val);
      }
    });
    B.save();
    closeSettings();
    B.toast(`Barbería actualizada (${cur.flag} ${cur.code}) ✨`);
  });

  document.getElementById("btnResetDemo").addEventListener("click", () => {
    if (window.confirm("¿Restaurar todos los datos de demostración de la barbería?")) {
      B.reset();
      closeSettings();
    }
  });

  B.subscribe(() => render());
  render();
})();
