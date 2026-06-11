const MONTHS = [
  "JANU\u00c1R",
  "FEBRU\u00c1R",
  "MAREC",
  "APR\u00cdL",
  "M\u00c1J",
  "J\u00daN",
  "J\u00daL",
  "AUGUST",
  "SEPTEMBER",
  "OKT\u00d3BER",
  "NOVEMBER",
  "DECEMBER"
];

const STORAGE_KEY = "ukolovy-list-v1";
const SETTINGS_KEY = "ukolovy-list-settings-v1";
const APP_VERSION = "1.1";
const WORK_TEXT = "Ved\u00faci zmeny";
const WORK_OPTIONS = [
  ["veduci-zmeny", "Ved\u00faci zmeny"],
  ["vyfukovacka", "Vyfukova\u010dka"],
  ["plnic", "Plni\u010d"],
  ["blok-vyfukovacka-plnic", "Blok vyfukova\u010dka/plni\u010d"],
  ["etiketovacka", "Etiketova\u010dka"],
  ["balicka", "Bali\u010dka"],
  ["blok-etiketovacka-balicka", "Blok etiketova\u010dka/bali\u010dka"],
  ["paletizacia", "Paletiz\u00e1cia"],
  ["ine", "In\u00e9"]
];
const ABSENCE_OPTIONS = [
  ["", ""],
  ["sobota", "Sobota"],
  ["nedela", "Nede\u013ea"],
  ["sviatok", "\u0160t\u00e1tny sviatok"],
  ["sobota-sviatok", "Sobota/\u0161t\u00e1tny sviatok"],
  ["nedela-sviatok", "Nede\u013ea/\u0161t\u00e1tny sviatok"],
  ["dovolenka", "Dovolenka"],
  ["priepustka", "Priepustka"],
  ["krv", "Darovanie krvi"],
  ["pn", "PN"],
  ["ocr", "O\u010cR"],
  ["lekar", "Lek\u00e1r"],
  ["nahradne-volno", "N\u00e1hradn\u00e9 vo\u013eno"],
  ["neplatene-volno", "Neplaten\u00e9 vo\u013eno"]
];

const monthSelect = document.querySelector("#monthSelect");
const yearInput = document.querySelector("#yearInput");
const daysList = document.querySelector("#daysList");
const employeeNameInput = document.querySelector("#employeeNameInput");
const costCenterInput = document.querySelector("#costCenterInput");
const todayHint = document.querySelector("#todayHint");
const voiceMessage = document.querySelector("#voiceMessage");
const recognizedText = document.querySelector("#recognizedText");
const normalizedTime = document.querySelector("#normalizedTime");
const targetField = document.querySelector("#targetField");
const saveState = document.querySelector("#saveState");
const totalHours = document.querySelector("#totalHours");
const backupMessage = document.querySelector("#backupMessage");
const validationList = document.querySelector("#validationList");
const monthlySummary = document.querySelector("#monthlySummary");
const appVersion = document.querySelector("#appVersion");

let appData = loadData();
let appSettings = loadSettings();

function loadData() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
  } catch {
    return {};
  }
}

function saveSettings() {
  appSettings = {
    employeeName: employeeNameInput.value.trim(),
    costCenter: costCenterInput.value.trim()
  };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
}

function saveData(showMessage = true) {
  saveSettings();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  if (!showMessage) return;
  saveState.textContent = "Ulo\u017een\u00e9";
  setTimeout(() => {
    saveState.textContent = "Ulo\u017een\u00e9 lok\u00e1lne";
  }, 1400);
}

function setBackupMessage(text, isError = false) {
  backupMessage.textContent = text;
  backupMessage.classList.toggle("error", isError);
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function getPeriodKey(year, monthIndex) {
  return `${year}-${pad(monthIndex + 1)}`;
}

function selectedYear() {
  return Number(yearInput.value);
}

function selectedMonth() {
  return Number(monthSelect.value);
}

function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
}

