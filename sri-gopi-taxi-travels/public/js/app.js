/* ============================================================================
   Sri Gopi Taxi Travels — Public Website Controller
   ============================================================================ */

let isStaticMode = false;

const DEFAULT_CONFIG = {
  settings: {
    brand_name: "Sri Gopi Taxi Travels",
    brand_name_te: "శ్రీ గోపి టాక్సీ ట్రావెల్స్",
    phone_display: "98496 65410",
    phone_raw: "+919849665410",
    whatsapp_number: "919849665410",
    email: "srigopitaxitravels@gmail.com",
    address_en: "Rajanagaram, East Godavari, Andhra Pradesh - 533294",
    address_te: "రాజానగరం, తూర్పు గోదావరి, ఆంధ్రప్రదేశ్ - 533294",
    coverage_en: "All Andhra Pradesh Taxi Booking Network",
    coverage_te: "సంపూర్ణ ఆంధ్రప్రదేశ్ టాక్సీ బుకింగ్ నెట్‌వర్క్",
    maps_embed_url: "https://maps.google.com/maps?q=Rajanagaram,+Andhra+Pradesh+533294&t=&z=12&ie=UTF8&iwloc=&output=embed",
    maps_link: "https://www.google.com/maps/search/?api=1&query=Rajanagaram,+Andhra+Pradesh+533294",
  },
  fleet: [
    { category: "Sedan", display_name_en: "Sedan (Dzire, Etios)", display_name_te: "సెడాన్ (డిజైర్, ఇటియోస్)", models: "Maruti Dzire / Toyota Etios / Aura", seats: "4+1", bags: "3 Bags", ac: 1, rate_per_km: 14, min_km_day: 250, local_8hr_rate: 2200, image_url: "images/fleet-sedan.jpg", description_en: "Best for solo, couple, airport & quick one-way city trips across AP.", description_te: "ఒంటరి, జంట, ఎయిర్‌పోర్ట్ మరియు వన్-వే ప్రయాణాలకు అత్యుత్తమ ఎంపిక." },
    { category: "SUV", display_name_en: "SUV (Scorpio, XUV)", display_name_te: "ఎస్‌యూవీ (స్కార్పియో, ఎక్స్‌యూవీ)", models: "Mahindra XUV700 / Scorpio / Innova Hycross", seats: "6+1", bags: "4 Bags", ac: 1, rate_per_km: 19, min_km_day: 250, local_8hr_rate: 3200, image_url: "images/fleet-suv.jpg", description_en: "High-clearance comfort for highways, hills, and executive family travel.", description_te: "హైవేలు, కొండ ప్రాంతాలు మరియు కుటుంబ ప్రయాణాలకు సౌకర్యవంతమైన SUV." },
    { category: "Innova", display_name_en: "Toyota Innova Crysta", display_name_te: "టొయోటా ఇన్నోవా క్రిస్టా", models: "Innova Crysta / Innova Touring Sport", seats: "7+1", bags: "5 Bags", ac: 1, rate_per_km: 20, min_km_day: 300, local_8hr_rate: 3500, image_url: "images/fleet-innova.jpg", description_en: "Premium captain-seat luxury ideal for Tirupati, Visakhapatnam & corporate travel.", description_te: "తిరుపతి, విశాఖపట్నం మరియు కార్పొరేట్ ప్రయాణాలకు ప్రీమియం క్యాప్టెన్-సీట్ లగ్జరీ." },
    { category: "Ertiga", display_name_en: "Maruti Ertiga (7-Seater)", display_name_te: "మారుతి ఎర్టిగా (7 సీటర్)", models: "Maruti Suzuki Ertiga / XL6", seats: "6+1", bags: "4 Bags", ac: 1, rate_per_km: 17, min_km_day: 250, local_8hr_rate: 2800, image_url: "images/fleet-ertiga.jpg", description_en: "Budget-friendly spacious AC MPV perfect for mid-size families and pilgrimages.", description_te: "కుటుంబ మరియు పుణ్యక్షేత్ర యాత్రలకు సరసమైన ధరలో విశాలమైన AC వాహనం." },
    { category: "Tempo Traveller", display_name_en: "Tempo Traveller (12–17 Seater)", display_name_te: "టెంపో ట్రావెలర్ (12–17 సీటర్)", models: "Force Urbania / AC Tempo Traveller", seats: "12–17", bags: "12 Bags", ac: 1, rate_per_km: 28, min_km_day: 300, local_8hr_rate: 5200, image_url: "images/fleet-tempo.jpg", description_en: "Push-back seats & dual AC for group pilgrimages, weddings & AP tour packages.", description_te: "గ్రూప్ యాత్రలు, వివాహాలు మరియు AP టూర్ ప్యాకేజీలకు పుష్-బ్యాక్ సీట్ల AC వ్యాన్." },
    { category: "Mini Bus", display_name_en: "AC Mini Bus (20–28 Seater)", display_name_te: "AC మినీ బస్ (20–28 సీటర్)", models: "BharatBenz / Force Luxury Mini Coach", seats: "20–28", bags: "20 Bags", ac: 1, rate_per_km: 38, min_km_day: 300, local_8hr_rate: 7800, image_url: "images/fleet-minibus.jpg", description_en: "Spacious luxury coach for corporate outings, marriage parties & college tours.", description_te: "కార్పొరేట్ ట్రిప్పులు, పెళ్లి బృందాలు మరియు పెద్ద గ్రూప్ ప్రయాణాలకు లగ్జరీ కోచ్." },
  ],
  reviews: [
    { customer_name: "Ramesh", city: "Rajahmundry", rating: 5, comment_en: "Excellent service! Very punctual and comfortable journey. Highly recommended!", comment_te: "అద్భుతమైన సర్వీస్! సమయపాలన మరియు చాలా సౌకర్యవంతమైన ప్రయాణం. తప్పకుండా సిఫార్సు చేస్తాను!", avatar_url: "images/customer-ramesh.jpg", approved: 1 },
    { customer_name: "Sravani Reddy", city: "Vijayawada", rating: 5, comment_en: "Booked an Innova Crysta from Vijayawada to Tirupati. Clean car, polite driver, and completely transparent pricing.", comment_te: "విజయవాడ నుండి తిరుపతికి ఇన్నోవా క్రిస్టా బుక్ చేసాము. శుభ్రమైన కారు, మర్యాదగల డ్రైవర్, పారదర్శక ధర.", avatar_url: "", approved: 1 },
    { customer_name: "Venkat Rao", city: "Visakhapatnam", rating: 5, comment_en: "We hired a 17-seater Tempo Traveller for our family AP temple tour. Hassle-free booking via WhatsApp with instant Booking ID!", comment_te: "మా కుటుంబ AP ఆలయ యాత్రకు టెంపో ట్రావెలర్ తీసుకున్నాము. WhatsApp ద్వారా తక్షణ బుకింగ్ ID లభించింది!", avatar_url: "", approved: 1 },
  ],
  cities: [
    { en: "Rajanagaram", te: "రాజానగరం", lat: 17.0819, lng: 81.8943, hub: true },
    { en: "Rajahmundry", te: "రాజమండ్రి", lat: 17.0005, lng: 81.8040 },
    { en: "Visakhapatnam", te: "విశాఖపట్నం", lat: 17.6868, lng: 83.2185 },
    { en: "Vijayawada", te: "విజయవాడ", lat: 16.5062, lng: 80.6480 },
    { en: "Tirupati", te: "తిరుపతి", lat: 13.6288, lng: 79.4192 },
    { en: "Kakinada", te: "కాకినాడ", lat: 16.9891, lng: 82.2475 },
    { en: "Guntur", te: "గుంటూరు", lat: 16.3067, lng: 80.4365 },
    { en: "Nellore", te: "నెల్లూరు", lat: 14.4426, lng: 79.9865 },
    { en: "Kurnool", te: "కర్నూలు", lat: 15.8281, lng: 78.0373 },
    { en: "Anantapur", te: "అనంతపురం", lat: 14.6819, lng: 77.6006 },
    { en: "Kadapa", te: "కడప", lat: 14.4673, lng: 78.8242 },
    { en: "Ongole", te: "ఒంగోలు", lat: 15.5057, lng: 80.0499 },
    { en: "Eluru", te: "ఏలూరు", lat: 16.7107, lng: 81.0952 },
    { en: "Amaravati", te: "అమరావతి", lat: 16.5131, lng: 80.5165 },
    { en: "Vizianagaram", te: "విజయనగరం", lat: 18.1067, lng: 83.3956 },
    { en: "Srikakulam", te: "శ్రీకాకుళం", lat: 18.2949, lng: 83.8938 },
    { en: "Bhimavaram", te: "భీమవరం", lat: 16.5449, lng: 81.5212 },
    { en: "Chittoor", te: "చిత్తూరు", lat: 13.2172, lng: 79.1003 },
  ],
  routes: [
    { from_en: "Rajanagaram", to_en: "Visakhapatnam", from_te: "రాజానగరం", to_te: "విశాఖపట్నం", km: 195, duration: "3.5 hrs", sedan_est: 2730 },
    { from_en: "Rajanagaram", to_en: "Vijayawada", from_te: "రాజానగరం", to_te: "విజయవాడ", km: 165, duration: "3.0 hrs", sedan_est: 2310 },
    { from_en: "Rajanagaram", to_en: "Tirupati", from_te: "రాజానగరం", to_te: "తిరుపతి", km: 540, duration: "9.0 hrs", sedan_est: 7560 },
    { from_en: "Rajanagaram", to_en: "Kakinada", from_te: "రాజానగరం", to_te: "కాకినాడ", km: 55, duration: "1.2 hrs", sedan_est: 1100 },
    { from_en: "Rajahmundry", to_en: "Annavaram", from_te: "రాజమండ్రి", to_te: "అన్నవరం", km: 85, duration: "1.8 hrs", sedan_est: 1450 },
    { from_en: "Vijayawada", to_en: "Tirupati", from_te: "విజయవాడ", to_te: "తిరుపతి", km: 410, duration: "7.0 hrs", sedan_est: 5740 },
  ],
};

