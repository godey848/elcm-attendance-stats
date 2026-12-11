/* =========================================================
   EAGLE LION CHURCH MINISTRY — ATTENDANCE LOGIC (script.js)
   ========================================================= */

const STORAGE_KEY = "elcm_attendance_records";

// Sunday Registration Windows (minutes from midnight)
const SERVICE_WINDOWS = [
  { name: "Service 1", openMin: 5 * 60 + 55, closeMin: 6 * 60 + 10, label: "Service 1 (5:55 AM - 6:10 AM)" },
  { name: "Service 2", openMin: 7 * 60 + 55, closeMin: 8 * 60 + 10, label: "Service 2 (7:55 AM - 8:10 AM)" },
  { name: "Service 3", openMin: 9 * 60 + 55, closeMin: 10 * 60 + 10, label: "Service 3 (9:55 AM - 10:10 AM)" }
];

document.addEventListener("DOMContentLoaded", () => {
  initMobileNav();
  initActiveTabIndicator();
  initScrollFooter();
  initLiveClock();
  updateScheduleAndCounter();
  setInterval(updateScheduleAndCounter, 1000);

  if (document.getElementById("checkin-form")) {
    initCheckInForm();
  }
  if (document.getElementById("records-tbody")) {
    initRecordsPage();
  }
});

/* ---------- 1. MOBILE HAMBURGER MENU ---------- */
function initMobileNav() {
  const toggleBtn = document.getElementById("menu-toggle");
  const navMenu = document.getElementById("nav-menu");
  if (!toggleBtn || !navMenu) return;

  toggleBtn.addEventListener("click", () => {
    navMenu.classList.toggle("open");
  });
}

/* ---------- 2. AUTOMATIC ACTIVE TAB & SECTION INDICATOR ---------- */
function initActiveTabIndicator() {
  const navLinks = document.querySelectorAll("#nav-menu a:not(.nav-pill-btn)");
  if (!navLinks.length) return;

  const setActiveLink = () => {
    const currentFile = window.location.pathname.split("/").pop() || "index.html";
    const currentHash = window.location.hash;

    navLinks.forEach((link) => {
      link.classList.remove("active");
      link.removeAttribute("aria-current");

      const href = link.getAttribute("href") || "";
      const [linkFile, linkHash] = href.split("#");
      const targetFile = linkFile || "index.html";

      if (targetFile === currentFile) {
        if (currentHash && linkHash === currentHash.slice(1)) {
          link.classList.add("active");
          link.setAttribute("aria-current", "page");
        } else if (!currentHash && !linkHash) {
          link.classList.add("active");
          link.setAttribute("aria-current", "page");
        }
      }
    });
  };

  setActiveLink();
  window.addEventListener("hashchange", setActiveLink);
}

/* ---------- 3. FOOTER REVEAL NEAR BOTTOM OF PAGE ---------- */
function initScrollFooter() {
  const footer = document.querySelector(".site-footer");
  if (!footer) return;

  const checkFooterVisibility = () => {
    const scrollBottom = window.innerHeight + Math.ceil(window.scrollY);
    const pageHeight = document.documentElement.scrollHeight;
    const threshold = 140; // Reveals within 140px of the bottom (or immediately on short pages)

    if (pageHeight - scrollBottom <= threshold) {
      footer.classList.add("visible");
    } else {
      footer.classList.remove("visible");
    }
  };

  checkFooterVisibility();
  window.addEventListener("load", checkFooterVisibility);
  window.addEventListener("scroll", checkFooterVisibility, { passive: true });
  window.addEventListener("resize", checkFooterVisibility);
}

/* ---------- 4. LIVE DIGITAL CLOCK ---------- */
function initLiveClock() {
  const timeEl = document.getElementById("current-time");
  if (!timeEl) return;

  const updateClock = () => {
    const now = new Date();
    timeEl.textContent = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  };

  updateClock();
  setInterval(updateClock, 1000);
}

/* ---------- 5. SERVICE WINDOWS, TEST MODE & LIVE COUNTER ---------- */
function getActiveWindow(now = new Date()) {
  const isSunday = now.getDay() === 0;
  if (!isSunday) return null;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return (
    SERVICE_WINDOWS.find(
      (win) => currentMinutes >= win.openMin && currentMinutes <= win.closeMin
    ) || null
  );
}

function updateScheduleAndCounter() {
  const windowEl = document.getElementById("active-window");
  const liveCountEl = document.getElementById("live-count");
  const testModeBox = document.getElementById("test-mode");
  const serviceSelect = document.getElementById("service-select");
  const submitBtn = document.getElementById("submit-btn");

  const now = new Date();
  const todayISO = now.toISOString().split("T")[0];
  const records = getRecords();

  if (liveCountEl) {
    const todayCount = records.filter((r) => r.date === todayISO).length;
    liveCountEl.textContent = todayCount;
  }

  if (!windowEl) return;

  const isTestMode = testModeBox ? testModeBox.checked : false;
  const activeWin = getActiveWindow(now);

  if (isTestMode) {
    windowEl.textContent = "Test Mode Enabled — All Service Windows Open";
    windowEl.style.color = "#34d399";
    if (submitBtn) submitBtn.disabled = false;
  } else if (activeWin) {
    windowEl.textContent = `OPEN — ${activeWin.label}`;
    windowEl.style.color = "#34d399";
    if (serviceSelect && !serviceSelect.dataset.userChanged) {
      serviceSelect.value = activeWin.name;
    }
    if (submitBtn) submitBtn.disabled = false;
  } else {
    windowEl.textContent = "Closed (Enable Test Mode to register outside Sunday hours)";
    windowEl.style.color = "#fbbf24";
    if (submitBtn) submitBtn.disabled = true;
  }
}

