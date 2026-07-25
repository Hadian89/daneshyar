let currentUser = null;
let activeTab = 'dashboard';
let showWeekend = false;
let notesAutoSaveTimer = null;

const standardDays = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه'];
const weekendDays = ['پنج‌شنبه', 'جمعه'];

const DEFAULT_SCHOOL_SCHEDULE = {
  'شنبه': ['ریاضی', 'علوم تجربی', 'ادبیات فارسی'],
  'یکشنبه': ['زبان انگلیسی', 'عربی', 'مطالعات اجتماعی'],
  'دوشنبه': ['ریاضی', 'پیام‌های آسمان', 'قرآن'],
  'سه‌شنبه': ['علوم تجربی', 'کار و فناوری', 'تفکر و سبک زندگی'],
  'چهارشنبه': ['ادبیات فارسی', 'فرهنگ و هنر', 'ورزش و سلامت'],
  'پنج‌شنبه': ['کلاس فوق‌العاده / تمرین'],
  'جمعه': ['استراحت و مرور دروس']
};

document.addEventListener('DOMContentLoaded', async () => {
  currentUser = requireAuth();
  if (!currentUser) return;

  await refreshCurrentUser();

  const savedTheme = localStorage.getItem('danesh_yar_theme') || currentUser.theme || 'dark';
  document.body.classList.toggle('light', savedTheme === 'light');
  if (typeof updateThemeIcons === 'function') updateThemeIcons();

  const studyDateInput = document.getElementById('inputStudyDate');
  if (studyDateInput && !studyDateInput.value) studyDateInput.value = getTodayJalaliString();

  renderUserInfo();
  switchTab('dashboard');
});

async function refreshCurrentUser() {
  try {
    await fetchAllUsers();
    const latest = getLoggedInUser();
    if (latest) currentUser = latest;
  } catch {}
}

function formatStudyDuration(totalMins) {
  if (!totalMins || totalMins <= 0) return '۰ دقیقه';
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours > 0 && mins > 0) return `${toPersianDigits(hours)} ساعت و ${toPersianDigits(mins)} دقیقه`;
  if (hours > 0) return `${toPersianDigits(hours)} ساعت`;
  return `${toPersianDigits(mins)} دقیقه`;
}

function renderUserInfo() {
  if (!currentUser) return;
  document.getElementById('navUserName').innerText = currentUser.name || currentUser.username;
  document.getElementById('navUserGrade').innerText = currentUser.grade || 'پایه هفتم';
  document.getElementById('navUserAvatar').innerText = (currentUser.name || currentUser.username)[0].toUpperCase();
}

async function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  document.querySelectorAll('.section-pane').forEach(pane => pane.classList.add('hidden'));

  const targetPane = document.getElementById(`pane-${tabName}`);
  if (targetPane) targetPane.classList.remove('hidden');

  if (['notes', 'schedule', 'analytics', 'exams'].includes(tabName)) {
    refreshCurrentUser().catch(() => {});
  }

  if (tabName === 'dashboard') renderDashboard();
  else if (tabName === 'tasks') renderTasks();
  else if (tabName === 'exams') renderExams();
  else if (tabName === 'schedule') renderSchedule();
  else if (tabName === 'analytics') renderAnalytics();
  else if (tabName === 'notes') renderNotes();
  else if (tabName === 'profile') renderProfile();
}