function dateKey(year, monthIndex, day) {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function getSlovakHolidayKeys(year) {
  const easterSunday = getEasterSunday(year);
  const goodFriday = addDays(easterSunday, -2);
  const easterMonday = addDays(easterSunday, 1);
  const fixed = [
    "01-01",
    "01-06",
    "05-01",
    "05-08",
    "07-05",
    "08-29",
    "09-01",
    "09-15",
    "11-01",
    "11-17",
    "12-24",
    "12-25",
    "12-26"
  ];

  return new Set([
    ...fixed.map((day) => `${year}-${day}`),
    dateKey(goodFriday.getFullYear(), goodFriday.getMonth(), goodFriday.getDate()),
    dateKey(easterMonday.getFullYear(), easterMonday.getMonth(), easterMonday.getDate())
  ]);
}

function getAutoAbsence(year, monthIndex, day) {
  const realDays = daysInMonth(year, monthIndex);
  if (day > realDays) return "";

  const date = new Date(year, monthIndex, day);
  const weekday = date.getDay();
  const isHoliday = getSlovakHolidayKeys(year).has(dateKey(year, monthIndex, day));

  if (weekday === 6 && isHoliday) return "sobota-sviatok";
  if (weekday === 0 && isHoliday) return "nedela-sviatok";
  if (isHoliday) return "sviatok";
  if (weekday === 6) return "sobota";
  if (weekday === 0) return "nedela";
  return "";
}

function getPeriodData(year = selectedYear(), monthIndex = selectedMonth()) {
  const key = getPeriodKey(year, monthIndex);
  if (!appData[key]) appData[key] = {};
  return appData[key];
}

function formatCurrentTime() {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function timeToMinutes(time) {
  const match = String(time).match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;

  return hours * 60 + minutes;
}

function roundArrivalMinutes(minutes) {
  return Math.ceil(minutes / 15) * 15;
}

function roundDepartureMinutes(minutes) {
  return Math.floor(minutes / 15) * 15;
}

function getBreakMinutes(workMinutes) {
  if (workMinutes > 12 * 60) return 60;
  if (workMinutes >= 10 * 60) return 45;
  if (workMinutes > 4 * 60) return 30;
  return 0;
}

function calculateTotalMinutes(year = selectedYear(), monthIndex = selectedMonth()) {
  const data = getPeriodData(year, monthIndex);
  const totalDays = daysInMonth(year, monthIndex);
  let total = 0;

  for (let day = 1; day <= totalDays; day += 1) {
    total += calculateDayWorkMinutes(data[String(day)] || {});
  }

  return total;
}

function calculateDayWorkMinutes(entry) {
  const rawFrom = timeToMinutes(entry.from);
  const rawTo = timeToMinutes(entry.to);

  if (rawFrom === null || rawTo === null) return 0;

  const from = roundArrivalMinutes(rawFrom);
  const to = roundDepartureMinutes(rawTo);
  const workMinutes = to >= from ? to - from : to + 24 * 60 - from;

  return Math.max(0, workMinutes - getBreakMinutes(workMinutes));
}

function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}:${pad(minutes)}`;
}

function formatSignedDuration(totalMinutes) {
  const sign = totalMinutes < 0 ? "-" : "+";
  const absoluteMinutes = Math.abs(totalMinutes);
  return `${sign}${formatDuration(absoluteMinutes)}`;
}

function isElapsedDay(year, monthIndex, day) {
  const today = new Date();
  const date = new Date(year, monthIndex, day);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return date <= todayStart;
}

function calculateOvertimeMinutes(year = selectedYear(), monthIndex = selectedMonth()) {
  const data = getPeriodData(year, monthIndex);
  const totalDays = daysInMonth(year, monthIndex);
  const standardDayMinutes = 7.5 * 60;
  let overtime = 0;

  for (let day = 1; day <= totalDays; day += 1) {
    if (!isElapsedDay(year, monthIndex, day)) continue;

    const entry = data[String(day)] || {};
    if (!entry.from || !entry.to) continue;

    overtime += calculateDayWorkMinutes(entry) - standardDayMinutes;
  }

  return overtime;
}

function updateTotalHours() {
  totalHours.textContent = `S\u00fa\u010det hod\u00edn: ${formatDuration(calculateTotalMinutes())}`;
}

function refreshChecks() {
  updateTotalHours();
  renderValidation();
  renderMonthlySummary();
}

function getDayDescription(entry, year = selectedYear(), monthIndex = selectedMonth(), day = 1) {
  if (entry?.from || entry?.to) return getWorkDescription(entry);
  const absenceValue = entry?.absence || getAutoAbsence(year, monthIndex, day);
  const absence = ABSENCE_OPTIONS.find(([value]) => value === absenceValue);
  if (absenceValue === "priepustka" && entry?.permitMode !== "hours") return getPermitDescription(entry);
  return absence?.[1] || "";
}

function getWorkDescription(entry) {
  if (entry?.workType === "ine") return entry.customWork?.trim() || "In\u00e9";
  const work = WORK_OPTIONS.find(([value]) => value === (entry?.workType || "veduci-zmeny"));
  return work?.[1] || WORK_TEXT;
}

function getPermitDescription(entry) {
  if (entry?.permitMode === "hours" && entry?.permitHours) {
    return `Priepustka ${entry.permitHours} hod.`;
  }
  return "Priepustka - cel\u00fd de\u0148";
}

function getTimeWageDescription(entry) {
  if (entry?.absence === "priepustka" && entry?.permitMode === "hours" && entry?.permitHours) {
    return `Priepustka ${entry.permitHours} hod.`;
  }
  return "";
}

function getMonthlySummary(year = selectedYear(), monthIndex = selectedMonth()) {
  const data = getPeriodData(year, monthIndex);
  const summary = {
    totalMinutes: calculateTotalMinutes(year, monthIndex),
    overtimeMinutes: calculateOvertimeMinutes(year, monthIndex),
    workDays: 0,
    absenceDays: {},
    permitHours: 0
  };

  for (let day = 1; day <= 31; day += 1) {
    const entry = data[String(day)] || {};
    if (entry.from || entry.to) {
      summary.workDays += 1;
      continue;
    }

    const absenceValue = entry.absence || getAutoAbsence(year, monthIndex, day);
    if (!absenceValue) continue;

    if (absenceValue === "priepustka" && entry.permitMode === "hours" && entry.permitHours) {
      summary.permitHours += Number(entry.permitHours) || 0;
      continue;
    }

    const label = ABSENCE_OPTIONS.find(([value]) => value === absenceValue)?.[1];
    if (!label) continue;

    summary.absenceDays[label] = (summary.absenceDays[label] || 0) + 1;
  }

  return summary;
}

function buildSummaryParts(year = selectedYear(), monthIndex = selectedMonth()) {
  const summary = getMonthlySummary(year, monthIndex);
  const parts = [`S\u00fa\u010det hod\u00edn: ${formatDuration(summary.totalMinutes)}`];

  Object.entries(summary.absenceDays).forEach(([label, count]) => {
    parts.push(`${label}: ${count} ${count === 1 ? "de\u0148" : "dn\u00ed"}`);
  });

  if (summary.permitHours > 0) {
    parts.push(`Priepustka: ${summary.permitHours} hod.`);
  }

  return parts;
}

function validateCurrentMonth() {
  saveSettings();
  const year = selectedYear();
  const monthIndex = selectedMonth();
  const totalDays = daysInMonth(year, monthIndex);
  const data = getPeriodData(year, monthIndex);
  const issues = [];

  if (!getEmployeeName()) {
    issues.push({ level: "error", text: "Ch\u00fdba meno zamestnanca." });
  }

  if (!getCostCenter()) {
    issues.push({ level: "error", text: "Ch\u00fdba n\u00e1kladov\u00e9 stredisko." });
  }

  for (let day = 1; day <= totalDays; day += 1) {
    const entry = data[String(day)] || {};
    const autoAbsence = getAutoAbsence(year, monthIndex, day);
    const absence = entry.absence || autoAbsence;
    const hasFrom = Boolean(entry.from);
    const hasTo = Boolean(entry.to);
    const hasWork = hasFrom || hasTo;

    if (hasFrom && !hasTo) {
      issues.push({ level: "error", text: `${day}. de\u0148: je vyplnen\u00fd pr\u00edchod, ale ch\u00fdba odchod.` });
    }

    if (!hasFrom && hasTo) {
      issues.push({ level: "error", text: `${day}. de\u0148: je vyplnen\u00fd odchod, ale ch\u00fdba pr\u00edchod.` });
    }

    if (entry.workType === "ine" && hasWork && !entry.customWork?.trim()) {
      issues.push({ level: "error", text: `${day}. de\u0148: je zvolen\u00e9 In\u00e9, ale ch\u00fdba ru\u010dn\u00fd popis pr\u00e1ce.` });
    }

    if (entry.absence === "priepustka" && entry.permitMode === "hours" && !entry.permitHours) {
      issues.push({ level: "error", text: `${day}. de\u0148: priepustka m\u00e1 po\u010det hod\u00edn, ale hodiny nie s\u00fa vyplnen\u00e9.` });
    }

    if (!hasWork && !absence) {
      issues.push({ level: "warning", text: `${day}. de\u0148: pracovn\u00fd de\u0148 je bez z\u00e1znamu.` });
    }

    if (hasWork && autoAbsence) {
      const label = ABSENCE_OPTIONS.find(([value]) => value === autoAbsence)?.[1] || "ne\u0161tandardn\u00fd de\u0148";
      issues.push({ level: "warning", text: `${day}. de\u0148: je pr\u00e1ca v de\u0148 ozna\u010den\u00fd ako ${label}.` });
    }
  }

  return issues;
}

function renderValidation() {
  const issues = validateCurrentMonth();
  validationList.innerHTML = "";

  if (issues.length === 0) {
    const item = document.createElement("div");
    item.className = "validation-item ok";
    item.textContent = "Kontrola je v poriadku. PDF m\u00f4\u017eete stiahnu\u0165.";
    validationList.append(item);
    return issues;
  }

  issues.slice(0, 12).forEach((issue) => {
    const item = document.createElement("div");
    item.className = `validation-item ${issue.level === "error" ? "error" : ""}`;
    item.textContent = issue.text;
    validationList.append(item);
  });

  if (issues.length > 12) {
    const item = document.createElement("div");
    item.className = "validation-item";
    item.textContent = `A \u010fal\u0161\u00edch ${issues.length - 12} upozornen\u00ed.`;
    validationList.append(item);
  }

  return issues;
}

function renderMonthlySummary() {
  const summary = getMonthlySummary();
  const items = [
    ["S\u00fa\u010det hod\u00edn", formatDuration(summary.totalMinutes)],
    ["Nad\u010das", formatSignedDuration(summary.overtimeMinutes)],
    ["Odpracovan\u00e9 dni", String(summary.workDays)]
  ];

  Object.entries(summary.absenceDays).forEach(([label, count]) => {
    items.push([label, `${count} ${count === 1 ? "de\u0148" : "dn\u00ed"}`]);
  });

  if (summary.permitHours > 0) {
    items.push(["Priepustka hodiny", `${summary.permitHours} hod.`]);
  }

  monthlySummary.innerHTML = "";

  items.forEach(([label, value]) => {
    const card = document.createElement("div");
    card.className = "summary-card";

    const valueElement = document.createElement("strong");
    valueElement.textContent = value;

    const labelElement = document.createElement("span");
    labelElement.textContent = label;

    card.append(valueElement, labelElement);
    monthlySummary.append(card);
  });
}

function getEmployeeName() {
  return appSettings.employeeName || "";
}

function getCostCenter() {
  return appSettings.costCenter || "";
}

function parseVoiceTime(rawText) {
  const text = String(rawText)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/,/g, ":")
    .replace(/\b(prichod|odchod|odchodu|do|koniec|hodina|hodiny|hodin|hod|h)\b/g, " ");

  const directMatch = text.match(/\b(\d{1,2})\s*[:.]\s*(\d{1,2})\b/);
  if (directMatch) return normalizeHourMinute(directMatch[1], directMatch[2]);

  const numbers = text.match(/\d+/g) || [];
  for (let index = 0; index < numbers.length; index += 1) {
    const hour = numbers[index];
    const firstMinute = numbers[index + 1];
    const secondMinute = numbers[index + 2];

    if (firstMinute === undefined) continue;

    if (secondMinute !== undefined && firstMinute.length === 1 && secondMinute.length === 1) {
      const threePart = normalizeHourMinute(hour, `${firstMinute}${secondMinute}`);
      if (threePart) return threePart;
    }

    const twoPart = normalizeHourMinute(hour, firstMinute);
    if (twoPart) return twoPart;
  }

  return "";
}

function normalizeHourMinute(hourValue, minuteValue) {
  const hours = Number(hourValue);
  const minutes = Number(minuteValue);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return "";
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return "";
  return `${pad(hours)}:${pad(minutes)}`;
}

function setMessage(text, isError = false) {
  voiceMessage.textContent = text;
  voiceMessage.classList.toggle("error", isError);
}

function setRecognizedText(text) {
  recognizedText.textContent = `Posledn\u00fd rozpoznan\u00fd text: ${text || "zatia\u013e \u017eiadny"}`;
}

function setVoiceDetails(time, kind) {
  normalizedTime.textContent = `Normalizovan\u00fd \u010das: ${time || "zatia\u013e \u017eiadny"}`;
  targetField.textContent = `Zap\u00edsan\u00e9 do: ${kind === "from" ? "od" : kind === "to" ? "do" : "zatia\u013e ni\u010d"}`;
}

function switchToCurrentPeriod() {
  const today = new Date();
  yearInput.value = today.getFullYear();
  monthSelect.value = today.getMonth();
}

function writeToday(kind, timeValue = formatCurrentTime()) {
  switchToCurrentPeriod();
  const today = new Date();
  const data = getPeriodData(today.getFullYear(), today.getMonth());
  const day = String(today.getDate());

  data[day] = {
    ...data[day],
    [kind]: timeValue
  };

  saveData();
  renderDays();
  setMessage(`${kind === "from" ? "Pr\u00edchod" : "Odchod"} bol zap\u00edsan\u00fd: ${timeValue}`);
}

function fillMonthOptions() {
  MONTHS.forEach((month, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = month;
    monthSelect.append(option);
  });
}

function renderDays() {
  const year = selectedYear();
  const monthIndex = selectedMonth();
  const totalDays = daysInMonth(year, monthIndex);
  const today = new Date();
  const data = getPeriodData(year, monthIndex);
  const isCurrentPeriod = year === today.getFullYear() && monthIndex === today.getMonth();

  todayHint.textContent = isCurrentPeriod
    ? `Aktu\u00e1lny de\u0148 je ${today.getDate()}. ${MONTHS[monthIndex]} ${year}.`
    : `Vybrat\u00e9 obdobie: ${MONTHS[monthIndex]} ${year}. Tla\u010didl\u00e1 pr\u00edchodu a odchodu zapisuj\u00fa aktu\u00e1lny de\u0148.`;

  daysList.innerHTML = "";

  for (let day = 1; day <= totalDays; day += 1) {
    const row = document.createElement("div");
    row.className = "day-row";
    if (isCurrentPeriod && day === today.getDate()) row.classList.add("today-row");
    const defaultAbsence = getAutoAbsence(year, monthIndex, day);
    const entry = data[String(day)] || {};
    if ((entry.from || entry.to) && defaultAbsence) row.classList.add("special-work-row");

    const dayNumber = document.createElement("div");
    dayNumber.className = "day-number";
    dayNumber.textContent = `${day}.`;

    const fromLabel = document.createElement("label");
    fromLabel.textContent = "Od";
    const fromInput = document.createElement("input");
    fromInput.type = "time";
    fromInput.value = data[String(day)]?.from || "";
    fromInput.addEventListener("change", () => {
      updateDay(day, "from", fromInput.value);
      renderDays();
    });
    fromLabel.append(fromInput);

    const toLabel = document.createElement("label");
    toLabel.textContent = "Do";
    const toInput = document.createElement("input");
    toInput.type = "time";
    toInput.value = data[String(day)]?.to || "";
    toInput.addEventListener("change", () => {
      updateDay(day, "to", toInput.value);
      renderDays();
    });
    toLabel.append(toInput);

    const workLabel = document.createElement("label");
    workLabel.textContent = "Popis pr\u00e1ce";
    const workSelect = document.createElement("select");
    WORK_OPTIONS.forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      workSelect.append(option);
    });
    workSelect.value = data[String(day)]?.workType || "veduci-zmeny";
    workSelect.addEventListener("change", () => {
      updateDay(day, "workType", workSelect.value);
      customWorkInput.hidden = workSelect.value !== "ine";
      customWorkInput.disabled = workSelect.value !== "ine";
    });
    workLabel.append(workSelect);

    const customWorkInput = document.createElement("input");
    customWorkInput.type = "text";
    customWorkInput.placeholder = "Nap\u00ed\u0161te popis";
    customWorkInput.value = data[String(day)]?.customWork || "";
    customWorkInput.hidden = workSelect.value !== "ine";
    customWorkInput.disabled = workSelect.value !== "ine";
    customWorkInput.addEventListener("input", () => updateDay(day, "customWork", customWorkInput.value));
    workLabel.append(customWorkInput);

    const absenceLabel = document.createElement("label");
    absenceLabel.textContent = "Nepr\u00edtomnos\u0165";
    const absenceSelect = document.createElement("select");
    ABSENCE_OPTIONS.forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label || "Vyberte";
      absenceSelect.append(option);
    });
    absenceSelect.value = entry.absence || defaultAbsence;
    absenceSelect.addEventListener("change", () => updateDay(day, "absence", absenceSelect.value));
    absenceLabel.append(absenceSelect);

    const permitBox = document.createElement("div");
    permitBox.className = "permit-box";

    const permitModeLabel = document.createElement("label");
    permitModeLabel.textContent = "Priepustka";
    const permitModeSelect = document.createElement("select");
    [
      ["full-day", "Cel\u00fd de\u0148"],
      ["hours", "Po\u010det hod\u00edn"]
    ].forEach(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      permitModeSelect.append(option);
    });
    permitModeSelect.value = entry.permitMode || "full-day";
    permitModeSelect.addEventListener("change", () => {
      updateDay(day, "permitMode", permitModeSelect.value);
      permitHoursInput.hidden = permitModeSelect.value !== "hours";
      permitHoursInput.disabled = permitModeSelect.value !== "hours";
    });
    permitModeLabel.append(permitModeSelect);

    const permitHoursInput = document.createElement("input");
    permitHoursInput.type = "number";
    permitHoursInput.min = "0";
    permitHoursInput.max = "24";
    permitHoursInput.step = "0.25";
    permitHoursInput.placeholder = "hod.";
    permitHoursInput.value = entry.permitHours || "";
    permitHoursInput.hidden = permitModeSelect.value !== "hours";
    permitHoursInput.disabled = permitModeSelect.value !== "hours";
    permitHoursInput.addEventListener("input", () => updateDay(day, "permitHours", permitHoursInput.value));

    permitBox.append(permitModeLabel, permitHoursInput);
    permitBox.hidden = absenceSelect.value !== "priepustka";
    absenceSelect.addEventListener("change", () => {
      permitBox.hidden = absenceSelect.value !== "priepustka";
    });

    row.append(dayNumber, fromLabel, toLabel, workLabel, absenceLabel, permitBox);
    daysList.append(row);
  }

  refreshChecks();
}

function updateDay(day, kind, value) {
  const data = getPeriodData();
  const key = String(day);
  data[key] = {
    ...data[key],
    [kind]: value
  };

  if (
    !data[key].from &&
    !data[key].to &&
    !data[key].absence &&
    (!data[key].workType || data[key].workType === "veduci-zmeny") &&
    !data[key].customWork &&
    (!data[key].permitMode || data[key].permitMode === "full-day") &&
    !data[key].permitHours
  ) {
    delete data[key];
  }
  saveData(false);
  saveState.textContent = "Zmena ulo\u017een\u00e1";
  refreshChecks();
}

function startVoice(kind) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setMessage("Tento prehliada\u010d nepodporuje hlasov\u00e9 rozpozn\u00e1vanie. \u010cas zadajte ru\u010dne.", true);
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "sk-SK";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  const example = kind === "from" ? "pr\u00edchod 5:51" : "odchod 18:03";
  setMessage(`Po\u010d\u00favam. Povedzte napr\u00edklad: ${example}. Sta\u010d\u00ed poveda\u0165 aj samotn\u00fd \u010das.`);

  recognition.onresult = (event) => {
    const spokenText = event.results[0][0].transcript;
    setRecognizedText(spokenText);
    const time = parseVoiceTime(spokenText);

    if (!time) {
      setVoiceDetails("", "");
      setMessage(`Nerozpoznal som \u010das z textu: "${spokenText}". Zadajte ho ru\u010dne.`, true);
      return;
    }

    setVoiceDetails(time, kind);
    writeToday(kind, time);
  };

  recognition.onerror = () => {
    setMessage("Hlas sa nepodarilo rozpozna\u0165. Sk\u00faste znova alebo zadajte \u010das ru\u010dne.", true);
  };

  recognition.start();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function buildPrintRows(year, monthIndex) {
  const data = getPeriodData(year, monthIndex);
  let rows = "";

  for (let day = 1; day <= 31; day += 1) {
    const entry = data[String(day)] || {};
    const description = getDayDescription(entry, year, monthIndex, day);
    const timeWageDescription = getTimeWageDescription(entry);
    const dayHours = calculateDayWorkMinutes(entry);
    const dayHoursText = dayHours > 0 ? formatDuration(dayHours) : "";

    rows += `
      <tr>
        <td class="date">${day}.</td>
        <td>${escapeHtml(description)}</td>
        <td>${escapeHtml(entry.from || "")}</td>
        <td>${escapeHtml(entry.to || "")}</td>
        <td>${escapeHtml(timeWageDescription)}</td>
        <td>${escapeHtml(dayHoursText)}</td>
        <td></td>
        <td></td>
      </tr>`;
  }

  return rows;
}

function getPrintFileName(extension) {
  return `ukolovy-list-${selectedYear()}-${pad(selectedMonth() + 1)}.${extension}`;
}

function buildPrintHtml(includeToolbar = true) {
  saveSettings();
  const year = selectedYear();
  const monthIndex = selectedMonth();
  const period = `${MONTHS[monthIndex]} ${year}`;
  const employeeName = escapeHtml(getEmployeeName());
  const costCenter = escapeHtml(getCostCenter());
  const summaryText = buildSummaryParts(year, monthIndex).map(escapeHtml).join(" | ");
  const toolbar = includeToolbar
    ? `<div class="toolbar">
    <button onclick="window.print()">Tla\u010di\u0165 alebo ulo\u017ei\u0165 ako PDF</button>
    <button id="downloadCleanHtmlBtn" type="button">Stiahnu\u0165 tla\u010divo ako HTML</button>
  </div>`
    : "";

  return `<!doctype html>
<html lang="sk">
<head>
  <meta charset="utf-8">
  <title>ukolovy-list-${year}-${pad(monthIndex + 1)}</title>
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #fff; color: #222; font-family: Arial, Helvetica, sans-serif; }
    .toolbar { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px; border-bottom: 1px solid #ddd; background: #f5f5f5; }
    .toolbar button { min-height: 40px; padding: 8px 14px; border: 0; border-radius: 6px; background: #17324d; color: #fff; font-weight: 700; }
    .toolbar button + button { background: #dfe7ef; color: #17212b; }
    .sheet { width: 194mm; min-height: 281mm; margin: 0 auto; padding-top: 8mm; background: #fff; }
    .top { display: grid; grid-template-columns: 1fr 1.2fr 1fr; gap: 4mm; margin-bottom: 4mm; font-size: 10.5pt; }
    .company { font-weight: 700; line-height: 1.35; }
    .title-row { display: grid; grid-template-columns: 1.45fr 0.75fr; gap: 5mm; margin-top: 3mm; font-size: 11.4pt; font-weight: 700; }
    .meta-row { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin: 4mm 0 3mm; font-size: 10.8pt; }
    .period { text-align: center; font-size: 13pt; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 8.1pt; }
    th, td { border: 0.28mm solid #444; height: 6.05mm; padding: 0.55mm 1mm; vertical-align: middle; font-weight: 400; }
    th { height: 6.8mm; text-align: left; }
    .date { text-align: center; font-size: 10.5pt; }
    .center { text-align: center; }
    .date-col { width: 16mm; }
    .task-col { width: 42mm; }
    .time-col { width: 15mm; }
    .wage-col { width: 53mm; }
    .small-col { width: 13mm; }
    .note-col { width: 25mm; }
    .summary { margin-top: 2.2mm; border: 0.3mm solid #444; padding: 1.4mm 2mm; font-size: 8.2pt; line-height: 1.25; font-weight: 700; }
    @media print {
      .toolbar { display: none; }
      .sheet { margin: 0; padding-top: 8mm; width: 194mm; min-height: auto; }
    }
  </style>
</head>
<body>
  ${toolbar}
  <main class="sheet">
    <div class="top">
      <div class="company">BUDI\u0160 a.s.<br>038 23 Dubov\u00e9</div>
      <div></div>
      <div></div>
    </div>
    <div class="title-row">
      <div>\u00daKOLOV\u00dd LIST&nbsp;&nbsp; zamestnanca: ${employeeName}</div>
      <div>Osobn\u00e9 \u010d\u00edslo:</div>
    </div>
    <div class="meta-row">
      <div>N\u00e1kladov\u00e9 stredisko: ${costCenter}</div>
      <div class="period">Obdobie: ${period}</div>
    </div>
    <table>
      <thead>
        <tr>
          <th class="date-col" rowspan="2">D\u00e1tum</th>
          <th class="task-col" rowspan="2">Popis pr\u00e1c v \u00fakole</th>
          <th colspan="2">Po\u010det hod\u00edn</th>
          <th class="wage-col" rowspan="2">Popis pr\u00e1c v \u010dasovej mzde</th>
          <th colspan="2">Po\u010det hod.</th>
          <th class="note-col" rowspan="2">Pozn\u00e1mka<br>/podpis/</th>
        </tr>
        <tr>
          <th class="time-col center">od</th>
          <th class="time-col center">do</th>
          <th class="small-col center"></th>
          <th class="small-col center">v \u010das.<br>mzde</th>
        </tr>
      </thead>
      <tbody>${buildPrintRows(year, monthIndex)}</tbody>
    </table>
    <div class="summary">${summaryText}</div>
  </main>
</body>
</html>`;
}

function downloadHtmlFile(html) {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = getPrintFileName("html");
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function downloadCleanPrintHtml() {
  saveData(false);
  downloadHtmlFile(buildPrintHtml(false));
}

function openPrintPage() {
  saveData(false);
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    setMessage("Prehliada\u010d zablokoval otvorenie tla\u010dovej str\u00e1nky. Povo\u013ete vyskakovacie okno a sk\u00faste znova.", true);
    return;
  }

  printWindow.document.open();
  printWindow.document.write(buildPrintHtml());
  printWindow.document.close();

  printWindow.addEventListener("load", () => {
    const downloadButton = printWindow.document.querySelector("#downloadCleanHtmlBtn");
    if (!downloadButton) return;
    downloadButton.addEventListener("click", () => {
      downloadHtmlFile(buildPrintHtml(false));
    });
  });
}

function drawText(ctx, text, x, y, size = 30, weight = "400", align = "left") {
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = "#20252b";
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function drawCellText(ctx, text, x, y, width, size = 28, weight = "400") {
  drawText(ctx, text, x + width / 2, y, size, weight, "center");
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, size = 24, weight = "700") {
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = "#20252b";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  const words = text.split(" ");
  let line = "";
  let currentY = y;

  words.forEach((word) => {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = word;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  });

  if (line) ctx.fillText(line, x, currentY);
}

function drawPdfFormCanvas() {
  saveSettings();
  const year = selectedYear();
  const monthIndex = selectedMonth();
  const data = getPeriodData(year, monthIndex);
  const employeeName = getEmployeeName();
  const costCenter = getCostCenter();
  const totalDays = 31;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  canvas.width = 2480;
  canvas.height = 3508;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#3f4449";
  ctx.lineWidth = 3;

  drawText(ctx, "BUDI\u0160 a.s.", 185, 225, 38, "700");
  drawText(ctx, "038 23 Dubov\u00e9", 185, 285, 34, "700");
  drawText(ctx, "\u00daKOLOV\u00dd  LIST", 185, 430, 44, "700");
  drawText(ctx, `zamestnanca: ${employeeName}`, 610, 430, 34, "700");
  drawText(ctx, "Osobn\u00e9 \u010d\u00edslo:", 1840, 430, 31);
  drawText(ctx, `N\u00e1kladov\u00e9 stredisko: ${costCenter}`, 500, 560, 31);
  drawCellText(ctx, `Obdobie: ${MONTHS[monthIndex]} ${year}`, 1130, 560, 650, 40, "700");

  const tableX = 165;
  const tableY = 640;
  const tableWidth = 2150;
  const headerHeight = 130;
  const maxTableHeight = 2750;
  const rowHeight = Math.floor((maxTableHeight - headerHeight) / totalDays);
  const tableHeight = headerHeight + rowHeight * totalDays;
  const widths = [195, 500, 240, 240, 690, 130, 130, 225];
  const x = [tableX];

  widths.forEach((width) => x.push(x[x.length - 1] + width));

  ctx.strokeRect(tableX + 0.5, tableY + 0.5, tableWidth, tableHeight);

  for (let index = 1; index < x.length; index += 1) {
    ctx.beginPath();
    ctx.moveTo(x[index] + 0.5, tableY);
    ctx.lineTo(x[index] + 0.5, tableY + tableHeight);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(x[2] + 0.5, tableY + 60);
  ctx.lineTo(x[4] + 0.5, tableY + 60);
  ctx.moveTo(x[5] + 0.5, tableY + 60);
  ctx.lineTo(x[7] + 0.5, tableY + 60);
  ctx.moveTo(tableX + 0.5, tableY + headerHeight);
  ctx.lineTo(tableX + tableWidth + 0.5, tableY + headerHeight);
  ctx.stroke();

  for (let day = 1; day <= totalDays; day += 1) {
    const y = tableY + headerHeight + rowHeight * day;
    ctx.beginPath();
    ctx.moveTo(tableX + 0.5, y + 0.5);
    ctx.lineTo(tableX + tableWidth + 0.5, y + 0.5);
    ctx.stroke();
  }

  drawText(ctx, "D\u00e1tum", x[0] + 12, tableY + 31, 31);
  drawText(ctx, "Popis pr\u00e1c v \u00fakole", x[1] + 12, tableY + 31, 31);
  drawText(ctx, "Po\u010det hod\u00edn", x[2] + 12, tableY + 31, 31);
  drawCellText(ctx, "od", x[2], tableY + 98, widths[2], 29);
  drawCellText(ctx, "do", x[3], tableY + 98, widths[3], 29);
  drawText(ctx, "Popis pr\u00e1c v \u010dasovej mzde", x[4] + 12, tableY + 31, 31);
  drawText(ctx, "Po\u010det hod.", x[5] + 12, tableY + 31, 29);
  drawCellText(ctx, "v \u010das.", x[6], tableY + 82, widths[6], 27);
  drawCellText(ctx, "mzde", x[6], tableY + 113, widths[6], 27);
  drawCellText(ctx, "Pozn\u00e1mka", x[7], tableY + 34, widths[7], 27);
  drawCellText(ctx, "/podpis/", x[7], tableY + 75, widths[7], 27);

  for (let day = 1; day <= totalDays; day += 1) {
    const y = tableY + headerHeight + rowHeight * (day - 0.5);
    const entry = data[String(day)] || {};
    const description = getDayDescription(entry, year, monthIndex, day);
    const timeWageDescription = getTimeWageDescription(entry);
    const dayHours = calculateDayWorkMinutes(entry);
    const dayHoursText = dayHours > 0 ? formatDuration(dayHours) : "";

    drawCellText(ctx, `${day}.`, x[0], y, widths[0], 34);
    if (description) drawText(ctx, description, x[1] + 14, y, 28);
    if (entry.from) drawCellText(ctx, entry.from, x[2], y, widths[2], 29);
    if (entry.to) drawCellText(ctx, entry.to, x[3], y, widths[3], 29);
    if (timeWageDescription) drawText(ctx, timeWageDescription, x[4] + 14, y, 28);
    if (dayHoursText) drawCellText(ctx, dayHoursText, x[5], y, widths[5], 27);
  }

  const summaryY = tableY + tableHeight + 30;
  const summaryHeight = 82;
  const summaryText = buildSummaryParts(year, monthIndex).join(" | ");

  ctx.strokeRect(tableX + 0.5, summaryY + 0.5, tableWidth, summaryHeight);
  drawWrappedText(ctx, summaryText, tableX + 18, summaryY + 17, tableWidth - 36, 29, 25, "700");

  return canvas;
}

function makePdfBytes(jpegDataUrl) {
  const binaryImage = atob(jpegDataUrl.split(",")[1]);
  const imageBytes = new Uint8Array(binaryImage.length);
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let length = 0;

  for (let index = 0; index < binaryImage.length; index += 1) {
    imageBytes[index] = binaryImage.charCodeAt(index);
  }

  function add(chunk) {
    const bytes = typeof chunk === "string" ? encoder.encode(chunk) : chunk;
    chunks.push(bytes);
    length += bytes.length;
  }

  function addObject(number, body) {
    offsets[number] = length;
    add(`${number} 0 obj\n${body}\nendobj\n`);
  }

  add("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
  addObject(1, "<< /Type /Catalog /Pages 2 0 R >>");
  addObject(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  addObject(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>");

  offsets[4] = length;
  add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width 2480 /Height 3508 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imageBytes.length} >>\nstream\n`);
  add(imageBytes);
  add("\nendstream\nendobj\n");

  const pageContent = "q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n";
  addObject(5, `<< /Length ${pageContent.length} >>\nstream\n${pageContent}endstream`);

  const xrefOffset = length;
  add("xref\n0 6\n0000000000 65535 f \n");
  for (let number = 1; number <= 5; number += 1) {
    add(`${String(offsets[number]).padStart(10, "0")} 00000 n \n`);
  }
  add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: "application/pdf" });
}

function downloadPdf() {
  saveData(false);
  const issues = renderValidation();

  if (issues.length > 0) {
    const errors = issues.filter((issue) => issue.level === "error").length;
    const warnings = issues.length - errors;
    const message = `Kontrola na\u0161la ${errors} ch\u00fdb a ${warnings} upozornen\u00ed. Chcete aj tak stiahnu\u0165 PDF?`;

    if (!window.confirm(message)) return;
  }

  const canvas = drawPdfFormCanvas();
  const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.96);
  const blob = makePdfBytes(jpegDataUrl);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = getPrintFileName("pdf");
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportAppData() {
  saveData(false);

  const backup = {
    app: "ukolovy-list",
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data: appData,
    settings: appSettings
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const today = new Date();

  link.href = url;
  link.download = `ukolovy-list-zaloha-${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setBackupMessage("Z\u00e1loha bola stiahnut\u00e1. Pri v\u00fdmene mobilu ju nahrajte cez Importova\u0165 d\u00e1ta.");
}

function importAppData(file) {
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const backup = JSON.parse(reader.result);

      if (backup.app !== "ukolovy-list" || !backup.data || !backup.settings) {
        setBackupMessage("Tento s\u00fabor nevyzer\u00e1 ako z\u00e1loha z tejto aplik\u00e1cie.", true);
        return;
      }

      appData = backup.data;
      appSettings = backup.settings;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
      employeeNameInput.value = appSettings.employeeName || "";
      costCenterInput.value = appSettings.costCenter || "";
      renderDays();
      setBackupMessage("D\u00e1ta boli importovan\u00e9. Skontrolujte mesiac, meno a z\u00e1pisy.");
    } catch {
      setBackupMessage("Import sa nepodaril. Skontrolujte, \u010di ste vybrali spr\u00e1vny JSON s\u00fabor.", true);
    }
  };

  reader.onerror = () => {
    setBackupMessage("S\u00fabor sa nepodarilo na\u010d\u00edta\u0165.", true);
  };

  reader.readAsText(file);
}

function runVoiceParseTests() {
  const tests = [
    ["18:03", "18:03"],
    ["18 03", "18:03"],
    ["18.03", "18:03"],
    ["18 0 3", "18:03"],
    ["12 0 0", "12:00"],
    ["5 51", "05:51"],
    ["pr\u00edchod 5 51", "05:51"],
    ["odchod 12 0 0", "12:00"]
  ];

  return tests.map(([input, expected]) => ({
    input,
    expected,
    actual: parseVoiceTime(input),
    passed: parseVoiceTime(input) === expected
  }));
}

function runHourRoundingTests() {
  const tests = [
    ["arrival", "05:45", "05:45"],
    ["arrival", "05:46", "06:00"],
    ["arrival", "06:01", "06:15"],
    ["arrival", "06:16", "06:30"],
    ["arrival", "06:31", "06:45"],
    ["arrival", "06:46", "07:00"],
    ["departure", "18:00", "18:00"],
    ["departure", "18:14", "18:00"],
    ["departure", "18:15", "18:15"],
    ["departure", "18:29", "18:15"],
    ["departure", "18:30", "18:30"],
    ["departure", "18:44", "18:30"],
    ["departure", "18:45", "18:45"],
    ["departure", "18:59", "18:45"]
  ];

  return tests.map(([type, input, expected]) => {
    const minutes = timeToMinutes(input);
    const rounded = type === "arrival"
      ? roundArrivalMinutes(minutes)
      : roundDepartureMinutes(minutes);
    const actual = `${pad(Math.floor(rounded / 60) % 24)}:${pad(rounded % 60)}`;

    return {
      type,
      input,
      expected,
      actual,
      passed: actual === expected
    };
  });
}

function runBreakRuleTests() {
  const tests = [
    [4 * 60, 0],
    [4 * 60 + 1, 30],
    [9 * 60 + 59, 30],
    [10 * 60, 45],
    [12 * 60, 45],
    [12 * 60 + 1, 60]
  ];

  return tests.map(([workMinutes, expectedBreak]) => ({
    work: formatDuration(workMinutes),
    expectedBreak: formatDuration(expectedBreak),
    actualBreak: formatDuration(getBreakMinutes(workMinutes)),
    passed: getBreakMinutes(workMinutes) === expectedBreak
  }));
}

function init() {
  fillMonthOptions();

  const today = new Date();
  appVersion.textContent = `Verzia ${APP_VERSION}`;
  monthSelect.value = String(today.getMonth());
  yearInput.value = String(today.getFullYear());
  employeeNameInput.value = appSettings.employeeName || "";
  costCenterInput.value = appSettings.costCenter || "";
  renderDays();

  monthSelect.addEventListener("change", renderDays);
  yearInput.addEventListener("change", renderDays);
  employeeNameInput.addEventListener("input", () => {
    saveSettings();
    renderValidation();
  });
  costCenterInput.addEventListener("input", () => {
    saveSettings();
    renderValidation();
  });
  document.querySelector("#arrivalNowBtn").addEventListener("click", () => writeToday("from"));
  document.querySelector("#departureNowBtn").addEventListener("click", () => writeToday("to"));
  document.querySelector("#arrivalVoiceBtn").addEventListener("click", () => startVoice("from"));
  document.querySelector("#departureVoiceBtn").addEventListener("click", () => startVoice("to"));
  document.querySelector("#saveBtn").addEventListener("click", () => saveData());
  document.querySelector("#pdfBtn").addEventListener("click", downloadPdf);
  document.querySelector("#printBtn").addEventListener("click", openPrintPage);
  document.querySelector("#downloadHtmlBtn").addEventListener("click", downloadCleanPrintHtml);
  document.querySelector("#exportDataBtn").addEventListener("click", exportAppData);
  document.querySelector("#importDataInput").addEventListener("change", (event) => {
    importAppData(event.target.files[0]);
    event.target.value = "";
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  }
}

window.parseVoiceTime = parseVoiceTime;
window.runVoiceParseTests = runVoiceParseTests;
window.runHourRoundingTests = runHourRoundingTests;
window.runBreakRuleTests = runBreakRuleTests;

init();
