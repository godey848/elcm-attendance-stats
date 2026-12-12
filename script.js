/* =========================================================
   ELCM — Sunday Service Attendance & UI Controller
   Synchronized with index.html, about.html, records.html
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "elcm_attendance_records_v1";

  // Sunday registration windows (in minutes from midnight)
  const SERVICE_WINDOWS = [
    {
      name: "Service 1 (6:00 AM - 8:00 AM)",
      shortLabel: "Service 1",
      startMinutes: 5 * 60 + 55, // 5:55 AM (355)
      endMinutes: 6 * 60 + 10    // 6:10 AM (370)
    },
    {
      name: "Service 2 (8:00 AM - 10:00 AM)",
      shortLabel: "Service 2",
      startMinutes: 7 * 60 + 55, // 7:55 AM (475)
      endMinutes: 8 * 60 + 10    // 8:10 AM (490)
    },
    {
      name: "Service 3 (10:00 AM - 12:00 PM)",
      shortLabel: "Service 3",
      startMinutes: 9 * 60 + 55, // 9:55 AM (595)
      endMinutes: 10 * 60 + 10   // 10:10 AM (610)
    }
  ];

  // ---------- STORAGE HELPERS ----------
  function getRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (error) {
      console.error("Failed to read attendance records:", error);
      return [];
    }
  }

  function saveRecords(records) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }

  function padZero(num) {
    return String(num).padStart(2, "0");
  }

  function getIsoDate(dateObj) {
    return `${dateObj.getFullYear()}-${padZero(dateObj.getMonth() + 1)}-${padZero(dateObj.getDate())}`;
  }

  function getActiveSundayWindow(now) {
    const isSunday = now.getDay() === 0;
    if (!isSunday) return null;

    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    return (
      SERVICE_WINDOWS.find(
        (win) => currentMinutes >= win.startMinutes && currentMinutes <= win.endMinutes
      ) || null
    );
  }

  // ---------- 1. BOTTOM-REVEAL FOOTER (ALL PAGES) ----------
  const siteFooter = document.getElementById("site-footer");

  function updateFooterVisibility() {
    if (!siteFooter) return;
    const scrolledToBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
    const pageFitsViewport =
      document.documentElement.scrollHeight <= window.innerHeight + 10;

    if (scrolledToBottom || pageFitsViewport) {
      siteFooter.classList.add("visible");
    } else {
      siteFooter.classList.remove("visible");
    }
  }

  window.addEventListener("scroll", updateFooterVisibility, { passive: true });
  window.addEventListener("resize", updateFooterVisibility);
  updateFooterVisibility();

  // ---------- 2. LIVE CLOCK & CHECK-IN LOGIC (index.html) ----------
  const liveClockEl = document.getElementById("live-clock");
  const liveDateEl = document.getElementById("live-date");
  const serviceStatusEl = document.getElementById("service-status");
  const testModeCheckbox = document.getElementById("test-mode");
  const checkinForm = document.getElementById("checkin-form");
  const memberNameInput = document.getElementById("member-name");
  const memberPhoneInput = document.getElementById("member-phone");
  const memberServiceSelect = document.getElementById("member-service");
  const formMessageEl = document.getElementById("form-message");

  function updateClockAndStatus() {
    if (!liveClockEl || !liveDateEl || !serviceStatusEl) return;

    const now = new Date();
    liveClockEl.textContent = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    });

    liveDateEl.textContent = now.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });

    const isTestMode = testModeCheckbox && testModeCheckbox.checked;
    const activeWindow = getActiveSundayWindow(now);

    serviceStatusEl.classList.remove("open", "closed");

    if (isTestMode) {
      serviceStatusEl.textContent = "Test Mode Active — All Services Open";
      serviceStatusEl.classList.add("open");
    } else if (activeWindow) {
      serviceStatusEl.textContent = `Open Now: ${activeWindow.shortLabel} Registration`;
      serviceStatusEl.classList.add("open");

      if (memberServiceSelect && !memberServiceSelect.value) {
        memberServiceSelect.value = activeWindow.name;
      }
    } else {
      serviceStatusEl.textContent = "Registration Closed (Opens Sunday 5:55 AM)";
      serviceStatusEl.classList.add("closed");
    }
  }

  if (liveClockEl) {
    updateClockAndStatus();
    setInterval(updateClockAndStatus, 1000);
  }

  if (testModeCheckbox) {
    testModeCheckbox.addEventListener("change", () => {
      updateClockAndStatus();
      if (formMessageEl) {
        formMessageEl.textContent = "";
        formMessageEl.className = "form-feedback";
      }
    });
  }

  function showFormFeedback(message, type) {
    if (!formMessageEl) return;
    formMessageEl.textContent = message;
    formMessageEl.className = `form-feedback ${type}`;
  }

  if (checkinForm) {
    checkinForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const fullName = memberNameInput.value.trim();
      const rawPhone = memberPhoneInput.value.trim();
      const normalizedPhone = rawPhone.replace(/\s+/g, "");
      const selectedService = memberServiceSelect.value;

      if (!fullName || fullName.length < 2) {
        showFormFeedback("Please enter your full name.", "error");
        memberNameInput.focus();
        return;
      }

      if (!normalizedPhone || !/^\+?\d{7,15}$/.test(normalizedPhone)) {
        showFormFeedback("Please enter a valid phone number (e.g., 024 000 0000).", "error");
        memberPhoneInput.focus();
        return;
      }

      if (!selectedService) {
        showFormFeedback("Please select a Sunday service.", "error");
        memberServiceSelect.focus();
        return;
      }

      const now = new Date();
      const isTestMode = testModeCheckbox && testModeCheckbox.checked;
      const activeWindow = getActiveSundayWindow(now);

      if (!isTestMode) {
        if (!activeWindow) {
          showFormFeedback(
            "Check-in is currently closed. Enable Test Mode below to test outside Sunday service windows.",
            "error"
          );
          return;
        }

        if (activeWindow.name !== selectedService) {
          showFormFeedback(
            `Only ${activeWindow.name} is open right now.`,
            "error"
          );
          return;
        }
      }

      const todayIso = getIsoDate(now);
      const monthCode = padZero(now.getMonth() + 1);
      const formattedDate = now.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
      });
      const formattedTime = now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      });

      const records = getRecords();
      const alreadyCheckedIn = records.some(
        (rec) =>
          rec.isoDate === todayIso &&
          rec.service === selectedService &&
          rec.phone.replace(/\s+/g, "") === normalizedPhone
      );

      if (alreadyCheckedIn) {
        showFormFeedback(
          `${fullName} is already checked in for ${selectedService} today.`,
          "error"
        );
        return;
      }

      const newRecord = {
        id: Date.now(),
        name: fullName,
        phone: rawPhone,
        service: selectedService,
        isoDate: todayIso,
        month: monthCode,
        date: formattedDate,
        time: formattedTime
      };

      records.unshift(newRecord);
      saveRecords(records);

      checkinForm.reset();
      showFormFeedback(
        `Check-in confirmed for ${fullName} — ${selectedService} at ${formattedTime}.`,
        "success"
      );
      updateFooterVisibility();
    });
  }

  // ---------- 3. ATTENDANCE RECORDS & FILTERS (records.html) ----------
  const recordsTbody = document.getElementById("records-tbody");
  const emptyStateEl = document.getElementById("empty-state");
  const searchInput = document.getElementById("search-input");
  const filterServiceSelect = document.getElementById("filter-service");
  const filterMonthSelect = document.getElementById("filter-month");
  const exportCsvBtn = document.getElementById("export-csv-btn");
  const clearRecordsBtn = document.getElementById("clear-records-btn");

  const totalRecordsEl = document.getElementById("total-records");
  const service1CountEl = document.getElementById("service1-count");
  const service2CountEl = document.getElementById("service2-count");
  const service3CountEl = document.getElementById("service3-count");
  const attendanceRateEl = document.getElementById("attendance-rate");

  function getFilteredRecords() {
    const allRecords = getRecords();
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const serviceFilter = filterServiceSelect ? filterServiceSelect.value : "all";
    const monthFilter = filterMonthSelect ? filterMonthSelect.value : "all";

    return allRecords.filter((rec) => {
      const matchesSearch =
        !query ||
        rec.name.toLowerCase().includes(query) ||
        rec.phone.toLowerCase().includes(query);

      const matchesService =
        serviceFilter === "all" || rec.service === serviceFilter;

      const recMonth = rec.month || (rec.isoDate ? rec.isoDate.slice(5, 7) : "");
      const matchesMonth = monthFilter === "all" || recMonth === monthFilter;

      return matchesSearch && matchesService && matchesMonth;
    });
  }

  function renderRecordsPage() {
    if (!recordsTbody) return;

    const allRecords = getRecords();
    const filteredRecords = getFilteredRecords();

    // Update Summary Metric Cards
    const s1 = filteredRecords.filter((r) => r.service.startsWith("Service 1")).length;
    const s2 = filteredRecords.filter((r) => r.service.startsWith("Service 2")).length;
    const s3 = filteredRecords.filter((r) => r.service.startsWith("Service 3")).length;

    const sharePercent =
      allRecords.length > 0
        ? Math.round((filteredRecords.length / allRecords.length) * 100)
        : 0;

    if (totalRecordsEl) totalRecordsEl.textContent = filteredRecords.length;
    if (service1CountEl) service1CountEl.textContent = s1;
    if (service2CountEl) service2CountEl.textContent = s2;
    if (service3CountEl) service3CountEl.textContent = s3;
    if (attendanceRateEl) attendanceRateEl.textContent = `${sharePercent}%`;

    // Render Table Rows Safely
    recordsTbody.innerHTML = "";

    if (filteredRecords.length === 0) {
      if (emptyStateEl) emptyStateEl.style.display = "block";
      updateFooterVisibility();
      return;
    }

    if (emptyStateEl) emptyStateEl.style.display = "none";

    filteredRecords.forEach((rec, index) => {
      const row = document.createElement("tr");

      const cells = [
        index + 1,
        rec.name,
        rec.phone,
        rec.service,
        rec.date,
        rec.time
      ];

      cells.forEach((value) => {
        const td = document.createElement("td");
        td.textContent = value;
        row.appendChild(td);
      });

      recordsTbody.appendChild(row);
    });

    updateFooterVisibility();
  }

  if (recordsTbody) {
    renderRecordsPage();

    if (searchInput) searchInput.addEventListener("input", renderRecordsPage);
    if (filterServiceSelect) filterServiceSelect.addEventListener("change", renderRecordsPage);
    if (filterMonthSelect) filterMonthSelect.addEventListener("change", renderRecordsPage);

    if (exportCsvBtn) {
      exportCsvBtn.addEventListener("click", () => {
        const rows = getFilteredRecords();
        if (rows.length === 0) {
          alert("No attendance records available to export.");
          return;
        }

        const headers = ["#", "Member Name", "Phone Number", "Sunday Service", "Date", "Check-In Time"];
        const csvLines = [
          headers.join(","),
          ...rows.map((rec, idx) =>
            [
              idx + 1,
              `"${rec.name.replace(/"/g, '""')}"`,
              `"${rec.phone.replace(/"/g, '""')}"`,
              `"${rec.service.replace(/"/g, '""')}"`,
              `"${rec.date.replace(/"/g, '""')}"`,
              `"${rec.time.replace(/"/g, '""')}"`
            ].join(",")
          )
        ];

        const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = `ELCM_Attendance_${getIsoDate(new Date())}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(downloadUrl);
      });
    }

    if (clearRecordsBtn) {
      clearRecordsBtn.addEventListener("click", () => {
        const records = getRecords();
        if (records.length === 0) {
          alert("There are no attendance records to clear.");
          return;
        }

        const confirmed = confirm(
          "Are you sure you want to delete all saved Sunday attendance records?"
        );
        if (confirmed) {
          localStorage.removeItem(STORAGE_KEY);
          renderRecordsPage();
        }
      });
    }
  }

  // ---------- SMOOTH PAGE TRANSITIONS ----------
document.addEventListener("DOMContentLoaded", () => {
  const mainContent = document.querySelector("main");
  const pageLinks = document.querySelectorAll('a[href$=".html"], a[href*=".html#"]');

  pageLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetUrl = link.getAttribute("href");
      if (!targetUrl || link.target === "_blank") return;

      const currentFile = window.location.pathname.split("/").pop() || "index.html";
      const [targetPage, targetHash] = targetUrl.split("#");

      // If clicking a link on the same page, scroll smoothly instead of reloading
      if (targetPage === currentFile) {
        if (!targetHash) {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }

      // Fade out main content cleanly before opening the next page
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

// Ensure page is visible if the user presses the browser Back button
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    const mainContent = document.querySelector("main");
    if (mainContent) {
      mainContent.classList.remove("page-leaving");
    }
  }
});

// ---------- AUTO-ADJUST BODY CLEARANCE BELOW FIXED HEADER ----------
function syncHeaderClearance() {
  const header = document.querySelector(".site-header");
  const mainContent = document.querySelector("main");
  if (header && mainContent) {
    mainContent.style.setProperty("padding-top", `${header.offsetHeight + 24}px`, "important");
  }
}

window.addEventListener("DOMContentLoaded", syncHeaderClearance);
window.addEventListener("resize", syncHeaderClearance);
});