function renderDashboard() {
  const pendingTasks = (currentUser.tasks || []).filter(t => !t.completed).length;
  const totalTasks = (currentUser.tasks || []).length;
  const examsCount = (currentUser.exams || []).length;
  const totalStudyMinutes = (currentUser.studyLog || []).reduce((acc, log) => acc + (log.duration || 0), 0);

  document.getElementById('dashPendingTasks').innerText = `${toPersianDigits(pendingTasks)} از ${toPersianDigits(totalTasks)}`;
  document.getElementById('dashExamsCount').innerText = `${toPersianDigits(examsCount)} آزمون`;
  document.getElementById('dashStudyHours').innerText = formatStudyDuration(totalStudyMinutes);

  const examContainer = document.getElementById('dashUpcomingExam');
  if (currentUser.exams && currentUser.exams.length > 0) {
    const nextExam = currentUser.exams[0];
    const diffDays = getDaysRemaining(nextExam.date);
    let badge = diffDays === 0 
      ? `<span class="text-xs bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2.5 py-0.5 rounded-full font-bold">امروز</span>`
      : (diffDays > 0 
        ? `<span class="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full font-bold">${toPersianDigits(diffDays)} روز باقی‌مانده</span>`
        : `<span class="text-xs bg-slate-800 text-slate-400 px-2.5 py-0.5 rounded-full">پایان‌یافته</span>`);

    examContainer.innerHTML = `
      <div class="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-200 space-y-2">
        <div class="flex items-center justify-between">
          <span class="font-black text-sm text-slate-100">${nextExam.subject}</span>
          ${badge}
        </div>
        <p class="text-xs text-slate-400 flex items-center gap-1.5">
          <i class="fa-solid fa-calendar-day text-amber-400"></i>
          <span>تاریخ: ${formatJalaliDisplay(nextExam.date)}</span>
        </p>
      </div>
    `;
  } else {
    examContainer.innerHTML = `<p class="text-xs text-slate-400 py-2">امتحانی ثبت نشده است.</p>`;
  }

  const taskList = document.getElementById('dashTopTasks');
  const recentTasks = (currentUser.tasks || []).slice(0, 4);
  taskList.innerHTML = recentTasks.length ? recentTasks.map(t => `
    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
      <span class="${t.completed ? 'line-through text-slate-500' : 'text-slate-200'}">${t.text}</span>
      <span class="text-[10px] ${t.completed ? 'text-emerald-400' : 'text-amber-400'}">${t.completed ? 'انجام شد' : 'در انتظار'}</span>
    </div>
  `).join('') : `<p class="text-xs text-slate-400 py-2">تکلیفی ثبت نشده است.</p>`;
}

function renderTasks() {
  const container = document.getElementById('taskList');
  const tasks = currentUser.tasks || [];
  if (!tasks.length) {
    container.innerHTML = `<p class="text-center text-xs text-slate-400 py-6">هیچ تکلیفی ثبت نشده است.</p>`;
    return;
  }
  container.innerHTML = tasks.map(t => `
    <div class="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800">
      <div class="flex items-center gap-3">
        <input type="checkbox" ${t.completed ? 'checked' : ''} onchange="toggleTask(${t.id})" class="w-4 h-4 rounded border-slate-700 text-blue-600 focus:ring-0 cursor-pointer">
        <span class="text-xs font-medium ${t.completed ? 'line-through text-slate-500' : 'text-slate-200'}">${t.text}</span>
      </div>
      <button onclick="deleteTask(${t.id})" class="text-xs text-rose-400 hover:text-rose-300 transition-colors p-1">
        <i class="fa-solid fa-trash-can"></i>
      </button>
    </div>
  `).join('');
}

async function addTask(e) {
  e.preventDefault();
  const input = document.getElementById('inputNewTask');
  const text = input.value.trim();
  if (!text) return;
  currentUser.tasks = [{ id: Date.now(), text, completed: false }, ...(currentUser.tasks || [])];
  await saveCurrentUser(currentUser);
  input.value = '';
  renderTasks();
}

async function toggleTask(id) {
  currentUser.tasks = (currentUser.tasks || []).map(t => t.id === id ? { ...t, completed: !t.completed } : t);
  await saveCurrentUser(currentUser);
  renderTasks();
}

async function deleteTask(id) {
  currentUser.tasks = (currentUser.tasks || []).filter(t => t.id !== id);
  await saveCurrentUser(currentUser);
  renderTasks();
}

function renderExams() {
  const container = document.getElementById('examList');
  const exams = currentUser.exams || [];
  if (!exams.length) {
    container.innerHTML = `<p class="text-center text-xs text-slate-400 py-6">امتحانی ثبت نشده است.</p>`;
    return;
  }
  container.innerHTML = exams.map(ex => {
    const diffDays = getDaysRemaining(ex.date);
    let badge = diffDays === 0
      ? `<span class="text-[11px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2.5 py-1 rounded-xl font-bold">امروز امتحان داری!</span>`
      : (diffDays > 0
        ? `<span class="text-[11px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-2.5 py-1 rounded-xl font-bold">${toPersianDigits(diffDays)} روز باقی‌مانده</span>`
        : `<span class="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-lg">پایان یافته</span>`);

    return `
      <div class="flex items-center justify-between p-4 rounded-xl bg-slate-900/80 border border-slate-800">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <h4 class="font-bold text-xs text-slate-100">${ex.subject}</h4>
            ${badge}
          </div>
          <p class="text-[11px] text-slate-400 flex items-center gap-1">
            <i class="fa-solid fa-calendar-day text-amber-400"></i>
            <span>تاریخ برگزاری: ${formatJalaliDisplay(ex.date)}</span>
          </p>
        </div>
        <button onclick="deleteExam(${ex.id})" class="text-xs text-rose-400 hover:text-rose-300 transition-colors p-2">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `;
  }).join('');
}

