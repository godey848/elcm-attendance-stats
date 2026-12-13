/* =========================================================
   ELCM — Sunday Service Check-In & Attendance Logic
   ========================================================= */

const STORAGE_KEY = "elcmAttendanceRecords";

// Sunday service registration windows (in minutes from midnight)
const SERVICE_WINDOWS = {
  "Service 1 (6:00 AM - 8:00 AM)": { start: 5 * 60 + 55, end: 6 * 60 + 10 },
  "Service 2 (8:00 AM - 10:00 AM)": { start: 7 * 60 + 55, end: 8 * 60 + 10 },
  "Service 3 (10:00 AM - 12:00 PM)": { start: 9 * 60 + 55, end: 10 * 60 + 10 }
};

function getStoredRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch (error) {
    return [];
  }
}

function saveStoredRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// Keep main content cleanly below the fixed header at any screen width
function syncHeaderClearance() {
  const header = document.querySelector(".site-header");
  const mainContent = document.querySelector("main");
  if (header && mainContent) {
    mainContent.style.paddingTop = `${header.offsetHeight + 24}px`;
  }
}

// Reveal footer when scrolling near the bottom of the page
function updateFooterVisibility() {
  const footer = document.getElementById("siteFooter");
  if (!footer) return;

  const scrolledToBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
  const pageDoesNotScroll =
    document.documentElement.scrollHeight <= window.innerHeight + 10;

  if (scrolledToBottom || pageDoesNotScroll) {
    footer.classList.add("visible");
  } else {
    footer.classList.remove("visible");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  syncHeaderClearance();
  updateFooterVisibility();

  // ---------- CHECK-IN PAGE ELEMENTS ----------
  const liveClockEl = document.getElementById("liveClock");
  const liveDateEl = document.getElementById("liveDate");
  const statusBadgeEl = document.getElementById("statusBadge");
  const testModeCheckbox = document.getElementById("testModeToggle");
  const checkinForm = document.getElementById("checkinForm");
  const memberNameInput = document.getElementById("memberName");
  const memberPhoneInput = document.getElementById("memberPhone");
  const serviceSelect = document.getElementById("serviceSelect");
  const submitBtn = document.getElementById("submitCheckinBtn");
  const formFeedbackEl = document.getElementById("formFeedback");

  function getActiveServiceWindow(now) {
    const isSunday = now.getDay() === 0;
    if (!isSunday) return null;

    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    for (const [serviceName, windowRange] of Object.entries(SERVICE_WINDOWS)) {
      if (currentMinutes >= windowRange.start && currentMinutes <= windowRange.end) {
        return serviceName;
      }
    }
    return null;
  }

  function updateClockAndStatus() {
    if (!liveClockEl || !liveDateEl || !statusBadgeEl) return;

    const now = new Date();
    liveClockEl.textContent = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    liveDateEl.textContent = now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });

    const isTestMode = testModeCheckbox && testModeCheckbox.checked;
    const openService = getActiveServiceWindow(now);

    if (isTestMode) {
      statusBadgeEl.textContent = "Test Mode Active (All Services Open)";
      statusBadgeEl.className = "status-badge open";
    } else if (openService) {
      statusBadgeEl.textContent = `Registration Open: ${openService}`;
      statusBadgeEl.className = "status-badge open";
    } else {
      statusBadgeEl.textContent = "Registration Closed (Opens Sunday 5:55 AM)";
      statusBadgeEl.className = "status-badge closed";
    }
  }

  function showFormFeedback(message, type) {
    if (!formFeedbackEl) return;
    formFeedbackEl.textContent = message;
    formFeedbackEl.className = `form-feedback ${type}`;
  }

  // Keep Confirm button disabled until all three credentials are entered
  function updateSubmitButtonState() {
    if (!submitBtn || !memberNameInput || !memberPhoneInput || !serviceSelect) return;

    const hasName = memberNameInput.value.trim().length > 0;
    const hasPhone = memberPhoneInput.value.trim().length > 0;
    const hasService = serviceSelect.value !== "";

    submitBtn.disabled = !(hasName && hasPhone && hasService);
  }

  if (liveClockEl) {
    updateClockAndStatus();
    setInterval(updateClockAndStatus, 1000);
  }

  if (testModeCheckbox) {
    testModeCheckbox.addEventListener("change", () => {
      updateClockAndStatus();
      showFormFeedback("", "");
    });
  }

  if (checkinForm) {
    updateSubmitButtonState();
    checkinForm.addEventListener("input", updateSubmitButtonState);
    checkinForm.addEventListener("change", updateSubmitButtonState);

    checkinForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const fullName = memberNameInput.value.trim();
      const rawPhone = memberPhoneInput.value.trim();
      const cleanedPhone = rawPhone.replace(/[\s\-()]/g, "");
      const selectedService = serviceSelect.value;

      if (fullName.length < 2) {
        showFormFeedback("Please enter your full name (at least 2 characters).", "error");
        memberNameInput.focus();
        return;
      }

      if (!/^\+?\d{9,15}$/.test(cleanedPhone)) {
        showFormFeedback("Please enter a valid phone number (e.g. 024 000 0000).", "error");
        memberPhoneInput.focus();
        return;
      }

      if (!selectedService) {
        showFormFeedback("Please select a Sunday service.", "error");
        serviceSelect.focus();
        return;
      }

      const now = new Date();
      const isTestMode = testModeCheckbox && testModeCheckbox.checked;
      const openService = getActiveServiceWindow(now);

      if (!isTestMode && openService !== selectedService) {
        showFormFeedback(
          "Registration for this service is currently closed. Enable Test Mode to demo.",
          "error"
        );
        return;
      }

      const records = getStoredRecords();
      const newRecord = {
        id: Date.now(),
        name: fullName,
        phone: rawPhone,
        service: selectedService,
        date: now.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric"
        }),
        month: now.toLocaleString("en-US", { month: "long" }),
        time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };

      records.unshift(newRecord);
      saveStoredRecords(records);

      showFormFeedback(
        `Check-in confirmed for ${fullName} — ${selectedService}.`,
        "success"
      );

      checkinForm.reset();
      updateSubmitButtonState();
    });
  }

  // ---------- ATTENDANCE RECORDS PAGE ELEMENTS ----------
  const recordsTableBody = document.getElementById("recordsTableBody");
  const emptyStateEl = document.getElementById("emptyState");
  const searchInput = document.getElementById("searchInput");
  const serviceFilter = document.getElementById("serviceFilter");
  const monthFilter = document.getElementById("monthFilter");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const clearFiltersBtn = document.getElementById("clearFiltersBtn");

  function renderRecordsPage() {
    if (!recordsTableBody) return;

    const allRecords = getStoredRecords();
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const selectedService = serviceFilter ? serviceFilter.value : "all";
    const selectedMonth = monthFilter ? monthFilter.value : "all";

    const filteredRecords = allRecords.filter((record) => {
      const matchesSearch =
        record.name.toLowerCase().includes(query) ||
        record.phone.toLowerCase().includes(query);
      const matchesService =
        selectedService === "all" || record.service === selectedService;
      const matchesMonth =
        selectedMonth === "all" || record.month === selectedMonth;

      return matchesSearch && matchesService && matchesMonth;
    });

    // Update summary metrics
    const totalEl = document.getElementById("totalCheckinsStat");
    const s1El = document.getElementById("service1Stat");
    const s2El = document.getElementById("service2Stat");
    const s3El = document.getElementById("service3Stat");
    const shareEl = document.getElementById("monthlyShareStat");

    const s1Count = allRecords.filter((r) => r.service.startsWith("Service 1")).length;
    const s2Count = allRecords.filter((r) => r.service.startsWith("Service 2")).length;
    const s3Count = allRecords.filter((r) => r.service.startsWith("Service 3")).length;
    const sharePercent =
      allRecords.length > 0
        ? Math.round((filteredRecords.length / allRecords.length) * 100)
        : 0;

    if (totalEl) totalEl.textContent = allRecords.length;
    if (s1El) s1El.textContent = s1Count;
    if (s2El) s2El.textContent = s2Count;
    if (s3El) s3El.textContent = s3Count;
    if (shareEl) shareEl.textContent = `${sharePercent}%`;

    // Render table rows
    recordsTableBody.innerHTML = "";
    if (filteredRecords.length === 0) {
      if (emptyStateEl) emptyStateEl.style.display = "block";
    } else {
      if (emptyStateEl) emptyStateEl.style.display = "none";
      filteredRecords.forEach((record, index) => {
        const row = document.createElement("tr");
        row.innerHTML = `
          <td>${index + 1}</td>
          <td>${record.name}</td>
          <td>${record.phone}</td>
          <td>${record.service}</td>
          <td>${record.date}</td>
          <td>${record.time}</td>
        `;
        recordsTableBody.appendChild(row);
      });
    }

    updateFooterVisibility();
  }

  if (recordsTableBody) {
    renderRecordsPage();

    if (searchInput) searchInput.addEventListener("input", renderRecordsPage);
    if (serviceFilter) serviceFilter.addEventListener("change", renderRecordsPage);
    if (monthFilter) monthFilter.addEventListener("change", renderRecordsPage);

    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        if (serviceFilter) serviceFilter.value = "all";
        if (monthFilter) monthFilter.value = "all";
        renderRecordsPage();
      });
    }

    if (exportCsvBtn) {
      exportCsvBtn.addEventListener("click", () => {
        const records = getStoredRecords();
        if (records.length === 0) {
          alert("There are no attendance records to export yet.");
          return;
        }

        const headers = ["#", "Member Name", "Phone Number", "Sunday Service", "Date", "Check-In Time"];
        const rows = records.map((r, i) => [
          i + 1,
          `"${r.name.replace(/"/g, '""')}"`,
          `"${r.phone}"`,
          `"${r.service}"`,
          `"${r.date}"`,
          `"${r.time}"`
        ]);

        const csvContent =
          "data:text/csv;charset=utf-8," +
          [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");

        const link = document.createElement("a");
        link.setAttribute("href", encodeURI(csvContent));
        link.setAttribute("download", "elcm_attendance_records.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      });
    }
  }

  // ---------- SMOOTH PAGE TRANSITIONS ----------
  const mainContent = document.querySelector("main");
  const pageLinks = document.querySelectorAll('a[href$=".html"], a[href*=".html#"]');

  pageLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetUrl = link.getAttribute("href");
      if (!targetUrl || link.target === "_blank") return;

      const currentFile = window.location.pathname.split("/").pop() || "index.html";
      const [targetPage, targetHash] = targetUrl.split("#");

      if (targetPage === currentFile) {
        if (!targetHash) {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }

      if (mainContent) {
        event.preventDefault();
        mainContent.classList.add("page-leaving");
        setTimeout(() => {
          window.location.href = targetUrl;
        }, 220);
      }
    });
  });
});

window.addEventListener("resize", () => {
  syncHeaderClearance();
  updateFooterVisibility();
});

window.addEventListener("scroll", updateFooterVisibility);

window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    const mainContent = document.querySelector("main");
    if (mainContent) {
      mainContent.classList.remove("page-leaving");
    }
  }
});