let appConfig = DEFAULT_CONFIG;

function assetUrl(url) {
  const s = String(url || "");
  if (/^(https?:|data:)/i.test(s)) return s;
  return s.replace(/^\/+/, "");
}

function generateBookingId() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  let suffix = "";
  const rand = new Uint8Array(4);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(rand);
    for (let i = 0; i < 4; i++) suffix += alphabet[rand[i] % alphabet.length];
  } else {
    for (let i = 0; i < 4; i++) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `SGT-${yy}${mm}${dd}-${suffix}`;
}

function buildWhatsAppUrl(number, booking, lang) {
  let cleanNum = String(number || "919849665410").replace(/\D/g, "");
  if (cleanNum.length === 10) cleanNum = "91" + cleanNum;
  const msg = lang === "te"
    ? `నమస్కారం శ్రీ గోపి టాక్సీ ట్రావెల్స్!\nకొత్త టాక్సీ బుకింగ్ అభ్యర్థన:\nబుకింగ్ ID: ${booking.booking_id}\nపేరు: ${booking.customer_name || "-"}\nమొబైల్: ${booking.mobile}\nసర్వీస్: ${booking.service_type}\nవాహనం: ${booking.vehicle_category}\nపికప్: ${booking.pickup_location}\nడ్రాప్: ${booking.drop_location}\nతేదీ: ${booking.journey_date} | సమయం: ${booking.journey_time}\nదయచేసి నిర్ధారించండి.`
    : `Hello Sri Gopi Taxi Travels!\nNew Taxi Booking Request:\nBooking ID: ${booking.booking_id}\nName: ${booking.customer_name || "-"}\nMobile: ${booking.mobile}\nService: ${booking.service_type}\nVehicle: ${booking.vehicle_category}\nPickup: ${booking.pickup_location}\nDrop: ${booking.drop_location}\nDate: ${booking.journey_date} | Time: ${booking.journey_time}\nPlease confirm availability.`;
  return `https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`;
}

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getLang() {
  return document.body.dataset.lang === "te" ? "te" : "en";
}

