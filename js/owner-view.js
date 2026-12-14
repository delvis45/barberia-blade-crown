/* =========================================================
   PANEL DUEÑO / BARBERO — CONTROL EN 60 SEGUNDOS
   ========================================================= */
(function () {
  const B = window.BarberStore;
  const esc = B.esc;

  let barberFilter = "all";
  let dateScope = "all"; // "all" | "today"
  let chartPeriod = "week"; // "week" | "month"

  function getTodaySalesLedger(state) {
    const today = B.isoDate(0);
    const completedBookings = state.bookings
      .filter((bk) => bk.date === today && bk.status === "Completada")
      .map((bk) => ({
        id: bk.code,
        time: bk.time,
        client: bk.client,
        concept: bk.serviceName + (bk.extras && bk.extras.length ? " + " + bk.extras.join(", ") : ""),
        baseService: bk.serviceName,
        hasExtras: Boolean(bk.extras && bk.extras.length),
        barberId: bk.barberId,
        amount: Number(bk.total) || 0,
        paymentMethod: bk.paymentMethod || "Efectivo",
        category: "Cita",
        date: bk.date
      }));
    const quick = (state.quickSales || [])
      .filter((q) => q.date === today)
      .map((q) => ({
        id: q.id,
        time: q.time,
        client: q.client,
        concept: q.concept,
        baseService: q.concept,
        hasExtras: q.category === "Producto",
        barberId: q.barberId,
        amount: Number(q.amount) || 0,
        paymentMethod: q.paymentMethod || "Efectivo",
        category: q.category || "Caja",
        date: q.date
      }));
    return completedBookings.concat(quick).sort((a, b) => String(b.time).localeCompare(String(a.time)));
  }

  window.renderOwnerView = function (root, activeTab, setTab) {
    const state = B.get();
    const dock = document.getElementById("mobileDock");
    if (dock) {
      dock.innerHTML = `
        <div class="small muted">Fila sin cita: <strong class="gold-text">${state.shop.walkinsWaiting} esperando</strong></div>
        <div class="btn-row">
          <button class="btn btn-outline btn-sm" id="dockMinusWalk">-1 pasó</button>
          <button class="btn btn-gold btn-sm" id="dockPlusWalk">+1 llegó</button>
        </div>
      `;
      dock.querySelector("#dockMinusWalk").addEventListener("click", () => {
        state.shop.walkinsWaiting = Math.max(0, state.shop.walkinsWaiting - 1);
        B.save();
        B.toast("Fila en vivo actualizada ✅");
      });
      dock.querySelector("#dockPlusWalk").addEventListener("click", () => {
        state.shop.walkinsWaiting += 1;
        B.save();
        B.toast("Se sumó 1 cliente sin cita a la fila en vivo 💈");
      });
    }

    if (activeTab === "dashboard") {
      renderSalesDashboardTab(root, state, setTab);
      return;
    }
    if (activeTab === "barberos") {
      renderBarbersFinanceTab(root, state);
      return;
    }
    if (activeTab === "rescate") {
      renderRescueTab(root, state);
      return;
    }
    if (activeTab === "escudo") {
      renderOwnerReviewsTab(root, state);
      return;
    }

    // TAB AGENDA + CAJA HOY + FILA EN VIVO
    const today = B.isoDate(0);
    const todayBookings = state.bookings.filter((bk) => bk.date === today);
    const ledgerToday = getTodaySalesLedger(state);
    const revenueToday = ledgerToday.reduce((a, b) => a + b.amount, 0);
    const projectedToday =
      revenueToday +
      todayBookings.filter((bk) => bk.status !== "Completada").reduce((a, b) => a + b.total, 0);
    const avgTicket = ledgerToday.length ? Math.round(revenueToday / ledgerToday.length) : 0;
    const completed = todayBookings.filter((bk) => bk.status === "Completada");
    const pendingConfirm = state.bookings.filter((bk) => bk.status === "Pendiente").length;
    const inactiveClients = state.clients.filter((c) => c.daysAgo >= 21).length;
    const redReviews = state.reviews.filter((r) => r.rating <= 3 && !r.handled).length;

    const filteredBookings = state.bookings.filter((bk) => {
      const okBarber = barberFilter === "all" || bk.barberId === barberFilter;
      const okDate = dateScope === "all" || bk.date === today;
      return okBarber && okDate && bk.status !== "Cancelada";
    });

    root.innerHTML = `
      <!-- KPIs Financieros en Vivo -->
      <section class="grid-4" style="margin-bottom:16px">
        <div class="kpi-card">
          <div class="kpi-label">Caja cobrada hoy</div>
          <div class="kpi-num emerald-text">${B.money(revenueToday)}</div>
          <div class="kpi-note">Proyectado del día: ${B.money(projectedToday)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Ticket promedio</div>
          <div class="kpi-num gold-text">${B.money(avgTicket)}</div>
          <div class="kpi-note">${completed.length} servicio(s) cerrados hoy</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Por confirmar (No-Show)</div>
          <div class="kpi-num" style="color:${pendingConfirm ? "var(--amber)" : "var(--emerald)"}">${pendingConfirm}</div>
          <div class="kpi-note">Envía recordatorio en 1 clic</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Dinero dormido (21+ días)</div>
          <div class="kpi-num" style="color:var(--sky)">${inactiveClients} clientes</div>
          <div class="kpi-note">${redReviews ? `🚨 ${redReviews} alerta(s) reseña` : "Reputación limpia ✓"}</div>
        </div>
      </section>

      <div class="split-booking">
        <!-- Agenda Inteligente -->
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">📅 Agenda Programada & Cobro en 1 Clic</div>
              <div class="card-sub">Incluye reservas de hoy y cualquier día futuro programado por clientes.</div>
            </div>
            <div class="btn-row">
              <select id="ownerDateScope" style="padding:7px 10px;border-radius:9px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:12.5px">
                <option value="all" ${dateScope === "all" ? "selected" : ""}>Todas las fechas</option>
                <option value="today" ${dateScope === "today" ? "selected" : ""}>Solo hoy</option>
              </select>
              <select id="ownerBarberFilter" style="padding:7px 10px;border-radius:9px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:12.5px">
                <option value="all" ${barberFilter === "all" ? "selected" : ""}>Todos los barberos</option>
                ${state.barbers.map((br) => `<option value="${br.id}" ${barberFilter === br.id ? "selected" : ""}>${esc(br.name)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="list-stack">
            ${filteredBookings
              .map((bk) => {
                const br = B.getBarber(bk.barberId);
                const remMsg = `Hola ${bk.client} 👋 Te recordamos tu turno hoy en ${state.shop.name} a las ${bk.time} con ${br.name} (${bk.serviceName}). ¿Nos confirmas con un SÍ? 💈`;
                const revLinkMsg = `¡Gracias por tu visita hoy, ${bk.client}! 💈 Ya sumaste +1 sello en tu tarjeta VIP. ¿Nos regalas 5 segundos calificando cómo quedó tu corte con ${br.name}?`;
                const badgeCls =
                  bk.status === "Completada"
                    ? "badge-emerald"
                    : bk.status === "En silla"
                    ? "badge-gold"
                    : bk.status === "Confirmada"
                    ? "badge-sky"
                    : "badge-amber";
                return `
                  <div class="row-card ${bk.status === "En silla" ? "border-gold" : bk.status === "Completada" ? "border-emerald" : ""}">
                    <div class="row-between">
                      <div>
                        <strong>${esc(bk.date === today ? "Hoy" : bk.date)} · ${esc(bk.time)} — ${esc(bk.client)}</strong>
                        <span class="small muted"> (${esc(bk.code)})</span>
                        <div class="small muted">✂️ ${esc(br.name)} · <strong>${esc(bk.serviceName)}</strong>${bk.extras.length ? " + " + esc(bk.extras.join(", ")) : ""}${bk.frequency && bk.frequency !== "Única" ? " · 🔁 " + esc(bk.frequency) : ""}</div>
                      </div>
                      <div class="btn-row">
                        <strong class="gold-text" style="font-size:16px">${B.money(bk.total)}</strong>
                        <span class="badge ${badgeCls}">${esc(bk.status)}</span>
                      </div>
                    </div>
                    <div class="btn-row">
                      ${bk.status === "Pendiente" ? `<button class="btn btn-outline btn-sm btnStatus" data-code="${bk.code}" data-next="Confirmada">✓ Confirmar</button>` : ""}
                      ${bk.status === "Pendiente" || bk.status === "Confirmada" ? `<button class="btn btn-gold btn-sm btnStatus" data-code="${bk.code}" data-next="En silla">💈 Pasar a silla</button>` : ""}
                      ${bk.status !== "Completada" ? `<button class="btn btn-emerald btn-sm btnCheckout" data-code="${bk.code}">💰 Cobrar + Sello VIP</button>` : `<button class="btn btn-outline btn-sm btnWaQuick" data-phone="${esc(bk.phone)}" data-msg="${esc(revLinkMsg)}">⭐ Pedir reseña WhatsApp</button>`}
                      ${bk.status !== "Completada" ? `<button class="btn btn-outline btn-sm btnWaQuick" data-phone="${esc(bk.phone)}" data-msg="${esc(remMsg)}">💬 Recordatorio 2h</button>` : ""}
                    </div>
                  </div>`;
              })
              .join("")}
          </div>
        </div>

        <!-- Panel Derecho: Fila en Vivo + Atajos de Dinero -->
        <div>
          <div class="card card-gold">
            <div class="card-head">
              <div>
                <div class="card-title">🚶 Control de Fila Sin Cita</div>
                <div class="card-sub">Lo que cambies aquí se ve al instante en la Vista Cliente.</div>
              </div>
              <span class="badge badge-emerald">● En vivo</span>
            </div>

            <div class="row-card" style="text-align:center">
              <div class="small muted">Clientes esperando en sofá sin cita</div>
              <div class="gold-text" style="font-size:40px;font-weight:900;line-height:1.1">${state.shop.walkinsWaiting}</div>
              <div class="small muted">Espera estimada visible al cliente: <strong>~${B.getEstimatedWaitMins()} min</strong></div>
              <div class="btn-row" style="justify-content:center;margin-top:6px">
                <button class="btn btn-outline" id="btnWalkMinus">− Pasó a silla</button>
                <button class="btn btn-gold" id="btnWalkPlus">+ Entró sin cita</button>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-title">⚡ Acciones Rápidas de Dinero</div>
                <div class="card-sub">Atajos clave para no dejar plata sobre la mesa.</div>
              </div>
            </div>
            <div class="list-stack">
              <div class="row-card">
                <div class="row-between">
                  <div>
                    <strong>Liquidación automática de barberos</strong>
                    <div class="small muted">Cálculo exacto (${state.shop.commissionPct}% barbero / ${100 - state.shop.commissionPct}% local).</div>
                  </div>
                  <button class="btn btn-outline btn-sm jumpOwnerTab" data-tab="barberos">Ver cuentas →</button>
                </div>
              </div>
              <div class="row-card">
                <div class="row-between">
                  <div>
                    <strong>Rescatar ${inactiveClients} clientes inactivos</strong>
                    <div class="small muted">Llevan +21 días sin corte. Mensajes listos para llenar hoy.</div>
                  </div>
                  <button class="btn btn-gold btn-sm jumpOwnerTab" data-tab="rescate">Recuperar →</button>
                </div>
              </div>
              ${
                redReviews
                  ? `
                <div class="row-card border-rose">
                  <div class="row-between">
                    <div>
                      <strong class="danger-text">🚨 ${redReviews} alerta(s) de reseña privada</strong>
                      <div class="small muted">Resuélvelo hoy antes de que se vuelva mala reseña pública.</div>
                    </div>
                    <button class="btn btn-rose btn-sm jumpOwnerTab" data-tab="escudo">Atender →</button>
                  </div>
                </div>`
                  : ""
              }
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelector("#ownerDateScope").addEventListener("change", (e) => {
      dateScope = e.target.value;
      window.renderOwnerView(root, activeTab, setTab);
    });

    root.querySelector("#ownerBarberFilter").addEventListener("change", (e) => {
      barberFilter = e.target.value;
      window.renderOwnerView(root, activeTab, setTab);
    });

    root.querySelectorAll(".btnStatus").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bk = state.bookings.find((x) => x.code === btn.dataset.code);
        if (bk) {
          bk.status = btn.dataset.next;
          B.save();
          B.toast(`${bk.client} actualizado a "${bk.status}" 💈`);
        }
      });
    });

    root.querySelectorAll(".btnCheckout").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bk = state.bookings.find((x) => x.code === btn.dataset.code);
        if (!bk) return;
        bk.status = "Completada";
        if (!bk.paymentMethod) bk.paymentMethod = "Transferencia";
        const br = B.getBarber(bk.barberId);
        const cli = B.addStampToClient(bk.client, bk.phone, br.name, bk.serviceName);
        B.save();
        B.toast(`💰 Cobrado ${B.money(bk.total)} · Dashboard y comisión de ${br.name} actualizados · ${cli.name} suma ${cli.stamps}/6 sellos VIP!`);
      });
    });

    root.querySelectorAll(".btnWaQuick").forEach((btn) => {
      btn.addEventListener("click", () => B.openWA(btn.dataset.msg, btn.dataset.phone));
    });

    root.querySelector("#btnWalkMinus").addEventListener("click", () => {
      state.shop.walkinsWaiting = Math.max(0, state.shop.walkinsWaiting - 1);
      B.save();
    });
    root.querySelector("#btnWalkPlus").addEventListener("click", () => {
      state.shop.walkinsWaiting += 1;
      B.save();
    });

    root.querySelectorAll(".jumpOwnerTab").forEach((b) => {
      b.addEventListener("click", () => setTab(b.dataset.tab));
    });
  };

  function renderSalesDashboardTab(root, state, setTab) {
    const pct = Number(state.shop.commissionPct) || 50;
    const dailyGoal = Number(state.shop.dailyGoal) || 240;
    const ledger = getTodaySalesLedger(state);
    const salesToday = ledger.reduce((a, x) => a + x.amount, 0);
    const goalPct = Math.min(100, Math.round((salesToday / dailyGoal) * 100));
    const houseNetToday = Math.round(salesToday * ((100 - pct) / 100) * 100) / 100;
    const avgTicket = ledger.length ? Math.round((salesToday / ledger.length) * 10) / 10 : 0;
    const upsellCount = ledger.filter((x) => x.hasExtras).length;
    const upsellRate = ledger.length ? Math.round((upsellCount / ledger.length) * 100) : 0;

    const weekPoints = (state.weeklyHistory || []).concat([{ label: "Hoy", amount: salesToday, isToday: true }]);
    const weekTotal = weekPoints.reduce((a, p) => a + p.amount, 0);
    const monthPoints = (state.monthlyHistory || []).concat([{ label: "Esta sem", amount: weekTotal, isToday: true }]);
    const monthTotal = monthPoints.reduce((a, p) => a + p.amount, 0);

    const chartPoints = chartPeriod === "week" ? weekPoints : monthPoints;
    const maxVal = Math.max(1, ...chartPoints.map((p) => p.amount));

    // Top servicios / conceptos hoy
    const byConcept = {};
    ledger.forEach((x) => {
      const k = x.baseService;
      if (!byConcept[k]) byConcept[k] = { name: k, amount: 0, count: 0 };
      byConcept[k].amount += x.amount;
      byConcept[k].count += 1;
    });
    const topConcepts = Object.values(byConcept).sort((a, b) => b.amount - a.amount);
    const maxConcept = Math.max(1, ...(topConcepts.map((c) => c.amount)));

    // Ranking por barbero hoy
    const barberStats = state.barbers
      .map((br) => {
        const items = ledger.filter((x) => x.barberId === br.id);
        const gross = items.reduce((a, x) => a + x.amount, 0);
        return { br, count: items.length, gross, commission: Math.round(gross * (pct / 100) * 100) / 100 };
      })
      .sort((a, b) => b.gross - a.gross);
    const maxBarberGross = Math.max(1, ...barberStats.map((b) => b.gross));

    // Métodos de pago hoy
    const payTotals = { Efectivo: 0, Transferencia: 0, Tarjeta: 0 };
    ledger.forEach((x) => {
      if (payTotals[x.paymentMethod] == null) payTotals[x.paymentMethod] = 0;
      payTotals[x.paymentMethod] += x.amount;
    });
    const paySum = Math.max(1, salesToday);
    const cashPct = Math.round((payTotals.Efectivo / paySum) * 100);
    const transferPct = Math.round((payTotals.Transferencia / paySum) * 100);
    const cardPct = Math.max(0, 100 - cashPct - transferPct);

    const pendingTotal = state.bookings
      .filter((bk) => bk.date === B.isoDate(0) && bk.status !== "Completada")
      .reduce((a, b) => a + b.total, 0);

    const closureWaMsg =
      `📊 CIERRE DE VENTAS — ${state.shop.name} (${B.isoDate(0)})\n` +
      `• Ventas totales hoy: ${B.money(salesToday)} (${goalPct}% de meta ${B.money(dailyGoal)})\n` +
      `• Utilidad neta local (${100 - pct}%): ${B.money(houseNetToday)}\n` +
      `• Ticket promedio: ${B.money(avgTicket)} (${ledger.length} transacciones)\n` +
      `• Pagos: Efectivo ${B.money(payTotals.Efectivo)} | Transferencia ${B.money(payTotals.Transferencia)} | Tarjeta ${B.money(payTotals.Tarjeta)}\n` +
      `• Ranking barberos: ${barberStats.map((b) => `${b.br.name.split(" ")[0]} ${B.money(b.gross)} (${b.count})`).join(" · ")}`;

    root.innerHTML = `
      <!-- Barra Rápida de Marca Editable para el Dueño -->
      <section class="brand-edit-bar">
        <div class="brand-edit-inputs">
          <span class="badge badge-gold">🏪 Tu Barbería</span>
          <input id="dashShopName" type="text" maxlength="40" value="${esc(state.shop.name)}" placeholder="Nombre de tu barbería" aria-label="Nombre de tu barbería" />
          <input id="dashShopTagline" type="text" maxlength="55" value="${esc(state.shop.tagline || "")}" placeholder="Eslogan (ej. Estilo & Barba)" aria-label="Eslogan de tu barbería" />
        </div>
        <div class="btn-row">
          <button class="btn btn-gold btn-sm" id="btnSaveDashBrand">💾 Guardar nombre</button>
          <button class="btn btn-emerald btn-sm" id="btnCopyCustomLink">🔗 Copiar link cliente (sin panel dueño)</button>
        </div>
      </section>

      <!-- KPIs Ejecutivos -->
      <section class="grid-4" style="margin-bottom:16px">
        <div class="kpi-card" style="border-color:var(--border-gold)">
          <div class="kpi-label">Ventas hoy vs meta</div>
          <div class="kpi-num gold-text">${B.money(salesToday)}</div>
          <div class="kpi-note">${goalPct}% de meta diaria (${B.money(dailyGoal)}) · +${B.money(pendingTotal)} en agenda</div>
          <div class="progress-track"><div class="progress-fill" style="width:${goalPct}%"></div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Utilidad neta local hoy</div>
          <div class="kpi-num emerald-text">${B.money(houseNetToday)}</div>
          <div class="kpi-note">Después de ${pct}% comisiones barberos</div>
          <div class="progress-track"><div class="progress-fill emerald" style="width:${100 - pct}%"></div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${chartPeriod === "week" ? "Acumulado 7 días" : "Acumulado del mes"}</div>
          <div class="kpi-num">${B.money(chartPeriod === "week" ? weekTotal : monthTotal)}</div>
          <div class="kpi-note"><span class="emerald-text">▲ +18%</span> vs periodo anterior</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Ticket promedio & Upsell</div>
          <div class="kpi-num">${B.money(avgTicket)}</div>
          <div class="kpi-note">${upsellRate}% compró extra o producto · ${ledger.length} ventas</div>
        </div>
      </section>

      <!-- Gráfica Principal + Caja Rápida POS -->
      <div class="split-booking" style="margin-bottom:16px">
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">📈 Evolución de Ventas en Tiempo Real</div>
              <div class="card-sub">La barra dorada brillante se actualiza al instante con cada cobro o venta rápida.</div>
            </div>
            <div class="seg-toggle">
              <button class="seg-btn ${chartPeriod === "week" ? "active" : ""}" data-period="week">7 Días</button>
              <button class="seg-btn ${chartPeriod === "month" ? "active" : ""}" data-period="month">Mes</button>
            </div>
          </div>

          <div class="bar-chart ${chartPeriod === "month" ? "cols-4" : ""}">
            ${chartPoints
              .map((p) => {
                const h = Math.max(8, Math.round((p.amount / maxVal) * 100));
                return `
                  <div class="bar-col ${p.isToday ? "is-today" : ""}">
                    <div class="bar-val">${B.money(p.amount)}</div>
                    <div class="bar-pillar-wrap">
                      <div class="bar-pillar" style="height:${h}%"></div>
                    </div>
                    <div class="bar-label">${esc(p.label)}</div>
                  </div>`;
              })
              .join("")}
          </div>

          <div class="row-between small muted" style="margin-top:12px">
            <span>Meta diaria: <strong class="gold-text">${B.money(dailyGoal)}</strong></span>
            <div class="btn-row">
              <button class="btn btn-outline btn-sm" id="btnCopyClosureWa">📋 Copiar cierre del día</button>
              <button class="btn btn-emerald btn-sm" id="btnSendClosureWa">💬 Enviar reporte a WhatsApp</button>
            </div>
          </div>
        </div>

        <!-- Registro Rápido de Venta (Walk-in / Productos) -->
        <div class="card card-gold">
          <div class="card-head">
            <div>
              <div class="card-title">⚡ Caja Rápida (Walk-in / Producto)</div>
              <div class="card-sub">Registra un corte sin cita o venta de cera en 5 segundos.</div>
            </div>
            <span class="badge badge-gold">POS Exprés</span>
          </div>

          <div class="form-grid">
            <label class="field full">
              <span>Servicio o producto vendido</span>
              <select id="posPreset">
                <option value="Corte Básico|12|Servicio">Corte Básico — ${B.money(12)}</option>
                <option value="Corte Normal|16|Servicio" selected>Corte Normal — ${B.money(16)}</option>
                <option value="Corte Intermedio|22|Servicio">Corte Intermedio — ${B.money(22)}</option>
                <option value="Corte Profesional|32|Servicio">Corte Profesional — ${B.money(32)}</option>
                <option value="Cera Matte Profesional (producto)|12|Producto">Cera Matte Profesional — ${B.money(12)}</option>
                <option value="Aceite Premium para Barba|15|Producto">Aceite Premium para Barba — ${B.money(15)}</option>
              </select>
            </label>
            <label class="field">
              <span>Barbero</span>
              <select id="posBarber">
                ${state.barbers.map((br) => `<option value="${br.id}">${esc(br.name)}</option>`).join("")}
              </select>
            </label>
            <label class="field">
              <span>Método de pago</span>
              <select id="posPay">
                <option value="Efectivo">💵 Efectivo</option>
                <option value="Transferencia">📲 Transferencia / QR</option>
                <option value="Tarjeta">💳 Tarjeta</option>
              </select>
            </label>
            <label class="field">
              <span>Cliente (opcional)</span>
              <input id="posClient" placeholder="Cliente Walk-in" />
            </label>
            <label class="field">
              <span>Monto (${esc(B.getCurrency().code)})</span>
              <input id="posAmount" type="number" min="1" step="any" value="${B.fromBase(16)}" />
            </label>
          </div>
          <button class="btn btn-gold full-width" style="margin-top:12px" id="btnRegisterQuickSale">
            💰 Registrar venta y actualizar Dashboard
          </button>
        </div>
      </div>

      <!-- Desglose: Ranking Barberos + Top Servicios + Métodos de Pago -->
      <div class="grid-3" style="margin-bottom:16px">
        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">✂️ Ventas por Barbero (Hoy)</div>
              <div class="card-sub">Ingresos generados y comisión</div>
            </div>
          </div>
          <div class="hbar-list">
            ${barberStats
              .map((b) => {
                const w = Math.round((b.gross / maxBarberGross) * 100);
                return `
                  <div class="hbar-item">
                    <div class="hbar-meta">
                      <strong>${esc(b.br.name)} <span class="small muted">(${b.count})</span></strong>
                      <strong class="gold-text">${B.money(b.gross)}</strong>
                    </div>
                    <div class="progress-track" style="margin-top:0"><div class="progress-fill" style="width:${w}%"></div></div>
                    <div class="small muted">Comisión (${pct}%): ${B.money(b.commission)}</div>
                  </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">🏆 Top Servicios & Productos</div>
              <div class="card-sub">Qué genera más dinero hoy</div>
            </div>
          </div>
          <div class="hbar-list">
            ${
              topConcepts.length
                ? topConcepts
                    .slice(0, 4)
                    .map((c) => {
                      const w = Math.round((c.amount / maxConcept) * 100);
                      return `
                        <div class="hbar-item">
                          <div class="hbar-meta">
                            <span>${esc(c.name)} <span class="small muted">(x${c.count})</span></span>
                            <strong>${B.money(c.amount)}</strong>
                          </div>
                          <div class="progress-track" style="margin-top:0"><div class="progress-fill emerald" style="width:${w}%"></div></div>
                        </div>`;
                    })
                    .join("")
                : `<p class="small muted">Aún no hay ventas cobradas hoy.</p>`
            }
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div>
              <div class="card-title">💳 Desglose de Caja por Pago</div>
              <div class="card-sub">Cuadre rápido sin calculadora</div>
            </div>
          </div>
          <div class="pay-stack">
            <div class="pay-seg-cash" style="width:${cashPct}%" title="Efectivo"></div>
            <div class="pay-seg-transfer" style="width:${transferPct}%" title="Transferencia"></div>
            <div class="pay-seg-card" style="width:${cardPct}%" title="Tarjeta"></div>
          </div>
          <div class="list-stack" style="gap:8px;margin-top:10px">
            <div class="row-between small"><span>🟢 Efectivo (${cashPct}%)</span><strong>${B.money(payTotals.Efectivo)}</strong></div>
            <div class="row-between small"><span>🟡 Transferencia / QR (${transferPct}%)</span><strong>${B.money(payTotals.Transferencia)}</strong></div>
            <div class="row-between small"><span>🔵 Tarjeta (${cardPct}%)</span><strong>${B.money(payTotals.Tarjeta)}</strong></div>
          </div>
          <div class="divider"></div>
          <button class="btn btn-outline btn-sm full-width" id="btnDashToAgenda">Ir a Agenda de Citas →</button>
        </div>
      </div>

      <!-- Últimas Transacciones Cobradas -->
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">🧾 Movimientos de Ventas Hoy (${ledger.length})</div>
            <div class="card-sub">Todas las citas cobradas y ventas rápidas de caja en un solo lugar.</div>
          </div>
        </div>
        <div class="table-scroll">
          <table class="sales-table">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Cliente</th>
                <th>Concepto</th>
                <th>Barbero</th>
                <th>Pago</th>
                <th style="text-align:right">Total</th>
              </tr>
            </thead>
            <tbody>
              ${ledger
                .map((x) => {
                  const br = B.getBarber(x.barberId);
                  return `
                    <tr>
                      <td class="muted">${esc(x.time)}</td>
                      <td><strong>${esc(x.client)}</strong> <span class="badge badge-muted" style="margin-left:4px">${esc(x.category)}</span></td>
                      <td>${esc(x.concept)}</td>
                      <td class="muted">${esc(br.name)}</td>
                      <td><span class="badge ${x.paymentMethod === "Efectivo" ? "badge-emerald" : x.paymentMethod === "Transferencia" ? "badge-gold" : "badge-sky"}">${esc(x.paymentMethod)}</span></td>
                      <td style="text-align:right"><strong class="gold-text">${B.money(x.amount)}</strong></td>
                    </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Bindings del Dashboard
    root.querySelector("#btnSaveDashBrand").addEventListener("click", () => {
      const n = root.querySelector("#dashShopName").value.trim();
      const t = root.querySelector("#dashShopTagline").value.trim();
      if (!n) return B.toast("Escribe el nombre de tu barbería.");
      state.shop.name = n;
      if (t) state.shop.tagline = t;
      B.save();
      B.toast(`💈 Marca actualizada a "${n}" en toda la app!`);
    });
    root.querySelector("#btnCopyCustomLink").addEventListener("click", () => {
      const n = root.querySelector("#dashShopName").value.trim();
      const t = root.querySelector("#dashShopTagline").value.trim();
      if (n && n !== state.shop.name) {
        state.shop.name = n;
        if (t) state.shop.tagline = t;
        B.save();
      }
      B.copy(B.getShareUrl(), `🔗 Link exclusivo para clientes de "${state.shop.name}" copiado (oculta Panel Dueño y ⚙️)!`);
    });

    root.querySelectorAll("[data-period]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chartPeriod = btn.dataset.period;
        renderSalesDashboardTab(root, state, setTab);
      });
    });

    root.querySelector("#posPreset").addEventListener("change", (e) => {
      const parts = e.target.value.split("|");
      root.querySelector("#posAmount").value = B.fromBase(Number(parts[1]) || 18);
    });

    root.querySelector("#btnRegisterQuickSale").addEventListener("click", () => {
      const parts = root.querySelector("#posPreset").value.split("|");
      const concept = parts[0];
      const category = parts[2] || "Caja";
      const localInput = Number(root.querySelector("#posAmount").value) || 0;
      if (localInput <= 0) return B.toast("Ingresa un monto válido.");
      const amount = B.toBase(localInput);
      const barberId = root.querySelector("#posBarber").value;
      const paymentMethod = root.querySelector("#posPay").value;
      const client = root.querySelector("#posClient").value.trim() || "Cliente Walk-in";
      const now = new Date();
      const timeStr = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");

      state.quickSales.unshift({
        id: "VTA-" + Math.floor(100 + Math.random() * 899),
        time: timeStr,
        client,
        concept,
        barberId,
        amount,
        paymentMethod,
        category,
        date: B.isoDate(0)
      });
      B.save();
      B.toast(`💰 Venta de ${B.money(amount)} registrada en el Dashboard (${paymentMethod})!`);
    });

    root.querySelector("#btnCopyClosureWa").addEventListener("click", () => B.copy(closureWaMsg, "Cierre diario de ventas copiado ✅"));
    root.querySelector("#btnSendClosureWa").addEventListener("click", () => B.openWA(closureWaMsg));
    root.querySelector("#btnDashToAgenda").addEventListener("click", () => setTab("agenda"));
  }

  function renderBarbersFinanceTab(root, state) {
    const pct = Number(state.shop.commissionPct) || 50;
    const ledger = getTodaySalesLedger(state);
    const grandTotal = ledger.reduce((a, b) => a + b.amount, 0);
    const totalBarbersPay = (grandTotal * pct) / 100;
    const totalHouseNet = grandTotal - totalBarbersPay;

    root.innerHTML = `
      <div class="grid-3" style="margin-bottom:16px">
        <div class="kpi-card">
          <div class="kpi-label">Facturación cobrada</div>
          <div class="kpi-num gold-text">${B.money(grandTotal)}</div>
          <div class="kpi-note">${ledger.length} servicios/ventas cobradas</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Comisiones barberos (${pct}%)</div>
          <div class="kpi-num">${B.money(totalBarbersPay)}</div>
          <div class="kpi-note">Listo para cierre del día sin Excel</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Utilidad neta barbería (${100 - pct}%)</div>
          <div class="kpi-num emerald-text">${B.money(totalHouseNet)}</div>
          <div class="kpi-note">Lo que le queda al local</div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">💰 Liquidación Automática por Barbero</div>
            <div class="card-sub">Cada corte cobrado en Agenda o Caja Rápida actualiza automáticamente estas cuentas.</div>
          </div>
          <span class="badge badge-gold">Regla actual: ${pct}% / ${100 - pct}%</span>
        </div>

        <div class="grid-3">
          ${state.barbers
            .map((br) => {
              const cuts = ledger.filter((bk) => bk.barberId === br.id);
              const gross = cuts.reduce((a, b) => a + b.amount, 0);
              const barberCut = (gross * pct) / 100;
              const shopCut = gross - barberCut;
              const summaryTxt = `Cierre ${state.shop.name} (${B.isoDate(0)}) — ${br.name}: ${cuts.length} servicio(s), Total generado ${B.money(gross)}, Tu comisión (${pct}%): ${B.money(barberCut)}.`;
              return `
                <div class="row-card border-gold">
                  <div class="row-between">
                    <div>
                      <strong>${esc(br.name)}</strong>
                      <div class="small muted">${esc(br.chair)} · ${esc(br.specialty)}</div>
                    </div>
                    <span class="badge badge-muted">${cuts.length} cobrados</span>
                  </div>
                  <div class="divider" style="margin:6px 0"></div>
                  <div class="row-between small"><span>Total generado:</span><strong>${B.money(gross)}</strong></div>
                  <div class="row-between small"><span>Pago al barbero (${pct}%):</span><strong class="gold-text">${B.money(barberCut)}</strong></div>
                  <div class="row-between small"><span>Queda para barbería:</span><strong class="emerald-text">${B.money(shopCut)}</strong></div>
                  <button class="btn btn-outline btn-sm full-width btnCopyClosure" style="margin-top:6px" data-msg="${esc(summaryTxt)}">📋 Copiar cierre de ${esc(br.name.split(" ")[0])}</button>
                </div>`;
            })
            .join("")}
        </div>
      </div>
    `;

    root.querySelectorAll(".btnCopyClosure").forEach((b) => {
      b.addEventListener("click", () => B.copy(b.dataset.msg, "Resumen de liquidación copiado ✅"));
    });
  }

  function renderRescueTab(root, state) {
    const dormant = state.clients.filter((c) => c.daysAgo >= 21).sort((a, b) => b.daysAgo - a.daysAgo);

    root.innerHTML = `
      <div class="card card-gold">
        <div class="card-head">
          <div>
            <div class="card-title">🎯 Máquina de Dinero: Rescate de Clientes (21+ Días sin Volver)</div>
            <div class="card-sub">Un hombre promedio necesita corte cada 15–21 días. Escribirle con 1 clic llena tus horas muertas de martes a jueves.</div>
          </div>
          <span class="badge badge-gold">${dormant.length} listos para volver</span>
        </div>

        <div class="list-stack">
          ${dormant
            .map((c) => {
              const stampsLeft = Math.max(0, 6 - c.stamps);
              const msg = `¡Qué más ${c.name.split(" ")[0]}! 💈 Te saludamos de ${state.shop.name}. Ya van ${c.daysAgo} días desde tu último ${c.lastCut} con ${c.favoriteBarber} (y recuerda que llevas ${c.stamps}/6 sellos VIP${stampsLeft === 1 ? ", ¡el siguiente ya te deja a 1 del corte GRATIS!" : ""}). ¿Te guardamos un espacio esta semana?`;
              return `
                <div class="row-card">
                  <div class="row-between">
                    <div>
                      <strong>${esc(c.name)}</strong> · <span class="gold-text">Hace ${c.daysAgo} días no viene</span>
                      <div class="small muted">Barbero: ${esc(c.favoriteBarber)} · Último servicio: ${esc(c.lastCut)} · Tarjeta VIP: <strong>${c.stamps}/6 sellos</strong></div>
                    </div>
                    <span class="badge badge-amber">Recuperable 💰</span>
                  </div>
                  <div class="msg-preview">${esc(msg)}</div>
                  <div class="btn-row">
                    <button class="btn btn-emerald btn-sm btnSendRescue" data-phone="${esc(c.phone)}" data-msg="${esc(msg)}">💬 Enviar WhatsApp ahora</button>
                    <button class="btn btn-outline btn-sm btnCopyRescue" data-msg="${esc(msg)}">📋 Copiar mensaje</button>
                  </div>
                </div>`;
            })
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">👥 Base de Clientes Registrados (${state.clients.length})</div>
            <div class="card-sub">Cada cliente que se registra desde la app aparece aquí automáticamente con su corte preferido.</div>
          </div>
        </div>
        <div class="table-scroll">
          <table class="sales-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>WhatsApp</th>
                <th>Nivel Preferido</th>
                <th>Barbero</th>
                <th>Sellos VIP</th>
                <th>Registro</th>
              </tr>
            </thead>
            <tbody>
              ${state.clients
                .map(
                  (c) => `
                <tr>
                  <td><strong>${esc(c.name)}</strong></td>
                  <td class="muted">${esc(c.phone)}</td>
                  <td><span class="badge badge-gold">${esc(c.preferredCut || c.lastCut)}</span></td>
                  <td class="muted">${esc(c.favoriteBarber)}</td>
                  <td><strong class="emerald-text">${c.stamps}/6</strong></td>
                  <td class="muted">${esc(c.registeredAt || "Activo")}</td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    root.querySelectorAll(".btnSendRescue").forEach((b) => b.addEventListener("click", () => B.openWA(b.dataset.msg, b.dataset.phone)));
    root.querySelectorAll(".btnCopyRescue").forEach((b) => b.addEventListener("click", () => B.copy(b.dataset.msg, "Mensaje de rescate copiado ✅")));
  }

  function renderOwnerReviewsTab(root, state) {
    root.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div>
            <div class="card-title">🛡️ Escudo de Reputación de la Barbería</div>
            <div class="card-sub">Frena quejas en privado antes de que dañen tu Google Maps y cosecha reseñas 5★.</div>
          </div>
        </div>
        <div class="list-stack">
          ${state.reviews
            .map((r) => {
              const isBad = r.rating <= 3;
              const rescue = `Hola ${r.client}, soy el dueño de ${state.shop.name}. Leí personalmente tu comentario sobre tu visita con ${r.barber} y te pido una disculpa. Quiero compensarte con un retoque o lavado cortesía en tu próxima visita. ¿Cuándo te queda bien?`;
              return `
                <div class="row-card ${isBad && !r.handled ? "border-rose" : r.rating >= 4 ? "border-emerald" : ""}">
                  <div class="row-between">
                    <div>
                      <strong class="gold-text">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</strong>
                      <strong> · ${esc(r.client)}</strong>
                      <span class="small muted"> (Barbero: ${esc(r.barber)} · ${esc(r.date)})</span>
                      <div style="margin-top:4px">"${esc(r.comment)}"</div>
                    </div>
                    <span class="badge ${isBad ? (r.handled ? "badge-muted" : "badge-rose") : "badge-emerald"}">
                      ${isBad ? (r.handled ? "Atendido ✓" : "🚨 Alerta Privada") : "🌟 5★ Google"}
                    </span>
                  </div>
                  <div class="btn-row">
                    ${
                      isBad && !r.handled
                        ? `<button class="btn btn-rose btn-sm btnCopyApology" data-msg="${esc(rescue)}">📋 Copiar disculpa + compensación</button>
                           <button class="btn btn-emerald btn-sm btnMarkRevDone" data-id="${r.id}">✓ Marcar resuelto</button>`
                        : `<button class="btn btn-outline btn-sm btnCopyApology" data-msg="${esc('"' + r.comment + '" — ' + r.client + ' ★★★★★')}">📋 Copiar para Instagram</button>`
                    }
                  </div>
                </div>`;
            })
            .join("")}
        </div>
      </div>
    `;

    root.querySelectorAll(".btnCopyApology").forEach((b) => b.addEventListener("click", () => B.copy(b.dataset.msg, "Texto copiado ✅")));
    root.querySelectorAll(".btnMarkRevDone").forEach((b) => {
      b.addEventListener("click", () => {
        const rev = state.reviews.find((x) => x.id === b.dataset.id);
        if (rev) {
          rev.handled = true;
          B.save();
          B.toast("Alerta resuelta ✅");
        }
      });
    });
  }
})();
