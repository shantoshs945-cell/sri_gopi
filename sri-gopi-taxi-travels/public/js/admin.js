/* ============================================================================
   Sri Gopi Taxi Travels — Admin Dashboard Controller
   ============================================================================ */

let state = {
  bookings: [],
  owners: [],
  drivers: [],
  fleet: [],
  reviews: [],
  settings: {},
  statusFilter: "All",
};

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function inr(n) {
  return "₹" + Number(n || 0).toLocaleString("en-IN");
}

function toast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
}

window.closeModal = function (id) {
  document.getElementById(id)?.classList.remove("open");
};

function openModal(id) {
  document.getElementById(id)?.classList.add("open");
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  if (res.status === 401 && !url.includes("/login")) {
    showLogin();
    const err = new Error("Unauthorized");
    err.status = 401;
    throw err;
  }
  const ct = res.headers.get("content-type") || "";
  if (res.status === 404 || res.status === 405 || (res.ok && !ct.includes("application/json"))) {
    const err = new Error("Backend API unavailable on static hosting");
    err.status = res.status;
    err.isStaticHost = true;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function showLogin() {
  document.getElementById("loginScreen").style.display = "flex";
  document.getElementById("appShell").classList.remove("visible");
}

function showApp() {
  document.getElementById("loginScreen").style.display = "none";
  document.getElementById("appShell").classList.add("visible");
}

function buildBookingFilterQs() {
  const qs = new URLSearchParams();
  if (state.statusFilter && state.statusFilter !== "All") qs.set("status", state.statusFilter);
  const search = document.getElementById("searchBookings")?.value.trim();
  const vehicle = document.getElementById("filterVehicle")?.value;
  const dateVal = document.getElementById("filterDate")?.value;
  if (search) qs.set("search", search);
  if (vehicle && vehicle !== "All") qs.set("vehicle", vehicle);
  if (dateVal) qs.set("date", dateVal);
  return qs.toString();
}

async function loadStats() {
  const s = await api("api/admin/stats");
  document.getElementById("kpiTotal").textContent = s.total_bookings;
  document.getElementById("kpiNew").textContent = s.status_counts.New || 0;
  document.getElementById("kpiPending").textContent = s.status_counts.Pending || 0;
  document.getElementById("kpiConfirmed").textContent = s.status_counts.Confirmed || 0;
  document.getElementById("kpiCompleted").textContent = s.status_counts.Completed || 0;
  document.getElementById("kpiCancelled").textContent = s.status_counts.Cancelled || 0;
  document.getElementById("kpiToday").textContent = s.today_pickups;
  document.getElementById("kpiRev").textContent = inr(s.projected_revenue);
}

async function loadOwners() {
  const d = await api("api/admin/owners");
  state.owners = d.owners || [];
  renderOwners();
  populateAssignmentSelects();
}

async function loadDrivers() {
  const d = await api("api/admin/drivers");
  state.drivers = d.drivers || [];
  renderDrivers();
  populateAssignmentSelects();
}

async function loadBookings() {
  const qs = buildBookingFilterQs();
  const d = await api("api/admin/bookings" + (qs ? "?" + qs : ""));
  state.bookings = d.bookings || [];
  renderBookings();
}

async function loadFleet() {
  const d = await api("api/admin/fleet");
  state.fleet = d.fleet || [];
  renderFleet();
}

async function loadReviews() {
  const d = await api("api/admin/reviews");
  state.reviews = d.reviews || [];
  renderReviews();
}

async function loadSettings() {
  const d = await api("api/admin/settings");
  state.settings = d.settings || {};
  document.getElementById("setPhoneDisplay").value = state.settings.phone_display || "";
  document.getElementById("setPhoneRaw").value = state.settings.phone_raw || "";
  document.getElementById("setWhatsapp").value = state.settings.whatsapp_number || "";
  document.getElementById("setEmail").value = state.settings.email || "";
  document.getElementById("setAddressEn").value = state.settings.address_en || "";
  document.getElementById("setAddressTe").value = state.settings.address_te || "";
}

async function refreshAll() {
  try {
    await Promise.all([loadStats(), loadOwners(), loadDrivers(), loadBookings(), loadFleet(), loadReviews(), loadSettings()]);
  } catch (e) {
    console.error(e);
  }
}

function populateAssignmentSelects() {
  const bmOwner = document.getElementById("bmOwner");
  const drOwner = document.getElementById("drOwner");
  const bmDriver = document.getElementById("bmDriver");
  const ownerOpts = state.owners
    .map((o) => `<option value="${o.id}">${esc(o.name)} — ${esc(o.vehicle_category)} (${esc(o.vehicle_reg_no)})</option>`)
    .join("");
  if (bmOwner) bmOwner.innerHTML = `<option value="">— Unassigned —</option>` + ownerOpts;
  if (drOwner) drOwner.innerHTML = `<option value="">— Independent —</option>` + ownerOpts;
  if (bmDriver) {
    bmDriver.innerHTML = `<option value="">— Unassigned —</option>` + state.drivers
      .map((d) => `<option value="${d.id}">${esc(d.name)} (${esc(d.phone)}) — ${esc(d.status)}</option>`)
      .join("");
  }
}

function renderBookings() {
  const tb = document.getElementById("bookingsTbody");
  if (!state.bookings.length) {
    tb.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--muted)">No bookings match the selected filters.</td></tr>`;
    return;
  }
  tb.innerHTML = state.bookings
    .map((b) => {
      const assignedOwner = b.owner_name
        ? `<div><strong>Owner:</strong> ${esc(b.owner_name)}</div>`
        : `<div style="color:#94a3b8">No owner assigned</div>`;
      const assignedDriver = b.driver_name
        ? `<div><strong>Driver:</strong> ${esc(b.driver_name)} (${esc(b.driver_phone || "")})</div>`
        : `<div style="color:#94a3b8">No driver assigned</div>`;
      const reg = b.vehicle_reg_no || b.owner_vehicle_reg_no || "";
      const waCust = `https://wa.me/91${esc(b.mobile)}?text=${encodeURIComponent(
        `Sri Gopi Taxi Travels Update\nBooking ID: ${b.booking_id}\nStatus: ${b.status}\nRoute: ${b.pickup_location} to ${b.drop_location}\nDate: ${b.journey_date} ${b.journey_time}\nVehicle: ${b.vehicle_category}${reg ? " (" + reg + ")" : ""}${b.driver_name ? "\nDriver: " + b.driver_name + " - " + b.driver_phone : ""}`
      )}`;
      const gmap = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(b.pickup_location + ", AP")}&destination=${encodeURIComponent(b.drop_location + ", AP")}`;
      return `
        <tr>
          <td>
            <div class="bid-code">${esc(b.booking_id)}</div>
            <small style="color:var(--muted)">${esc(b.source || "Website")}</small>
          </td>
          <td>
            <strong>${esc(b.customer_name || "Guest")}</strong><br/>
            <a href="tel:+91${esc(b.mobile)}" style="color:var(--navy);font-weight:700">📞 ${esc(b.mobile)}</a>
          </td>
          <td>
            <strong>${esc(b.pickup_location)} → ${esc(b.drop_location)}</strong><br/>
            <small style="color:var(--muted)">${esc(b.journey_date)} | ${esc(b.journey_time)} • ${b.passengers || 4} pax</small>
          </td>
          <td>
            <strong>${esc(b.service_type)}</strong><br/>
            <small>${esc(b.vehicle_category)} • ${inr(b.estimated_fare)}</small>
          </td>
          <td>
            <span class="status-badge s-${esc(b.status)}">${esc(b.status)}</span>
            <select class="filter-input" style="display:block;margin-top:6px;height:28px;font-size:0.74rem" onchange="quickStatus(${b.id}, this.value)">
              ${["New", "Pending", "Confirmed", "Completed", "Cancelled"]
                .map((st) => `<option value="${st}" ${st === b.status ? "selected" : ""}>${st}</option>`)
                .join("")}
            </select>
          </td>
          <td style="font-size:0.78rem">
            ${assignedOwner}
            ${assignedDriver}
            ${reg ? `<div><small style="font-weight:700;color:var(--navy)">${esc(reg)}</small></div>` : ""}
          </td>
          <td>
            <div class="actions-cell">
              <button type="button" class="btn-primary btn-sm" onclick="openEditBooking(${b.id})">Assign / Edit</button>
              <a href="${waCust}" target="_blank" class="btn-primary btn-green btn-sm" title="WhatsApp Customer">WA</a>
              <a href="${gmap}" target="_blank" class="btn-primary btn-ghost btn-sm" title="Google Maps Directions">Map</a>
              <button type="button" class="btn-primary btn-red btn-sm" onclick="deleteBooking(${b.id}, '${esc(b.booking_id)}')">Del</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

window.quickStatus = async function (id, status) {
  try {
    await api(`api/admin/bookings/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    toast(`Status updated to ${status}`);
    await Promise.all([loadStats(), loadBookings(), loadDrivers()]);
  } catch (e) {
    toast("Error: " + e.message);
  }
};

function updateBookingModalLinks() {
  const mobile = document.getElementById("bmMobile").value.replace(/\D/g, "").slice(-10);
  const pickup = document.getElementById("bmPickup").value;
  const drop = document.getElementById("bmDrop").value;
  const status = document.getElementById("bmStatus").value;
  const date = document.getElementById("bmDate").value;
  const time = document.getElementById("bmTime").value;
  const veh = document.getElementById("bmVehicle").value;
  const reg = document.getElementById("bmRegNo").value;
  const title = document.getElementById("bookingModalTitle").textContent;
  const driverSel = document.getElementById("bmDriver");
  const driverObj = state.drivers.find((d) => String(d.id) === driverSel.value);

  const custBtn = document.getElementById("bmWaCustBtn");
  const drvBtn = document.getElementById("bmWaDriverBtn");
  const mapBtn = document.getElementById("bmMapsBtn");

  custBtn.href = `https://wa.me/91${mobile}?text=${encodeURIComponent(
    `Sri Gopi Taxi Travels (${title})\nStatus: ${status}\nRoute: ${pickup} to ${drop}\nDate: ${date} | ${time}\nVehicle: ${veh}${reg ? " (" + reg + ")" : ""}${driverObj ? "\nDriver: " + driverObj.name + " - " + driverObj.phone : ""}`
  )}`;
  if (driverObj) {
    drvBtn.style.display = "inline-flex";
    drvBtn.href = `https://wa.me/91${driverObj.phone}?text=${encodeURIComponent(
      `New Trip Dispatch - Sri Gopi Taxi Travels\n${title}\nPickup: ${pickup}\nDrop: ${drop}\nDate: ${date} | ${time}\nCustomer: ${document.getElementById("bmName").value || "Guest"} - ${mobile}\nVehicle: ${veh} ${reg}`
    )}`;
  } else {
    drvBtn.style.display = "none";
  }
  mapBtn.href = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(pickup + ", AP")}&destination=${encodeURIComponent(drop + ", AP")}`;
}

window.openEditBooking = function (id) {
  const b = state.bookings.find((x) => x.id === id);
  if (!b) return;
  document.getElementById("bookingModalTitle").textContent = `Manage ${b.booking_id}`;
  document.getElementById("bmId").value = b.id;
  document.getElementById("bmName").value = b.customer_name || "";
  document.getElementById("bmMobile").value = b.mobile || "";
  document.getElementById("bmPickup").value = b.pickup_location || "";
  document.getElementById("bmDrop").value = b.drop_location || "";
  document.getElementById("bmDate").value = b.journey_date || "";
  document.getElementById("bmTime").value = b.journey_time || "09:00";
  document.getElementById("bmService").value = b.service_type || "One Way";
  document.getElementById("bmVehicle").value = b.vehicle_category || "Sedan";
  document.getElementById("bmStatus").value = b.status || "New";
  document.getElementById("bmFare").value = b.estimated_fare || 0;
  document.getElementById("bmOwner").value = b.owner_id || "";
  document.getElementById("bmDriver").value = b.driver_id || "";
  document.getElementById("bmRegNo").value = b.vehicle_reg_no || b.owner_vehicle_reg_no || "";
  document.getElementById("bmPassengers").value = b.passengers || 4;
  document.getElementById("bmNotes").value = b.admin_notes || "";
  updateBookingModalLinks();
  openModal("bookingModal");
};

window.deleteBooking = async function (id, bid) {
  if (!confirm(`Delete booking ${bid}? This cannot be undone.`)) return;
  try {
    await api(`api/admin/bookings/${id}`, { method: "DELETE" });
    toast(`Deleted ${bid}`);
    await Promise.all([loadStats(), loadBookings()]);
  } catch (e) {
    toast("Error: " + e.message);
  }
};

function renderOwners() {
  const tb = document.getElementById("ownersTbody");
  tb.innerHTML = state.owners
    .map(
      (o) => `
      <tr>
        <td><strong>${esc(o.name)}</strong></td>
        <td><a href="tel:+91${esc(o.phone)}" style="color:var(--navy);font-weight:700">${esc(o.phone)}</a></td>
        <td>${esc(o.city)}</td>
        <td><strong>${esc(o.vehicle_model)}</strong><br/><small>${esc(o.vehicle_reg_no)}</small></td>
        <td>${esc(o.vehicle_category)}</td>
        <td>${o.commission_pct}%</td>
        <td>${o.trips_count || 0}</td>
        <td><span class="status-badge s-${esc(o.status)}">${esc(o.status)}</span></td>
        <td class="actions-cell">
          <button type="button" class="btn-primary btn-sm" onclick="editOwner(${o.id})">Edit</button>
          <button type="button" class="btn-primary btn-red btn-sm" onclick="deleteOwner(${o.id})">Del</button>
        </td>
      </tr>
    `
    )
    .join("");
}

window.editOwner = function (id) {
  const o = state.owners.find((x) => x.id === id);
  if (!o) return;
  document.getElementById("ownerModalTitle").textContent = "Edit Car Owner";
  document.getElementById("owId").value = o.id;
  document.getElementById("owName").value = o.name;
  document.getElementById("owPhone").value = o.phone;
  document.getElementById("owCity").value = o.city;
  document.getElementById("owModel").value = o.vehicle_model;
  document.getElementById("owReg").value = o.vehicle_reg_no;
  document.getElementById("owCategory").value = o.vehicle_category;
  document.getElementById("owComm").value = o.commission_pct;
  document.getElementById("owStatus").value = o.status;
  document.getElementById("owNotes").value = o.notes || "";
  openModal("ownerModal");
};

window.deleteOwner = async function (id) {
  if (!confirm("Delete this attached car owner?")) return;
  await api(`api/admin/owners/${id}`, { method: "DELETE" });
  toast("Car owner removed");
  loadOwners();
};

function renderDrivers() {
  const tb = document.getElementById("driversTbody");
  tb.innerHTML = state.drivers
    .map(
      (d) => `
      <tr>
        <td><strong>${esc(d.name)}</strong></td>
        <td><a href="tel:+91${esc(d.phone)}" style="color:var(--navy);font-weight:700">${esc(d.phone)}</a></td>
        <td><small>${esc(d.license_no || "-")}</small></td>
        <td>${esc(d.city)} • ${d.experience_years} yrs</td>
        <td>${d.owner_name ? `${esc(d.owner_name)} (${esc(d.owner_vehicle_reg_no || "")})` : "Independent"}</td>
        <td>${d.trips_count || 0}</td>
        <td><span class="status-badge s-${esc(d.status.replace(/\s+/g, ""))}">${esc(d.status)}</span></td>
        <td class="actions-cell">
          <button type="button" class="btn-primary btn-sm" onclick="editDriver(${d.id})">Edit</button>
          <button type="button" class="btn-primary btn-red btn-sm" onclick="deleteDriver(${d.id})">Del</button>
        </td>
      </tr>
    `
    )
    .join("");
}

window.editDriver = function (id) {
  const d = state.drivers.find((x) => x.id === id);
  if (!d) return;
  document.getElementById("driverModalTitle").textContent = "Edit Driver";
  document.getElementById("drId").value = d.id;
  document.getElementById("drName").value = d.name;
  document.getElementById("drPhone").value = d.phone;
  document.getElementById("drLicense").value = d.license_no || "";
  document.getElementById("drCity").value = d.city;
  document.getElementById("drExp").value = d.experience_years;
  document.getElementById("drOwner").value = d.owner_id || "";
  document.getElementById("drStatus").value = d.status;
  document.getElementById("drNotes").value = d.notes || "";
  openModal("driverModal");
};

window.deleteDriver = async function (id) {
  if (!confirm("Delete this driver?")) return;
  await api(`api/admin/drivers/${id}`, { method: "DELETE" });
  toast("Driver removed");
  loadDrivers();
};

function renderFleet() {
  const tb = document.getElementById("fleetTbody");
  tb.innerHTML = state.fleet
    .map(
      (f) => `
      <tr>
        <td><strong>${esc(f.category)}</strong></td>
        <td><input class="filter-input" id="fm-${f.id}" value="${esc(f.models)}" style="width:100%" /></td>
        <td>${esc(f.seats)}</td>
        <td><input type="number" class="filter-input" id="fr-${f.id}" value="${f.rate_per_km}" style="width:90px" /></td>
        <td><input type="number" class="filter-input" id="fmin-${f.id}" value="${f.min_km_day}" style="width:90px" /></td>
        <td><input type="number" class="filter-input" id="floc-${f.id}" value="${f.local_8hr_rate}" style="width:100px" /></td>
        <td><button type="button" class="btn-primary btn-gold btn-sm" onclick="saveFleet(${f.id})">Save</button></td>
      </tr>
    `
    )
    .join("");
}

window.saveFleet = async function (id) {
  await api(`api/admin/fleet/${id}`, {
    method: "PATCH",
    body: JSON.stringify({
      models: document.getElementById(`fm-${id}`).value.trim(),
      rate_per_km: Number(document.getElementById(`fr-${id}`).value),
      min_km_day: Number(document.getElementById(`fmin-${id}`).value),
      local_8hr_rate: Number(document.getElementById(`floc-${id}`).value),
    }),
  });
  toast("Fleet rate updated on live website!");
};

function renderReviews() {
  const tb = document.getElementById("reviewsTbody");
  tb.innerHTML = state.reviews
    .map(
      (r) => `
      <tr>
        <td><strong>${esc(r.customer_name)}</strong></td>
        <td>${esc(r.city)}</td>
        <td style="color:#f5b800">${"★".repeat(r.rating || 5)}</td>
        <td>${esc(r.comment_en)}</td>
        <td><span class="status-badge ${r.approved ? "s-Confirmed" : "s-Pending"}">${r.approved ? "Published" : "Pending"}</span></td>
        <td class="actions-cell">
          <button type="button" class="btn-primary btn-sm ${r.approved ? "btn-ghost" : "btn-green"}" onclick="toggleReview(${r.id}, ${r.approved ? 0 : 1})">${r.approved ? "Hide" : "Approve"}</button>
          <button type="button" class="btn-primary btn-red btn-sm" onclick="deleteReview(${r.id})">Del</button>
        </td>
      </tr>
    `
    )
    .join("");
}

window.toggleReview = async function (id, approved) {
  await api(`api/admin/reviews/${id}`, { method: "PATCH", body: JSON.stringify({ approved }) });
  toast(approved ? "Review published!" : "Review hidden");
  loadReviews();
};

window.deleteReview = async function (id) {
  if (!confirm("Delete this review?")) return;
  await api(`api/admin/reviews/${id}`, { method: "DELETE" });
  loadReviews();
};

document.addEventListener("DOMContentLoaded", async () => {
  // Check existing session
  try {
    await api("api/admin/me");
    showApp();
    refreshAll();
  } catch (err) {
    showLogin();
    if (err && err.isStaticHost) {
      const notice = document.getElementById("staticHostNotice");
      if (notice) notice.style.display = "block";
      const submitBtn = document.querySelector("#loginForm button[type='submit']");
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Backend Required (Run server.py)";
      }
    }
  }

  // Login form
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = document.getElementById("loginErr");
    err.textContent = "";
    try {
      await api("api/admin/login", {
        method: "POST",
        body: JSON.stringify({
          username: document.getElementById("loginUser").value.trim(),
          password: document.getElementById("loginPass").value,
        }),
      });
      showApp();
      refreshAll();
    } catch (ex) {
      err.textContent = ex.message || "Invalid credentials";
    }
  });

  // Logout & Refresh
  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await api("api/admin/logout", { method: "POST" }).catch(() => {});
    showLogin();
  });
  document.getElementById("refreshAllBtn").addEventListener("click", () => {
    refreshAll();
    toast("Dashboard refreshed");
  });

  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  // Status filter pills
  document.querySelectorAll(".status-pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".status-pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.statusFilter = btn.dataset.status;
      loadBookings();
    });
  });

  let searchTimer;
  document.getElementById("searchBookings").addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadBookings, 220);
  });
  document.getElementById("filterVehicle").addEventListener("change", loadBookings);
  document.getElementById("filterDate").addEventListener("change", loadBookings);

  // CSV export
  document.getElementById("exportCsvBtn").addEventListener("click", () => {
    const qs = buildBookingFilterQs();
    window.location.href = "api/admin/bookings/export" + (qs ? "?" + qs : "");
  });

  // Manual booking modal
  document.getElementById("addBookingBtn").addEventListener("click", () => {
    document.getElementById("bookingModalTitle").textContent = "Add Manual Booking";
    document.getElementById("bmId").value = "";
    document.getElementById("bookingEditForm").reset();
    document.getElementById("bmDate").value = new Date().toISOString().slice(0, 10);
    document.getElementById("bmTime").value = "09:00";
    document.getElementById("bmPassengers").value = "4";
    openModal("bookingModal");
  });

  ["bmOwner"].forEach((id) => {
    document.getElementById(id).addEventListener("change", () => {
      const o = state.owners.find((x) => String(x.id) === document.getElementById("bmOwner").value);
      if (o && !document.getElementById("bmRegNo").value) {
        document.getElementById("bmRegNo").value = o.vehicle_reg_no;
      }
      updateBookingModalLinks();
    });
  });
  ["bmDriver", "bmStatus", "bmMobile", "bmPickup", "bmDrop", "bmDate", "bmTime", "bmVehicle", "bmRegNo", "bmName"].forEach((id) => {
    document.getElementById(id).addEventListener("change", updateBookingModalLinks);
  });

  // Save Booking (Create or Update)
  document.getElementById("bookingEditForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("bmId").value;
    const payload = {
      customer_name: document.getElementById("bmName").value.trim(),
      mobile: document.getElementById("bmMobile").value.trim(),
      pickup_location: document.getElementById("bmPickup").value.trim(),
      drop_location: document.getElementById("bmDrop").value.trim(),
      journey_date: document.getElementById("bmDate").value,
      journey_time: document.getElementById("bmTime").value,
      service_type: document.getElementById("bmService").value,
      vehicle_category: document.getElementById("bmVehicle").value,
      status: document.getElementById("bmStatus").value,
      estimated_fare: Number(document.getElementById("bmFare").value || 0),
      owner_id: document.getElementById("bmOwner").value || null,
      driver_id: document.getElementById("bmDriver").value || null,
      vehicle_reg_no: document.getElementById("bmRegNo").value.trim().toUpperCase(),
      passengers: Number(document.getElementById("bmPassengers").value || 4),
      admin_notes: document.getElementById("bmNotes").value.trim(),
    };
    try {
      if (id) {
        await api(`api/admin/bookings/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
        toast("Booking updated & assigned!");
      } else {
        await api("api/admin/bookings", { method: "POST", body: JSON.stringify(payload) });
        toast("Manual booking created!");
      }
      closeModal("bookingModal");
      await Promise.all([loadStats(), loadBookings(), loadOwners(), loadDrivers()]);
    } catch (ex) {
      toast("Error: " + ex.message);
    }
  });

  // Car Owner form
  document.getElementById("addOwnerBtn").addEventListener("click", () => {
    document.getElementById("ownerModalTitle").textContent = "Add Attached Car Owner";
    document.getElementById("owId").value = "";
    document.getElementById("ownerForm").reset();
    document.getElementById("owCity").value = "Rajanagaram";
    document.getElementById("owComm").value = "10";
    openModal("ownerModal");
  });
  document.getElementById("ownerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("owId").value;
    const payload = {
      name: document.getElementById("owName").value.trim(),
      phone: document.getElementById("owPhone").value.trim(),
      city: document.getElementById("owCity").value.trim(),
      vehicle_model: document.getElementById("owModel").value.trim(),
      vehicle_reg_no: document.getElementById("owReg").value.trim().toUpperCase(),
      vehicle_category: document.getElementById("owCategory").value,
      commission_pct: Number(document.getElementById("owComm").value || 10),
      status: document.getElementById("owStatus").value,
      notes: document.getElementById("owNotes").value.trim(),
    };
    await api(id ? `api/admin/owners/${id}` : "api/admin/owners", {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(payload),
    });
    closeModal("ownerModal");
    toast("Car owner saved!");
    loadOwners();
  });

  // Driver form
  document.getElementById("addDriverBtn").addEventListener("click", () => {
    document.getElementById("driverModalTitle").textContent = "Add Driver";
    document.getElementById("drId").value = "";
    document.getElementById("driverForm").reset();
    document.getElementById("drCity").value = "Rajanagaram";
    document.getElementById("drExp").value = "5";
    openModal("driverModal");
  });
  document.getElementById("driverForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("drId").value;
    const payload = {
      name: document.getElementById("drName").value.trim(),
      phone: document.getElementById("drPhone").value.trim(),
      license_no: document.getElementById("drLicense").value.trim().toUpperCase(),
      city: document.getElementById("drCity").value.trim(),
      experience_years: Number(document.getElementById("drExp").value || 3),
      owner_id: document.getElementById("drOwner").value || null,
      status: document.getElementById("drStatus").value,
      notes: document.getElementById("drNotes").value.trim(),
    };
    await api(id ? `api/admin/drivers/${id}` : "api/admin/drivers", {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(payload),
    });
    closeModal("driverModal");
    toast("Driver saved!");
    loadDrivers();
  });

  // Settings form
  document.getElementById("settingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    await api("api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify({
        phone_display: document.getElementById("setPhoneDisplay").value.trim(),
        phone_raw: document.getElementById("setPhoneRaw").value.trim(),
        whatsapp_number: document.getElementById("setWhatsapp").value.trim(),
        email: document.getElementById("setEmail").value.trim(),
        address_en: document.getElementById("setAddressEn").value.trim(),
        address_te: document.getElementById("setAddressTe").value.trim(),
      }),
    });
    toast("Business settings saved!");
  });

  // Password form
  document.getElementById("passwordForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("api/admin/change-password", {
        method: "POST",
        body: JSON.stringify({
          current_password: document.getElementById("pwCurrent").value,
          new_password: document.getElementById("pwNew").value,
        }),
      });
      e.target.reset();
      toast("Admin password updated!");
    } catch (ex) {
      toast("Error: " + ex.message);
    }
  });
});
