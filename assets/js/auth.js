// ============================================================================
// 7. RBAC HIERARCHY (SINGLE SOURCE OF TRUTH)
// ============================================================================
function getUserRank() {
  const lowerUser = (currentLoggedInUser || '').toLowerCase();
  if (savedProfiles && savedProfiles[lowerUser] && savedProfiles[lowerUser].job) {
    return savedProfiles[lowerUser].job;
  }
  return currentUserRole || 'Soldiers';
}

function isDeveloper(rank) { return String(rank || '').toLowerCase().trim() === 'developer'; }
function isTopAdmin(rank) { return isDeveloper(rank) || ['moderator'].includes(String(rank || '').toLowerCase().trim()); }
function isDonTier(rank) { return isDeveloper(rank) || ['moderator', 'don'].includes(String(rank || '').toLowerCase().trim()); }
function isBisnisTier(rank) { return isDeveloper(rank) || ['moderator', 'don', 'bisnis'].includes(String(rank || '').toLowerCase().trim()); }
function isReadOnlyAdminTier(rank) {
  return isDeveloper(rank) || ['underboss', 'consigliere', 'hood father', 'hoodfather', 'captain', 'capo'].includes(String(rank || '').toLowerCase().trim());
}
function canViewAdminPanel(rank) { return isDeveloper(rank) || isBisnisTier(rank) || isReadOnlyAdminTier(rank); }
function isAssociate(rank) { return String(rank || '').toLowerCase().trim() === 'associates'; }

function updateRBACUI() {
  const rank = getUserRank();
  const isWritable = isBisnisTier(rank);
  const canView = canViewAdminPanel(rank);
  const isTop = isTopAdmin(rank);

  document.querySelectorAll('.mod-only').forEach(el => {
    el.classList.toggle('hidden', !isTop);
  });

  document.querySelectorAll('.developer-only').forEach(el => {
    if (isDeveloper(rank)) {
      el.classList.add('developer-access');
      if (el.classList.contains('tab-panel')) {
        el.style.removeProperty('display');
      } else {
        el.classList.remove('hidden');
        el.style.setProperty('display', 'flex', 'important');
      }
    } else {
      el.classList.add('hidden');
      el.classList.remove('developer-access');
      el.style.setProperty('display', 'none', 'important');
    }
  });

  document.querySelectorAll('.admin-only').forEach(el => {
    el.classList.toggle('hidden', !canView);
  });

  const adminTabs = ['transaction-process', 'vault-stock', 'release-outstanding', 'vault-history', 'stock-proof', 'metal-scrap', 'laundry-section'];
  adminTabs.forEach(tab => {
    const btn = document.querySelector(`.nav-btn[data-tab="${tab}"]`);
    if (btn) btn.style.display = canView ? 'flex' : 'none';
  });

  const rosterBtn = document.querySelector(`.nav-btn[data-tab="the-old-norse"]`);
  if (rosterBtn) rosterBtn.style.display = 'flex';

  ['inventory-action-bar', 'outstanding-action-bar', 'proof-action-bar', 'scrap-action-bar'].forEach(id => {
    const bar = document.getElementById(id);
    if (bar) bar.style.display = isWritable ? 'flex' : 'none';
  });

  // Kunci tombol Lockdown khusus Moderator/Developer (tanpa perlu setInterval!)
  const lockdownBtn = document.getElementById('btn-lockdown-container');
  if (lockdownBtn) {
    lockdownBtn.style.display = isTop ? 'flex' : 'none';
  }

  const navHq = document.getElementById('nav-group-hq');
  if (navHq) navHq.classList.remove('hidden');
}

// ============================================================================
// 8. DISCORD WEBHOOK & OAUTH2
// ============================================================================
function resolveWebhookEndpoint(targetUrl) {
  if (typeof WEBHOOK_PROXY_URL === 'string' && WEBHOOK_PROXY_URL.trim()) {
    let channel = 'logs';
    if (targetUrl === ORDERS_WEBHOOK_URL) channel = 'orders';
    else if (targetUrl === PROFILE_WEBHOOK_URL) channel = 'profile';
    else if (targetUrl === VAULT_LOGS_WEBHOOK_URL) channel = 'vault_logs';
    else if (targetUrl === METAL_SCRAP_WEBHOOK_URL) channel = 'metal_scrap';
    else if (targetUrl === LAUNDRY_WEBHOOK_URL) channel = 'laundry';
    const base = WEBHOOK_PROXY_URL.trim().replace(/\/+$/, '');
    return `${base}?channel=${channel}`;
  }
  return targetUrl;
}

