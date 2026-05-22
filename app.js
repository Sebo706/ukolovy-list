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
const WORK_TEXT = "ved\u00faci zmeny";

const monthSelect = document.querySelector("#monthSelect");
const yearInput = document.querySelector("#yearInput");
const daysList = document.querySelector("#daysList");
const todayHint = document.querySelector("#todayHint");
const voiceMessage = document.querySelector("#voiceMessage");
const recognizedText = document.querySelector("#recognizedText");
const normalizedTime = document.querySelector("#normalizedTime");
const targetField = document.querySelector("#targetField");
const saveState = document.querySelector("#saveState");

let appData = loadData();

function loadData() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveData(showMessage = true) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  if (!showMessage) return;
  saveState.textContent = "Ulo\u017een\u00e9";
  setTimeout(() => {
    saveState.textContent = "Ulo\u017een\u00e9 lok\u00e1lne";
  }, 1400);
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

function getPeriodData(year = selectedYear(), monthIndex = selectedMonth()) {
  const key = getPeriodKey(year, monthIndex);
  if (!appData[key]) appData[key] = {};
  return appData[key];
}

function formatCurrentTime() {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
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

    const dayNumber = document.createElement("div");
    dayNumber.className = "day-number";
    dayNumber.textContent = `${day}.`;

    const fromLabel = document.createElement("label");
    fromLabel.textContent = "Od";
    const fromInput = document.createElement("input");
    fromInput.type = "time";
    fromInput.value = data[String(day)]?.from || "";
    fromInput.addEventListener("change", () => updateDay(day, "from", fromInput.value));
    fromLabel.append(fromInput);

    const toLabel = document.createElement("label");
    toLabel.textContent = "Do";
    const toInput = document.createElement("input");
    toInput.type = "time";
    toInput.value = data[String(day)]?.to || "";
    toInput.addEventListener("change", () => updateDay(day, "to", toInput.value));
    toLabel.append(toInput);

    row.append(dayNumber, fromLabel, toLabel);
    daysList.append(row);
  }
}