async function addExam(e) {
  e.preventDefault();
  const subjectInput = document.getElementById('inputExamSubject');
  const dateInput = document.getElementById('inputExamDate');
  const subject = subjectInput.value.trim();
  const date = dateInput.value.trim();
  if (!subject || !date) return;

  currentUser.exams = [...(currentUser.exams || []), { id: Date.now(), subject, date }];
  await saveCurrentUser(currentUser);
  subjectInput.value = '';
  dateInput.value = '';
  renderExams();
}

async function deleteExam(id) {
  currentUser.exams = (currentUser.exams || []).filter(ex => ex.id !== id);
  await saveCurrentUser(currentUser);
  renderExams();
}

let currentPeriodCount = 6;

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getActiveScheduleDays() {
  return showWeekend ? [...standardDays, ...weekendDays] : standardDays;
}

function toggleWeekendDays() {
  showWeekend = !showWeekend;
  const btnText = document.getElementById('toggleWeekendText');
  if (btnText) btnText.innerText = showWeekend ? 'پنهان کردن پنج‌شنبه و جمعه' : 'پنج‌شنبه و جمعه';
  renderSchedule();
}

function normalizeUserSchedule() {
  if (!currentUser) return;
  if (!currentUser.schedule || typeof currentUser.schedule !== 'object' || Array.isArray(currentUser.schedule)) {
    currentUser.schedule = JSON.parse(JSON.stringify(DEFAULT_SCHOOL_SCHEDULE));
  } else if (currentUser.schedule.days) {
    const newSched = {};
    const daysObj = currentUser.schedule.days;
    [...standardDays, ...weekendDays].forEach(d => {
      if (Array.isArray(daysObj[d])) {
        newSched[d] = daysObj[d].map(p => typeof p === 'string' ? p : (p.subject || '')).filter(Boolean);
      } else {
        newSched[d] = DEFAULT_SCHOOL_SCHEDULE[d] ? [...DEFAULT_SCHOOL_SCHEDULE[d]] : [];
      }
    });
    currentUser.schedule = newSched;
  }
  
  [...standardDays, ...weekendDays].forEach(d => {
    if (!Array.isArray(currentUser.schedule[d])) {
      currentUser.schedule[d] = DEFAULT_SCHOOL_SCHEDULE[d] ? [...DEFAULT_SCHOOL_SCHEDULE[d]] : [];
    }
  });
}

