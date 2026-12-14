/* =========================================================
   MOTOR DE DATOS — BLADE & CROWN BARBER CLUB
   ========================================================= */
(function () {
  const STORAGE_KEY = "blade_crown_barber_v2";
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
        ownerPin: "1234",
        hours: "Lun–Sáb 9:00 AM – 8:00 PM · Dom 10:00 AM – 4:00 PM",
        address: "Av. Principal #45-20 · Local 3 (Parqueadero gratis)",
        walkinsWaiting: 2,
        chairsActive: 3,
        dailyGoal: 240
      },

      services: [
        {
          id: "cut-basico",
          level: "Nivel 1 · Esencial",
          name: "Corte Básico",
          price: 12,
          duration: 25,
          badge: "Rápido y práctico",
          desc: "Corte limpio a máquina o tijera tradicional en un solo nivel. Ideal para mantenimiento rápido del día a día."
        },
        {
          id: "cut-normal",
          level: "Nivel 2 · Clásico",
          name: "Corte Normal",
          price: 16,
          duration: 35,
          badge: "Más pedido 🔥",
          desc: "Corte clásico o degradado suave, perfilado con navaja en cuello y patillas, limpieza de contornos y peinado."
        },
        {
          id: "cut-intermedio",
          level: "Nivel 3 · Detallado",
          name: "Corte Intermedio",
          price: 22,
          duration: 45,
          badge: "Fade + Detalle ⚡",
          desc: "Degradado de precisión (Low / Mid / High Fade), perfilado de cejas o barba exprés, lavado rápido y fijador mate."
        },
        {
          id: "cut-profesional",
          level: "Nivel 4 · Experiencia VIP",
          name: "Corte Profesional",
          price: 32,
          duration: 60,
          badge: "Top VIP 👑",
          desc: "Asesoría según tipo de rostro, corte de autor, diseño completo de barba con toalla caliente, mascarilla/exfoliación y styling profesional."
        }
      ],

      extras: [
        { id: "ex-cejas", name: "Perfilado de cejas con navaja", price: 4 },
        { id: "ex-mask", name: "Mascarilla negra exprés", price: 8 },
        { id: "ex-wash", name: "Lavado capilar mentolado", price: 5 },
        { id: "ex-wax", name: "Cera Matte Profesional (para llevar)", price: 12 }
      ],

      styleGallery: [
        {
          id: "sty-1",
          name: "Buzz Cut / Clásico Limpio",
          tag: "Práctico · 25 min",
          serviceId: "cut-basico",
          icon: "✂️",
          desc: "Corte parejo y pulcro a máquina o tijera tradicional, fácil de peinar cada mañana."
        },
        {
          id: "sty-2",
          name: "Ejecutivo / Clásico Degradado",
          tag: "Elegante · 35 min",
          serviceId: "cut-normal",
          icon: "💈",
          desc: "Laterales prolijos con degradado suave, navaja en cuello y patillas definidas."
        },
        {
          id: "sty-3",
          name: "Low / Mid Skin Fade",
          tag: "Tendencia 🔥 · 45 min",
          serviceId: "cut-intermedio",
          icon: "⚡",
          desc: "Degradado exacto a cero con transición limpia, cejas perfiladas y textura mate."
        },
        {
          id: "sty-4",
          name: "Fade de Autor + Ritual Barba VIP",
          tag: "Premium 👑 · 60 min",
          serviceId: "cut-profesional",
          icon: "👑",
          desc: "Diseño según tu rostro, barba con toalla caliente aromática y mascarilla facial."
        }
      ],

      products: [
        {
          id: "prod-wax",
          extraId: "ex-wax",
          name: "Cera Matte Profesional 100g",
          price: 12,
          tag: "Fijación fuerte · Cero brillo",
          icon: "🧴",
          desc: "Acabado natural todo el día sin dejar residuos ni grasa."
        },
        {
          id: "prod-oil",
          extraId: null,
          name: "Aceite Elixir para Barba 30ml",
          price: 15,
          tag: "Argán + Cedro",
          icon: "💧",
          desc: "Suaviza la barba, evita picazón y deja aroma amaderado premium."
        },
        {
          id: "prod-shampoo",
          extraId: null,
          name: "Shampoo Mentolado Anticaída",
          price: 14,
          tag: "Frescura inmediata",
          icon: "❄️",
          desc: "Limpieza profunda del cuero cabelludo con efecto refrescante."
        },
        {
          id: "prod-kit",
          extraId: null,
          name: "Kit Grooming Completo (Cera + Aceite + Peine)",
          price: 32,
          tag: "Ahorra 18% 🎁",
          icon: "🎁",
          desc: "El combo ideal para mantener tu corte y barba impecables en casa."
        }
      ],

      barbers: [
        { id: "b-leo", name: "Leo Vargas", initials: "LV", specialty: "Skin Fade & Diseño", rating: "4.9", chair: "Silla 1" },
        { id: "b-mateo", name: "Mateo Cruz", initials: "MC", specialty: "Barba & Clásicos", rating: "4.9", chair: "Silla 2" },
        { id: "b-santi", name: "Santi Reyes", initials: "SR", specialty: "Freestyle & Moderno", rating: "4.8", chair: "Silla 3" }
      ],

      slots: ["09:30", "10:30", "11:30", "12:30", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],

      // Sesión activa del cliente (teléfono registrado o null)
      activeClientPhone: null,

      // Citas del día y siguientes
      bookings: [
        {
          code: "BC-401",
          client: "Sebastián Mora",
          phone: "3005551122",
          barberId: "b-leo",
          serviceId: "cut-profesional",
          serviceName: "Corte Profesional",
          extras: ["Perfilado de cejas con navaja"],
          total: 36,
          duration: 60,
          date: isoDate(0),
          time: "10:30",
          frequency: "Cada 21 días",
          paymentMethod: "Transferencia",
          status: "Completada" // Pendiente | Confirmada | En silla | Completada | Cancelada
        },
        {
          code: "BC-402",
          client: "Julián Ospina",
          phone: "3112223344",
          barberId: "b-mateo",
          serviceId: "cut-intermedio",
          serviceName: "Corte Intermedio",
          extras: ["Cera Matte Profesional (para llevar)"],
          total: 34,
          duration: 45,
          date: isoDate(0),
          time: "11:30",
          frequency: "Única",
          paymentMethod: "Efectivo",
          status: "Completada"
        },
        {
          code: "BC-406",
          client: "David Salgado",
          phone: "3108841199",
          barberId: "b-santi",
          serviceId: "cut-normal",
          serviceName: "Corte Normal",
          extras: ["Perfilado de cejas con navaja"],
          total: 20,
          duration: 35,
          date: isoDate(0),
          time: "12:30",
          frequency: "Cada 15 días",
          paymentMethod: "Tarjeta",
          status: "Completada"
        },
        {
          code: "BC-403",
          client: "Daniel Herrera",
          phone: "3158897766",
          barberId: "b-leo",
          serviceId: "cut-normal",
          serviceName: "Corte Normal",
          extras: [],
          total: 16,
          duration: 35,
          date: isoDate(0),
          time: "15:00",
          frequency: "Única",
          status: "En silla"
        },
        {
          code: "BC-404",
          client: "Andrés Felipe",
          phone: "3209901122",
          barberId: "b-santi",
          serviceId: "cut-intermedio",
          serviceName: "Corte Intermedio",
          extras: ["Lavado capilar mentolado"],
          total: 27,
          duration: 45,
          date: isoDate(0),
          time: "16:00",
          frequency: "Cada 21 días",
          status: "Pendiente"
        },
        {
          code: "BC-405",
          client: "Camilo Duque",
          phone: "3014456677",
          barberId: "b-mateo",
          serviceId: "cut-basico",
          serviceName: "Corte Básico",
          extras: [],
          total: 12,
          duration: 25,
          date: isoDate(1),
          time: "17:00",
          frequency: "Única",
          status: "Confirmada"
        }
      ],

      // CRM Clientes registrados + Días sin visitar (para rescate automático 21+ días)
      clients: [
        {
          phone: "3005551122",
          name: "Sebastián Mora",
          email: "sebastian@correo.com",
          registeredAt: isoDate(-45),
          preferredCut: "Corte Profesional",
          notes: "Fade medio con navaja y barba perfilada.",
          stamps: 4, // de 6 para corte gratis
          visits: 10,
          daysAgo: 0,
          favoriteBarber: "Leo Vargas",
          lastCut: "Corte Profesional"
        },
        {
          phone: "3147778899",
          name: "Alejandro Ruiz",
          email: "alejo@correo.com",
          registeredAt: isoDate(-60),
          preferredCut: "Corte Intermedio",
          notes: "Degradado bajo con tijera arriba.",
          stamps: 5,
          visits: 11,
          daysAgo: 26,
          favoriteBarber: "Leo Vargas",
          lastCut: "Corte Intermedio"
        },
        {
          phone: "3186654433",
          name: "Nicolás Gómez",
          email: "",
          registeredAt: isoDate(-35),
          preferredCut: "Corte Normal",
          notes: "Corte clásico limpio.",
          stamps: 3,
          visits: 7,
          daysAgo: 23,
          favoriteBarber: "Mateo Cruz",
          lastCut: "Corte Normal"
        },
        {
          phone: "3029987766",
          name: "Esteban Ríos",
          email: "",
          registeredAt: isoDate(-40),
          preferredCut: "Corte Básico",
          notes: "Rápido a máquina #2 lados.",
          stamps: 2,
          visits: 4,
          daysAgo: 31,
          favoriteBarber: "Santi Reyes",
          lastCut: "Corte Básico"
        }
      ],

      // Ventas rápidas en caja (walk-in / productos) e histórico para el Dashboard
      quickSales: [
        {
          id: "VTA-901",
          time: "11:15",
          client: "Cliente Walk-in",
          concept: "Corte Normal",
          barberId: "b-leo",
          amount: 16,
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

  function applyUrlBrandOverrides(targetState) {
    try {
      const params = new URLSearchParams(window.location.search);
      const negocio = params.get("negocio");
      const sub = params.get("sub");
      const moneda = params.get("moneda");
      const wa = params.get("wa");
      if (negocio && negocio.trim()) {
        targetState.shop.name = negocio.trim().slice(0, 45);
      }
      if (sub && sub.trim()) {
        targetState.shop.tagline = sub.trim().slice(0, 60);
      }
      if (moneda && CURRENCIES.some((c) => c.code === moneda.toUpperCase())) {
        const cur = CURRENCIES.find((c) => c.code === moneda.toUpperCase());
        targetState.shop.currencyCode = cur.code;
        targetState.shop.currency = cur.symbol;
      }
      if (wa && wa.replace(/[^\d]/g, "").length >= 7) {
        targetState.shop.whatsapp = wa.replace(/[^\d]/g, "");
      }
    } catch (e) {}
    return targetState;
  }

  function load() {
    try {
      const def = defaultState();
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return applyUrlBrandOverrides(def);
      const parsed = JSON.parse(raw);
      const merged = Object.assign(def, parsed);
      merged.shop = Object.assign(def.shop, parsed.shop || {});
      if (!CURRENCIES.some((c) => c.code === merged.shop.currencyCode)) {
        merged.shop.currencyCode = "USD";
      }
      if (!Array.isArray(merged.quickSales)) merged.quickSales = def.quickSales;
      if (!Array.isArray(merged.weeklyHistory)) merged.weeklyHistory = def.weeklyHistory;
      if (!Array.isArray(merged.monthlyHistory)) merged.monthlyHistory = def.monthlyHistory;
      if (!Array.isArray(merged.styleGallery)) merged.styleGallery = def.styleGallery;
      if (!Array.isArray(merged.products)) merged.products = def.products;
      if (merged.reviews && merged.reviews.length <= 2) merged.reviews = def.reviews;
      return applyUrlBrandOverrides(merged);
    } catch (e) {
      return applyUrlBrandOverrides(defaultState());
    }
  }

  function isClientOnlyUrl() {
    try {
      const v = (new URLSearchParams(window.location.search).get("vista") || "").toLowerCase();
      return v === "cliente" || v === "client";
    } catch (e) {
      return false;
    }
  }

  function getShareUrl() {
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    params.set("vista", "cliente");
    params.set("negocio", state.shop.name);
    if (state.shop.tagline) params.set("sub", state.shop.tagline);
    if (state.shop.currencyCode && state.shop.currencyCode !== "USD") {
      params.set("moneda", state.shop.currencyCode);
    }
    if (state.shop.whatsapp) params.set("wa", state.shop.whatsapp);
    return base + "?" + params.toString();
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

  function getActiveClient() {
    if (!state.activeClientPhone) return null;
    const clean = String(state.activeClientPhone).replace(/[^\d]/g, "");
    return state.clients.find((c) => String(c.phone).replace(/[^\d]/g, "") === clean) || null;
  }

  function registerOrLoginClient({ name, phone, email, preferredCut, favoriteBarber, notes }) {
    const clean = String(phone || "").replace(/[^\d]/g, "");
    if (clean.length < 6) return null;
    let cli = state.clients.find((c) => String(c.phone).replace(/[^\d]/g, "") === clean);
    if (!cli) {
      cli = {
        phone: clean,
        name: (name || "Cliente Nuevo").trim(),
        email: (email || "").trim(),
        registeredAt: isoDate(0),
        preferredCut: preferredCut || "Corte Normal",
        notes: (notes || "").trim(),
        stamps: 0,
        visits: 0,
        daysAgo: 0,
        favoriteBarber: favoriteBarber || state.barbers[0].name,
        lastCut: preferredCut || "Sin visitas aún"
      };
      state.clients.unshift(cli);
    } else {
      if (name && name.trim()) cli.name = name.trim();
      if (email && email.trim()) cli.email = email.trim();
      if (preferredCut) cli.preferredCut = preferredCut;
      if (favoriteBarber) cli.favoriteBarber = favoriteBarber;
      if (notes != null && notes.trim()) cli.notes = notes.trim();
    }
    state.activeClientPhone = clean;
    save();
    return cli;
  }

  function logoutClient() {
    state.activeClientPhone = null;
    save();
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
    isClientOnlyUrl,
    getShareUrl,
    toast,
    copy,
    openWA,
    getBarber,
    getActiveClient,
    registerOrLoginClient,
    logoutClient,
    addStampToClient,
    getNextFreeSlot,
    getEstimatedWaitMins
  };
})();