function updateDay(day, kind, value) {
  const data = getPeriodData();
  const key = String(day);
  data[key] = {
    ...data[key],
    [kind]: value
  };

  if (!data[key].from && !data[key].to) delete data[key];
  saveData(false);
  saveState.textContent = "Zmena ulo\u017een\u00e1";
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
  const totalDays = daysInMonth(year, monthIndex);
  let rows = "";

  for (let day = 1; day <= totalDays; day += 1) {
    const entry = data[String(day)] || {};
    const hasEntry = Boolean(entry.from || entry.to);

    rows += `
      <tr>
        <td class="date">${day}.</td>
        <td>${hasEntry ? WORK_TEXT : ""}</td>
        <td>${escapeHtml(entry.from || "")}</td>
        <td>${escapeHtml(entry.to || "")}</td>
        <td></td>
        <td></td>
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
  const year = selectedYear();
  const monthIndex = selectedMonth();
  const period = `${MONTHS[monthIndex]} ${year}`;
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
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #fff; color: #222; font-family: Arial, Helvetica, sans-serif; }
    .toolbar { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px; border-bottom: 1px solid #ddd; background: #f5f5f5; }
    .toolbar button { min-height: 40px; padding: 8px 14px; border: 0; border-radius: 6px; background: #17324d; color: #fff; font-weight: 700; }
    .toolbar button + button { background: #dfe7ef; color: #17212b; }
    .sheet { width: 190mm; min-height: 277mm; margin: 0 auto; padding-top: 14mm; background: #fff; }
    .top { display: grid; grid-template-columns: 1fr 1.2fr 1fr; gap: 4mm; margin-bottom: 7mm; font-size: 12pt; }
    .company { font-weight: 700; line-height: 1.35; }
    .title-row { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin-top: 7mm; font-size: 13pt; font-weight: 700; }
    .meta-row { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin: 7mm 0 5mm; font-size: 12pt; }
    .period { text-align: center; font-size: 15pt; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 9.3pt; }
    th, td { border: 0.35mm solid #444; height: 7.15mm; padding: 1.1mm 1.4mm; vertical-align: middle; font-weight: 400; }
    th { height: 8mm; text-align: left; }
    .date { text-align: center; font-size: 12pt; }
    .center { text-align: center; }
    .date-col { width: 16mm; }
    .task-col { width: 42mm; }
    .time-col { width: 15mm; }
    .wage-col { width: 53mm; }
    .small-col { width: 13mm; }
    .note-col { width: 25mm; }
    @media print {
      .toolbar { display: none; }
      .sheet { margin: 0; padding-top: 14mm; width: 190mm; min-height: auto; }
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
      <div>\u00daKOLOV\u00dd LIST&nbsp;&nbsp; zamestnanca: O\u013e\u0161avsk\u00fd Sebasti\u00e1n</div>
      <div>Osobn\u00e9 \u010d\u00edslo:</div>
    </div>
    <div class="meta-row">
      <div>N\u00e1kladov\u00e9 stredisko: 511</div>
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

function drawPdfFormCanvas() {
  const year = selectedYear();
  const monthIndex = selectedMonth();
  const data = getPeriodData(year, monthIndex);
  const totalDays = daysInMonth(year, monthIndex);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  canvas.width = 2480;
  canvas.height = 3508;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#3f4449";
  ctx.lineWidth = 3;

  drawText(ctx, "BUDI\u0160 a.s.", 185, 300, 42, "700");
  drawText(ctx, "038 23 Dubov\u00e9", 185, 366, 38, "700");
  drawText(ctx, "\u00daKOLOV\u00dd  LIST", 185, 510, 48, "700");
  drawText(ctx, "zamestnanca: O\u013e\u0161avsk\u00fd Sebasti\u00e1n", 610, 510, 38, "700");
  drawText(ctx, "Osobn\u00e9 \u010d\u00edslo:", 1840, 510, 34);
  drawText(ctx, "N\u00e1kladov\u00e9 stredisko: 511", 500, 640, 34);
  drawCellText(ctx, `Obdobie: ${MONTHS[monthIndex]} ${year}`, 1130, 640, 650, 44, "700");

  const tableX = 165;
  const tableY = 740;
  const tableWidth = 2150;
  const headerHeight = 150;
  const rowHeight = Math.floor((3020 - headerHeight) / totalDays);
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
  ctx.moveTo(x[2] + 0.5, tableY + 70);
  ctx.lineTo(x[4] + 0.5, tableY + 70);
  ctx.moveTo(x[5] + 0.5, tableY + 70);
  ctx.lineTo(x[7] + 0.5, tableY + 70);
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

  drawText(ctx, "D\u00e1tum", x[0] + 12, tableY + 36, 34);
  drawText(ctx, "Popis pr\u00e1c v \u00fakole", x[1] + 12, tableY + 36, 34);
  drawText(ctx, "Po\u010det hod\u00edn", x[2] + 12, tableY + 36, 34);
  drawCellText(ctx, "od", x[2], tableY + 110, widths[2], 32);
  drawCellText(ctx, "do", x[3], tableY + 110, widths[3], 32);
  drawText(ctx, "Popis pr\u00e1c v \u010dasovej mzde", x[4] + 12, tableY + 36, 34);
  drawText(ctx, "Po\u010det hod.", x[5] + 12, tableY + 36, 32);
  drawCellText(ctx, "v \u010das.", x[6], tableY + 92, widths[6], 30);
  drawCellText(ctx, "mzde", x[6], tableY + 126, widths[6], 30);
  drawCellText(ctx, "Pozn\u00e1mka", x[7], tableY + 38, widths[7], 30);
  drawCellText(ctx, "/podpis/", x[7], tableY + 82, widths[7], 30);

  for (let day = 1; day <= totalDays; day += 1) {
    const y = tableY + headerHeight + rowHeight * (day - 0.5);
    const entry = data[String(day)] || {};
    const hasWork = Boolean(entry.from || entry.to);

    drawCellText(ctx, `${day}.`, x[0], y, widths[0], 38);
    if (hasWork) drawText(ctx, WORK_TEXT, x[1] + 14, y, 31);
    if (entry.from) drawCellText(ctx, entry.from, x[2], y, widths[2], 32);
    if (entry.to) drawCellText(ctx, entry.to, x[3], y, widths[3], 32);
  }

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

function init() {
  fillMonthOptions();

  const today = new Date();
  monthSelect.value = String(today.getMonth());
  yearInput.value = String(today.getFullYear());
  renderDays();

  monthSelect.addEventListener("change", renderDays);
  yearInput.addEventListener("change", renderDays);
  document.querySelector("#arrivalNowBtn").addEventListener("click", () => writeToday("from"));
  document.querySelector("#departureNowBtn").addEventListener("click", () => writeToday("to"));
  document.querySelector("#arrivalVoiceBtn").addEventListener("click", () => startVoice("from"));
  document.querySelector("#departureVoiceBtn").addEventListener("click", () => startVoice("to"));
  document.querySelector("#saveBtn").addEventListener("click", () => saveData());
  document.querySelector("#pdfBtn").addEventListener("click", downloadPdf);
  document.querySelector("#printBtn").addEventListener("click", openPrintPage);
  document.querySelector("#downloadHtmlBtn").addEventListener("click", downloadCleanPrintHtml);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  }
}

window.parseVoiceTime = parseVoiceTime;
window.runVoiceParseTests = runVoiceParseTests;

init();
