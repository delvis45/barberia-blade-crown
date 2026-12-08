/* =========================================================
   VISTA CLIENTE — EXPERIENCIA MÓVIL TOP PARA BARBERÍA
   ========================================================= */
(function () {
  const B = window.BarberStore;
  const esc = B.esc;

  const draft = {
    serviceId: "cut-barba",
    extras: [],
    barberId: "b-leo",
    date: B.isoDate(0),
    time: "",
    clientName: "",
    clientPhone: ""
  };

  let lastPass = null;
  let vipSearch = "3005551122";
  let clientRating = 0;
  let lastReviewFeedback = null;

  function calcDraft(state) {
    const srv = state.services.find((s) => s.id === draft.serviceId) || state.services[0];
    const exList = state.extras.filter((e) => draft.extras.includes(e.id));
    const exTotal = exList.reduce((a, e) => a + e.price, 0);
    const total = srv.price + exTotal;
    const duration = srv.duration + exList.length * 10;
    return { srv, exList, exTotal, total, duration };
  }

  window.renderClientView = function (root, activeTab, setTab) {
    const state = B.get();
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
          <div class="small muted">${esc(c.srv.name)}</div>
          <strong class="gold-text" style="font-size:16px">${B.money(c.total)} · ${c.duration} min</strong>
        </div>
        <button class="btn btn-gold btn-sm" id="dockReserveBtn">Reservar ahora →</button>
      `;
      dock.querySelector("#dockReserveBtn").addEventListener("click", () => {
        setTab("reservar");
        const el = document.getElementById("stepConfirmCard");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      });
    }

    if (activeTab === "vip") {
      renderVipTab(root, state);
      return;
    }

    if (activeTab === "opinar") {
      renderReviewTab(root, state);
      return;
    }

    // TAB PRINCIPAL: RESERVAR + FILA EN VIVO
    const calc = calcDraft(state);
    const takenSlots = state.bookings
      .filter((bk) => bk.date === draft.date && bk.barberId === draft.barberId)
      .map((bk) => bk.time);

    root.innerHTML = `
      <!-- Hero Live Status -->
      <section class="hero-card">
        <div class="hero-top">
          <div>
            <span class="badge badge-emerald">● Abierto ahora · Sin descargas</span>
            <h1 class="hero-title">Reserva tu corte en 20 segundos</h1>
            <p class="hero-sub">Elige tu servicio, tu barbero favorito y tu hora exacta. Sin esperar en chat ni filas eternas.</p>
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
              <span class="badge badge-emerald">✓ CITA RESERVADA AL INSTANTE</span>
              <h2 style="margin-top:8px;font-size:21px">Pase Digital · ${esc(lastPass.code)}</h2>
              <div class="muted">${esc(lastPass.client)} · ${esc(lastPass.date)} a las <strong class="gold-text">${esc(lastPass.time)}</strong></div>
            </div>
            <div style="text-align:right">
              <div class="small muted">Total transparente</div>
              <div class="gold-text" style="font-size:26px;font-weight:900">${B.money(lastPass.total)}</div>
            </div>
          </div>
          <div class="ticket-cut"></div>
          <div class="row-between small">
            <div>💈 Servicio: <strong>${esc(lastPass.serviceName)}</strong>${lastPass.extras.length ? ` + ${esc(lastPass.extras.join(", "))}` : ""}</div>
            <div>✂️ Barbero: <strong>${esc(lastPass.barberName)}</strong> · ⏱️ ${lastPass.duration} min</div>
          </div>
          <div class="btn-row" style="margin-top:14px">
            <button class="btn btn-gold btn-sm" id="btnPassWa">💬 Enviar mi pase por WhatsApp</button>
            <button class="btn btn-outline btn-sm" id="btnPassCopy">📋 Copiar resumen</button>
            <button class="btn btn-ghost btn-sm" id="btnHidePass">Reservar otra cita</button>
          </div>
        </section>`
          : ""
      }

      <div class="split-booking">
        <div>
          <!-- PASO 1: SERVICIOS -->
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">1. Elige tu servicio</div>
                <div class="card-sub">Precios claros y tiempo exacto en silla.</div>
              </div>
              <span class="badge badge-gold">Paso 1 de 3</span>
            </div>
            <div class="service-grid">
              ${state.services
                .map(
                  (s) => `
                <button type="button" class="service-card ${s.id === draft.serviceId ? "selected" : ""}" data-srv="${s.id}">
                  <div class="service-top">
                    <strong>${esc(s.name)}</strong>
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
            <div style="font-weight:800;font-size:13.5px;margin-bottom:8px">✨ Potencia tu corte (opcional en 1 toque):</div>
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

          <!-- PASO 2: BARBERO Y HORARIO -->
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">2. Elige barbero, día y hora real</div>
                <div class="card-sub">Los turnos ocupados se bloquean al instante para respetar tu tiempo.</div>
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

            <div class="form-grid" style="margin-bottom:12px">
              <label class="field full">
                <span>Fecha deseada</span>
                <input type="date" id="cliDate" value="${draft.date}" min="${B.isoDate(0)}" />
              </label>
            </div>

            <div class="small muted" style="margin-bottom:8px">Horarios libres con <strong>${esc(B.getBarber(draft.barberId).name)}</strong>:</div>
            <div class="slot-grid">
              ${state.slots
                .map((slot) => {
                  const isTaken = takenSlots.includes(slot);
                  const isSel = draft.time === slot && !isTaken;
                  return `<button type="button" class="slot-btn ${isTaken ? "taken" : isSel ? "selected" : ""}" data-slot="${slot}" ${isTaken ? "disabled" : ""}>${slot}</button>`;
                })
                .join("")}
            </div>
          </div>
        </div>

        <!-- PASO 3: CONFIRMACIÓN -->
        <div class="card card-gold" id="stepConfirmCard" style="position:sticky;top:80px">
          <div class="card-head">
            <div>
              <div class="card-title">3. Confirma tu turno</div>
              <div class="card-sub">Pagas en la barbería al finalizar.</div>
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
              <span>📅 Fecha y hora</span>
              <strong style="color:var(--text)">${draft.date} · ${draft.time ? draft.time : "Falta elegir hora"}</strong>
            </div>
            <div class="row-between small muted">
              <span>⏱️ Duración estimada</span>
              <strong style="color:var(--text)">${calc.duration} min</strong>
            </div>
            <div class="divider" style="margin:6px 0"></div>
            <div class="row-between">
              <strong>TOTAL A PAGAR</strong>
              <span class="gold-text" style="font-size:24px;font-weight:900">${B.money(calc.total)}</span>
            </div>
          </div>

          <div class="form-grid" style="margin-top:14px">
            <label class="field full">
              <span>Tu nombre</span>
              <input id="cliName" type="text" placeholder="Ej. Mateo Ramírez" value="${esc(draft.clientName)}" />
            </label>
            <label class="field full">
              <span>Tu WhatsApp (para recordatorio 2h antes y sellos VIP)</span>
              <input id="cliPhone" type="tel" placeholder="Ej. 3005551122" value="${esc(draft.clientPhone)}" />
            </label>
          </div>

          <button class="btn btn-gold full-width" style="margin-top:14px;padding:13px" id="btnBookNow">
            💈 Reservar mi turno gratis
          </button>
          <p class="small muted" style="margin-top:10px;text-align:center">
            🛡️ Compromiso claro: si no puedes asistir, avísanos 2h antes por WhatsApp sin ningún cobro.
          </p>
        </div>
      </div>
    `;

    // Bindings
    root.querySelectorAll("[data-srv]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft.serviceId = btn.dataset.srv;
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
        window.renderClientView(root, activeTab, setTab);
      });
    });

    root.querySelector("#cliDate").addEventListener("change", (e) => {
      draft.date = e.target.value;
      draft.time = "";
      window.renderClientView(root, activeTab, setTab);
    });

    root.querySelectorAll(".slot-btn:not(.taken)").forEach((btn) => {
      btn.addEventListener("click", () => {
        draft.time = btn.dataset.slot;
        window.renderClientView(root, activeTab, setTab);
      });
    });

    root.querySelector("#cliName").addEventListener("input", (e) => (draft.clientName = e.target.value));
    root.querySelector("#cliPhone").addEventListener("input", (e) => (draft.clientPhone = e.target.value));

    root.querySelector("#btnBookNow").addEventListener("click", () => {
      if (!draft.time) return B.toast("Elige una hora libre en el paso 2 ⏰");
      if (!draft.clientName.trim()) return B.toast("Escribe tu nombre para reservar.");
      const barber = B.getBarber(draft.barberId);
      const code = "BC-" + Math.floor(410 + Math.random() * 580);
      const booking = {
        code,
        client: draft.clientName.trim(),
        phone: draft.clientPhone.trim() || "3000000000",
        barberId: barber.id,
        serviceId: calc.srv.id,
        serviceName: calc.srv.name,
        extras: calc.exList.map((e) => e.name),
        total: calc.total,
        duration: calc.duration,
        date: draft.date,
        time: draft.time,
        status: "Confirmada"
      };
      state.bookings.unshift(booking);
      lastPass = Object.assign({ barberName: barber.name }, booking);
      draft.time = "";
      draft.extras = [];
      B.save();
      B.toast(`¡Turno ${code} confirmado con ${barber.name}! 💈`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    if (lastPass) {
      const passMsg =
        `💈 PASE DE CITA — ${state.shop.name}\n` +
        `• Código: ${lastPass.code}\n` +
        `• Cliente: ${lastPass.client}\n` +
        `• Servicio: ${lastPass.serviceName}${lastPass.extras.length ? " + " + lastPass.extras.join(", ") : ""}\n` +
        `• Barbero: ${lastPass.barberName}\n` +
        `• Fecha/Hora: ${lastPass.date} a las ${lastPass.time}\n` +
        `• Total: ${B.money(lastPass.total)}\n` +
        `📍 ${state.shop.address}`;
      root.querySelector("#btnPassWa").addEventListener("click", () => B.openWA(passMsg));
      root.querySelector("#btnPassCopy").addEventListener("click", () => B.copy(passMsg, "Pase de cita copiado ✅"));
      root.querySelector("#btnHidePass").addEventListener("click", () => {
        lastPass = null;
        window.renderClientView(root, activeTab, setTab);
      });
    }
  };

  function renderVipTab(root, state) {
    const clean = vipSearch.replace(/[^\d]/g, "");
    const found =
      state.clients.find((c) => c.phone.replace(/[^\d]/g, "").includes(clean) && clean.length >= 4) ||
      state.clients[0];
    const remaining = Math.max(0, 6 - found.stamps);
    const refMsg = `¡Ey! Te recomiendo ${state.shop.name} 💈 Puedes reservar en 20 segundos sin hacer fila y si das mi código TRAE1AMIGO nos dan ${B.money(5)} de descuento a los dos.`;

    root.innerHTML = `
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
            <input id="vipInput" style="flex:1;padding:10px 12px;border-radius:10px;border:1px solid var(--border);background:var(--bg);color:var(--text)" value="${esc(vipSearch)}" placeholder="Ej. 3005551122" />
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

    root.querySelector("#btnSearchVip").addEventListener("click", () => {
      vipSearch = root.querySelector("#vipInput").value;
      renderVipTab(root, state);
    });
    root.querySelector("#btnShareRef").addEventListener("click", () => B.openWA(refMsg, ""));
    root.querySelector("#btnCopyRef").addEventListener("click", () => B.copy("TRAE1AMIGO", "Código de referido copiado ✅"));
  }

  function renderReviewTab(root, state) {
    root.innerHTML = `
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
            <input id="rvName" placeholder="Ej. Carlos Méndez" />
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

    root.querySelectorAll("[data-st]").forEach((btn) => {
      btn.addEventListener("click", () => {
        clientRating = Number(btn.dataset.st);
        renderReviewTab(root, state);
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