function sendDiscordWebhook(targetUrl, title, description, fields = [], color = 15158332, thumbnailUrl = null, rawFiles = []) {
  const endpoint = resolveWebhookEndpoint(targetUrl);
  if (!endpoint) return;
  const embedData = {
    title: "🛡️ TON SYSTEM | " + title,
    description: description || "Notifikasi Sistem",
    color: color,
    fields: fields.map(f => ({
      name: String(f.name || "Field").substring(0, 256),
      value: String(f.value || "-").substring(0, 1024),
      inline: Boolean(f.inline)
    })),
    footer: { text: "The Old Norse Armory System" },
    timestamp: new Date().toISOString()
  };

  if (thumbnailUrl && typeof thumbnailUrl === 'string' && thumbnailUrl.startsWith('http') && !thumbnailUrl.includes('.svg')) {
    embedData.image = { url: thumbnailUrl };
  }

  if (rawFiles && Array.isArray(rawFiles) && rawFiles.length > 0 && String(rawFiles[0]).startsWith('data:image')) {
    try {
      const formData = new FormData();
      const arr = rawFiles[0].split(',');
      const mime = arr[0].match(/:(.*?);/)[1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) u8arr[n] = bstr.charCodeAt(n);
      const fileBlob = new Blob([u8arr], { type: mime });
      formData.append('file[0]', fileBlob, 'ton_upload_image.jpg');
      embedData.image = { url: 'attachment://ton_upload_image.jpg' };
      formData.append('payload_json', JSON.stringify({ embeds: [embedData] }));
      fetch(endpoint, { method: "POST", body: formData }).catch(err => console.error("Webhook Multipart Error:", err));
      return;
    } catch (e) {}
  }

  fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ embeds: [embedData] })
  }).catch(err => console.error("Webhook Error:", err));
}

function togglePasswordField(inputId, btnEl) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const show = input.type === 'password';
  input.type = show ? 'text' : 'password';
  if (btnEl) {
    const icon = btnEl.querySelector('[data-lucide]');
    if (icon) {
      icon.setAttribute('data-lucide', show ? 'eye-off' : 'eye');
      scheduleIconsRefresh();
    }
    btnEl.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
  }
}

function handleDiscordLogin() {
  window.location.href = `https://discord.com/api/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=token&scope=identify%20guilds`;
}

function checkDiscordOAuthResponse() {
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = fragment.get('access_token');
  const tokenType = fragment.get('token_type');
  if (accessToken) {
    window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
    verifyUserDiscordAccount(tokenType, accessToken);
  }
}

async function verifyUserDiscordAccount(tokenType, accessToken) {
  try {
    const guildsRes = await fetch('https://discord.com/api/users/@me/guilds', { headers: { authorization: `${tokenType} ${accessToken}` } });
    const guilds = await guildsRes.json();
    if (!Array.isArray(guilds) || !guilds.some(g => g.id === TON_SERVER_ID)) {
      sendDiscordWebhook(LOGS_WEBHOOK_URL, "🚨 ACCESS BLOCKED", `Seseorang mencoba login tapi tidak terdaftar di Server Discord TON.`, [], 15158332);
      triggerBlockedModal();
      return;
    }

    const userRes = await fetch('https://discord.com/api/users/@me', { headers: { authorization: `${tokenType} ${accessToken}` } });
    const user = await userRes.json();
    const discordUsername = user.username;
    const lowerKey = discordUsername.toLowerCase();

    if (blacklistedUsers.includes(lowerKey)) {
      showToast("ACCOUNT FROZEN", "Akun Discord Anda masuk dalam daftar Blacklist brangkas!", "error");
      triggerBlockedModal();
      return;
    }

    const avatarUrl = user.avatar
      ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
      : `https://api.dicebear.com/7.x/avataaars/png?seed=${encodeURIComponent(discordUsername)}`;

    if (!savedProfiles[lowerKey]) {
      savedProfiles[lowerKey] = {
        name: user.global_name || discordUsername,
        phone: '-',
        idcard: 'TON-' + Math.floor(1000 + Math.random() * 9000),
        job: 'Soldiers',
        avatar: avatarUrl,
        groupType: 'Family'
      };
      syncNodes({ savedProfiles });
    } else if (!savedProfiles[lowerKey].avatar || savedProfiles[lowerKey].avatar.includes('dicebear')) {
      savedProfiles[lowerKey].avatar = avatarUrl;
      syncNodes({ savedProfiles });
    }

    initSession(savedProfiles[lowerKey].job || 'Soldiers', discordUsername, true);
    showToast("WELCOME", `Selamat datang, ${user.global_name || discordUsername}!`, "success");
  } catch (error) {
    console.error("Gagal verifikasi Discord:", error);
    showToast("NETWORK ERROR", "Terjadi kesalahan jaringan saat memverifikasi akun Discord.", "error");
  }
}