function formatINR(num) {
  return "₹" + Number(num || 0).toLocaleString("en-IN");
}

function applyContactSettings() {
  const s = appConfig.settings || {};
  const phoneDisplay = s.phone_display || "98496 65410";
  const phoneRaw = s.phone_raw || "+919849665410";
  const email = s.email || "srigopitaxitravels@gmail.com";
  const waNum = (s.whatsapp_number || "919849665410").replace(/\D/g, "");

  document.querySelectorAll(".js-phone-text").forEach((el) => (el.textContent = phoneDisplay));
  document.querySelectorAll(".js-phone-link").forEach((el) => (el.href = `tel:${phoneRaw}`));
  document.querySelectorAll(".js-email-text").forEach((el) => (el.textContent = email));
  document.querySelectorAll(".js-email-link").forEach((el) => (el.href = `mailto:${email}`));
  document.querySelectorAll(".js-wa-link").forEach((el) => {
    const msg = getLang() === "te"
      ? "నమస్కారం శ్రీ గోపి టాక్సీ ట్రావెల్స్! నాకు టాక్సీ బుకింగ్ కావాలి."
      : "Hello Sri Gopi Taxi Travels! I would like to book a taxi.";
    el.href = `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`;
  });
}

function renderMiniFleet() {
  const box = document.getElementById("miniFleetRow");
  if (!box) return;
  const lang = getLang();
  box.innerHTML = appConfig.fleet
    .map((v) => {
      const label = lang === "te" ? v.display_name_te : v.category;
      const sub = `${v.seats} Seats • ₹${v.rate_per_km}/km`;
      return `
        <div class="mini-fleet-card" onclick="preselectVehicle('${escHtml(v.category)}')" title="${escHtml(v.models)}">
          <img src="${escHtml(assetUrl(v.image_url))}" alt="${escHtml(v.display_name_en)}" loading="lazy" />
          <div>
            <strong>${escHtml(label)}</strong>
            <span>${escHtml(sub)}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderFleetCards() {
  const grid = document.getElementById("fleetCardsGrid");
  if (!grid) return;
  const lang = getLang();
  const waNum = (appConfig.settings.whatsapp_number || "919849665410").replace(/\D/g, "");
  grid.innerHTML = appConfig.fleet
    .map((v) => {
      const name = lang === "te" ? v.display_name_te : v.display_name_en;
      const desc = lang === "te" ? v.description_te : v.description_en;
      const bookBtn = lang === "te" ? "ఈ వాహనం బుక్ చేయండి" : "Book This Vehicle";
      const waMsg = encodeURIComponent(
        `Hello Sri Gopi Taxi Travels! I want to book a ${v.category} (${v.models}).`
      );
      return `
        <article class="fleet-card">
          <div class="fleet-card-media">
            <span class="fleet-cat-badge">${escHtml(v.category)}</span>
            <img src="${escHtml(assetUrl(v.image_url))}" alt="${escHtml(v.display_name_en)}" loading="lazy" />
            <span class="fleet-rate-badge">₹${v.rate_per_km}/km</span>
          </div>
          <div class="fleet-card-body">
            <h3>${escHtml(name)}</h3>
            <div class="fleet-models">${escHtml(v.models)}</div>
            <p class="fleet-desc">${escHtml(desc)}</p>
            <div class="fleet-specs">
              <span class="spec-pill">👥 ${escHtml(v.seats)} Seats</span>
              <span class="spec-pill">🧳 ${escHtml(v.bags)}</span>
              <span class="spec-pill">❄️ ${v.ac ? "AC" : "Non-AC"}</span>
              <span class="spec-pill">8hr: ${formatINR(v.local_8hr_rate)}</span>
            </div>
            <div class="fleet-card-actions">
              <button type="button" class="btn-fleet-book" onclick="preselectVehicle('${escHtml(v.category)}')">${escHtml(bookBtn)}</button>
              <a href="https://wa.me/${waNum}?text=${waMsg}" target="_blank" rel="noopener" class="btn-fleet-wa" title="Book ${escHtml(v.category)} on WhatsApp">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 004.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0012.04 2z"/></svg>
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderRoutesAndCities() {
  const lang = getLang();
  const routesUl = document.getElementById("popularRoutesList");
  if (routesUl) {
    routesUl.innerHTML = appConfig.routes
      .slice(0, 6)
      .map((r) => {
        const from = lang === "te" ? r.from_te : r.from_en;
        const to = lang === "te" ? r.to_te : r.to_en;
        return `
          <li class="route-list-li" onclick="preselectRoute('${escHtml(r.from_en)}','${escHtml(r.to_en)}')">
            <span class="route-name-wrap">
              <span class="route-check">✓</span>
              <span>${escHtml(from)} – ${escHtml(to)}</span>
            </span>
            <span class="route-km-tag">${r.km} km</span>
          </li>
        `;
      })
      .join("");
  }

  const routeGrid = document.getElementById("routeCardsGrid");
  if (routeGrid) {
    routeGrid.innerHTML = appConfig.routes
      .slice(0, 4)
      .map((r) => {
        const from = lang === "te" ? r.from_te : r.from_en;
        const to = lang === "te" ? r.to_te : r.to_en;
        return `
          <div class="route-pill-card" onclick="preselectRoute('${escHtml(r.from_en)}','${escHtml(r.to_en)}')">
            <strong>${escHtml(from)} → ${escHtml(to)}</strong>
            <span>${r.km} km • ~${escHtml(r.duration)} • From ${formatINR(r.sedan_est)}</span>
          </div>
        `;
      })
      .join("");
  }

  const datalist = document.getElementById("apCitiesList");
  if (datalist) {
    datalist.innerHTML = appConfig.cities
      .map((c) => `<option value="${escHtml(c.en)}">${escHtml(c.te)}</option>`)
      .join("");
  }

  const chips = document.getElementById("cityChips");
  if (chips) {
    chips.innerHTML = appConfig.cities
      .map((c) => {
        const lbl = lang === "te" ? c.te : c.en;
        return `<button type="button" class="city-chip ${c.hub ? "hub active" : ""}" data-city="${escHtml(c.en)}" onclick="focusCityMap(this, '${escHtml(c.en)}', ${c.lat}, ${c.lng})">${c.hub ? "★ " : ""}${escHtml(lbl)}</button>`;
      })
      .join("");
  }
}

function renderReviews() {
  const grid = document.getElementById("reviewsGrid");
  if (!grid) return;
  const lang = getLang();
  grid.innerHTML = appConfig.reviews
    .map((r) => {
      const comment = lang === "te" ? (r.comment_te || r.comment_en) : r.comment_en;
      const stars = "★".repeat(Math.max(1, Math.min(5, r.rating || 5)));
      const avatar = r.avatar_url
        ? `<img class="review-avatar" src="${escHtml(assetUrl(r.avatar_url))}" alt="${escHtml(r.customer_name)}" />`
        : `<span class="review-avatar">${escHtml((r.customer_name || "C").charAt(0).toUpperCase())}</span>`;
      return `
        <div class="review-card">
          <div class="review-stars">${stars}</div>
          <p>“${escHtml(comment)}”</p>
          <div class="review-author">
            ${avatar}
            <div>
              <strong>${escHtml(r.customer_name)}</strong>
              <span>${escHtml(r.city)}, Andhra Pradesh</span>
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  if (appConfig.reviews.length > 0) {
    const first = appConfig.reviews[0];
    const q = document.getElementById("fbSpotlightQuote");
    const n = document.getElementById("fbSpotlightName");
    if (q) q.textContent = `“${lang === "te" ? (first.comment_te || first.comment_en) : first.comment_en}”`;
    if (n) n.textContent = `- ${first.customer_name}, ${first.city}`;
  }
}

window.focusCityMap = function (btn, cityEn, lat, lng) {
  document.querySelectorAll(".city-chip").forEach((c) => c.classList.remove("active"));
  if (btn) btn.classList.add("active");
  const query = encodeURIComponent(`${cityEn}, Andhra Pradesh`);
  const frame = document.getElementById("googleMapFrame");
  const ext = document.getElementById("mapExternalLink");
  const lbl = document.getElementById("mapLabel");
  if (frame) frame.src = `https://maps.google.com/maps?q=${query}&t=&z=11&ie=UTF8&iwloc=&output=embed`;
  if (ext) ext.href = `https://www.google.com/maps/search/?api=1&query=${query}`;
  if (lbl) lbl.textContent = `📍 ${cityEn}, Andhra Pradesh`;
  const pickup = document.getElementById("pickupInput");
  if (pickup && !pickup.value) {
    pickup.value = cityEn;
    updateFareEstimate();
  }
};

window.preselectService = function (service) {
  const sel = document.getElementById("serviceSelect");
  if (sel) sel.value = service;
  updateFareEstimate();
  document.getElementById("booking-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("pickupInput")?.focus({ preventScroll: true });
};

window.preselectVehicle = function (category) {
  const sel = document.getElementById("vehicleSelect");
  if (sel) sel.value = category;
  updateFareEstimate();
  document.getElementById("booking-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("pickupInput")?.focus({ preventScroll: true });
};

window.preselectRoute = function (fromCity, toCity) {
  const p = document.getElementById("pickupInput");
  const d = document.getElementById("dropInput");
  const s = document.getElementById("serviceSelect");
  if (p) p.value = fromCity;
  if (d) d.value = toCity;
  if (s) s.value = "One Way";
  updateFareEstimate();
  document.getElementById("booking-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("mobileInput")?.focus({ preventScroll: true });
};

function calcFareEstimate(srv, cat, pickupRaw, dropRaw) {
  if (!appConfig.fleet.length) return { est: 0, ratePerKm: 0 };
  const pickup = (pickupRaw || "").toLowerCase();
  const drop = (dropRaw || "").toLowerCase();
  const v = appConfig.fleet.find((x) => x.category === cat) || appConfig.fleet[0];
  let est = v.local_8hr_rate;

  if (srv === "Local") {
    est = v.local_8hr_rate;
  } else if (srv === "Airport") {
    est = Math.max(Math.round(v.local_8hr_rate * 0.65), v.rate_per_km * 45);
  } else if (srv === "Corporate") {
    est = v.local_8hr_rate + 400;
  } else {
    const rt = appConfig.routes.find(
      (r) =>
        (pickup.includes(r.from_en.toLowerCase()) && drop.includes(r.to_en.toLowerCase())) ||
        (pickup.includes(r.to_en.toLowerCase()) && drop.includes(r.from_en.toLowerCase()))
    );
    if (rt) {
      est = srv === "Round Trip"
        ? Math.max(rt.km * 2, v.min_km_day) * v.rate_per_km
        : Math.max(rt.km, 100) * v.rate_per_km;
    } else if (srv === "Round Trip") {
      est = v.min_km_day * v.rate_per_km;
    } else {
      est = Math.max(Math.round((v.min_km_day * v.rate_per_km) / 2), v.local_8hr_rate);
    }
  }
  return { est, ratePerKm: v.rate_per_km };
}

function updateFareEstimate() {
  const valEl = document.getElementById("fareEstimateVal");
  if (!valEl || !appConfig.fleet.length) return;
  const cat = document.getElementById("vehicleSelect")?.value || "Sedan";
  const srv = document.getElementById("serviceSelect")?.value || "One Way";
  const pickup = document.getElementById("pickupInput")?.value || "";
  const drop = document.getElementById("dropInput")?.value || "";
  const { est, ratePerKm } = calcFareEstimate(srv, cat, pickup, drop);
  valEl.textContent = `${formatINR(est)} (₹${ratePerKm}/km)`;
}

function showConfirmationModal(booking, waUrl, staticNotice = false) {
  const modal = document.getElementById("confirmModal");
  const idEl = document.getElementById("modalBookingId");
  const sumEl = document.getElementById("modalSummary");
  const waBtn = document.getElementById("modalWaBtn");
  if (!modal || !idEl || !sumEl) return;

  idEl.textContent = booking.booking_id;
  const noticeHtml = staticNotice
    ? `<div style="display:block;background:#fff8e1;border:1px solid #f7c61d;border-radius:8px;padding:8px 10px;font-size:0.8rem;color:#5c4500;margin-top:8px">${
        getLang() === "te"
          ? "ఈ సైట్ స్టాటిక్ మోడ్‌లో ఉంది. మా టీమ్‌కు మీ బుకింగ్ అందేందుకు దయచేసి క్రింది <strong>Send on WhatsApp</strong> బటన్ నొక్కండి."
          : "This site is running in static hosting mode. Please tap <strong>Send on WhatsApp</strong> below so our dispatch team receives your booking immediately."
      }</div>`
    : "";
  sumEl.innerHTML = `
    <div><span>Route</span><strong>${escHtml(booking.pickup_location)} → ${escHtml(booking.drop_location)}</strong></div>
    <div><span>Date &amp; Time</span><strong>${escHtml(booking.journey_date)} | ${escHtml(booking.journey_time)}</strong></div>
    <div><span>Service / Vehicle</span><strong>${escHtml(booking.service_type)} • ${escHtml(booking.vehicle_category)}</strong></div>
    <div><span>Mobile</span><strong>${escHtml(booking.mobile)}</strong></div>
    <div><span>Est. Fare</span><strong>${formatINR(booking.estimated_fare)}</strong></div>
    <div><span>Status</span><span class="status-badge status-${escHtml(booking.status)}">${escHtml(booking.status)}</span></div>
    ${noticeHtml}
  `;
  if (waBtn) waBtn.href = waUrl;
  modal.classList.add("open");
}

window.onLanguageChanged = function () {
  applyContactSettings();
  renderMiniFleet();
  renderFleetCards();
  renderRoutesAndCities();
  renderReviews();
};

async function loadConfig() {
  try {
    const res = await fetch("api/config");
    const ct = res.headers.get("content-type") || "";
    if (!res.ok || !ct.includes("application/json")) {
      throw new Error("Static hosting fallback");
    }
    appConfig = await res.json();
    isStaticMode = false;
  } catch (err) {
    isStaticMode = true;
    appConfig = DEFAULT_CONFIG;
  }
  applyContactSettings();
  renderMiniFleet();
  renderFleetCards();
  renderRoutesAndCities();
  renderReviews();
  updateFareEstimate();
}

document.addEventListener("DOMContentLoaded", () => {
  // Set default date = today
  const dateInput = document.getElementById("dateInput");
  if (dateInput && !dateInput.value) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    dateInput.value = `${yyyy}-${mm}-${dd}`;
    dateInput.min = dateInput.value;
  }

  // Mobile nav toggle
  const menuBtn = document.getElementById("mobileMenuBtn");
  const nav = document.getElementById("mainNav");
  menuBtn?.addEventListener("click", () => nav?.classList.toggle("open"));
  nav?.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => nav.classList.remove("open"))
  );

  // Live fare estimate listeners
  ["pickupInput", "dropInput", "serviceSelect", "vehicleSelect"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", updateFareEstimate);
    document.getElementById(id)?.addEventListener("change", updateFareEstimate);
  });

  // Booking form submission -> SQLite database
  const form = document.getElementById("directBookingForm");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById("bookingFormMsg");
    const btn = document.getElementById("submitBookingBtn");
    msgEl.textContent = "";

    const payload = {
      pickup_location: document.getElementById("pickupInput").value.trim(),
      drop_location: document.getElementById("dropInput").value.trim(),
      journey_date: document.getElementById("dateInput").value,
      journey_time: document.getElementById("timeInput").value,
      service_type: document.getElementById("serviceSelect").value,
      vehicle_category: document.getElementById("vehicleSelect").value,
      mobile: document.getElementById("mobileInput").value.trim(),
      customer_name: document.getElementById("nameInput").value.trim(),
      passengers: Number(document.getElementById("passengersInput").value || 4),
      language: getLang(),
    };

    const digits = payload.mobile.replace(/\D/g, "").slice(-10);
    if (!payload.pickup_location || !payload.drop_location) {
      msgEl.textContent = getLang() === "te" ? "దయచేసి పికప్ & డ్రాప్ లొకేషన్ నమోదు చేయండి." : "Please enter Pickup and Drop locations.";
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digits)) {
      msgEl.textContent = getLang() === "te" ? "దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి." : "Please enter a valid 10-digit mobile number.";
      return;
    }

    btn.disabled = true;
    const origText = btn.querySelector("span").textContent;
    btn.querySelector("span").textContent = t("btn_booking");

    const handleStaticBooking = () => {
      const { est } = calcFareEstimate(
        payload.service_type,
        payload.vehicle_category,
        payload.pickup_location,
        payload.drop_location
      );
      const booking = {
        booking_id: generateBookingId(),
        ...payload,
        mobile: digits,
        estimated_fare: est,
        status: "New",
        created_at: new Date().toISOString(),
      };
      try {
        const saved = JSON.parse(localStorage.getItem("sgt_static_bookings") || "[]");
        saved.unshift(booking);
        localStorage.setItem("sgt_static_bookings", JSON.stringify(saved.slice(0, 50)));
      } catch (_) {}
      const waUrl = buildWhatsAppUrl(
        appConfig.settings?.whatsapp_number || "919849665410",
        booking,
        payload.language
      );
      showConfirmationModal(booking, waUrl, true);
      form.reset();
      document.getElementById("timeInput").value = "09:00";
      document.getElementById("passengersInput").value = "4";
      if (dateInput) dateInput.value = dateInput.min;
      updateFareEstimate();
    };

    try {
      if (isStaticMode) {
        handleStaticBooking();
        return;
      }
      const res = await fetch("api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 404 || res.status === 405) {
        isStaticMode = true;
        handleStaticBooking();
        return;
      }
      const ct = res.headers.get("content-type") || "";
      if (!ct.includes("application/json")) {
        isStaticMode = true;
        handleStaticBooking();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        msgEl.textContent = data.error || "Could not submit booking. Please try again.";
        return;
      }
      showConfirmationModal(data.booking, data.whatsapp_url);
      form.reset();
      document.getElementById("timeInput").value = "09:00";
      document.getElementById("passengersInput").value = "4";
      if (dateInput) dateInput.value = dateInput.min;
      updateFareEstimate();
    } catch (err) {
      isStaticMode = true;
      handleStaticBooking();
    } finally {
      btn.disabled = false;
      btn.querySelector("span").textContent = origText;
    }
  });

  // Modal close
  const modal = document.getElementById("confirmModal");
  document.getElementById("modalCloseBtn")?.addEventListener("click", () => modal?.classList.remove("open"));
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("open");
  });

  // Review submission
  document.getElementById("reviewForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = document.getElementById("reviewMsg");
    const payload = {
      customer_name: document.getElementById("revName").value.trim(),
      city: document.getElementById("revCity").value.trim(),
      rating: Number(document.getElementById("revRating").value || 5),
      comment: document.getElementById("revComment").value.trim(),
    };
    if (!payload.customer_name || !payload.city || payload.comment.length < 5) {
      msg.style.color = "#b91c1c";
      msg.textContent = "Please fill name, city, and a short review.";
      return;
    }
    const handleStaticReview = () => {
      try {
        const saved = JSON.parse(localStorage.getItem("sgt_static_reviews") || "[]");
        saved.unshift({ ...payload, created_at: new Date().toISOString() });
        localStorage.setItem("sgt_static_reviews", JSON.stringify(saved.slice(0, 50)));
      } catch (_) {}
      msg.style.color = "#15803d";
      msg.textContent = "✓ Thank you! Saved locally in static preview mode (connect the backend server to publish reviews to all visitors).";
      e.target.reset();
    };
    try {
      if (isStaticMode) {
        handleStaticReview();
        return;
      }
      const res = await fetch("api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 404 || res.status === 405 || !(res.headers.get("content-type") || "").includes("application/json")) {
        isStaticMode = true;
        handleStaticReview();
        return;
      }
      const data = await res.json();
      if (res.ok) {
        msg.style.color = "#15803d";
        msg.textContent = "✓ " + data.message;
        e.target.reset();
      } else {
        msg.style.color = "#b91c1c";
        msg.textContent = data.error || "Please check your details.";
      }
    } catch (_) {
      isStaticMode = true;
      handleStaticReview();
    }
  });

  loadConfig();
});
