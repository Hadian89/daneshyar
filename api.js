const BIN_ID = '6900a55c43b1c97be9870291';
const MASTER_KEY = '$2a$10$irivtOKVDmqpMqP7evP0BOOFszZBw6Mq.o97ww9F9kd/NKOjs7.uu';
const BASE_URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;

function getLocalUsers() {
  try {
    const raw = localStorage.getItem('danesh_yar_all_users');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setLocalUsers(users) {
  try {
    localStorage.setItem('danesh_yar_all_users', JSON.stringify(users));
  } catch {}
}

async function fetchAllUsers() {
  try {
    const res = await fetch(`${BASE_URL}/latest`, {
      headers: { 'X-Master-Key': MASTER_KEY }
    });
    if (res.ok) {
      const data = await res.json();
      const remoteUsers = data.record?.users || data.record || [];
      if (Array.isArray(remoteUsers) && remoteUsers.length > 0) {
        const localUsers = getLocalUsers();
        const currentUsername = localStorage.getItem('loggedInUser');
        
        const finalUsers = remoteUsers.map(ru => {
          if (currentUsername && ru.username && ru.username.toLowerCase() === currentUsername.toLowerCase()) {
            const lu = localUsers.find(u => u.username && u.username.toLowerCase() === currentUsername.toLowerCase());
            return lu || ru;
          }
          return ru;
        });

        localUsers.forEach(lu => {
          if (lu.username && !finalUsers.some(fu => fu.username && fu.username.toLowerCase() === lu.username.toLowerCase())) {
            finalUsers.push(lu);
          }
        });

        setLocalUsers(finalUsers);
        if (currentUsername) {
          const fresh = finalUsers.find(u => u.username && u.username.toLowerCase() === currentUsername.toLowerCase());
          if (fresh) {
            localStorage.setItem('danesh_yar_current_user_data', JSON.stringify(fresh));
          }
        }
        return finalUsers;
      }
    }
  } catch {}
  return getLocalUsers();
}

async function updateAllUsers(users) {
  setLocalUsers(users);
  try {
    fetch(BASE_URL, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': MASTER_KEY
      },
      body: JSON.stringify({ users })
    }).catch(() => {});
  } catch {}
  return true;
}

function getLoggedInUser() {
  const username = localStorage.getItem('loggedInUser');
  if (!username) {
    localStorage.removeItem('danesh_yar_current_user_data');
    return null;
  }

  const users = getLocalUsers();
  const user = users.find(u => u.username && u.username.toLowerCase() === username.toLowerCase());
  
  if (user) {
    const fullUser = {
      ...user,
      tasks: user.tasks || [],
      exams: user.exams || [],
      studyLog: user.studyLog || [],
      notes: user.notes || '',
      schedule: user.schedule || {}
    };
    try {
      localStorage.setItem('danesh_yar_current_user_data', JSON.stringify(fullUser));
    } catch {}
    return fullUser;
  }

  localStorage.removeItem('loggedInUser');
  localStorage.removeItem('danesh_yar_current_user_data');
  return null;
}

async function saveCurrentUser(updatedUser, oldUsername) {
  const users = getLocalUsers();
  const name = oldUsername || updatedUser.username;
  const idx = users.findIndex(u => u.username && u.username.toLowerCase() === name.toLowerCase());
  
  if (idx !== -1) users[idx] = updatedUser;
  else users.push(updatedUser);

  setLocalUsers(users);
  localStorage.setItem('loggedInUser', updatedUser.username);
  try {
    localStorage.setItem('danesh_yar_current_user_data', JSON.stringify(updatedUser));
  } catch {}

  // Non-blocking background sync to remote store
  updateAllUsers(users).catch(() => {});
  return updatedUser;
}
