async function registerUser(name, username, password, grade) {
  if (!username || !username.trim()) {
    throw new Error('لطفاً نام کاربری را وارد کنید.');
  }

  const latinRegex = /^[a-zA-Z0-9_.-]+$/;
  if (!latinRegex.test(username.trim())) {
    throw new Error('نام کاربری فقط باید شامل حروف و اعداد انگلیسی (لاتین) باشد (مانند: amer_m).');
  }

  if (!password || password.length < 6) {
    throw new Error('رمز عبور باید حداقل ۶ کاراکتر باشد.');
  }

  let users = getLocalUsers();
  if (!users || !users.length) users = await fetchAllUsers();
  
  if (users.some(u => u.username && u.username.toLowerCase() === username.trim().toLowerCase())) {
    throw new Error('این نام کاربری قبلاً ثبت شده است. نام دیگری انتخاب کنید.');
  }

  const newUser = {
    name: name ? name.trim() : username.trim(),
    username: username.trim(),
    password,
    grade: grade || 'پایه هفتم',
    theme: 'dark',
    tasks: [],
    exams: [],
    studyLog: [],
    notes: '',
    schedule: {
      'شنبه': ['ریاضی', 'علوم تجربی', 'ادبیات فارسی'],
      'یکشنبه': ['زبان انگلیسی', 'عربی', 'مطالعات اجتماعی'],
      'دوشنبه': ['ریاضی', 'پیام‌های آسمان', 'قرآن'],
      'سه‌شنبه': ['علوم تجربی', 'کار و فناوری', 'تفکر و سبک زندگی'],
      'چهارشنبه': ['ادبیات فارسی', 'فرهنگ و هنر', 'ورزش و سلامت']
    }
  };

  users.push(newUser);
  setLocalUsers(users);
  localStorage.setItem('loggedInUser', newUser.username);
  localStorage.setItem('danesh_yar_current_user_data', JSON.stringify(newUser));
  updateAllUsers(users);
  return newUser;
}

async function loginUser(username, password) {
  if (!username || !username.trim()) {
    throw new Error('لطفاً نام کاربری را وارد کنید.');
  }
  if (!password) {
    throw new Error('لطفاً رمز عبور را وارد کنید.');
  }

  let users = getLocalUsers();
  if (!users || !users.length) users = await fetchAllUsers();
  
  const user = users.find(u => 
    u.username && 
    u.username.toLowerCase() === username.trim().toLowerCase() && 
    u.password === password
  );

  if (!user) {
    throw new Error('نام کاربری یا رمز عبور اشتباه است.');
  }

  localStorage.setItem('loggedInUser', user.username);
  localStorage.setItem('danesh_yar_current_user_data', JSON.stringify(user));
  return user;
}

function logoutUser() {
  localStorage.removeItem('loggedInUser');
  localStorage.removeItem('danesh_yar_current_user_data');
  window.location.href = 'login.html';
}

async function deleteAccount() {
  const current = getLoggedInUser();
  if (!current) return;

  if (!confirm('آیا از حذف کامل حساب کاربری و تمامی اطلاعات خود اطمینان دارید؟')) return;

  let users = getLocalUsers().filter(u => u.username && u.username.toLowerCase() !== current.username.toLowerCase());
  
  setLocalUsers(users);
  localStorage.removeItem('loggedInUser');
  localStorage.removeItem('danesh_yar_current_user_data');
  await updateAllUsers(users);

  alert('حساب کاربری شما حذف شد.');
  window.location.href = 'login.html';
}

function requireAuth() {
  const currentUser = getLoggedInUser();
  if (!currentUser) window.location.href = 'login.html';
  return currentUser;
}

window.addEventListener('storage', (event) => {
  if (event.key === 'loggedInUser' || event.key === 'danesh_yar_all_users') {
    const isDashboard = window.location.pathname.includes('dashboard.html');
    const user = getLoggedInUser();
    if (isDashboard && !user) {
      window.location.href = 'login.html';
    }
  }
});

