const PERSIAN_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

function toPersianDigits(str) {
  if (str == null) return '';
  const p = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  return String(str).replace(/[0-9]/g, w => p[+w]);
}

function toEnglishDigits(str) {
  if (str == null) return '';
  const p = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  let s = String(str);
  for (let i = 0; i < 10; i++) s = s.replace(new RegExp(p[i], 'g'), i);
  return s;
}

function gregorianToJalali(gy, gm, gd) {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let gy2 = (gm > 2) ? (gy + 1) : gy;
  let days = 355666 + (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
  let jy = -1595 + (33 * Math.floor(days / 12053));
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let jm = (days < 186) ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  let jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
  return [jy, jm, jd];
}

function jalaliToGregorian(jy, jm, jd) {
  jy += 1595;
  let days = -355668 + (365 * jy) + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + jd + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let g_d_m = [0, 31, (gy % 4 === 0 && gy % 100 !== 0 || gy % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  while (days >= g_d_m[gm]) {
    days -= g_d_m[gm];
    gm++;
  }
  return [gy, gm, days + 1];
}

function getTodayJalali() {
  const now = new Date();
  const [jy, jm, jd] = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
  return { jy, jm, jd };
}

function getTodayJalaliString() {
  const { jy, jm, jd } = getTodayJalali();
  return `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
}

function formatJalaliDisplay(dateStr) {
  if (!dateStr) return '';
  const cleanStr = toEnglishDigits(String(dateStr));
  let jy, jm, jd;

  if (cleanStr.includes('/')) {
    const parts = cleanStr.split('/');
    jy = parseInt(parts[0], 10);
    jm = parseInt(parts[1], 10);
    jd = parseInt(parts[2], 10);
  } else if (cleanStr.includes('-')) {
    let d = new Date(cleanStr);
    if (isNaN(d.getTime())) d = new Date();
    [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  } else {
    return toPersianDigits(dateStr);
  }

  if (!jy || !jm || !jd) return toPersianDigits(dateStr);
  return `${toPersianDigits(jd)} ${PERSIAN_MONTHS[jm - 1] || ''} ${toPersianDigits(jy)}`;
}

function getDaysRemaining(examDateStr) {
  if (!examDateStr) return null;
  const cleanStr = toEnglishDigits(String(examDateStr));
  let jy, jm, jd;

  if (cleanStr.includes('/')) {
    const parts = cleanStr.split('/');
    jy = parseInt(parts[0], 10);
    jm = parseInt(parts[1], 10);
    jd = parseInt(parts[2], 10);
  } else if (cleanStr.includes('-')) {
    let d = new Date(cleanStr);
    if (isNaN(d.getTime())) return null;
    [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  } else {
    return null;
  }

  if (!jy || !jm || !jd) return null;

  const [gy, gm, gd] = jalaliToGregorian(jy, jm, jd);
  const examDate = new Date(gy, gm - 1, gd);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  examDate.setHours(0, 0, 0, 0);

  return Math.ceil((examDate.getTime() - today.getTime()) / 86400000);
}

let pickerTargetInputId = null;
let pickerCurrentYear = 1405;
let pickerCurrentMonth = 5;

function initJalaliPicker() {
  if (document.getElementById('jalaliPickerModal')) return;

  const years = [1403, 1404, 1405, 1406, 1407, 1408];
  const modalHtml = `
    <div id="jalaliPickerModal" class="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-4 hidden">
      <div class="glass-panel w-full max-w-sm p-5 rounded-3xl border border-slate-700/80 shadow-2xl space-y-4 relative bg-[#0f1218] text-slate-100">
        <div class="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <button type="button" onclick="changePickerMonth(-1)" class="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 flex items-center justify-center text-xs">
            <i class="fa-solid fa-chevron-right"></i>
          </button>
          
          <div class="flex items-center gap-2">
            <select id="pickerMonthSelect" onchange="onPickerSelectChange()" class="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl px-2.5 py-1 text-xs font-bold focus:outline-none">
              ${PERSIAN_MONTHS.map((m, idx) => `<option value="${idx + 1}">${m}</option>`).join('')}
            </select>
            <select id="pickerYearSelect" onchange="onPickerSelectChange()" class="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl px-2.5 py-1 text-xs font-bold focus:outline-none">
              ${years.map(y => `<option value="${y}">${toPersianDigits(y)}</option>`).join('')}
            </select>
          </div>

          <button type="button" onclick="changePickerMonth(1)" class="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 flex items-center justify-center text-xs">
            <i class="fa-solid fa-chevron-left"></i>
          </button>
        </div>

        <div class="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-amber-400 py-1">
          <span>ش</span><span>ی</span><span>د</span><span>س</span><span>چ</span><span>پ</span><span>ج</span>
        </div>

        <div id="pickerDaysGrid" class="grid grid-cols-7 gap-1 text-center text-xs font-bold"></div>

        <div class="pt-2 flex justify-between items-center border-t border-slate-800/80">
          <button type="button" onclick="selectTodayInPicker()" class="text-xs text-amber-400 hover:underline font-bold flex items-center gap-1">
            <i class="fa-solid fa-calendar-check text-[11px]"></i>
            <span>امروز (${toPersianDigits(getTodayJalaliString())})</span>
          </button>
          <button type="button" onclick="closeJalaliPicker()" class="px-4 py-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold">
            بستن
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function openJalaliPicker(inputId) {
  initJalaliPicker();
  pickerTargetInputId = inputId;

  const cleanVal = toEnglishDigits(document.getElementById(inputId)?.value);
  if (cleanVal && cleanVal.includes('/')) {
    const parts = cleanVal.split('/');
    pickerCurrentYear = parseInt(parts[0], 10) || 1405;
    pickerCurrentMonth = parseInt(parts[1], 10) || 5;
  } else {
    const today = getTodayJalali();
    pickerCurrentYear = today.jy;
    pickerCurrentMonth = today.jm;
  }

  renderPickerGrid();
  document.getElementById('jalaliPickerModal').classList.remove('hidden');
}

function closeJalaliPicker() {
  const modal = document.getElementById('jalaliPickerModal');
  if (modal) modal.classList.add('hidden');
}

function changePickerMonth(delta) {
  pickerCurrentMonth += delta;
  if (pickerCurrentMonth > 12) {
    pickerCurrentMonth = 1;
    pickerCurrentYear++;
  } else if (pickerCurrentMonth < 1) {
    pickerCurrentMonth = 12;
    pickerCurrentYear--;
  }
  renderPickerGrid();
}

function onPickerSelectChange() {
  pickerCurrentMonth = parseInt(document.getElementById('pickerMonthSelect').value, 10);
  pickerCurrentYear = parseInt(document.getElementById('pickerYearSelect').value, 10);
  renderPickerGrid();
}

function renderPickerGrid() {
  const mSelect = document.getElementById('pickerMonthSelect');
  const ySelect = document.getElementById('pickerYearSelect');
  if (mSelect) mSelect.value = pickerCurrentMonth;
  if (ySelect) ySelect.value = pickerCurrentYear;

  const grid = document.getElementById('pickerDaysGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const [gy, gm, gd] = jalaliToGregorian(pickerCurrentYear, pickerCurrentMonth, 1);
  const jsDay = new Date(gy, gm - 1, gd).getDay();
  const jalaliFirstWeekday = (jsDay + 1) % 7;

  let daysInMonth = pickerCurrentMonth <= 6 ? 31 : (pickerCurrentMonth < 12 ? 30 : 29);

  for (let i = 0; i < jalaliFirstWeekday; i++) grid.innerHTML += `<div class="p-2"></div>`;

  const today = getTodayJalali();

  for (let day = 1; day <= daysInMonth; day++) {
    const isToday = (pickerCurrentYear === today.jy && pickerCurrentMonth === today.jm && day === today.jd);
    grid.innerHTML += `
      <button type="button" onclick="onSelectPickerDay(${day})" class="p-2 rounded-xl transition-all ${isToday ? 'bg-amber-500 text-slate-900 font-black shadow-md' : 'hover:bg-slate-800 text-slate-200 font-bold'}">
        ${toPersianDigits(day)}
      </button>
    `;
  }
}

function onSelectPickerDay(day) {
  if (pickerTargetInputId) {
    const fullJalaliDate = `${pickerCurrentYear}/${String(pickerCurrentMonth).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
    const input = document.getElementById(pickerTargetInputId);
    if (input) input.value = fullJalaliDate;
  }
  closeJalaliPicker();
}

function selectTodayInPicker() {
  const today = getTodayJalali();
  pickerCurrentYear = today.jy;
  pickerCurrentMonth = today.jm;
  onSelectPickerDay(today.jd);
}