/* ---------- 6. LOCALSTORAGE HELPERS ---------- */
function getRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

/* ---------- 7. CHECK-IN FORM HANDLER ---------- */
function initCheckInForm() {
  const form = document.getElementById("checkin-form");
  const serviceSelect = document.getElementById("service-select");
  const testModeBox = document.getElementById("test-mode");
  const feedback = document.getElementById("feedback-msg");

  if (serviceSelect) {
    serviceSelect.addEventListener("change", () => {
      serviceSelect.dataset.userChanged = "true";
    });
  }

  if (testModeBox) {
    testModeBox.addEventListener("change", updateScheduleAndCounter);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const isTestMode = testModeBox ? testModeBox.checked : false;
    const activeWin = getActiveWindow(new Date());

    if (!isTestMode && !activeWin) {
      showFeedback(feedback, "Registration window is closed. Enable Test Mode to test check-ins.", "error");
      return;
    }

    const fullName = document.getElementById("member-name").value.trim();
    const phone = document.getElementById("member-phone").value.trim();
    const service = serviceSelect.value;

    if (!fullName || !phone) {
      showFeedback(feedback, "Please enter both your full name and phone number.", "error");
      return;
    }

    const now = new Date();
    const dateISO = now.toISOString().split("T")[0];
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const records = getRecords();

    const duplicate = records.some(
      (r) =>
        r.phone.toLowerCase() === phone.toLowerCase() &&
        r.service === service &&
        r.date === dateISO
    );

    if (duplicate) {
      showFeedback(feedback, `${fullName} is already registered for ${service} today.`, "error");
      return;
    }

    records.unshift({
      id: `ELCM-${Date.now().toString().slice(-5)}`,
      name: fullName,
      phone,
      service,
      date: dateISO,
      time: timeStr
    });

    saveRecords(records);
    updateScheduleAndCounter();
    showFeedback(feedback, `Checked in: ${fullName} (${service}) at ${timeStr}.`, "success");
    form.reset();
  });
}

function showFeedback(el, msg, type) {
  if (!el) return;
  el.textContent = msg;
  el.className = `feedback-msg ${type}`;
}

/* ---------- 8. RECORDS PAGE FILTER & STATS (records.html) ---------- */
function initRecordsPage() {
  const monthInput = document.getElementById("filter-month");
  const searchInput = document.getElementById("search-member");
  const exportBtn = document.getElementById("export-csv");

  if (monthInput && !monthInput.value) {
    monthInput.value = new Date().toISOString().slice(0, 7);
  }

  const render = () => {
    const selectedMonth = monthInput ? monthInput.value : "";
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const filtered = getRecords().filter((rec) => {
      const matchMonth = !selectedMonth || rec.date.startsWith(selectedMonth);
      const matchQuery =
        !query ||
        rec.name.toLowerCase().includes(query) ||
        rec.phone.toLowerCase().includes(query) ||
        rec.id.toLowerCase().includes(query);
      return matchMonth && matchQuery;
    });

    const totalEl = document.getElementById("stat-total");
    const membersEl = document.getElementById("stat-members");
    const rateEl = document.getElementById("stat-percentage");

    const uniqueMembers = new Set(filtered.map((r) => r.phone.toLowerCase())).size;
    const sundays = countSundaysInMonth(selectedMonth);
    const pct =
      uniqueMembers > 0 ? Math.min(100, Math.round((filtered.length / (uniqueMembers * sundays)) * 100)) : 0;

    if (totalEl) totalEl.textContent = filtered.length;
    if (membersEl) membersEl.textContent = uniqueMembers;
    if (rateEl) rateEl.textContent = `${pct}%`;

    const tbody = document.getElementById("records-tbody");
    if (!tbody) return;

    tbody.innerHTML = filtered.length
      ? filtered
          .map(
            (r) => `
          <tr>
            <td><strong>${escapeHTML(r.id)}</strong></td>
            <td>${escapeHTML(r.name)}</td>
            <td>${escapeHTML(r.phone)}</td>
            <td>${escapeHTML(r.service)}</td>
            <td>${escapeHTML(r.date)} at ${escapeHTML(r.time)}</td>
          </tr>`
          )
          .join("")
      : `<tr><td colspan="5" class="empty-state">No attendance records found.</td></tr>`;

    window.dispatchEvent(new Event("scroll"));
  };

  if (monthInput) monthInput.addEventListener("change", render);
  if (searchInput) searchInput.addEventListener("input", render);
  if (exportBtn) exportBtn.addEventListener("click", () => exportRecordsCSV(getRecords()));

  render();
}

function countSundaysInMonth(yearMonth) {
  if (!yearMonth) return 4;
  const [year, month] = yearMonth.split("-").map(Number);
  const days = new Date(year, month, 0).getDate();
  let sundays = 0;
  for (let d = 1; d <= days; d++) {
    if (new Date(year, month - 1, d).getDay() === 0) sundays++;
  }
  return sundays || 4;
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function exportRecordsCSV(records) {
  if (!records.length) return;
  const headers = ["Record ID", "Member Name", "Phone", "Service", "Date", "Time"];
  const rows = records.map((r) => [r.id, r.name, r.phone, r.service, r.date, r.time]);
  const csv = [headers, ...rows]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `elcm-attendance-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}