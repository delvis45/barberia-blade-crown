/* =========================================================
   VISTA CLIENTE — REGISTRO, SESIÓN Y PROGRAMACIÓN DE CORTES
   ========================================================= */
(function () {
  const B = window.BarberStore;
  const esc = B.esc;

  const draft = {
    serviceId: "cut-normal",
    extras: [],
    barberId: "b-leo",
    date: B.isoDate(0),
    time: "",
    frequency: "Única",
    clientName: "",
    clientPhone: "",
    clientNotes: ""
  };

  let lastPass = null;
  let vipSearch = "3005551122";
  let clientRating = 0;
  let lastReviewFeedback = null;
  let reschedulingCode = null;
  let conflictSlotHint = null; // { time, barberId, date }

  function calcDraft(state) {
    const srv = state.services.find((s) => s.id === draft.serviceId) || state.services[0];
    const exList = state.extras.filter((e) => draft.extras.includes(e.id));
    const exTotal = exList.reduce((a, e) => a + e.price, 0);
    const total = srv.price + exTotal;
    const duration = srv.duration + exList.length * 10;
    return { srv, exList, exTotal, total, duration };
  }

  function formatDayShort(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const days = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    return `${days[dt.getDay()]} ${d} ${months[dt.getMonth()]}`;
  }

  function nextSaturdayOffset() {
    const dow = new Date().getDay();
    const diff = (6 - dow + 7) % 7;
    return diff === 0 ? 7 : diff;
  }

  function syncDraftWithActiveClient(activeClient, state) {
    if (!activeClient) return;
    if (!draft.clientName) draft.clientName = activeClient.name;
    if (!draft.clientPhone) draft.clientPhone = activeClient.phone;
    if (!draft.clientNotes && activeClient.notes) draft.clientNotes = activeClient.notes;
    const prefSrv = state.services.find((s) => s.name === activeClient.preferredCut);
    if (prefSrv && !draft._userPickedService) draft.serviceId = prefSrv.id;
  }

  function renderSessionBar(state, setTab) {
    const cli = B.getActiveClient();
    if (!cli) {
      return `
        <div class="session-bar">
          <div>
            <strong class="gold-text">👤 Sección de Clientes Abierta 24/7</strong>
            <div class="small muted">Regístrate cualquier día o inicia sesión con tu WhatsApp para guardar tu corte ideal y manejar tu programación.</div>
          </div>
          <div class="btn-row">
            <button class="btn btn-gold btn-sm" id="btnBarGoAccount">👤 Registrarme / Iniciar sesión</button>
          </div>
        </div>
      `;
    }
    const clean = String(cli.phone).replace(/[^\d]/g, "");
    const myUpcoming = state.bookings.filter(
      (bk) => String(bk.phone).replace(/[^\d]/g, "") === clean && bk.status !== "Completada" && bk.status !== "Cancelada"
    ).length;

    return `
      <div class="session-bar">
        <div>
          <span class="badge badge-emerald">● Sesión activa</span>
          <strong style="margin-left:8px">Hola, ${esc(cli.name)}</strong>
          <span class="small muted"> · Preferido: ${esc(cli.preferredCut || "Corte Normal")} · ${cli.stamps}/6 sellos VIP · ${myUpcoming} cita(s) programada(s)</span>
        </div>
        <div class="btn-row">
          <button class="btn btn-outline btn-sm" id="btnBarGoAccount">📅 Mi cuenta y citas</button>
          <button class="btn btn-ghost btn-sm danger-text" id="btnBarLogout">Salir</button>
        </div>
      </div>
    `;
  }

  function bindSessionBar(root, setTab) {
    const goBtn = root.querySelector("#btnBarGoAccount");
    if (goBtn) goBtn.addEventListener("click", () => setTab("cuenta"));
    const outBtn = root.querySelector("#btnBarLogout");
    if (outBtn) {
      outBtn.addEventListener("click", () => {
        draft.clientName = "";
        draft.clientPhone = "";
        draft.clientNotes = "";
        draft._userPickedService = false;
        B.logoutClient();
        B.toast("Sesión de cliente cerrada 👋");
      });
    }
  }

  window.renderClientView = function (root, activeTab, setTab) {
    const state = B.get();
    const activeClient = B.getActiveClient();
    syncDraftWithActiveClient(activeClient, state);

    const avgRating =
      state.reviews.length > 0
        ? (state.reviews.reduce((a, r) => a + r.rating, 0) / state.reviews.length).toFixed(1)
        : "5.0";
    const waitMins = B.getEstimatedWaitMins();
    const nextSlot = B.getNextFreeSlot();

    // Update mobile dock
    const dock = document.getElementById("mobileDock");
    if (dock) {
      const c = calcDraft(state);
      dock.innerHTML = `
        <div>
          <div class="small muted">${esc(c.srv.name)} · ${formatDayShort(draft.date)}</div>
          <strong class="gold-text" style="font-size:16px">${B.money(c.total)} · ${c.duration} min</strong>
        </div>
        <button class="btn btn-gold btn-sm" id="dockReserveBtn">Programar cita →</button>
      `;
      dock.querySelector("#dockReserveBtn").addEventListener("click", () => {
        setTab("reservar");
        const el = document.getElementById("stepConfirmCard");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      });
    }

    if (activeTab === "cuenta") {
      renderAccountTab(root, state, setTab);
      return;
    }

    if (activeTab === "estilos") {
      renderStylesShopTab(root, state, setTab);
      return;
    }

    if (activeTab === "vip") {
      renderVipTab(root, state, setTab);
      return;
    }

    if (activeTab === "opinar") {
      renderReviewTab(root, state, setTab);
      return;
    }

    // TAB PRINCIPAL: PROGRAMAR CORTE SEGÚN NECESIDAD + CUALQUIER DÍA
    const calc = calcDraft(state);
    const takenSlots = state.bookings
      .filter((bk) => bk.date === draft.date && bk.barberId === draft.barberId && bk.status !== "Cancelada")
      .map((bk) => bk.time);

    const quickDays = [
      { label: "Hoy", date: B.isoDate(0) },
      { label: "Mañana", date: B.isoDate(1) },
      { label: formatDayShort(B.isoDate(2)), date: B.isoDate(2) },
      { label: formatDayShort(B.isoDate(3)), date: B.isoDate(3) },
      { label: "Sábado (" + formatDayShort(B.isoDate(nextSaturdayOffset())) + ")", date: B.isoDate(nextSaturdayOffset()) }
    ];

    root.innerHTML = `
      ${renderSessionBar(state, setTab)}

      <!-- Hero Live Status -->
      <section class="hero-card">
        <div class="hero-top">
          <div>
            <span class="badge badge-emerald">● Abierto ahora · Reserva cualquier día</span>
            <h1 class="hero-title">Programa tu corte según tu necesidad</h1>
            <p class="hero-sub">Elige entre Corte Básico, Normal, Intermedio o Profesional, escoge cualquier día del calendario y guarda tu programación en tu cuenta.</p>
          </div>
          <div style="text-align:right">
            <span class="badge badge-gold">★ ${avgRating} · Club VIP Activo</span>
            <div class="small muted" style="margin-top:6px">📍 ${esc(state.shop.address)}</div>
          </div>
        </div>

        <div class="live-strip">
          <div class="live-box">
            <div class="live-label">Próximo turno con cita</div>
            <div class="live-val gold-text">⚡ ${esc(nextSlot)}</div>
          </div>
          <div class="live-box">
            <div class="live-label">Fila sin cita (En vivo)</div>
            <div class="live-val">${state.shop.walkinsWaiting} persona(s) · ~${waitMins} min</div>
          </div>
          <div class="live-box">
            <div class="live-label">Club de Fidelidad</div>
            <div class="live-val emerald-text">6 cortes = 1 GRATIS 🎁</div>
          </div>
        </div>
      </section>

      ${
        lastPass
          ? `
        <section class="ticket-pass" style="margin-bottom:18px">
          <div class="row-between">
            <div>
              <span class="badge badge-emerald">✓ PROGRAMACIÓN GUARDADA EN TU CUENTA</span>
              <h2 style="margin-top:8px;font-size:21px">Pase Digital · ${esc(lastPass.code)}</h2>
              <div class="muted">${esc(lastPass.client)} · <strong>${formatDayShort(lastPass.date)} (${esc(lastPass.date)})</strong> a las <strong class="gold-text">${esc(lastPass.time)}</strong></div>
            </div>
            <div style="text-align:right">
              <div class="small muted">Total transparente</div>
              <div class="gold-text" style="font-size:26px;font-weight:900">${B.money(lastPass.total)}</div>
            </div>
          </div>
          <div class="ticket-cut"></div>
          <div class="row-between small">
            <div>💈 Nivel elegido: <strong>${esc(lastPass.serviceName)}</strong>${lastPass.extras.length ? ` + ${esc(lastPass.extras.join(", "))}` : ""}</div>
            <div>✂️ Barbero: <strong>${esc(lastPass.barberName)}</strong> · 🔁 ${esc(lastPass.frequency || "Única")}</div>
          </div>
          <div class="btn-row" style="margin-top:14px">
            <button class="btn btn-gold btn-sm" id="btnPassWa">💬 Enviar mi pase por WhatsApp</button>
            <button class="btn btn-outline btn-sm" id="btnPassCopy">📋 Copiar resumen</button>
            <button class="btn btn-outline btn-sm" id="btnPassMyAgenda">📅 Ver en Mi Cuenta</button>
            <button class="btn btn-ghost btn-sm" id="btnHidePass">Ocultar pase</button>
          </div>
        </section>`
          : ""
      }

      <div class="split-booking">
        <div>
          <!-- PASO 1: 4 NIVELES DE CORTE SEGÚN NECESIDAD -->
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">1. Elige el tipo de corte según tu necesidad</div>
                <div class="card-sub">Desde corte rápido del día a día hasta experiencia profesional completa.</div>
              </div>
              <span class="badge badge-gold">Paso 1 de 3</span>
            </div>
            <div class="service-grid">
              ${state.services
                .map(
                  (s) => `
                <button type="button" class="service-card ${s.id === draft.serviceId ? "selected" : ""}" data-srv="${s.id}">
                  <div class="level-tag">${esc(s.level || "Servicio")}</div>
                  <div class="service-top">
                    <strong style="font-size:15px">${esc(s.name)}</strong>
                    <span class="service-price">${B.money(s.price)}</span>
                  </div>
                  <div class="small muted">${esc(s.desc)}</div>
                  <div class="row-between" style="margin-top:4px">
                    <span class="small muted">⏱️ ${s.duration} min</span>
                    <span class="badge badge-muted">${esc(s.badge)}</span>
                  </div>
                </button>`
                )
                .join("")}
            </div>

            <div class="divider"></div>
            <div style="font-weight:800;font-size:13.5px;margin-bottom:8px">✨ Extras opcionales (1 toque):</div>
            <div class="extras-grid">
              ${state.extras
                .map((ex) => {
                  const isChk = draft.extras.includes(ex.id);
                  return `
                    <label class="extra-chip ${isChk ? "checked" : ""}">
                      <span style="display:flex;align-items:center;gap:8px">
                        <input type="checkbox" class="extraChk" value="${ex.id}" ${isChk ? "checked" : ""} />
                        ${esc(ex.name)}
                      </span>
                      <strong class="gold-text">+${B.money(ex.price)}</strong>
                    </label>`;
                })
                .join("")}
            </div>
          </div>

          <!-- PASO 2: BARBERO Y PROGRAMACIÓN CUALQUIER DÍA -->
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">2. Programa el día, hora y barbero</div>
                <div class="card-sub">Puedes agendar para hoy, esta semana o cualquier fecha futura del calendario.</div>
              </div>
              <span class="badge badge-gold">Paso 2 de 3</span>
            </div>

            <div class="barber-grid" style="margin-bottom:14px">
              ${state.barbers
                .map(
                  (br) => `
                <button type="button" class="barber-card ${br.id === draft.barberId ? "selected" : ""}" data-barber="${br.id}">
                  <div class="barber-avatar">${esc(br.initials)}</div>
                  <div style="font-weight:800;font-size:13.5px">${esc(br.name)}</div>
                  <div class="small muted">${esc(br.specialty)}</div>
                  <div class="small gold-text" style="margin-top:3px">★ ${br.rating}</div>
                </button>`
                )
                .join("")}
            </div>

            <div class="small muted" style="margin-bottom:6px">Accesos rápidos de fecha:</div>
            <div class="day-pills">
              ${quickDays
                .map(
                  (qd) =>
                    `<button type="button" class="day-pill ${draft.date === qd.date ? "active" : ""}" data-qdate="${qd.date}">${esc(qd.label)}</button>`
                )
                .join("")}
            </div>

            <div class="form-grid" style="margin-bottom:12px">
              <label class="field">
                <span>📅 Cualquier día del calendario</span>
                <input type="date" id="cliDate" value="${draft.date}" min="${B.isoDate(0)}" />
              </label>
              <label class="field">
                <span>🔁 Frecuencia de programación</span>
                <select id="cliFreq">
                  ${["Única", "Cada 15 días", "Cada 21 días", "Mensual"]
                    .map((f) => `<option value="${f}" ${draft.frequency === f ? "selected" : ""}>${f}</option>`)
                    .join("")}
                </select>
              </label>
            </div>

            <div class="small muted" style="margin-bottom:8px">
              Horarios disponibles el <strong>${formatDayShort(draft.date)}</strong> con <strong>${esc(B.getBarber(draft.barberId).name)}</strong>:
            </div>
            <div class="slot-grid">
              ${state.slots
                .map((slot) => {
                  const isTaken = takenSlots.includes(slot);
                  const isSel = draft.time === slot && !isTaken;
                  return `<button type="button" class="slot-btn ${isTaken ? "taken-clickable" : isSel ? "selected" : ""}" data-slot="${slot}" data-taken="${isTaken ? "1" : "0"}" title="${isTaken ? "Ocupado — haz clic para ver barberos libres a esta hora" : "Horario disponible"}">${slot}${isTaken ? " · Ocup." : ""}</button>`;
                })
                .join("")}
            </div>

            ${
              conflictSlotHint && conflictSlotHint.date === draft.date && conflictSlotHint.barberId === draft.barberId
                ? (() => {
                    const freeBarbers = state.barbers.filter((br) => {
                      if (br.id === draft.barberId) return false;
                      return !state.bookings.some(
                        (bk) => bk.barberId === br.id && bk.date === draft.date && bk.time === conflictSlotHint.time && bk.status !== "Cancelada"
                      );
                    });
                    const nextFreeSameBarber = state.slots.find((sl) => !takenSlots.includes(sl));
                    return `
                      <div class="conflict-box">
                        <div><strong>⚠️ ${esc(B.getBarber(draft.barberId).name)} ya tiene ocupado las ${esc(conflictSlotHint.time)} el ${formatDayShort(draft.date)}</strong></div>
                        <div class="small muted">Para evitar dobles reservas, elige una de estas alternativas libres al instante:</div>
                        <div class="btn-row">
                          ${freeBarbers
                            .map(
                              (fb) =>
                                `<button type="button" class="btn btn-gold btn-sm btnSwitchFreeBarber" data-bid="${fb.id}" data-time="${conflictSlotHint.time}">⚡ Cambiar a ${esc(fb.name)} (${esc(conflictSlotHint.time)})</button>`
                            )
                            .join("")}
                          ${
                            nextFreeSameBarber
                              ? `<button type="button" class="btn btn-outline btn-sm btnPickAltTime" data-time="${nextFreeSameBarber}">⏰ Seguir con ${esc(B.getBarber(draft.barberId).name.split(" ")[0])} a las ${nextFreeSameBarber}</button>`
                              : `<span class="small danger-text">No quedan horas libres hoy con este barbero. Prueba otro día arriba.</span>`
                          }
                        </div>
                      </div>`;
                  })()
                : ""
            }
          </div>
        </div>

        <!-- PASO 3: CONFIRMACIÓN Y AUTO-REGISTRO -->
        <div class="card card-gold" id="stepConfirmCard" style="position:sticky;top:80px">
          <div class="card-head">
            <div>
              <div class="card-title">3. Confirma tu programación</div>
              <div class="card-sub">${activeClient ? "Datos cargados de tu cuenta VIP." : "Al reservar quedas registrado automáticamente."}</div>
            </div>
            <span class="badge badge-gold">Paso 3 de 3</span>
          </div>

          <div class="row-card">
            <div class="row-between">
              <strong>${esc(calc.srv.name)}</strong>
              <strong>${B.money(calc.srv.price)}</strong>
            </div>
            ${calc.exList
              .map(
                (ex) => `
              <div class="row-between small muted">
                <span>+ ${esc(ex.name)}</span>
                <span>${B.money(ex.price)}</span>
              </div>`
              )
              .join("")}
            <div class="divider" style="margin:6px 0"></div>
            <div class="row-between small muted">
              <span>✂️ Barbero</span>
              <strong style="color:var(--text)">${esc(B.getBarber(draft.barberId).name)}</strong>
            </div>
            <div class="row-between small muted">
              <span>📅 Día y hora</span>
              <strong style="color:var(--text)">${formatDayShort(draft.date)} · ${draft.time ? draft.time : "Elige hora"}</strong>
            </div>
            <div class="row-between small muted">
              <span>🔁 Programación</span>
              <strong style="color:var(--text)">${esc(draft.frequency)} · ${calc.duration} min</strong>
            </div>
            <div class="divider" style="margin:6px 0"></div>
            <div class="row-between">
              <strong>TOTAL A PAGAR</strong>
              <span class="gold-text" style="font-size:24px;font-weight:900">${B.money(calc.total)}</span>
            </div>
          </div>

          <div class="form-grid" style="margin-top:14px">
            <label class="field full">
              <span>Tu nombre completo</span>
              <input id="cliName" type="text" placeholder="Ej. Mateo Ramírez" value="${esc(draft.clientName)}" />
            </label>
            <label class="field full">
              <span>Tu WhatsApp (tu llave de acceso y recordatorios)</span>
              <input id="cliPhone" type="tel" placeholder="Ej. 3005551122" value="${esc(draft.clientPhone)}" />
            </label>
            <label class="field full">
              <span>Indicaciones para tu corte (opcional)</span>
              <input id="cliNotes" type="text" placeholder="Ej. Degradado medio, tijera arriba, sin tocar barba" value="${esc(draft.clientNotes)}" />
            </label>
          </div>

          <button class="btn btn-gold full-width" style="margin-top:14px;padding:13px" id="btnBookNow">
            💈 Confirmar programación
          </button>
          <p class="small muted" style="margin-top:10px;text-align:center">
            Podrás ver, reprogramar o cancelar esta cita desde <strong>👤 Mi Cuenta & Registro</strong>.
          </p>
        </div>
      </div>
    `;

    bindSessionBar(root, setTab);

    root.querySelectorAll("[data-srv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft.serviceId = btn.dataset.srv;
        draft._userPickedService = true;
        window.renderClientView(root, activeTab, setTab);
      });
    });

    root.querySelectorAll(".extraChk").forEach((chk) => {
      chk.addEventListener("change", () => {
        if (chk.checked) {
          if (!draft.extras.includes(chk.value)) draft.extras.push(chk.value);
        } else {
          draft.extras = draft.extras.filter((x) => x !== chk.value);
        }
        window.renderClientView(root, activeTab, setTab);
      });
    });

    root.querySelectorAll("[data-barber]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft.barberId = btn.dataset.barber;
        draft.time = "";
        conflictSlotHint = null;
        window.renderClientView(root, activeTab, setTab);
      });
    });

    root.querySelectorAll("[data-qdate]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft.date = btn.dataset.qdate;
        draft.time = "";
        conflictSlotHint = null;
        window.renderClientView(root, activeTab, setTab);
      });
    });

    root.querySelector("#cliDate").addEventListener("change", (e) => {
      if (e.target.value) {
        draft.date = e.target.value;
        draft.time = "";
        conflictSlotHint = null;
        window.renderClientView(root, activeTab, setTab);
      }
    });

    root.querySelector("#cliFreq").addEventListener("change", (e) => {
      draft.frequency = e.target.value;
      window.renderClientView(root, activeTab, setTab);
    });

    root.querySelectorAll(".slot-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.taken === "1") {
          conflictSlotHint = { time: btn.dataset.slot, barberId: draft.barberId, date: draft.date };
          window.renderClientView(root, activeTab, setTab);
          return;
        }
        conflictSlotHint = null;
        draft.time = btn.dataset.slot;
        window.renderClientView(root, activeTab, setTab);
      });
    });

    root.querySelectorAll(".btnSwitchFreeBarber").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft.barberId = btn.dataset.bid;
        draft.time = btn.dataset.time;
        conflictSlotHint = null;
        B.toast(`✅ Cambiado a ${B.getBarber(draft.barberId).name} a las ${draft.time}`);
        window.renderClientView(root, activeTab, setTab);
      });
    });

    root.querySelectorAll(".btnPickAltTime").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft.time = btn.dataset.time;
        conflictSlotHint = null;
        B.toast(`⏰ Horario actualizado a las ${draft.time}`);
        window.renderClientView(root, activeTab, setTab);
      });
    });

    root.querySelector("#cliName").addEventListener("input", (e) => (draft.clientName = e.target.value));
    root.querySelector("#cliPhone").addEventListener("input", (e) => (draft.clientPhone = e.target.value));
    root.querySelector("#cliNotes").addEventListener("input", (e) => (draft.clientNotes = e.target.value));

    root.querySelector("#btnBookNow").addEventListener("click", () => {
      if (!draft.time) return B.toast("Elige una hora libre en el paso 2 ⏰");
      if (!draft.clientName.trim()) return B.toast("Escribe tu nombre para confirmar.");
      const cleanPhone = draft.clientPhone.replace(/[^\d]/g, "");
      if (cleanPhone.length < 6) return B.toast("Ingresa un número de WhatsApp válido (mín. 6 dígitos).");

      const barber = B.getBarber(draft.barberId);
      // Doble verificación anti-conflictos antes de guardar
      const alreadyTaken = state.bookings.some(
        (bk) => bk.barberId === barber.id && bk.date === draft.date && bk.time === draft.time && bk.status !== "Cancelada"
      );
      if (alreadyTaken) {
        conflictSlotHint = { time: draft.time, barberId: barber.id, date: draft.date };
        draft.time = "";
        B.toast("⚠️ Ese turno ya fue reservado. Mira los barberos libres sugeridos.");
        window.renderClientView(root, activeTab, setTab);
        return;
      }

      // Registra o inicia sesión automáticamente al cliente
      B.registerOrLoginClient({
        name: draft.clientName.trim(),
        phone: cleanPhone,
        preferredCut: calc.srv.name,
        favoriteBarber: barber.name,
        notes: draft.clientNotes.trim()
      });

      const code = "BC-" + Math.floor(410 + Math.random() * 580);
      const booking = {
        code,
        client: draft.clientName.trim(),
        phone: cleanPhone,
        barberId: barber.id,
        serviceId: calc.srv.id,
        serviceName: calc.srv.name,
        extras: calc.exList.map((e) => e.name),
        total: calc.total,
        duration: calc.duration,
        date: draft.date,
        time: draft.time,
        frequency: draft.frequency,
        notes: draft.clientNotes.trim(),
        status: "Confirmada"
      };
      state.bookings.unshift(booking);
      lastPass = Object.assign({ barberName: barber.name }, booking);
      draft.time = "";
      draft.extras = [];
      B.save();
      B.toast(`¡Cita ${code} programada para el ${formatDayShort(booking.date)} y guardada en tu cuenta! 💈`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    if (lastPass) {
      const passMsg =
        `💈 PASE DE CITA — ${state.shop.name}\n` +
        `• Código: ${lastPass.code}\n` +
        `• Cliente: ${lastPass.client}\n` +
        `• Corte elegido: ${lastPass.serviceName}${lastPass.extras.length ? " + " + lastPass.extras.join(", ") : ""}\n` +
        `• Barbero: ${lastPass.barberName}\n` +
        `• Fecha/Hora: ${formatDayShort(lastPass.date)} (${lastPass.date}) a las ${lastPass.time}\n` +
        `• Frecuencia: ${lastPass.frequency || "Única"}\n` +
        `• Total: ${B.money(lastPass.total)}\n` +
        `📍 ${state.shop.address}`;
      root.querySelector("#btnPassWa").addEventListener("click", () => B.openWA(passMsg));
      root.querySelector("#btnPassCopy").addEventListener("click", () => B.copy(passMsg, "Pase de cita copiado ✅"));
      root.querySelector("#btnPassMyAgenda").addEventListener("click", () => setTab("cuenta"));
      root.querySelector("#btnHidePass").addEventListener("click", () => {
        lastPass = null;
        window.renderClientView(root, activeTab, setTab);
      });
    }
  };

  /* ---------------------------------------------------------
     TAB: SECCIÓN DE CLIENTES (REGISTRO + SESIÓN + PROGRAMACIÓN)
     --------------------------------------------------------- */
  function renderAccountTab(root, state, setTab) {
    const cli = B.getActiveClient();

    if (!cli) {
      root.innerHTML = `
        <div class="grid-2">
          <!-- REGISTRO CLIENTE NUEVO CUALQUIER DÍA -->
          <div class="card card-gold">
            <div class="card-head">
              <div>
                <div class="card-title">📝 Registro de Cliente Nuevo</div>
                <div class="card-sub">Regístrate cualquier día en 15 segundos para guardar tu estilo y programar tus citas.</div>
              </div>
              <span class="badge badge-gold">Gratis · VIP</span>
            </div>

            <div class="form-grid">
              <label class="field full">
                <span>Nombre y apellido *</span>
                <input id="regName" type="text" placeholder="Ej. Juan Carlos Torres" />
              </label>
              <label class="field">
                <span>WhatsApp / Celular *</span>
                <input id="regPhone" type="tel" placeholder="Ej. 3001122334" />
              </label>
              <label class="field">
                <span>Correo (opcional)</span>
                <input id="regEmail" type="email" placeholder="Ej. juan@correo.com" />
              </label>
              <label class="field">
                <span>¿Qué nivel de corte prefieres?</span>
                <select id="regCut">
                  ${state.services.map((s) => `<option value="${esc(s.name)}">${esc(s.name)} (${B.money(s.price)})</option>`).join("")}
                </select>
              </label>
              <label class="field">
                <span>Barbero favorito</span>
                <select id="regBarber">
                  ${state.barbers.map((b) => `<option value="${esc(b.name)}">${esc(b.name)}</option>`).join("")}
                </select>
              </label>
              <label class="field full">
                <span>Notas de tu estilo (para recordarlo siempre)</span>
                <textarea id="regNotes" rows="2" placeholder="Ej. Degradado medio con #1 a los lados, tijera arriba..."></textarea>
              </label>
            </div>

            <button class="btn btn-gold full-width" style="margin-top:14px;padding:12px" id="btnRegisterNow">
              ✅ Crear mi cuenta y programar cita
            </button>
          </div>

          <!-- INICIO DE SESIÓN RÁPIDA -->
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">🔑 Ya estoy registrado (Iniciar sesión)</div>
                <div class="card-sub">Ingresa solo tu WhatsApp para ver tus citas programadas, reprogramar o ver tus sellos VIP.</div>
              </div>
              <span class="badge badge-emerald">Sin contraseña</span>
            </div>

            <div class="form-grid">
              <label class="field full">
                <span>Tu número de WhatsApp registrado</span>
                <input id="loginPhone" type="tel" placeholder="Ej. 3005551122" />
              </label>
            </div>
            <button class="btn btn-emerald full-width" style="margin-top:12px;padding:12px" id="btnLoginNow">
              Entrar a mi programación →
            </button>

            <div class="divider"></div>
            <div class="small muted" style="margin-bottom:8px">Clientes registrados de ejemplo (haz clic para probar):</div>
            <div class="btn-row">
              ${state.clients
                .slice(0, 4)
                .map(
                  (c) =>
                    `<button type="button" class="day-pill quickLoginBtn" data-phone="${esc(c.phone)}">👤 ${esc(c.name)} (${esc(c.phone)})</button>`
                )
                .join("")}
            </div>
          </div>
        </div>
      `;

      root.querySelector("#btnRegisterNow").addEventListener("click", () => {
        const name = root.querySelector("#regName").value.trim();
        const phone = root.querySelector("#regPhone").value.replace(/[^\d]/g, "");
        if (!name) return B.toast("Escribe tu nombre para registrarte.");
        if (phone.length < 6) return B.toast("Ingresa un WhatsApp válido (mínimo 6 dígitos).");
        const preferredCut = root.querySelector("#regCut").value;
        const favoriteBarber = root.querySelector("#regBarber").value;
        const email = root.querySelector("#regEmail").value.trim();
        const notes = root.querySelector("#regNotes").value.trim();

        const created = B.registerOrLoginClient({ name, phone, email, preferredCut, favoriteBarber, notes });
        if (created) {
          draft.clientName = created.name;
          draft.clientPhone = created.phone;
          draft.clientNotes = created.notes;
          const srv = state.services.find((s) => s.name === created.preferredCut);
          if (srv) draft.serviceId = srv.id;
          B.toast(`🎉 ¡Bienvenido ${created.name}! Tu cuenta quedó registrada. Ya puedes programar tu corte.`);
          setTab("reservar");
        }
      });

      const doLogin = (rawPhone) => {
        const clean = String(rawPhone || "").replace(/[^\d]/g, "");
        const found = state.clients.find((c) => String(c.phone).replace(/[^\d]/g, "") === clean);
        if (!found) {
          return B.toast("No encontramos ese número. Regístrate en 15 segundos a la izquierda 👈");
        }
        B.registerOrLoginClient({ phone: found.phone });
        draft.clientName = found.name;
        draft.clientPhone = found.phone;
        draft.clientNotes = found.notes || "";
        B.toast(`👋 ¡Bienvenido de vuelta, ${found.name}!`);
      };

      root.querySelector("#btnLoginNow").addEventListener("click", () => doLogin(root.querySelector("#loginPhone").value));
      root.querySelectorAll(".quickLoginBtn").forEach((b) => b.addEventListener("click", () => doLogin(b.dataset.phone)));
      return;
    }

    // CLIENTE LOGUEADO: PERFIL + MIS CITAS PROGRAMADAS (REPROGRAMAR / CANCELAR)
    const clean = String(cli.phone).replace(/[^\d]/g, "");
    const myBookings = state.bookings
      .filter((bk) => String(bk.phone).replace(/[^\d]/g, "") === clean)
      .sort((a, b) => String(b.date + b.time).localeCompare(String(a.date + a.time)));

    root.innerHTML = `
      ${renderSessionBar(state, setTab)}

      <div class="split-booking">
        <!-- MIS CITAS PROGRAMADAS -->
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">📅 Mi Programación de Citas (${myBookings.length})</div>
              <div class="card-sub">Revisa, reprograma para otro día u hora, o cancela en 1 clic sin llamar.</div>
            </div>
            <button class="btn btn-gold btn-sm" id="btnAccNewBooking">+ Programar nueva cita</button>
          </div>

          <div class="list-stack">
            ${
              myBookings.length
                ? myBookings
                    .map((bk) => {
                      const br = B.getBarber(bk.barberId);
                      const isEditable = bk.status !== "Completada" && bk.status !== "Cancelada";
                      const isEditing = reschedulingCode === bk.code;
                      const badgeCls =
                        bk.status === "Completada"
                          ? "badge-emerald"
                          : bk.status === "Cancelada"
                          ? "badge-rose"
                          : bk.status === "En silla"
                          ? "badge-gold"
                          : "badge-sky";
                      const waMsg = `Hola ${state.shop.name} 👋 Soy ${cli.name}. Confirmo mi cita ${bk.code} (${bk.serviceName}) con ${br.name} para el ${bk.date} a las ${bk.time}.`;
                      return `
                        <div class="row-card ${isEditing ? "border-gold" : bk.status === "Completada" ? "border-emerald" : ""}">
                          <div class="row-between">
                            <div>
                              <strong>${formatDayShort(bk.date)} (${esc(bk.date)}) · ${esc(bk.time)}</strong>
                              <span class="small muted"> · ${esc(bk.code)}</span>
                              <div class="small muted">💈 ${esc(bk.serviceName)} · ✂️ ${esc(br.name)} · 🔁 ${esc(bk.frequency || "Única")}</div>
                            </div>
                            <div class="btn-row">
                              <strong class="gold-text">${B.money(bk.total)}</strong>
                              <span class="badge ${badgeCls}">${esc(bk.status)}</span>
                            </div>
                          </div>

                          ${
                            isEditing
                              ? `
                            <div class="divider" style="margin:6px 0"></div>
                            <div class="form-grid">
                              <label class="field">
                                <span>Nueva fecha</span>
                                <input type="date" id="resDate" value="${bk.date}" min="${B.isoDate(0)}" />
                              </label>
                              <label class="field">
                                <span>Nueva hora</span>
                                <select id="resTime">
                                  ${state.slots.map((sl) => `<option value="${sl}" ${sl === bk.time ? "selected" : ""}>${sl}</option>`).join("")}
                                </select>
                              </label>
                            </div>
                            <div class="btn-row" style="margin-top:8px">
                              <button class="btn btn-gold btn-sm btnSaveReschedule" data-code="${bk.code}">✓ Guardar nueva fecha</button>
                              <button class="btn btn-outline btn-sm btnCancelResEdit">Cancelar</button>
                            </div>`
                              : isEditable
                              ? `
                            <div class="btn-row">
                              <button class="btn btn-outline btn-sm btnStartReschedule" data-code="${bk.code}">🔄 Reprogramar día/hora</button>
                              <button class="btn btn-emerald btn-sm btnAccWa" data-msg="${esc(waMsg)}">💬 Enviar WhatsApp</button>
                              <button class="btn btn-ghost btn-sm danger-text btnCancelMyBk" data-code="${bk.code}">✕ Cancelar cita</button>
                            </div>`
                              : ""
                          }
                        </div>`;
                    })
                    .join("")
                : `<div class="row-card"><p class="muted">Todavía no tienes citas programadas. ¡Programa tu próximo corte en 20 segundos!</p></div>`
            }
          </div>
        </div>

        <!-- MI PERFIL DE CLIENTE -->
        <div class="card card-gold">
          <div class="card-head">
            <div>
              <div class="card-title">👤 Mi Perfil de Cliente</div>
              <div class="card-sub">Registrado desde ${esc(cli.registeredAt || B.isoDate(0))} · ${cli.visits} visita(s)</div>
            </div>
            <span class="badge badge-gold">${cli.stamps}/6 VIP</span>
          </div>

          <div class="form-grid">
            <label class="field full">
              <span>Nombre</span>
              <input id="profName" value="${esc(cli.name)}" />
            </label>
            <label class="field full">
              <span>WhatsApp</span>
              <input value="${esc(cli.phone)}" disabled style="opacity:.7" />
            </label>
            <label class="field full">
              <span>Nivel de corte habitual</span>
              <select id="profCut">
                ${state.services.map((s) => `<option value="${esc(s.name)}" ${cli.preferredCut === s.name ? "selected" : ""}>${esc(s.name)} (${B.money(s.price)})</option>`).join("")}
              </select>
            </label>
            <label class="field full">
              <span>Barbero favorito</span>
              <select id="profBarber">
                ${state.barbers.map((b) => `<option value="${esc(b.name)}" ${cli.favoriteBarber === b.name ? "selected" : ""}>${esc(b.name)}</option>`).join("")}
              </select>
            </label>
            <label class="field full">
              <span>Notas de estilo</span>
              <textarea id="profNotes" rows="2">${esc(cli.notes || "")}</textarea>
            </label>
          </div>
          <button class="btn btn-gold full-width" style="margin-top:12px" id="btnSaveProfile">💾 Guardar mis preferencias</button>
        </div>
      </div>
    `;

    bindSessionBar(root, setTab);

    root.querySelector("#btnAccNewBooking").addEventListener("click", () => setTab("reservar"));
    root.querySelector("#btnSaveProfile").addEventListener("click", () => {
      B.registerOrLoginClient({
        phone: cli.phone,
        name: root.querySelector("#profName").value.trim() || cli.name,
        preferredCut: root.querySelector("#profCut").value,
        favoriteBarber: root.querySelector("#profBarber").value,
        notes: root.querySelector("#profNotes").value.trim()
      });
      B.toast("Preferencias de tu perfil actualizadas ✅");
    });

    root.querySelectorAll(".btnStartReschedule").forEach((b) => {
      b.addEventListener("click", () => {
        reschedulingCode = b.dataset.code;
        renderAccountTab(root, state, setTab);
      });
    });
    root.querySelectorAll(".btnCancelResEdit").forEach((b) => {
      b.addEventListener("click", () => {
        reschedulingCode = null;
        renderAccountTab(root, state, setTab);
      });
    });
    root.querySelectorAll(".btnSaveReschedule").forEach((b) => {
      b.addEventListener("click", () => {
        const bk = state.bookings.find((x) => x.code === b.dataset.code);
        if (!bk) return;
        const newDate = root.querySelector("#resDate").value;
        const newTime = root.querySelector("#resTime").value;
        const conflict = state.bookings.some(
          (x) => x.code !== bk.code && x.barberId === bk.barberId && x.date === newDate && x.time === newTime && x.status !== "Cancelada"
        );
        if (conflict) return B.toast("Ese horario ya está ocupado con ese barbero. Elige otra hora ⏰");
        bk.date = newDate;
        bk.time = newTime;
        bk.status = "Confirmada";
        reschedulingCode = null;
        B.save();
        B.toast(`🔄 Cita ${bk.code} reprogramada para ${formatDayShort(newDate)} a las ${newTime} ✅`);
      });
    });
    root.querySelectorAll(".btnCancelMyBk").forEach((b) => {
      b.addEventListener("click", () => {
        const bk = state.bookings.find((x) => x.code === b.dataset.code);
        if (bk && window.confirm("¿Seguro que deseas cancelar esta cita?")) {
          bk.status = "Cancelada";
          B.save();
          B.toast(`Cita ${bk.code} cancelada. El horario quedó liberado.`);
        }
      });
    });
    root.querySelectorAll(".btnAccWa").forEach((b) => b.addEventListener("click", () => B.openWA(b.dataset.msg)));
  }

  /* ---------------------------------------------------------
     TAB: GALERÍA DE ESTILOS Y TIENDA DE BARBERÍA
     --------------------------------------------------------- */
  function renderStylesShopTab(root, state, setTab) {
    root.innerHTML = `
      ${renderSessionBar(state, setTab)}

      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">✂️ Galería de Estilos según tu Necesidad</div>
            <div class="card-sub">¿No sabes qué nivel elegir? Elige tu estilo visual y te lo cargamos listo para programar.</div>
          </div>
          <span class="badge badge-gold">Guía rápida</span>
        </div>

        <div class="grid-2">
          ${(state.styleGallery || [])
            .map((st) => {
              const srv = state.services.find((s) => s.id === st.serviceId) || state.services[0];
              return `
                <div class="style-card">
                  <div class="style-visual">
                    <span>${st.icon}</span>
                    <span class="badge badge-gold">${esc(srv.name)} · ${B.money(srv.price)}</span>
                  </div>
                  <div>
                    <div class="row-between">
                      <strong style="font-size:16px">${esc(st.name)}</strong>
                      <span class="small muted">${esc(st.tag)}</span>
                    </div>
                    <p class="small muted" style="margin-top:4px">${esc(st.desc)}</p>
                  </div>
                  <button class="btn btn-gold btn-sm full-width btnPickStyle" data-srv="${srv.id}" data-style="${esc(st.name)}">
                    💈 Programar este estilo →
                  </button>
                </div>`;
            })
            .join("")}
        </div>
      </div>

      <div class="card card-gold">
        <div class="card-head">
          <div>
            <div class="card-title">🧴 Tienda Grooming — ${esc(state.shop.name)}</div>
            <div class="card-sub">Productos profesionales para mantener tu corte impecable en casa.</div>
          </div>
          <span class="badge badge-emerald">Recoge en local o envío</span>
        </div>

        <div class="grid-2">
          ${(state.products || [])
            .map((p) => {
              const waOrder = `Hola ${state.shop.name} 👋 Quiero apartar este producto: ${p.name} (${B.money(p.price)}). ¿Lo tienen disponible hoy?`;
              return `
                <div class="row-card">
                  <div class="row-between">
                    <div>
                      <strong style="font-size:15px">${p.icon} ${esc(p.name)}</strong>
                      <div class="small gold-text">${esc(p.tag)}</div>
                    </div>
                    <strong class="gold-text" style="font-size:18px">${B.money(p.price)}</strong>
                  </div>
                  <p class="small muted">${esc(p.desc)}</p>
                  <div class="btn-row">
                    ${
                      p.extraId
                        ? `<button class="btn btn-gold btn-sm btnAddProdToQuote" data-extra="${p.extraId}">➕ Sumar a mi reserva</button>`
                        : ""
                    }
                    <button class="btn btn-emerald btn-sm btnOrderProdWa" data-msg="${esc(waOrder)}">💬 Apartar por WhatsApp</button>
                  </div>
                </div>`;
            })
            .join("")}
        </div>
      </div>
    `;

    bindSessionBar(root, setTab);

    root.querySelectorAll(".btnPickStyle").forEach((b) => {
      b.addEventListener("click", () => {
        draft.serviceId = b.dataset.srv;
        draft._userPickedService = true;
        draft.clientNotes = "Estilo elegido: " + b.dataset.style;
        B.toast(`✂️ Estilo "${b.dataset.style}" cargado. Elige tu día y hora.`);
        setTab("reservar");
      });
    });

    root.querySelectorAll(".btnAddProdToQuote").forEach((b) => {
      b.addEventListener("click", () => {
        if (!draft.extras.includes(b.dataset.extra)) draft.extras.push(b.dataset.extra);
        B.toast("🧴 Producto sumado a tu reserva ✅");
        setTab("reservar");
      });
    });

    root.querySelectorAll(".btnOrderProdWa").forEach((b) => {
      b.addEventListener("click", () => B.openWA(b.dataset.msg));
    });
  }

  function renderVipTab(root, state, setTab) {
    const active = B.getActiveClient();
    const clean = (active ? active.phone : vipSearch).replace(/[^\d]/g, "");
    const found =
      state.clients.find((c) => String(c.phone).replace(/[^\d]/g, "").includes(clean) && clean.length >= 4) ||
      state.clients[0];
    const remaining = Math.max(0, 6 - found.stamps);
    const refMsg = `¡Ey! Te recomiendo ${state.shop.name} 💈 Puedes elegir Corte Básico, Normal, Intermedio o Profesional y programar el día que quieras sin hacer fila. Con mi código TRAE1AMIGO nos dan ${B.money(5)} de descuento a los dos.`;

    root.innerHTML = `
      ${renderSessionBar(state, setTab)}
      <div class="grid-2">
        <div class="vip-card">
          <div class="row-between">
            <div>
              <span class="badge badge-gold">👑 CLUB VIP DIGITAL</span>
              <h2 style="margin-top:8px;font-size:22px">${esc(found.name)}</h2>
              <div class="small muted">Barbero habitual: ${esc(found.favoriteBarber)} · ${found.visits} visitas totales</div>
            </div>
            <div style="text-align:right">
              <div class="gold-text" style="font-size:26px;font-weight:900">${found.stamps}/6</div>
              <div class="small muted">Sellos activos</div>
            </div>
          </div>

          <div class="stamps-row">
            ${[1, 2, 3, 4, 5, 6]
              .map((n) => {
                if (n === 6 && found.stamps >= 6) return `<div class="stamp free">¡GRATIS!</div>`;
                if (n === 6) return `<div class="stamp free">6°<br/>GRATIS</div>`;
                return `<div class="stamp ${found.stamps >= n ? "filled" : ""}">${found.stamps >= n ? "💈" : n}</div>`;
              })
              .join("")}
          </div>

          <div class="row-card border-gold">
            ${
              remaining === 0
                ? `<strong class="emerald-text">🎉 ¡FELICIDADES! Tu próximo corte es 100% GRATIS.</strong>`
                : `<strong>Te faltan solo ${remaining} corte(s) para tu corte GRATIS 🎁</strong>`
            }
            <div class="small muted">Cada vez que finalizas un servicio, tu sello se suma automáticamente con tu número de WhatsApp.</div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">Consultar mi tarjeta VIP</div>
              <div class="card-sub">Ingresa tu número de WhatsApp (prueba: 3005551122 o 3147778899)</div>
            </div>
          </div>
          <div class="btn-row">
            <input id="vipInput" style="flex:1;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--bg);color:var(--text)" value="${esc(active ? active.phone : vipSearch)}" placeholder="Ej. 3005551122" />
            <button class="btn btn-gold" id="btnSearchVip">Consultar</button>
          </div>

          <div class="divider"></div>
          <div class="card-title" style="font-size:15px">🤝 Trae un amigo y ganan ambos</div>
          <p class="small muted" style="margin:6px 0 12px">Comparte tu pase por WhatsApp: tu amigo recibe <strong>${B.money(5)} OFF</strong> en su primer corte y tú también en el siguiente.</p>
          <div class="btn-row">
            <button class="btn btn-emerald btn-sm" id="btnShareRef">💬 Compartir invitación WhatsApp</button>
            <button class="btn btn-outline btn-sm" id="btnCopyRef">📋 Copiar código TRAE1AMIGO</button>
          </div>
        </div>
      </div>
    `;

    bindSessionBar(root, setTab);
    root.querySelector("#btnSearchVip").addEventListener("click", () => {
      vipSearch = root.querySelector("#vipInput").value;
      renderVipTab(root, state, setTab);
    });
    root.querySelector("#btnShareRef").addEventListener("click", () => B.openWA(refMsg, ""));
    root.querySelector("#btnCopyRef").addEventListener("click", () => B.copy("TRAE1AMIGO", "Código de referido copiado ✅"));
  }

  function renderReviewTab(root, state, setTab) {
    const active = B.getActiveClient();
    root.innerHTML = `
      ${renderSessionBar(state, setTab)}
      <div class="card card-gold" style="max-width:680px;margin:0 auto">
        <div class="card-head">
          <div>
            <div class="card-title">¿Cómo quedó tu corte hoy?</div>
            <div class="card-sub">Toma 5 segundos. Las opiniones de 5★ apoyan a tu barbero; si algo falló, lo arreglamos hoy mismo en privado.</div>
          </div>
          <span class="badge badge-gold">⭐ QR del Espejo</span>
        </div>

        <div class="form-grid">
          <label class="field">
            <span>Tu nombre</span>
            <input id="rvName" placeholder="Ej. Carlos Méndez" value="${esc(active ? active.name : "")}" />
          </label>
          <label class="field">
            <span>¿Quién te atendió?</span>
            <select id="rvBarber">
              ${state.barbers.map((b) => `<option>${esc(b.name)}</option>`).join("")}
            </select>
          </label>
        </div>

        <div class="small muted" style="margin-top:14px">Toca las estrellas:</div>
        <div class="star-row">
          ${[1, 2, 3, 4, 5]
            .map((n) => `<button type="button" class="star-btn ${clientRating >= n ? "on" : ""}" data-st="${n}">${clientRating >= n ? "★" : "☆"}</button>`)
            .join("")}
        </div>

        <label class="field full">
          <span>Comentario breve</span>
          <textarea id="rvText" rows="3" placeholder="Ej. Excelente atención y degradado limpio..."></textarea>
        </label>

        <button class="btn btn-gold" style="margin-top:12px" id="btnSendBarberReview">Enviar calificación</button>

        ${
          lastReviewFeedback
            ? lastReviewFeedback.rating >= 4
              ? `
            <div class="row-card border-emerald" style="margin-top:16px">
              <strong class="emerald-text">🎉 ¡Gracias por tus ${lastReviewFeedback.rating} estrellas!</strong>
              <p class="small muted">Ayúdanos pegando tu reseña en Google Maps y muéstrala en recepción para un <strong>lavado mentolado gratis</strong> en tu próxima visita.</p>
              <button class="btn btn-emerald btn-sm" id="btnCopyGoogleRev">📋 Copiar reseña para Google</button>
            </div>`
              : `
            <div class="row-card border-rose" style="margin-top:16px">
              <strong class="danger-text">🙏 Lamentamos que no haya sido una experiencia 10/10</strong>
              <p class="small muted">Enviamos una <strong>alerta privada directa al dueño</strong> de ${esc(state.shop.name)} para compensarte hoy mismo (garantía de retoque gratis).</p>
            </div>`
            : ""
        }
      </div>
    `;

    bindSessionBar(root, setTab);
    root.querySelectorAll("[data-st]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clientRating = Number(btn.dataset.st);
        renderReviewTab(root, state, setTab);
      });
    });

    root.querySelector("#btnSendBarberReview").addEventListener("click", () => {
      if (!clientRating) return B.toast("Selecciona entre 1 y 5 estrellas ⭐");
      const rev = {
        id: "R-" + Math.floor(100 + Math.random() * 899),
        client: root.querySelector("#rvName").value.trim() || "Cliente VIP",
        barber: root.querySelector("#rvBarber").value,
        rating: clientRating,
        comment: root.querySelector("#rvText").value.trim() || (clientRating >= 4 ? "Excelente servicio y puntualidad." : "Quisiera comentar una mejora."),
        date: B.isoDate(0),
        handled: clientRating >= 4
      };
      state.reviews.unshift(rev);
      lastReviewFeedback = rev;
      clientRating = 0;
      B.save();
      B.toast(rev.rating >= 4 ? "¡Gracias por apoyar a tu barbero! ⭐" : "Alerta privada enviada al dueño.");
    });

    const cp = root.querySelector("#btnCopyGoogleRev");
    if (cp) cp.addEventListener("click", () => B.copy(lastReviewFeedback.comment, "Reseña copiada para Google Maps ⭐"));
  }
})();