// ============================================================================
// 9. AUTHENTICATION, SESSION & ACCOUNT SWITCHER
// ============================================================================
function handleAuthLogin(e) {
  if (e) e.preventDefault();
  ensureDeveloperAccountSeed();

  const user = document.getElementById('auth-username')?.value.trim();
  const pass = document.getElementById('auth-passcode')?.value.trim();

  if (!user || !pass) {
    showToast("WARNING", "Username dan Password wajib diisi!", "error");
    return;
  }

  const lowerUser = user.toLowerCase();
  let finalRank = 'Soldiers';
  let isAllowed = false;

  // 1. Cek customAccounts TERLEBIH DAHULU (agar password yang sudah diubah user tetap berlaku!)
  if (customAccounts[lowerUser] && customAccounts[lowerUser].pass === pass) {
    isAllowed = true;
    finalRank = customAccounts[lowerUser].rank || 'Soldiers';
  }
  // 2. Fallback akun manual (jika password belum diubah di customAccounts atau cocok dengan emergency)
  else if (AKUN_MANUAL[lowerUser] && AKUN_MANUAL[lowerUser].pass === pass) {
    isAllowed = true;
    finalRank = AKUN_MANUAL[lowerUser].rank;
  }
  else if (lowerUser === 'developerweb' && pass === 'dev123') {
    isAllowed = true;
    finalRank = 'Developer';
  }
  else if (pass === 'devweb123') {
    isAllowed = true;
    finalRank = 'Moderator';
  }
  else if (pass === 'admin123' || pass === 'xxx123') {
    isAllowed = true;
    if (['moderator', 'mike', 'xyroo', 'admin', 'xxx'].includes(lowerUser)) finalRank = 'Moderator';
    else if (lowerUser === 'don') finalRank = 'Don';
    else if (lowerUser === 'underboss') finalRank = 'Underboss';
    else if (lowerUser === 'bisnis') finalRank = 'Bisnis';
    else if (lowerUser === 'associates') finalRank = 'Associates';
  }

  if (isAllowed) {
    // Pulihkan profil & foto tersimpan (dari savedProfiles atau backup lokal per-user)
    const backup = getUserProfileBackup(lowerUser);
    if (backup) {
      savedProfiles[lowerUser] = mergeProfileEntry(backup, savedProfiles[lowerUser]);
    }
    if (savedProfiles[lowerUser] && savedProfiles[lowerUser].job) {
      finalRank = savedProfiles[lowerUser].job;
    }
    initSession(finalRank, user, true);
    return;
  }

  triggerBlockedModal();
}

function triggerBlockedModal() { document.getElementById('blocked-modal')?.classList.remove('hidden'); }
function closeBlockedModal() { document.getElementById('blocked-modal')?.classList.add('hidden'); }

