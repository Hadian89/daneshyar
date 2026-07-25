function applySavedTheme() {
  const theme = localStorage.getItem('danesh_yar_theme') || 'dark';
  const isLight = theme === 'light';
  if (document.body) document.body.classList.toggle('light', isLight);
  if (document.documentElement) document.documentElement.classList.toggle('light', isLight);
}

applySavedTheme();

function toggleTheme() {
  const isLight = document.body ? document.body.classList.contains('light') : false;
  const nextTheme = isLight ? 'dark' : 'light';
  
  localStorage.setItem('danesh_yar_theme', nextTheme);
  applySavedTheme();

  const user = typeof getLoggedInUser === 'function' ? getLoggedInUser() : null;
  if (user) {
    user.theme = nextTheme;
    if (typeof saveCurrentUser === 'function') saveCurrentUser(user);
  }
  
  updateThemeIcons();
}

function updateThemeIcons() {
  const isLight = localStorage.getItem('danesh_yar_theme') === 'light';
  document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
    btn.innerHTML = isLight 
      ? '<i class="fa-solid fa-sun text-amber-500 text-xs"></i><span class="text-xs font-bold mr-1 hidden sm:inline">روز</span>' 
      : '<i class="fa-solid fa-moon text-amber-300 text-xs"></i><span class="text-xs font-bold mr-1 hidden sm:inline">شب</span>';
  });
}

document.addEventListener('DOMContentLoaded', () => {
  applySavedTheme();
  updateThemeIcons();
});

window.addEventListener('storage', e => {
  if (e.key === 'danesh_yar_theme') {
    applySavedTheme();
    updateThemeIcons();
  }
});
