/* =========================================================
   MOTOR DE DATOS — BLADE & CROWN BARBER CLUB
   ========================================================= */
(function () {
  const STORAGE_KEY = "blade_crown_barber_v1";
  const TODAY = new Date();

  function isoDate(offsetDays = 0) {
    const d = new Date(TODAY);
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split("T")[0];
  }

  const CURRENCIES = [
    { code: "USD", flag: "🇺🇸", name: "Dólar (USD)", symbol: "$", rate: 1, decimals: 2, locale: "en-US" },
    { code: "COP", flag: "🇨🇴", name: "Peso Colombiano (COP)", symbol: "$", rate: 4000, decimals: 0, locale: "es-CO" },
    { code: "MXN", flag: "🇲🇽", name: "Peso Mexicano (MXN)", symbol: "$", rate: 18, decimals: 0, locale: "es-MX" },
    { code: "EUR", flag: "🇪🇺", name: "Euro (EUR)", symbol: "€", rate: 0.92, decimals: 2, locale: "es-ES" },
    { code: "PEN", flag: "🇵🇪", name: "Sol Peruano (PEN)", symbol: "S/ ", rate: 3.75, decimals: 0, locale: "es-PE" },
    { code: "CLP", flag: "🇨🇱", name: "Peso Chileno (CLP)", symbol: "$", rate: 950, decimals: 0, locale: "es-CL" },
    { code: "ARS", flag: "🇦🇷", name: "Peso Argentino (ARS)", symbol: "$", rate: 1050, decimals: 0, locale: "es-AR" },
    { code: "DOP", flag: "🇩🇴", name: "Peso Dominicano (DOP)", symbol: "RD$", rate: 60, decimals: 0, locale: "es-DO" },
    { code: "GTQ", flag: "🇬🇹", name: "Quetzal (GTQ)", symbol: "Q", rate: 7.8, decimals: 0, locale: "es-GT" },
    { code: "BOB", flag: "🇧🇴", name: "Boliviano (BOB)", symbol: "Bs ", rate: 7, decimals: 0, locale: "es-BO" }
  ];

  function defaultState() {
    return {
      shop: {
        name: "BLADE & CROWN",
        tagline: "Barber Club & Grooming",
        whatsapp: "573001234567",
        currencyCode: "USD",
        currency: "$",
        commissionPct: 50,
        hours: "Lun–Sáb 9:00 AM – 8:00 PM · Dom 10:00 AM – 4:00 PM",
        address: "Av. Principal #45-20 · Local 3 (Parqueadero gratis)",
        walkinsWaiting: 2,
        chairsActive: 3,
        dailyGoal: 240
      },

      services: [
        {
          id: "cut-fade",
          name: "Corte Fade + Perfilado",
          price: 18,
          duration: 35,
          badge: "Más pedido 🔥",
          desc: "Degradado de precisión, navaja en contornos y peinado con cera mate."
        },
        {
          id: "cut-barba",
          name: "Ritual Corte + Barba VIP",
          price: 28,
          duration: 55,
          badge: "Top Ventas 👑",
          desc: "Corte completo, diseño de barba, toalla caliente aromática y bálsamo hidratante."
        },
        {
          id: "barba-pro",
          name: "Barba Ritual Toalla Caliente",
          price: 14,
          duration: 25,
          badge: "Express",
          desc: "Perfilado con navaja, vapor/toalla caliente, aceite esencial y loción calmante."
        },
        {
          id: "combo-duo",
          name: "Combo Padre & Hijo",
          price: 30,
          duration: 60,
          badge: "Ahorra 15%",
          desc: "Dos cortes completos con estilo a elección y bebida de cortesía."
        },
        {
          id: "facial-black",
          name: "Corte + Limpieza Facial Black",
          price: 32,
          duration: 60,
          badge: "Premium",
          desc: "Corte fade + mascarilla carbón activado, exfoliación e hidratación fría."
        }
      ],

      extras: [
        { id: "ex-cejas", name: "Perfilado de cejas con navaja", price: 4 },
        { id: "ex-mask", name: "Mascarilla negra exprés", price: 8 },
        { id: "ex-wash", name: "Lavado capilar mentolado", price: 5 },
        { id: "ex-wax", name: "Cera Matte Profesional (para llevar)", price: 12 }
      ],

      barbers: [
        { id: "b-leo", name: "Leo Vargas", initials: "LV", specialty: "Skin Fade & Diseño", rating: "4.9", chair: "Silla 1" },
        { id: "b-mateo", name: "Mateo Cruz", initials: "MC", specialty: "Barba & Clásicos", rating: "4.9", chair: "Silla 2" },
        { id: "b-santi", name: "Santi Reyes", initials: "SR", specialty: "Freestyle & Moderno", rating: "4.8", chair: "Silla 3" }
      ],

      slots: ["09:30", "10:30", "11:30", "12:30", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],

      // Citas del día y siguientes
      bookings: [
        {
          code: "BC-401",
          client: "Sebastián Mora",
          phone: "3005551122",
          barberId: "b-leo",
          serviceId: "cut-barba",
          serviceName: "Ritual Corte + Barba VIP",
          extras: ["Perfilado de cejas con navaja"],
          total: 32,
          duration: 55,
          date: isoDate(0),
          time: "10:30",
          paymentMethod: "Transferencia",
          status: "Completada" // Pendiente | Confirmada | En silla | Completada
        },
        {
          code: "BC-402",
          client: "Julián Ospina",
          phone: "3112223344",
          barberId: "b-mateo",
          serviceId: "cut-fade",
          serviceName: "Corte Fade + Perfilado",
          extras: ["Cera Matte Profesional (para llevar)"],
          total: 30,
          duration: 35,
          date: isoDate(0),
          time: "11:30",
          paymentMethod: "Efectivo",
          status: "Completada"
        },
        {
          code: "BC-406",
          client: "David Salgado",
          phone: "3108841199",
          barberId: "b-santi",
          serviceId: "facial-black",
          serviceName: "Corte + Limpieza Facial Black",
          extras: ["Perfilado de cejas con navaja"],
          total: 36,
          duration: 60,
          date: isoDate(0),
          time: "12:30",
          paymentMethod: "Tarjeta",
          status: "Completada"
        },
        {
          code: "BC-403",
          client: "Daniel Herrera",
          phone: "3158897766",
          barberId: "b-leo",
          serviceId: "cut-fade",
          serviceName: "Corte Fade + Perfilado",
          extras: [],
          total: 18,
          duration: 35,
          date: isoDate(0),
          time: "15:00",
          status: "En silla"
        },
        {
          code: "BC-404",
          client: "Andrés Felipe",
          phone: "3209901122",
          barberId: "b-santi",
          serviceId: "cut-barba",
          serviceName: "Ritual Corte + Barba VIP",
          extras: ["Lavado capilar mentolado"],
          total: 33,
          duration: 55,
          date: isoDate(0),
          time: "16:00",
          status: "Pendiente"
        },
        {
          code: "BC-405",
          client: "Camilo Duque",
          phone: "3014456677",
          barberId: "b-mateo",
          serviceId: "barba-pro",
          serviceName: "Barba Ritual Toalla Caliente",
          extras: [],
          total: 14,
          duration: 25,
          date: isoDate(0),
          time: "17:00",
          status: "Confirmada"
        }
      ],

      // CRM Clientes VIP + Días sin visitar (para rescate automático 21+ días)
      clients: [
        {
          phone: "3005551122",
          name: "Sebastián Mora",
          stamps: 4, // de 6 para corte gratis
          visits: 10,
          daysAgo: 0,
          favoriteBarber: "Leo Vargas",
          lastCut: "Ritual Corte + Barba VIP"
        },
        {
          phone: "3147778899",
          name: "Alejandro Ruiz",
          stamps: 5,
          visits: 11,
          daysAgo: 26,
          favoriteBarber: "Leo Vargas",
          lastCut: "Corte Fade + Perfilado"
        },
        {
          phone: "3186654433",
          name: "Nicolás Gómez",
          stamps: 3,
          visits: 7,
          daysAgo: 23,
          favoriteBarber: "Mateo Cruz",
          lastCut: "Ritual Corte + Barba VIP"
        },
        {
          phone: "3029987766",
          name: "Esteban Ríos",
          stamps: 2,
          visits: 4,
          daysAgo: 31,
          favoriteBarber: "Santi Reyes",
          lastCut: "Corte + Limpieza Facial Black"
        }
      ],

      // Ventas rápidas en caja (walk-in / productos) e histórico para el Dashboard
      quickSales: [
        {
          id: "VTA-901",
          time: "11:15",
          client: "Cliente Walk-in",
          concept: "Corte Fade + Perfilado",
          barberId: "b-leo",
          amount: 18,
          paymentMethod: "Efectivo",
          category: "Servicio",
          date: isoDate(0)
        },
        {
          id: "VTA-902",
          time: "13:05",
          client: "Sebastián Mora",
          concept: "Cera Matte Profesional (producto)",
          barberId: "b-leo",
          amount: 12,
          paymentMethod: "Transferencia",
          category: "Producto",
          date: isoDate(0)
        }
      ],

      weeklyHistory: [
        { label: "Mar", amount: 185 },
        { label: "Mié", amount: 210 },
        { label: "Jue", amount: 196 },
        { label: "Vie", amount: 274 },
        { label: "Sáb", amount: 342 },
        { label: "Dom", amount: 168 }
      ],

      monthlyHistory: [
        { label: "Sem 1", amount: 1240 },
        { label: "Sem 2", amount: 1390 },
        { label: "Sem 3", amount: 1510 }
      ],

      // Escudo de Reputación
      reviews: [
        {
          id: "R-1",
          client: "Sebastián Mora",
          barber: "Leo Vargas",
          rating: 5,
          comment: "El mejor fade de la zona, puntualidad total y la toalla caliente es otro nivel.",
          date: isoDate(0),
          handled: true
        },
        {
          id: "R-2",
          client: "Felipe Soto",
          barber: "Santi Reyes",
          rating: 2,
          comment: "Esperé 20 minutos después de mi hora reservada porque se atrasó el turno anterior.",
          date: isoDate(-1),
          handled: false
        },
        {
          id: "R-3",
          client: "Julián Ospina",
          barber: "Mateo Cruz",
          rating: 5,
          comment: "Reservar desde el celular en 20 segundos es brutal, llegué y pasé directo a silla.",
          date: isoDate(-2),
          handled: true
        },
        {
          id: "R-4",
          client: "Alejandro Ruiz",
          barber: "Leo Vargas",
          rating: 5,
          comment: "Excelente ambiente, súper limpios y me encantó la tarjeta VIP digital.",
          date: isoDate(-4),
          handled: true
        },
        {
          id: "R-5",
          client: "Nicolás Gómez",
          barber: "Mateo Cruz",
          rating: 5,
          comment: "Barba impecable y cero esperas. 100% recomendados.",
          date: isoDate(-5),
          handled: true
        }
      ]
    };
  }

  let state = load();
  const listeners = [];

  function load() {
    try {
      const def = defaultState();
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      const merged = Object.assign(def, parsed);
      merged.shop = Object.assign(def.shop, parsed.shop || {});
      if (!CURRENCIES.some((c) => c.code === merged.shop.currencyCode)) {
        merged.shop.currencyCode = "USD";
      }
      if (!Array.isArray(merged.quickSales)) merged.quickSales = def.quickSales;
      if (!Array.isArray(merged.weeklyHistory)) merged.weeklyHistory = def.weeklyHistory;
      if (!Array.isArray(merged.monthlyHistory)) merged.monthlyHistory = def.monthlyHistory;
      if (merged.reviews && merged.reviews.length <= 2) merged.reviews = def.reviews;
      return merged;
    } catch (e) {
      return defaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
    listeners.forEach((fn) => fn(state));
  }

  function reset() {
    state = defaultState();
    save();
    toast("Datos demo restaurados ✅");
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getCurrency() {
    const code = (state.shop && state.shop.currencyCode) || "USD";
    return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
  }

  function fromBase(usdAmount) {
    const cur = getCurrency();
    const raw = (Number(usdAmount) || 0) * cur.rate;
    if (cur.decimals === 0) return Math.round(raw);
    return Math.round(raw * 100) / 100;
  }

  function toBase(localAmount) {
    const cur = getCurrency();
    const val = Number(localAmount) || 0;
    return Math.round((val / cur.rate) * 100) / 100;
  }

  function money(baseUsd) {
    const cur = getCurrency();
    const converted = fromBase(baseUsd);
    const hasFraction = cur.decimals > 0 && Math.abs(converted % 1) > 0.001;
    const formatted = converted.toLocaleString(cur.locale, {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: cur.decimals
    });
    return cur.symbol + formatted;
  }

  function toast(msg) {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3000);
  }

  function copy(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => toast(msg || "Copiado al portapapeles ✅"),
        () => fallbackCopy(text, msg)
      );
    } else {
      fallbackCopy(text, msg);
    }
  }

  function fallbackCopy(text, msg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      toast(msg || "Copiado ✅");
    } catch (e) {}
    ta.remove();
  }

  function openWA(text, phone) {
    const clean = (phone || state.shop.whatsapp || "").replace(/[^\d]/g, "");
    window.open("https://wa.me/" + clean + "?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
  }

  function getBarber(id) {
    return state.barbers.find((b) => b.id === id) || state.barbers[0];
  }

  function addStampToClient(name, phone, barberName, serviceName) {
    const cleanPhone = (phone || "").replace(/[^\d]/g, "") || "000";
    let cli = state.clients.find((c) => c.phone.replace(/[^\d]/g, "") === cleanPhone || c.name.toLowerCase() === name.toLowerCase());
    if (!cli) {
      cli = {
        phone: cleanPhone,
        name,
        stamps: 1,
        visits: 1,
        daysAgo: 0,
        favoriteBarber: barberName,
        lastCut: serviceName
      };
      state.clients.unshift(cli);
      return cli;
    }
    cli.stamps = cli.stamps >= 6 ? 1 : cli.stamps + 1;
    cli.visits += 1;
    cli.daysAgo = 0;
    cli.favoriteBarber = barberName;
    cli.lastCut = serviceName;
    return cli;
  }

  function getNextFreeSlot() {
    const today = isoDate(0);
    const taken = state.bookings.filter((b) => b.date === today).map((b) => b.time);
    const free = state.slots.find((s) => !taken.includes(s));
    return free ? "Hoy " + free : "Mañana 09:30";
  }

  function getEstimatedWaitMins() {
    const w = Math.max(0, Number(state.shop.walkinsWaiting) || 0);
    const chairs = Math.max(1, Number(state.shop.chairsActive) || 1);
    if (w === 0) return 5;
    return Math.round((w * 25) / chairs);
  }

  window.BarberStore = {
    CURRENCIES,
    get: () => state,
    save,
    reset,
    subscribe: (fn) => listeners.push(fn),
    isoDate,
    esc,
    getCurrency,
    fromBase,
    toBase,
    money,
    toast,
    copy,
    openWA,
    getBarber,
    addStampToClient,
    getNextFreeSlot,
    getEstimatedWaitMins
  };
})();