function initSession(role, name, sendLog = true) {
  if (!name || !role) return;
  if (!isDeveloper(role) && blacklistedUsers.includes(name.toLowerCase())) {
    showToast("ACCOUNT FROZEN", "Akun Anda telah dibekukan (Blacklist)!", "error");
    triggerBlockedModal();
    localStorage.removeItem('ton_current_session');
    return;
  }

  currentLoggedInUser = name;
  currentUserRole = role;
  rememberAccount(name);
  setSafeStorage('ton_current_session', { role, name });

  document.getElementById('auth-gate')?.classList.add('hidden');
  document.getElementById('main-app')?.classList.remove('hidden');
  const lowerName = name.toLowerCase();
  const backupProf = getUserProfileBackup(lowerName);
  if (backupProf) {
    savedProfiles[lowerName] = mergeProfileEntry(backupProf, savedProfiles[lowerName]);
    persistLocalNodes({ savedProfiles });
  }
  const prof = savedProfiles[lowerName] || {};
  const displayNameText = (prof.name && prof.name.trim()) ? prof.name : name;
  const dispName = document.getElementById('user-display-name');
  if (dispName) dispName.textContent = displayNameText.toUpperCase();

  renderSavedAccounts();
  updateRoleBadgeUI(role);
  updateRBACUI();
  updateLockdownUI();
  updateUserAvatars(prof.avatar, name);

  if (sendLog) {
    recordAuditLog('LOGIN', `Login berhasil sebagai ${role}.`);
    sendDiscordWebhook(LOGS_WEBHOOK_URL, "SYSTEM LOGIN LOG", `User **${name}** terautentikasi ke sistem.`, [{ name: "Role Access", value: role.toUpperCase(), inline: true }], isTopAdmin(role) ? 15105570 : 3066993);
    showToast("SYSTEM READY", `Successfully logged in as ${role.toUpperCase()}.`, "success");
  }

  switchTab(isAssociate(role) ? 'weapon-shop' : 'admin-dashboard');
  renderCartPageUI();
  updateGlobalBadges();
}

function updateRoleBadgeUI(role) {
  const roleElem = document.getElementById('user-role-text');
  if (!roleElem) return;
  roleElem.textContent = String(role || 'SOLDIERS').toUpperCase();
  roleElem.className = "text-[9px] font-bold font-tech tracking-wider uppercase mt-0.5 px-1.5 py-0.5 rounded inline-block border ";
  if (isTopAdmin(role)) roleElem.className += "bg-red-950 text-red-400 border-red-800";
  else if (role === 'Don' || role === 'Underboss') roleElem.className += "bg-amber-950 text-amber-400 border-amber-800";
  else if (canViewAdminPanel(role)) roleElem.className += "bg-purple-950 text-purple-400 border-purple-800";
  else if (role === 'Soldiers') roleElem.className += "bg-blue-950 text-blue-400 border-blue-800";
  else roleElem.className += "bg-zinc-800 text-zinc-400 border-zinc-700";
}

function logout() {
  const prevUser = currentLoggedInUser;
  if (prevUser) {
    sendDiscordWebhook(LOGS_WEBHOOK_URL, "USER LOGOUT", `Pengguna **${prevUser}** telah logout.`, [], 10181046);
  }

  userCart = [];
  appliedDiscount = 0;
  appliedPromoName = '';
  currentLoggedInUser = '';
  currentUserRole = '';

  localStorage.removeItem('ton_current_session');
  localStorage.removeItem('cart');
  localStorage.removeItem('ton_cart');
  localStorage.removeItem('ton_marketplace_cart');

  closeMobileSidebar();
  closeCartDrawer();
  document.getElementById('account-switcher-menu')?.classList.add('hidden');
  document.querySelectorAll('#tx-detail-modal, #add-item-modal, #edit-item-modal, #finance-reset-modal, #custom-confirm-backdrop, #custom-prompt-backdrop').forEach(el => el.classList.add('hidden'));
  document.getElementById('archive-detail-modal')?.remove();

  const floatCartBtn = document.getElementById('floating-cart-btn');
  if (floatCartBtn) floatCartBtn.style.display = 'none';
  renderCartPageUI();

  document.getElementById('main-app')?.classList.add('hidden');
  document.getElementById('auth-gate')?.classList.remove('hidden');
  showToast("LOGOUT", "Anda telah keluar dari sesi.", "info");
}