function renderSchedule() {
  const container = document.getElementById('scheduleTableContainer');
  if (!container) return;

  normalizeUserSchedule();
  const activeDays = getActiveScheduleDays();

  let maxP = currentPeriodCount;
  activeDays.forEach(d => {
    if (currentUser.schedule[d] && currentUser.schedule[d].length > maxP) {
      maxP = currentUser.schedule[d].length;
    }
  });
  currentPeriodCount = Math.max(5, maxP);

  const dayHeaderStyles = {
    'شنبه': { bg: 'bg-amber-500/20 text-amber-300 border-amber-500/40', icon: 'fa-sun' },
    'یکشنبه': { bg: 'bg-purple-500/20 text-purple-300 border-purple-500/40', icon: 'fa-cloud-sun' },
    'دوشنبه': { bg: 'bg-orange-500/20 text-orange-300 border-orange-500/40', icon: 'fa-bolt' },
    'سه‌شنبه': { bg: 'bg-pink-500/20 text-pink-300 border-pink-500/40', icon: 'fa-star' },
    'چهارشنبه': { bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', icon: 'fa-feather' },
    'پنج‌شنبه': { bg: 'bg-teal-500/20 text-teal-300 border-teal-500/40', icon: 'fa-compass' },
    'جمعه': { bg: 'bg-blue-500/20 text-blue-300 border-blue-500/40', icon: 'fa-heart' }
  };

  let tableHtml = `
    <table class="w-full text-right border-collapse min-w-[650px]">
      <thead>
        <tr>
          <th class="p-3 text-center text-xs font-black text-slate-400 bg-slate-900/90 border-b border-slate-800 w-28">
            ساعات / زنگ
          </th>
  `;

  activeDays.forEach(day => {
    const style = dayHeaderStyles[day] || { bg: 'bg-slate-800 text-slate-200 border-slate-700', icon: 'fa-calendar' };
    tableHtml += `
      <th class="p-2.5 text-center border-b border-slate-800">
        <div class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-2xl border text-xs font-black shadow-sm w-full ${style.bg}">
          <i class="fa-solid ${style.icon} text-[11px]"></i>
          <span>${day}</span>
        </div>
      </th>
    `;
  });

  tableHtml += `
        </tr>
      </thead>
      <tbody>
  `;

  const periodLabels = ['زنگ اول', 'زنگ دوم', 'زنگ سوم', 'زنگ چهارم', 'زنگ پنجم', 'زنگ ششم', 'زنگ هفتم', 'زنگ هشتم', 'زنگ نهم', 'زنگ دهم'];

  for (let pIdx = 0; pIdx < currentPeriodCount; pIdx++) {
    const periodName = periodLabels[pIdx] || `زنگ ${toPersianDigits(pIdx + 1)}`;
    tableHtml += `
      <tr class="hover:bg-slate-900/30 transition-colors border-b border-slate-800/50">
        <td class="p-2.5 text-center text-xs font-bold text-slate-300 bg-slate-900/50 border-l border-slate-800/80 whitespace-nowrap">
          <div class="flex items-center justify-center gap-1.5 text-[11px]">
            <span class="w-5 h-5 rounded-lg bg-slate-800 border border-slate-700 text-amber-400 flex items-center justify-center text-[10px] font-black">${toPersianDigits(pIdx + 1)}</span>
            <span>${periodName}</span>
          </div>
        </td>
    `;

    activeDays.forEach(day => {
      const subjects = currentUser.schedule[day] || [];
      const val = subjects[pIdx] !== undefined ? subjects[pIdx] : '';

      tableHtml += `
        <td class="p-1.5 border-l border-slate-800/50">
          <input type="text"
            value="${escapeHtml(val)}"
            placeholder="—"
            oninput="updateScheduleCell('${day}', ${pIdx}, this.value)"
            class="w-full bg-slate-900/90 hover:bg-slate-900 focus:bg-slate-900 text-slate-100 font-bold text-xs text-center rounded-xl py-2.5 px-2 border border-slate-800/90 focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 focus:outline-none transition-all shadow-inner placeholder:text-slate-600"
          >
        </td>
      `;
    });

    tableHtml += `</tr>`;
  }

  tableHtml += `
      </tbody>
    </table>
  `;

  container.innerHTML = tableHtml;
}

function updateScheduleCell(day, pIdx, val) {
  normalizeUserSchedule();
  if (!Array.isArray(currentUser.schedule[day])) {
    currentUser.schedule[day] = [];
  }
  while (currentUser.schedule[day].length <= pIdx) {
    currentUser.schedule[day].push('');
  }
  currentUser.schedule[day][pIdx] = val;

  try {
    localStorage.setItem('danesh_yar_current_user_data', JSON.stringify(currentUser));
    const users = getLocalUsers();
    const idx = users.findIndex(u => u.username && u.username.toLowerCase() === currentUser.username.toLowerCase());
    if (idx !== -1) {
      users[idx] = currentUser;
      setLocalUsers(users);
    }
  } catch (e) {}
}

async function saveSchedule() {
  const btnText = document.getElementById('saveScheduleBtnText');
  const btn = document.getElementById('saveScheduleBtn');
  const status = document.getElementById('scheduleSaveStatus');

  if (btn) {
    btn.disabled = true;
    if (btnText) btnText.innerText = 'در حال ذخیره...';
  }

  try {
    await saveCurrentUser(currentUser);

    if (status) {
      status.classList.remove('hidden');
      setTimeout(() => {
        status.classList.add('hidden');
      }, 4000);
    }
  } catch (err) {
    alert('خطا در ذخیره‌سازی: ' + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      if (btnText) btnText.innerText = 'ذخیره برنامه هفتگی';
    }
  }
}

function addPeriodRow() {
  currentPeriodCount++;
  renderSchedule();
}

function removePeriodRow() {
  if (currentPeriodCount > 1) {
    currentPeriodCount--;
    renderSchedule();
  }
}

async function resetScheduleToDefault() {
  if (confirm('آیا می‌خواهید برنامه هفتگی به دروس پیش‌فرض بازگردد؟')) {
    currentUser.schedule = JSON.parse(JSON.stringify(DEFAULT_SCHOOL_SCHEDULE));
    await saveCurrentUser(currentUser);
    renderSchedule();
    const status = document.getElementById('scheduleSaveStatus');
    if (status) {
      status.classList.remove('hidden');
      setTimeout(() => status.classList.add('hidden'), 3000);
    }
  }
}

function renderAnalytics() {
  const container = document.getElementById('studyLogList');
  const logs = currentUser.studyLog || [];

  const totalMins = logs.reduce((acc, l) => acc + (l.duration || 0), 0);
  document.getElementById('analyticsTotalHours').innerText = formatStudyDuration(totalMins);

  if (!logs.length) {
    container.innerHTML = `<p class="text-center text-xs text-slate-400 py-6">گزارش مطالعاتی ثبت نشده است.</p>`;
    return;
  }

  container.innerHTML = logs.map(l => `
    <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
      <div class="space-y-0.5">
        <span class="font-bold text-slate-200 block">${l.subject}</span>
        <span class="text-[10px] text-slate-400 flex items-center gap-1">
          <i class="fa-solid fa-calendar-day text-amber-400 text-[9px]"></i>
          <span>${formatJalaliDisplay(l.date)}</span>
        </span>
      </div>
      <span class="font-bold text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-xl border border-cyan-500/20">
        ${formatStudyDuration(l.duration)}
      </span>
    </div>
  `).join('');
}

async function addStudyLog(e) {
  e.preventDefault();
  const subjectInput = document.getElementById('inputStudySubject');
  const durationInput = document.getElementById('inputStudyDuration');
  const dateInput = document.getElementById('inputStudyDate');

  const subject = subjectInput.value.trim();
  const duration = parseInt(durationInput.value, 10);
  let logDate = dateInput ? dateInput.value.trim() : getTodayJalaliString();
  if (!logDate) logDate = getTodayJalaliString();

  if (!subject || isNaN(duration) || duration <= 0) return;

  currentUser.studyLog = [{ date: logDate, subject, duration }, ...(currentUser.studyLog || [])];
  await saveCurrentUser(currentUser);

  subjectInput.value = '';
  durationInput.value = '';
  renderAnalytics();
}

function renderNotes() {
  const textarea = document.getElementById('notesArea');
  if (textarea) textarea.value = currentUser.notes || '';
}

function autoSaveNotesDebounced() {
  clearTimeout(notesAutoSaveTimer);
  notesAutoSaveTimer = setTimeout(() => saveNotes(true), 800);
}

async function saveNotes(isSilent = false) {
  const textarea = document.getElementById('notesArea');
  if (textarea) {
    currentUser.notes = textarea.value;
    await saveCurrentUser(currentUser);
    if (!isSilent) {
      const status = document.getElementById('notesSaveStatus');
      if (status) {
        status.classList.remove('hidden');
        setTimeout(() => status.classList.add('hidden'), 2500);
      }
    }
  }
}

function renderProfile() {
  document.getElementById('profileName').value = currentUser.name || '';
  document.getElementById('profileUsername').value = currentUser.username || '';
  document.getElementById('profileGrade').value = currentUser.grade || 'پایه هفتم';
  document.getElementById('profilePassword').value = '';
}

async function updateProfile(e) {
  e.preventDefault();
  const name = document.getElementById('profileName').value.trim();
  const grade = document.getElementById('profileGrade').value;
  const newPassword = document.getElementById('profilePassword').value;

  if (newPassword && newPassword.length < 6) {
    alert('رمز عبور جدید باید حداقل ۶ کاراکتر باشد.');
    return;
  }

  currentUser.name = name;
  currentUser.grade = grade;
  if (newPassword) currentUser.password = newPassword;

  await saveCurrentUser(currentUser);
  renderUserInfo();
  document.getElementById('profilePassword').value = '';
  
  const status = document.getElementById('profileUpdateStatus');
  if (status) {
    status.classList.remove('hidden');
    setTimeout(() => status.classList.add('hidden'), 2500);
  }
}