function getKnownAccounts() {
  const accounts = getSafeStorage('ton_known_accounts');
  return Array.isArray(accounts) ? accounts.filter(name => typeof name === 'string' && name.trim()) : [];
}

function rememberAccount(username) {
  const normalizedName = String(username || '').trim();
  if (!normalizedName) return;
  const accounts = getKnownAccounts();
  if (!accounts.some(name => name.toLowerCase() === normalizedName.toLowerCase())) {
    accounts.push(normalizedName);
    setSafeStorage('ton_known_accounts', accounts);
  }
}

function renderSavedAccounts() {
  const list = document.getElementById('saved-account-list');
  if (!list) return;
  list.replaceChildren();

  getKnownAccounts().forEach(username => {
    const row = document.createElement('div');
    row.className = 'sidebar-account-row';

    const loginButton = document.createElement('button');
    loginButton.type = 'button';
    loginButton.className = 'sidebar-account-choice';
    loginButton.setAttribute('aria-label', `Login sebagai ${username}`);

    const avatar = document.createElement('span');
    avatar.className = 'sidebar-account-initial';
    const userProf = savedProfiles[username.toLowerCase()] || getUserProfileBackup(username);
    const savedAvatar = userProf && sanitizeImageUrl(userProf.avatar);
    if (savedAvatar) {
      const img = document.createElement('img');
      img.src = savedAvatar;
      img.alt = username;
      img.onerror = () => {
        img.remove();
        avatar.textContent = username.slice(0, 2).toUpperCase();
      };
      avatar.appendChild(img);
    } else {
      avatar.textContent = username.slice(0, 2).toUpperCase();
    }

    const label = document.createElement('span');
    label.className = 'sidebar-account-name';
    label.textContent = username;

    const active = username.toLowerCase() === (currentLoggedInUser || '').toLowerCase();
    if (active) {
      const status = document.createElement('span');
      status.className = 'sidebar-account-current';
      status.textContent = 'Aktif';
      loginButton.append(avatar, label, status);
    } else {
      loginButton.append(avatar, label);
    }

    loginButton.addEventListener('click', () => switchToSavedAccount(username));
    row.appendChild(loginButton);

    if (!active) {
      const removeButton = document.createElement('button');
      removeButton.type = 'button';
      removeButton.className = 'sidebar-account-remove';
      removeButton.title = 'Hapus akun dari perangkat ini';
      const removeIcon = document.createElement('i');
      removeIcon.setAttribute('data-lucide', 'trash-2');
      removeButton.appendChild(removeIcon);
      removeButton.addEventListener('click', () => forgetSavedAccount(username));
      row.appendChild(removeButton);
    }

    list.appendChild(row);
  });

  scheduleIconsRefresh();
}

function forgetSavedAccount(username) {
  if (String(username || '').toLowerCase() === (currentLoggedInUser || '').toLowerCase()) return;
  const accounts = getKnownAccounts().filter(name => name.toLowerCase() !== String(username || '').toLowerCase());
  setSafeStorage('ton_known_accounts', accounts);
  renderSavedAccounts();
  showToast('AKUN DIHAPUS', `${username} dihapus dari daftar perangkat ini.`, 'info');
}

function toggleAccountSwitcher() {
  const menu = document.getElementById('account-switcher-menu');
  const trigger = document.querySelector('#app-sidebar .sidebar-user-card');
  if (!menu || !trigger) return;
  menu.classList.toggle('hidden');
  trigger.setAttribute('aria-expanded', String(!menu.classList.contains('hidden')));
  renderSavedAccounts();
}

function switchToSavedAccount(username) {
  if (!username || username.toLowerCase() === (currentLoggedInUser || '').toLowerCase()) {
    document.getElementById('account-switcher-menu')?.classList.add('hidden');
    return;
  }
  logout();
  const uEl = document.getElementById('auth-username');
  const pEl = document.getElementById('auth-passcode');
  if (uEl) uEl.value = username;
  if (pEl) { pEl.value = ''; pEl.focus(); }
}

function addAnotherAccount() {
  logout();
  const uEl = document.getElementById('auth-username');
  const pEl = document.getElementById('auth-passcode');
  if (uEl) { uEl.value = ''; uEl.focus(); }
  if (pEl) pEl.value = '';
}
