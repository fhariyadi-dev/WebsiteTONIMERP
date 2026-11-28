// ============================================================================
// 19. MODERATOR: ACCOUNTS, VOUCHERS, BLACKLIST, LOCKDOWN, AUDIT & RESET
// ============================================================================
function toggleAccountRowPassword(rowId, btnEl) {
  const span = document.getElementById(rowId);
  if (!span) return;
  const isMasked = span.dataset.masked !== 'false';
  span.textContent = isMasked ? (span.dataset.raw || '') : '••••••••';
  span.dataset.masked = isMasked ? 'false' : 'true';
  if (btnEl) {
    const icon = btnEl.querySelector('[data-lucide]');
    if (icon) {
      icon.setAttribute('data-lucide', isMasked ? 'eye-off' : 'eye');
      scheduleIconsRefresh();
    }
  }
}

function copyAccountCredential(username, password) {
  const text = `Username: ${username} | Password: ${password}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast("TERSALIN", `Kredensial ${username} disalin ke clipboard.`, "info");
    }).catch(() => {});
  }
}

function renderCustomAccountsTable() {
  const tbody = document.getElementById('custom-accounts-table');
  if (!tbody) return;

  const users = Object.keys(customAccounts).filter(u =>
    u.toLowerCase() !== 'developer' && String(customAccounts[u]?.rank || '').toLowerCase() !== 'developer'
  );

  if (users.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="py-10 text-center text-zinc-500 italic">Belum ada akun custom terdaftar.</td></tr>`;
    return;
  }

  tbody.innerHTML = users.map((username, idx) => {
    const acc = customAccounts[username] || {};
    const safeRank = escapeHtml(acc.rank || 'Soldiers').toUpperCase();
    let rankBadgeStyle = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    if (safeRank.includes('MODERATOR')) rankBadgeStyle = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
    else if (safeRank.includes('DON') || safeRank.includes('UNDERBOSS')) rankBadgeStyle = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    else if (safeRank.includes('BISNIS') || safeRank.includes('CAPO') || safeRank.includes('CAPTAIN')) rankBadgeStyle = 'bg-purple-500/10 text-purple-400 border-purple-500/20';

    const safeArg = escapeHtml(JSON.stringify(username));
    const safePassArg = escapeHtml(JSON.stringify(acc.pass || ''));
    const passElId = `acc-pass-val-${idx}`;
    return `
      <tr class="group hover:bg-[#161a29] transition border-b border-[#1e2230] last:border-0">
        <td class="px-4 py-3" data-label="Username">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-xl bg-[#131622] border border-[#1e2230] flex items-center justify-center font-bold text-zinc-300 text-[11px] shrink-0">${escapeHtml(username.slice(0, 2).toUpperCase())}</div>
            <span class="font-bold text-white text-[13px]">${escapeHtml(username)}</span>
          </div>
        </td>
        <td class="px-4 py-3" data-label="Password">
          <div class="inline-flex items-center gap-1.5">
            <span id="${passElId}" data-masked="true" data-raw="${escapeHtml(acc.pass || '')}" class="font-mono text-xs text-zinc-300 bg-[#0e1017] border border-[#1e2230] px-2.5 py-1 rounded-md select-all">••••••••</span>
            <button type="button" onclick="toggleAccountRowPassword('${passElId}', this)" class="w-7 h-7 rounded-lg bg-[#0e1017] hover:bg-white/10 text-zinc-400 hover:text-white border border-[#1e2230] inline-flex items-center justify-center transition" title="Tampilkan / Sembunyikan Password">
              <i data-lucide="eye" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" onclick="copyAccountCredential(${safeArg}, ${safePassArg})" class="w-7 h-7 rounded-lg bg-[#0e1017] hover:bg-white/10 text-zinc-400 hover:text-white border border-[#1e2230] inline-flex items-center justify-center transition" title="Salin Username & Password">
              <i data-lucide="copy" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </td>
        <td class="px-4 py-3" data-label="Rank"><span class="px-2.5 py-0.5 text-[9px] font-extrabold rounded uppercase border ${rankBadgeStyle}">${safeRank}</span></td>
        <td class="px-4 py-3 text-right" data-label="Aksi">
          <button onclick="deleteCustomAccount(${safeArg})" class="w-7 h-7 rounded-lg bg-[#0e1017] hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-[#1e2230] inline-flex items-center justify-center transition" title="Hapus Akun"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
        </td>
      </tr>`;
  }).join('');

  scheduleIconsRefresh();
}

function addCustomAccount() {
  if (!isTopAdmin(getUserRank())) return showToast("ACCESS DENIED", "Hanya Moderator yang dapat membuat akun!", "error");
  const rawUsers = document.getElementById('new-bisnis-user')?.value || '';
  const pass = document.getElementById('new-bisnis-pass')?.value.trim() || '';
  const rank = (document.getElementById('new-bisnis-rank')?.value || 'Soldiers').trim();

  const usernames = Array.from(new Map(
    rawUsers.split(/[\n,;]+/).map(n => n.trim()).filter(Boolean).map(n => [n.toLowerCase(), n])
  ).values());

  if (usernames.length === 0 || !pass) return showToast('DATA BELUM LENGKAP', 'Masukkan username dan password.', 'warning');
  if (rank.toLowerCase() === 'developer' || usernames.some(n => n.toLowerCase() === 'developer')) {
    return showToast("ACCESS DENIED", "Akun Developer hanya bisa dibuat sistem.", "error");
  }

  const created = [], skipped = [], invalid = [];
  usernames.forEach(username => {
    const lowerUser = username.toLowerCase();
    if (!/^[a-z0-9_-]{1,32}$/.test(lowerUser)) { invalid.push(username); return; }
    if (customAccounts[lowerUser]) { skipped.push(username); return; }

    customAccounts[lowerUser] = { pass, rank };
    savedProfiles[lowerUser] = {
      name: username.toUpperCase(),
      phone: '0812-' + Math.floor(1000 + Math.random() * 9000),
      idcard: 'TON-' + Math.floor(1000 + Math.random() * 9000),
      job: rank,
      avatar: '',
      groupType: 'Family',
      lastUpdated: new Date().toISOString()
    };
    saveUserProfileBackup(lowerUser, savedProfiles[lowerUser]);
    created.push(username);
  });

  if (created.length === 0) {
    return showToast('TIDAK ADA AKUN BARU', invalid.length ? `Tidak valid: ${invalid.join(', ')}` : 'Semua username sudah terdaftar.', 'warning');
  }

  syncNodes({ customAccounts, savedProfiles });
  renderCustomAccountsTable();
  const uEl = document.getElementById('new-bisnis-user'); if (uEl) uEl.value = '';
  const pEl = document.getElementById('new-bisnis-pass'); if (pEl) pEl.value = '';
  showToast('AKUN DIBUAT', `${created.length} akun baru berhasil dibuat.`, 'success');
}

function deleteCustomAccount(username) {
  if (!isTopAdmin(getUserRank())) return showToast("AKSES DITOLAK", "Hanya Moderator yang bisa menghapus akun.", "error");
  showCustomConfirm("HAPUS AKUN", `Yakin hapus akun "${username}" secara permanen?`, () => {
    const lower = username.toLowerCase();
    delete customAccounts[lower];
    delete savedProfiles[lower];
    try { localStorage.removeItem('ton_profile_backup_' + toFirebaseKey(lower)); } catch (e) {}
    syncNodes({ customAccounts, savedProfiles });
    renderCustomAccountsTable();
    showToast("AKUN DIHAPUS", `Akun "${username}" berhasil dihapus!`, "success");
  });
}

function toggleVaultLockdown() {
  if (!isTopAdmin(getUserRank())) {
    return showToast("ACCESS DENIED", "Hanya Moderator yang berhak mengubah status Lockdown!", "error");
  }
  isVaultLockdown = !isVaultLockdown;
  syncNodes({ isVaultLockdown });
  updateLockdownUI();

  const statusText = isVaultLockdown ? "🔒 EMERGENCY CLOSED (LOCKDOWN)" : "🔓 OPEN (OPERATIONAL)";
  sendDiscordWebhook(LOGS_WEBHOOK_URL, "🚨 VAULT STATUS CHANGED", `Status brangkas diubah menjadi **${statusText}** oleh **${currentLoggedInUser.toUpperCase()}**.`, [], isVaultLockdown ? 15158332 : 3066993);
  showToast("LOCKDOWN STATUS", `Brangkas: ${statusText}`, isVaultLockdown ? "error" : "success");
}

function updateLockdownUI() {
  const banner = document.getElementById('lockdown-warning-banner');
  const btnText = document.getElementById('lockdown-btn-text');
  const btnIcon = document.getElementById('lockdown-btn-icon');
  const btnCont = document.getElementById('btn-lockdown-container');

  if (banner) banner.classList.toggle('hidden', !isVaultLockdown);
  if (btnText && btnIcon) {
    if (isVaultLockdown) {
      btnText.textContent = "BUKA KEMBALI BRANGKAS (UNLOCK)";
      btnIcon.setAttribute('data-lucide', 'unlock');
      if (btnCont) { btnCont.classList.remove('bg-red-600', 'hover:bg-red-500'); btnCont.classList.add('bg-emerald-600', 'hover:bg-emerald-500'); }
    } else {
      btnText.textContent = "Activate Emergency Mode";
      btnIcon.setAttribute('data-lucide', 'lock');
      if (btnCont) { btnCont.classList.remove('bg-emerald-600', 'hover:bg-emerald-500'); btnCont.classList.add('bg-red-600', 'hover:bg-red-500'); }
    }
    scheduleIconsRefresh();
  }
}

function renderBlacklistTable() {
  const tbody = document.getElementById('blacklist-users-table');
  const countElem = document.getElementById('total-blacklist-count');
  if (countElem) countElem.textContent = blacklistedUsers.length;
  if (!tbody) return;

  if (blacklistedUsers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="2" class="p-6 text-center text-zinc-500 italic">Belum ada akun yang dibekukan.</td></tr>`;
    return;
  }

  tbody.innerHTML = blacklistedUsers.map(user => `
    <tr class="hover:bg-white/[0.02] transition">
      <td class="p-3.5 font-bold text-red-400 font-mono flex items-center gap-2"><i data-lucide="shield-alert" class="w-4 h-4 shrink-0"></i>${escapeHtml(String(user).toUpperCase())}</td>
      <td class="p-3.5 text-right"><button onclick="removeBlacklistUser(${escapeHtml(JSON.stringify(user))})" class="px-3.5 py-1.5 bg-[#131622] hover:bg-emerald-600 text-zinc-300 hover:text-white rounded-xl text-xs font-semibold uppercase border border-[#1e2230]">Pulihkan</button></td>
    </tr>`).join('');
  scheduleIconsRefresh();
}

function addBlacklistUser() {
  if (!isTopAdmin(getUserRank())) return showToast("ACCESS DENIED", "Hanya Moderator yang berhak membekukan akun!", "error");
  const input = document.getElementById('new-blacklist-username');
  const target = (input?.value || '').trim().toLowerCase();
  if (!target) return showToast("WARNING", "Masukkan username target!", "error");
  if (blacklistedUsers.includes(target)) return showToast("DUPLIKAT", `Akun "${target}" sudah di-blacklist!`, "error");

  blacklistedUsers.push(target);
  syncNodes({ blacklistedUsers });
  if (input) input.value = '';
  renderBlacklistTable();
  sendDiscordWebhook(LOGS_WEBHOOK_URL, "🛡️ USER FROZEN", `Moderator **${currentLoggedInUser.toUpperCase()}** membekukan akun **${target.toUpperCase()}**.`, [], 15158332);
  showToast("USER FROZEN", `Akun [${target.toUpperCase()}] berhasil dibekukan!`, "error");
}

function removeBlacklistUser(targetUser) {
  if (!isTopAdmin(getUserRank())) return showToast("ACCESS DENIED", "Hanya Moderator yang berhak memulihkan akun!", "error");
  showCustomConfirm("PULIHKAN AKUN", `Lepaskan status Blacklist dari [${targetUser.toUpperCase()}]?`, () => {
    blacklistedUsers = blacklistedUsers.filter(u => u !== targetUser);
    syncNodes({ blacklistedUsers });
    renderBlacklistTable();
    sendDiscordWebhook(LOGS_WEBHOOK_URL, "🟢 USER RESTORED", `Moderator **${currentLoggedInUser.toUpperCase()}** memulihkan akun **${targetUser.toUpperCase()}**.`, [], 3066993);
    showToast("USER RESTORED", `Akun [${targetUser.toUpperCase()}] dipulihkan!`, "success");
  });
}

function renderVoucherManager() {
  const table = document.getElementById('voucher-manager-table');
  const countElem = document.getElementById('total-voucher-count');
  if (countElem) countElem.textContent = syndVouchers.length;
  if (!table) return;

  if (syndVouchers.length === 0) {
    table.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-zinc-500 italic">Belum ada kode voucher tersimpan.</td></tr>`;
    return;
  }

  table.innerHTML = syndVouchers.map((v, idx) => {
    const isExpired = v.expiresAt && Date.now() > v.expiresAt;
    const typeLabel = v.type === 'percent' ? `${v.val}%` : `$${Number(v.val || 0).toLocaleString()}`;
    const allowedLabel = v.allowed === 'don_tier'
      ? `<span class="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] rounded-full font-semibold uppercase">Petinggi</span>`
      : `<span class="px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] rounded-full font-semibold uppercase">Semua</span>`;
    let expLabel = `<span class="text-zinc-500 font-mono text-[11px]">Permanen</span>`;
    if (v.expiresAt) {
      const fmt = new Date(v.expiresAt).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      expLabel = isExpired ? `<span class="text-red-500 font-bold font-mono text-[11px] line-through">${fmt}</span>` : `<span class="text-amber-400 font-mono text-[11px]">${fmt}</span>`;
    }
    const activeBadge = isExpired
      ? `<span class="px-2 py-0.5 bg-zinc-800 text-zinc-500 rounded-lg text-[10px] font-bold uppercase">Expired</span>`
      : (v.active ? `<span class="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-bold uppercase">Aktif</span>` : `<span class="px-2 py-0.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg text-[10px] font-bold uppercase">Non-Aktif</span>`);

    return `
      <tr class="hover:bg-white/[0.02] transition ${isExpired ? 'opacity-60' : ''}">
        <td class="p-3.5 font-mono font-bold text-white text-sm">${escapeHtml(v.code)}</td>
        <td class="p-3.5 font-semibold text-emerald-400 text-xs">${escapeHtml(typeLabel)}</td>
        <td class="p-3.5">${allowedLabel}</td>
        <td class="p-3.5">${expLabel}</td>
        <td class="p-3.5 text-zinc-300 max-w-xs truncate">${escapeHtml(v.desc || '-')}</td>
        <td class="p-3.5 text-center">${activeBadge}</td>
        <td class="p-3.5 text-right space-x-1.5 whitespace-nowrap">
          <button onclick="toggleVoucherStatus(${idx})" class="px-3 py-1 rounded-xl text-xs transition ${v.active ? 'bg-[#131622] text-zinc-300 hover:bg-red-600 hover:text-white border border-[#1e2230]' : 'bg-emerald-600 hover:bg-emerald-500 text-white'}" ${isExpired ? 'disabled' : ''}>${v.active ? 'Non-Aktifkan' : 'Aktifkan'}</button>
          <button onclick="deleteVoucher(${idx})" class="p-1.5 bg-red-500/10 text-red-500 hover:bg-red-600 hover:text-white rounded-xl transition"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
        </td>
      </tr>`;
  }).join('');
  scheduleIconsRefresh();
}

function createNewVoucher() {
  if (!isTopAdmin(getUserRank())) return showToast("ACCESS DENIED", "Hanya Moderator yang berhak mengelola Voucher!", "error");
  const code = (document.getElementById('new-voucher-code')?.value || '').trim().toUpperCase().replace(/\s+/g, '');
  const type = document.getElementById('new-voucher-type')?.value || 'percent';
  const val = parseInt(document.getElementById('new-voucher-val')?.value, 10);
  const allowed = document.getElementById('new-voucher-allowed')?.value || 'all';
  const hours = parseInt(document.getElementById('new-voucher-duration')?.value, 10) || 0;
  const desc = (document.getElementById('new-voucher-desc')?.value || '').trim() || 'Syndicate Promo Code';

  if (!code) return showToast("WARNING", "Kode voucher tidak boleh kosong!", "error");
  if (isNaN(val) || val <= 0) return showToast("WARNING", "Nilai diskon harus lebih dari 0!", "error");
  if (syndVouchers.some(v => v.code === code)) return showToast("DUPLIKAT", `Voucher ${code} sudah ada!`, "error");

  syndVouchers.push({ code, type, val, allowed, active: true, expiresAt: hours > 0 ? Date.now() + hours * 3600000 : null, desc });
  syncNodes({ syndVouchers });
  ['new-voucher-code', 'new-voucher-val', 'new-voucher-desc'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const durEl = document.getElementById('new-voucher-duration'); if (durEl) durEl.value = '0';
  renderVoucherManager();
  showToast("VOUCHER DISIMPAN", `Voucher ${code} aktif!`, "success");
}

function toggleVoucherStatus(index) {
  if (!isTopAdmin(getUserRank()) || !syndVouchers[index]) return;
  if (syndVouchers[index].expiresAt && Date.now() > syndVouchers[index].expiresAt) {
    return showToast("WARNING", "Voucher sudah kadaluarsa!", "error");
  }
  syndVouchers[index].active = !syndVouchers[index].active;
  syncNodes({ syndVouchers });
  renderVoucherManager();
  showToast("STATUS UPDATED", `Voucher ${syndVouchers[index].code} diperbarui.`, "success");
}

function deleteVoucher(index) {
  if (!isTopAdmin(getUserRank()) || !syndVouchers[index]) return;
  const code = syndVouchers[index].code;
  showCustomConfirm("HAPUS VOUCHER", `Hapus permanen kode promo ${code}?`, () => {
    syndVouchers.splice(index, 1);
    syncNodes({ syndVouchers });
    renderVoucherManager();
    showToast("VOUCHER DIHAPUS", `Voucher ${code} dihapus.`, "error");
  });
}

// Live Auto-Kick & Rank Update Checker
function checkAndApplyRankChanges() {
  if (!currentLoggedInUser) return;
  const lowerUser = currentLoggedInUser.toLowerCase();

  if (!isDeveloper(currentUserRole) && blacklistedUsers.includes(lowerUser)) {
    executeForceKick("ACCOUNT FROZEN", "Akun Anda baru saja dibekukan oleh Moderator.");
    return;
  }

  const masterProtection = ['admin', 'moderator', 'don', 'underboss', 'bisnis', 'associates', 'xxx', 'xyroo', 'developer', 'developerweb'];
  const inProfile = savedProfiles[lowerUser];
  const inCustom = customAccounts[lowerUser];

  if (!masterProtection.includes(lowerUser) && !inProfile && !inCustom && Object.keys(savedProfiles).length > 2) {
    executeForceKick("ACCOUNT DELETED", "Akun Anda telah dihapus oleh Administrator.");
    return;
  }

  const latestRank = (inProfile && inProfile.job) ? inProfile.job : ((inCustom && inCustom.rank) ? inCustom.rank : currentUserRole);
  if (latestRank && latestRank !== currentUserRole) {
    currentUserRole = latestRank;
    setSafeStorage('ton_current_session', { role: currentUserRole, name: currentLoggedInUser });
    updateRoleBadgeUI(currentUserRole);
    updateRBACUI();
    if (!canViewAdminPanel(currentUserRole) && ['transaction-process', 'vault-stock', 'release-outstanding', 'vault-history', 'stock-proof', 'metal-scrap', 'laundry-section'].includes(currentActiveTab)) {
      switchTab('weapon-shop');
    }
    showToast("RANK UPDATED", `Pangkat Anda diperbarui menjadi ${currentUserRole.toUpperCase()}`, "info");
  }
}

function executeForceKick(title, message) {
  logout();
  showToast(title, message, "error");
  triggerBlockedModal();
}

// ============================================================================
// 20. INTERNAL MESSAGE BOARD (CLEAN SINGLE IMPLEMENTATION)
// ============================================================================
function postInternalMessage() {
  const input = document.getElementById('internal-message-input');
  const message = (input?.value || '').trim();
  if (!message) return showToast('PESAN KOSONG', 'Tulis pesan sebelum mengirim.', 'error');

  internalMessages.unshift({
    id: `MSG-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message,
    author: currentLoggedInUser || 'SYSTEM',
    role: getUserRank() || 'Member',
    createdAt: new Date().toISOString()
  });
  internalMessages = internalMessages.slice(0, 300);
  if (input) input.value = '';

  syncNodes({ internalMessages });
  recordAuditLog('MESSAGE_POSTED', 'Pesan baru ditambahkan ke internal message board.');
  renderInternalMessages();
  showToast('PESAN TERKIRIM', 'Pesan berhasil dibagikan ke anggota.', 'success');
}

function deleteInternalMessage(messageId) {
  if (!isTopAdmin(getUserRank())) return showToast('ACCESS DENIED', 'Hanya Moderator yang dapat menghapus pesan.', 'error');
  const msg = internalMessages.find(m => m && m.id === messageId);
  internalMessages = internalMessages.filter(m => m && m.id !== messageId);
  syncNodes({ internalMessages });
  recordAuditLog('MESSAGE_DELETED', `Pesan dari ${msg?.author || 'unknown'} dihapus.`);
  renderInternalMessages();
}

function renderInternalMessages() {
  const list = document.getElementById('internal-message-list');
  const count = document.getElementById('internal-message-count');
  if (!list) return;

  const query = (document.getElementById('internal-message-search')?.value || '').toLowerCase().trim();
  const messages = (internalMessages || []).filter(item =>
    item && `${item.author || ''} ${item.role || ''} ${item.message || ''}`.toLowerCase().includes(query)
  );

  if (count) count.textContent = `${messages.length} pesan`;

  if (messages.length === 0) {
    list.innerHTML = `
      <div class="flex flex-col items-center justify-center py-12 px-4 bg-[#0e1017] border border-dashed border-[#1e2230] rounded-2xl text-center w-full">
        <i data-lucide="message-square-off" class="w-8 h-8 text-cyan-400 opacity-60 mb-3"></i>
        <h3 class="text-white font-bold text-sm mb-1">Belum Ada Pengumuman</h3>
        <p class="text-zinc-500 text-xs">Pesan yang dikirim akan muncul real-time di sini.</p>
      </div>`;
    scheduleIconsRefresh();
    return;
  }

  const canDelete = isTopAdmin(getUserRank());
  list.innerHTML = messages.map(item => {
    const senderName = item.author || 'Anonymous';
    const senderRole = String(item.role || 'MEMBER').toUpperCase();
    const msgDate = item.createdAt ? new Date(item.createdAt).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Baru saja';
    const initials = senderName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'US';

    let roleBadgeStyle = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    if (senderRole.includes('DEVELOPER') || senderRole.includes('MODERATOR')) roleBadgeStyle = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
    else if (senderRole.includes('DON') || senderRole.includes('UNDERBOSS')) roleBadgeStyle = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    else if (senderRole.includes('BISNIS')) roleBadgeStyle = 'bg-purple-500/10 text-purple-400 border-purple-500/20';

    const delBtn = canDelete
      ? `<button onclick="deleteInternalMessage(${escapeHtml(JSON.stringify(item.id))})" class="w-7 h-7 rounded-lg bg-[#131622] hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-[#1e2230] flex items-center justify-center shrink-0 transition" title="Hapus Pesan"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`
      : '';

    return `
      <div class="group bg-[#0e1017] border border-[#1e2230] hover:border-cyan-500/30 rounded-2xl p-4 transition flex flex-col gap-2.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-300 font-bold text-xs shrink-0">${escapeHtml(initials)}</div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-bold text-white text-xs sm:text-sm truncate">${escapeHtml(senderName)}</span>
                <span class="px-1.5 py-0.5 text-[9px] font-bold rounded uppercase border ${roleBadgeStyle}">${escapeHtml(senderRole)}</span>
              </div>
              <span class="text-[10px] text-zinc-500 font-mono">${escapeHtml(msgDate)}</span>
            </div>
          </div>
          ${delBtn}
        </div>
        <div class="bg-[#131622] border border-[#1e2230] rounded-xl px-3.5 py-2.5 text-zinc-200 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">${escapeHtml(item.message || '')}</div>
      </div>`;
  }).join('');

  scheduleIconsRefresh();
}

// ============================================================================
// 21. AUDIT LOG, BACKUP & SYSTEM RESET (DEVELOPER ONLY)
// ============================================================================
function recordAuditLog(action, details = '') {
  auditLogs = Array.isArray(auditLogs) ? auditLogs : [];
  auditLogs.unshift({
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    actor: currentLoggedInUser || 'SYSTEM',
    role: currentUserRole || 'SYSTEM',
    action,
    details
  });
  auditLogs = auditLogs.slice(0, 500);
  syncNodes({ auditLogs });
  if (currentActiveTab === 'backup-audit') renderAuditLog();
}

function renderAuditLog() {
  const table = document.getElementById('audit-log-table');
  const count = document.getElementById('audit-log-count');
  if (!table) return;

  const query = (document.getElementById('audit-log-search')?.value || '').toLowerCase();
  const rows = (auditLogs || []).filter(log =>
    log && [log.actor, log.role, log.action, log.details].join(' ').toLowerCase().includes(query)
  );
  if (count) count.textContent = `${rows.length} log`;

  table.innerHTML = rows.length ? rows.map(log => `
    <tr>
      <td class="p-3.5 text-zinc-400 whitespace-nowrap">${escapeHtml(new Date(log.timestamp).toLocaleString('id-ID'))}</td>
      <td class="p-3.5 font-semibold text-white">${escapeHtml(log.actor)}</td>
      <td class="p-3.5 text-zinc-400">${escapeHtml(log.role)}</td>
      <td class="p-3.5"><span class="px-2 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">${escapeHtml(log.action)}</span></td>
      <td class="p-3.5 text-zinc-300">${escapeHtml(log.details || '-')}</td>
    </tr>`).join('') : `<tr><td colspan="5" class="p-8 text-center text-zinc-500">Belum ada aktivitas tercatat.</td></tr>`;
}

function exportAppBackup() {
  if (!isDeveloper(getUserRank())) return showToast('ACCESS DENIED', 'Backup khusus Developer.', 'error');
  const payload = {
    backupVersion: 2,
    exportedAt: new Date().toISOString(),
    exportedBy: currentLoggedInUser || 'SYSTEM',
    data: getFullStateObject()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ton-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  recordAuditLog('BACKUP_EXPORTED', 'Backup JSON diunduh.');
  showToast('BACKUP BERHASIL', 'File backup JSON berhasil diunduh.', 'success');
}

function handleBackupImport(event) {
  if (!isDeveloper(getUserRank())) {
    if (event?.target) event.target.value = '';
    return showToast('ACCESS DENIED', 'Restore backup khusus Developer.', 'error');
  }
  const file = event.target?.files?.[0];
  if (event?.target) event.target.value = '';
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const payload = JSON.parse(reader.result);
      const importedData = payload?.data || payload;
      if (!importedData || typeof importedData !== 'object' || !('vaultInventory' in importedData)) {
        throw new Error('Format backup tidak valid.');
      }
      applyGlobalState(importedData);
      await saveAppData();
      recordAuditLog('BACKUP_IMPORTED', `Backup ${file.name} dipulihkan.`);
      renderActiveTabOnly();
      showToast('RESTORE BERHASIL', 'Data backup dipulihkan & disinkronkan.', 'success');
    } catch (error) {
      showToast('RESTORE GAGAL', error.message || 'File backup tidak valid.', 'error');
    }
  };
  reader.readAsText(file);
}

function clearAuditLogs() {
  if (!isDeveloper(getUserRank())) return showToast('ACCESS DENIED', 'Khusus Developer.', 'error');
  showCustomConfirm('HAPUS AUDIT LOG', 'Semua catatan audit akan dihapus permanen. Lanjutkan?', () => {
    auditLogs = [];
    syncNodes({ auditLogs });
    renderAuditLog();
    showToast('AUDIT LOG DIHAPUS', 'Catatan audit telah dibersihkan.', 'success');
  });
}

// ============================================================================
// 22. MODERATOR: TUTUP BUKU / RESET KEUANGAN & ARSIP PERIODE (MINGGUAN/BULANAN)
// ============================================================================
function computeCurrentFinanceSummary() {
  if (typeof recomputeLeaderboardLocal === 'function') recomputeLeaderboardLocal();
  let totalInflow = 0, completedOrders = 0, pendingOrders = 0, waitingReleaseOrders = 0, rejectedOrders = 0;
  (adminTransactions || []).forEach(tx => {
    if (!tx) return;
    const st = String(tx.status || '').toLowerCase();
    if (st.includes('reject')) {
      rejectedOrders++;
    } else if (st.includes('wait')) {
      waitingReleaseOrders++;
    } else if (st.includes('pend')) {
      pendingOrders++;
    } else if (st.includes('approv') || st.includes('releas') || st.includes('complet')) {
      totalInflow += Number(tx.total) || 0;
      completedOrders++;
    }
  });

  let laundryClearedTotal = 0, laundryClearedCount = 0;
  (laundryData || []).forEach(j => {
    if (j && String(j.status || '').toLowerCase().includes('clear')) {
      laundryClearedTotal += Number(j.clean) || 0;
      laundryClearedCount++;
    }
  });

  const topSpender = orgLeaderboard.length > 0
    ? { name: orgLeaderboard[0].name, spent: Number(orgLeaderboard[0].spent) || 0 }
    : null;

  return {
    vaultBalance: Number(vaultBalance) || 0,
    totalInflow,
    totalTransactions: (adminTransactions || []).length,
    completedOrders,
    pendingOrders,
    waitingReleaseOrders,
    rejectedOrders,
    laundryClearedTotal,
    laundryCount: (laundryData || []).length,
    laundryClearedCount,
    topSpender
  };
}

function updateFinancePeriodSuggestion() {
  const typeEl = document.getElementById('finance-reset-period-type');
  const labelEl = document.getElementById('finance-reset-period-label');
  if (!typeEl || !labelEl) return;
  const now = new Date();
  const type = typeEl.value || 'Mingguan';
  if (type === 'Bulanan') {
    const monthStr = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    labelEl.value = `Bulanan — ${monthStr}`;
  } else if (type === 'Mingguan') {
    const dateStr = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    labelEl.value = `Mingguan — ${dateStr}`;
  } else {
    const dateStr = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    labelEl.value = `Periode — ${dateStr}`;
  }
}

function openFinanceResetModal() {
  if (!isTopAdmin(getUserRank())) {
    return showToast('ACCESS DENIED', 'Fitur Tutup Buku & Reset Keuangan khusus untuk Moderator!', 'error');
  }
  const modal = document.getElementById('finance-reset-modal');
  if (!modal) return;

  const s = computeCurrentFinanceSummary();
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setText('fin-modal-balance', '$' + s.vaultBalance.toLocaleString());
  setText('fin-modal-inflow', '$' + s.totalInflow.toLocaleString());
  setText('fin-modal-tx-count', `${s.totalTransactions} transaksi (${s.completedOrders} selesai)`);
  setText('fin-modal-laundry-count', `${s.laundryCount} catatan ($${s.laundryClearedTotal.toLocaleString()})`);

  const notesEl = document.getElementById('finance-reset-notes');
  if (notesEl) notesEl.value = '';
  updateFinancePeriodSuggestion();

  modal.classList.remove('hidden');
  scheduleIconsRefresh();
}

function closeFinanceResetModal() {
  document.getElementById('finance-reset-modal')?.classList.add('hidden');
}

function executeFinanceResetAndArchive() {
  if (!isTopAdmin(getUserRank())) {
    return showToast('ACCESS DENIED', 'Hanya Moderator yang berhak mereset keuangan!', 'error');
  }

  const periodType = document.getElementById('finance-reset-period-type')?.value || 'Mingguan';
  const periodLabel = (document.getElementById('finance-reset-period-label')?.value || '').trim();
  const notes = (document.getElementById('finance-reset-notes')?.value || '').trim();

  if (!periodLabel) {
    return showToast('LABEL KOSONG', 'Isi nama/label periode laporan terlebih dahulu!', 'warning');
  }

  const summary = computeCurrentFinanceSummary();
  if (summary.vaultBalance === 0 && summary.totalTransactions === 0 && summary.laundryCount === 0) {
    return showToast('DATA KOSONG', 'Belum ada data keuangan/penjualan aktif untuk diarsipkan & direset.', 'warning');
  }

  showCustomConfirm(
    'KONFIRMASI TUTUP BUKU',
    `Arsipkan seluruh laporan "${periodLabel}" lalu reset saldo brangkas ($${summary.vaultBalance.toLocaleString()}), ${summary.totalTransactions} transaksi, dan ${summary.laundryCount} catatan laundry ke 0? (Stok barang, akun & profil tetap AMAN)`,
    async () => {
      const archiveId = `ARC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
      const archiveEntry = {
        id: archiveId,
        periodType,
        periodLabel,
        notes,
        archivedAt: new Date().toISOString(),
        archivedBy: currentLoggedInUser || 'MODERATOR',
        summary,
        transactions: JSON.parse(JSON.stringify(adminTransactions || [])),
        leaderboard: JSON.parse(JSON.stringify(orgLeaderboard || [])),
        laundryRecords: JSON.parse(JSON.stringify(laundryData || []))
      };

      financeArchives = Array.isArray(financeArchives) ? financeArchives : [];
      financeArchives.unshift(archiveEntry);

      // Reset HANYA data keuangan & penjualan aktif — stok, akun, profil, roster, voucher, pesan TETAP UTUH!
      vaultBalance = 0;
      adminTransactions = [];
      orgLeaderboard = [];
      laundryData = [];

      await syncNodes({
        financeArchives,
        vaultBalance,
        adminTransactions,
        orgLeaderboard,
        laundryData
      });

      closeFinanceResetModal();
      recordAuditLog('FINANCE_RESET_ARCHIVED', `Tutup buku "${periodLabel}" (${periodType}) diarsipkan (${archiveId}). Saldo $${summary.vaultBalance.toLocaleString()} & ${summary.totalTransactions} transaksi direset.`);

      sendDiscordWebhook(
        LOGS_WEBHOOK_URL,
        `📊 TUTUP BUKU & RESET KEUANGAN (${periodType.toUpperCase()})`,
        `Moderator **${(currentLoggedInUser || 'MODERATOR').toUpperCase()}** telah menutup buku periode **${periodLabel}**. Data lama tersimpan aman di Arsip Periode dan periode baru dimulai dari **$0**.`,
        [
          { name: 'ID Arsip', value: archiveId, inline: true },
          { name: 'Saldo Akhir Diarsipkan', value: `$${summary.vaultBalance.toLocaleString()}`, inline: true },
          { name: 'Total Penjualan Selesai', value: `$${summary.totalInflow.toLocaleString()} (${summary.completedOrders} order)`, inline: true },
          { name: 'Laundry Cleared', value: `$${summary.laundryClearedTotal.toLocaleString()} (${summary.laundryCount} log)`, inline: true },
          { name: 'Top Spender', value: summary.topSpender ? `${summary.topSpender.name} ($${summary.topSpender.spent.toLocaleString()})` : 'Tidak ada', inline: true },
          { name: 'Catatan', value: notes || '-', inline: false }
        ],
        3447003
      );

      updateGlobalBadges();
      renderActiveTabOnly();
      if (currentActiveTab !== 'finance-archive') renderFinanceArchives();

      showToast('TUTUP BUKU BERHASIL', `Laporan "${periodLabel}" tersimpan di arsip. Keuangan periode baru dimulai dari $0!`, 'success');
    }
  );
}

function renderFinanceArchives() {
  const s = computeCurrentFinanceSummary();
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setText('fin-active-balance', '$' + s.vaultBalance.toLocaleString());
  setText('fin-active-inflow', '$' + s.totalInflow.toLocaleString());
  setText('fin-active-tx', `${s.totalTransactions} transaksi`);
  setText('fin-active-laundry', `${s.laundryCount} catatan`);

  const list = document.getElementById('finance-archive-list');
  const countBadge = document.getElementById('finance-archive-count');
  if (!list) return;

  const filterType = document.getElementById('finance-archive-filter')?.value || 'ALL';
  const query = (document.getElementById('finance-archive-search')?.value || '').toLowerCase().trim();

  const filtered = (Array.isArray(financeArchives) ? financeArchives : []).filter(arc => {
    if (!arc) return false;
    if (filterType !== 'ALL' && arc.periodType !== filterType) return false;
    if (query) {
      const hay = `${arc.id || ''} ${arc.periodLabel || ''} ${arc.periodType || ''} ${arc.archivedBy || ''} ${arc.notes || ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (countBadge) countBadge.textContent = `${filtered.length} arsip`;

  if (filtered.length === 0) {
    list.innerHTML = `
      <div class="flex flex-col items-center justify-center py-12 px-4 bg-[#131622]/50 border border-dashed border-[#1e2230] rounded-2xl text-center">
        <i data-lucide="archive" class="w-8 h-8 text-zinc-600 mb-2"></i>
        <h4 class="text-sm font-bold text-white mb-1">Belum Ada Arsip Laporan Keuangan</h4>
        <p class="text-xs text-zinc-500 max-w-md">Saat Anda menekan tombol "Tutup Buku & Reset Keuangan", seluruh laporan penjualan & saldo periode berjalan akan disimpan terpisah di sini.</p>
      </div>`;
    scheduleIconsRefresh();
    return;
  }

  list.innerHTML = filtered.map(arc => {
    const sum = arc.summary || {};
    const dt = arc.archivedAt ? new Date(arc.archivedAt).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';
    const typeStyle = arc.periodType === 'Bulanan'
      ? 'bg-purple-500/10 text-purple-300 border-purple-500/30'
      : (arc.periodType === 'Mingguan' ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30' : 'bg-amber-500/10 text-amber-300 border-amber-500/30');
    const safeIdArg = escapeHtml(JSON.stringify(arc.id));

    return `
      <div class="bg-[#131622] border border-[#1e2230] hover:border-zinc-500/60 rounded-2xl p-4 sm:p-5 transition space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1e2230] pb-3.5">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full border ${typeStyle}">${escapeHtml(arc.periodType || 'Periode')}</span>
              <span class="font-mono text-[11px] text-zinc-500">${escapeHtml(arc.id)}</span>
            </div>
            <h3 class="text-sm sm:text-base font-bold text-white mt-1.5">${escapeHtml(arc.periodLabel || 'Arsip Periode')}</h3>
            <p class="text-[11px] text-zinc-400 mt-0.5">Ditutup pada ${escapeHtml(dt)} oleh <strong class="text-zinc-200">${escapeHtml(arc.archivedBy || 'MODERATOR')}</strong></p>
            ${arc.notes ? `<p class="text-xs text-zinc-400 italic mt-1">"${escapeHtml(arc.notes)}"</p>` : ''}
          </div>
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button onclick="openArchiveDetailModal(${safeIdArg})" class="px-3.5 py-2 bg-blue-600/15 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition">
              <i data-lucide="eye" class="w-3.5 h-3.5"></i> Lihat Detail
            </button>
            <button onclick="exportArchiveCSV(${safeIdArg})" class="px-3.5 py-2 bg-emerald-600/15 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition">
              <i data-lucide="download" class="w-3.5 h-3.5"></i> CSV
            </button>
            <button onclick="deleteFinanceArchive(${safeIdArg})" class="p-2 bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/20 rounded-xl transition" title="Hapus Arsip">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div class="bg-[#0e1017] p-3 rounded-xl border border-[#1e2230]">
            <span class="text-[10px] text-zinc-500 uppercase font-semibold block">Saldo Akhir Vault</span>
            <span class="text-base font-bold font-tech text-emerald-400">$${Number(sum.vaultBalance || 0).toLocaleString()}</span>
          </div>
          <div class="bg-[#0e1017] p-3 rounded-xl border border-[#1e2230]">
            <span class="text-[10px] text-zinc-500 uppercase font-semibold block">Total Penjualan</span>
            <span class="text-base font-bold font-tech text-amber-400">$${Number(sum.totalInflow || 0).toLocaleString()}</span>
            <span class="text-[10px] text-zinc-500 block">${Number(sum.completedOrders || 0)} selesai • ${Number(sum.rejectedOrders || 0)} ditolak</span>
          </div>
          <div class="bg-[#0e1017] p-3 rounded-xl border border-[#1e2230]">
            <span class="text-[10px] text-zinc-500 uppercase font-semibold block">Laundry Masuk</span>
            <span class="text-base font-bold font-tech text-cyan-400">$${Number(sum.laundryClearedTotal || 0).toLocaleString()}</span>
            <span class="text-[10px] text-zinc-500 block">${Number(sum.laundryCount || 0)} catatan</span>
          </div>
          <div class="bg-[#0e1017] p-3 rounded-xl border border-[#1e2230]">
            <span class="text-[10px] text-zinc-500 uppercase font-semibold block">Pembeli Tertinggi</span>
            <span class="text-xs font-bold text-white truncate block mt-0.5">${escapeHtml(sum.topSpender?.name || 'Tidak ada')}</span>
            <span class="text-[10px] text-emerald-400 font-mono">${sum.topSpender ? '$' + Number(sum.topSpender.spent || 0).toLocaleString() : '$0'}</span>
          </div>
        </div>
      </div>`;
  }).join('');

  scheduleIconsRefresh();
}

function openArchiveDetailModal(archiveId) {
  const arc = (financeArchives || []).find(a => a && a.id === archiveId);
  if (!arc) return showToast('ERROR', 'Data arsip tidak ditemukan.', 'error');

  document.getElementById('archive-detail-modal')?.remove();
  const sum = arc.summary || {};
  const txs = toArraySafe(arc.transactions);
  const laundries = toArraySafe(arc.laundryRecords);
  const dt = arc.archivedAt ? new Date(arc.archivedAt).toLocaleString('id-ID') : '-';

  const txRows = txs.length ? txs.map(tx => {
    const items = Array.isArray(tx.items) ? tx.items.map(i => `${i.name} (x${i.qty})`).join(', ') : (tx.package || '-');
    return `
      <tr class="border-b border-[#1e2230] last:border-0">
        <td class="p-2.5 font-mono text-[11px] text-zinc-400 whitespace-nowrap" data-label="Waktu">${escapeHtml(tx.time || '-')}</td>
        <td class="p-2.5 font-mono text-white font-bold text-xs" data-label="TXID">${escapeHtml(tx.id)}</td>
        <td class="p-2.5 text-white font-semibold" data-label="Pembeli">${escapeHtml(tx.buyer)}</td>
        <td class="p-2.5 text-zinc-300 max-w-xs truncate" data-label="Item" title="${escapeHtml(items)}">${escapeHtml(items)}</td>
        <td class="p-2.5 font-bold text-emerald-400 font-mono" data-label="Total">$${Number(tx.total || 0).toLocaleString()}</td>
        <td class="p-2.5 text-xs font-semibold text-zinc-300" data-label="Status">${escapeHtml(tx.status)}</td>
      </tr>`;
  }).join('') : `<tr><td colspan="6" class="p-5 text-center text-zinc-500 italic">Tidak ada transaksi penjualan pada periode ini.</td></tr>`;

  const laundryRows = laundries.length ? laundries.map(j => `
    <tr class="border-b border-[#1e2230] last:border-0">
      <td class="p-2.5 font-mono text-[11px] text-zinc-400" data-label="Ref ID">${escapeHtml(j.id)}</td>
      <td class="p-2.5 text-white font-semibold" data-label="Pencuci">${escapeHtml(j.washer)}</td>
      <td class="p-2.5 text-red-400 font-mono" data-label="Uang Merah">$${Number(j.dirty || 0).toLocaleString()}</td>
      <td class="p-2.5 text-emerald-400 font-mono font-bold" data-label="Uang Bersih">$${Number(j.clean || 0).toLocaleString()}</td>
      <td class="p-2.5 text-xs text-zinc-300" data-label="Status">${escapeHtml(j.status)}</td>
    </tr>`).join('') : `<tr><td colspan="5" class="p-5 text-center text-zinc-500 italic">Tidak ada catatan laundry pada periode ini.</td></tr>`;

  const modal = document.createElement('div');
  modal.id = 'archive-detail-modal';
  modal.className = 'fixed inset-0 z-[1050] bg-black/85 backdrop-blur-md overflow-y-auto p-4';
  modal.innerHTML = `
    <div class="min-h-full flex items-center justify-center">
      <div class="w-full max-w-5xl bg-[#0e1017] border border-[#1e2230] rounded-2xl shadow-2xl p-5 sm:p-6 relative flex flex-col max-h-[90dvh]">
        <div class="flex items-start justify-between gap-3 border-b border-[#1e2230] pb-4 mb-4 shrink-0">
          <div>
            <span class="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">${escapeHtml(arc.periodType)}</span>
            <h3 class="text-base sm:text-lg font-bold text-white mt-1.5">${escapeHtml(arc.periodLabel)}</h3>
            <p class="text-[11px] text-zinc-400">ID: ${escapeHtml(arc.id)} • Ditutup ${escapeHtml(dt)} oleh ${escapeHtml(arc.archivedBy || 'MODERATOR')}</p>
          </div>
          <button onclick="document.getElementById('archive-detail-modal').remove()" class="p-1.5 rounded-lg bg-[#131622] text-zinc-400 hover:bg-red-600 hover:text-white transition"><i data-lucide="x" class="w-5 h-5"></i></button>
        </div>

        <div class="overflow-y-auto flex-1 space-y-5 pr-1 scrollbar-thin">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div class="bg-[#131622] p-3 rounded-xl border border-[#1e2230]"><span class="text-[10px] text-zinc-500 uppercase block">Saldo Akhir</span><span class="text-lg font-bold font-tech text-emerald-400">$${Number(sum.vaultBalance || 0).toLocaleString()}</span></div>
            <div class="bg-[#131622] p-3 rounded-xl border border-[#1e2230]"><span class="text-[10px] text-zinc-500 uppercase block">Total Penjualan</span><span class="text-lg font-bold font-tech text-amber-400">$${Number(sum.totalInflow || 0).toLocaleString()}</span></div>
            <div class="bg-[#131622] p-3 rounded-xl border border-[#1e2230]"><span class="text-[10px] text-zinc-500 uppercase block">Order Selesai / Tolak</span><span class="text-lg font-bold font-tech text-white">${Number(sum.completedOrders || 0)} / ${Number(sum.rejectedOrders || 0)}</span></div>
            <div class="bg-[#131622] p-3 rounded-xl border border-[#1e2230]"><span class="text-[10px] text-zinc-500 uppercase block">Laundry Cleared</span><span class="text-lg font-bold font-tech text-cyan-400">$${Number(sum.laundryClearedTotal || 0).toLocaleString()}</span></div>
          </div>

          <div>
            <h4 class="text-xs font-bold uppercase text-white mb-2">Rincian Penjualan & Transaksi (${txs.length})</h4>
            <div class="overflow-x-auto border border-[#1e2230] rounded-xl bg-[#131622]">
              <table class="responsive-card-table w-full text-left text-xs">
                <thead class="bg-[#0e1017] text-zinc-500 uppercase text-[10px] border-b border-[#1e2230]">
                  <tr><th class="p-2.5">Waktu</th><th class="p-2.5">TXID</th><th class="p-2.5">Pembeli</th><th class="p-2.5">Item</th><th class="p-2.5">Total</th><th class="p-2.5">Status</th></tr>
                </thead>
                <tbody>${txRows}</tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 class="text-xs font-bold uppercase text-white mb-2">Catatan Money Laundry (${laundries.length})</h4>
            <div class="overflow-x-auto border border-[#1e2230] rounded-xl bg-[#131622]">
              <table class="responsive-card-table w-full text-left text-xs">
                <thead class="bg-[#0e1017] text-zinc-500 uppercase text-[10px] border-b border-[#1e2230]">
                  <tr><th class="p-2.5">Ref ID</th><th class="p-2.5">Pencuci</th><th class="p-2.5">Uang Merah</th><th class="p-2.5">Uang Bersih</th><th class="p-2.5">Status</th></tr>
                </thead>
                <tbody>${laundryRows}</tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-[#1e2230] flex flex-wrap justify-end gap-2 shrink-0">
          <button onclick="exportArchiveCSV(${escapeHtml(JSON.stringify(arc.id))})" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"><i data-lucide="download" class="w-3.5 h-3.5"></i> Export CSV Periode Ini</button>
          <button onclick="document.getElementById('archive-detail-modal').remove()" class="px-5 py-2 bg-[#131622] hover:bg-[#1e2230] text-zinc-200 text-xs font-semibold rounded-xl border border-[#1e2230]">Tutup</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);
  scheduleIconsRefresh();
}

function exportArchiveCSV(archiveId) {
  const arc = (financeArchives || []).find(a => a && a.id === archiveId);
  if (!arc) return showToast('ERROR', 'Arsip tidak ditemukan.', 'error');
  const txs = toArraySafe(arc.transactions);
  const rows = txs.map(tx => [
    arc.periodLabel, arc.periodType, tx.time || '', tx.id || '', tx.buyer || '', tx.role || '',
    Array.isArray(tx.items) ? tx.items.map(i => `${i.name} x${i.qty}`).join('; ') : '',
    Number(tx.total) || 0, tx.status || '', tx.processed || ''
  ]);
  if (rows.length === 0) {
    rows.push([arc.periodLabel, arc.periodType, arc.archivedAt, arc.id, '-', '-', 'Ringkasan Saldo Akhir', Number(arc.summary?.vaultBalance || 0), 'ARCHIVED', arc.archivedBy || '']);
  }
  const slug = String(arc.periodLabel || arc.id).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  downloadCSV(`ton-arsip-${slug}.csv`, ['Periode', 'Tipe', 'Waktu', 'TXID', 'Pembeli', 'Rank', 'Item', 'Total ($)', 'Status', 'Otorisasi'], rows);
  showToast('EXPORT BERHASIL', `Laporan "${arc.periodLabel}" berhasil diunduh ke CSV.`, 'success');
}

function deleteFinanceArchive(archiveId) {
  if (!isTopAdmin(getUserRank())) return showToast('ACCESS DENIED', 'Hanya Moderator yang dapat menghapus arsip.', 'error');
  const arc = (financeArchives || []).find(a => a && a.id === archiveId);
  if (!arc) return;
  showCustomConfirm('HAPUS ARSIP KEUANGAN', `Hapus permanen arsip "${arc.periodLabel}"? Data arsip yang dihapus tidak bisa dikembalikan.`, () => {
    financeArchives = financeArchives.filter(a => a && a.id !== archiveId);
    syncNodes({ financeArchives });
    recordAuditLog('FINANCE_ARCHIVE_DELETED', `Arsip "${arc.periodLabel}" (${archiveId}) dihapus.`);
    renderFinanceArchives();
    showToast('ARSIP DIHAPUS', `Arsip "${arc.periodLabel}" berhasil dihapus.`, 'info');
  });
}

function triggerSystemReset() {
  if (!isDeveloper(getUserRank())) return showToast("ACCESS DENIED", "Fitur ini khusus Developer!", "error");
  showCustomConfirm("CONFIRMATION 1/2: SYSTEM RESET", "Riwayat transaksi, saldo kas, laundry, dan scrap akan dihapus. (Roster & Akun aman). Lanjutkan?", () => {
    setTimeout(() => {
      showCustomConfirm("FINAL CONFIRMATION 2/2", "Tindakan ini tidak dapat dibatalkan! Yakin lanjut?", async () => {
        adminTransactions = [];
        orgLeaderboard = [];
        metalScrapLogs = [];
        laundryData = [];
        vaultBalance = 0;
        await syncNodes({ adminTransactions, orgLeaderboard, metalScrapLogs, laundryData, vaultBalance });
        showToast("SYSTEM RESET", "Riwayat transaksi berhasil direset! Data Roster AMAN.", "success");
        setTimeout(() => location.reload(), 1200);
      });
    }, 250);
  });
}

function triggerFullSystemReset() {
  if (!isDeveloper(getUserRank())) return showToast('ACCESS DENIED', 'Khusus Developer.', 'error');
  showCustomConfirm('FACTORY RESET 1/2', 'Semua data aplikasi (akun, profil, inventory, transaksi, pesan, voucher, laundry) akan dihapus permanen. Lanjutkan?', () => {
    setTimeout(() => {
      showCustomConfirm('FACTORY RESET 2/2', 'TINDAKAN INI TIDAK DAPAT DIBATALKAN. Yakin hapus semua data cloud & lokal?', () => {
        localStorage.setItem('ton_factory_reset', 'true');
        Object.values(LOCAL_KEY_MAP).forEach(k => localStorage.removeItem(k));
        localStorage.removeItem('ton_global_state');
        localStorage.removeItem('ton_current_session');
        applyGlobalState(getEmptyAppState());

        const clearCloud = db ? db.ref('ton_global_state').remove() : Promise.resolve();
        clearCloud.then(() => {
          showToast('FACTORY RESET SELESAI', 'Seluruh data telah dihapus.', 'success');
          setTimeout(() => location.reload(), 1200);
        }).catch(() => {
          showToast('RESET GAGAL', 'Cache lokal dihapus, tetapi Firebase gagal dihapus.', 'error');
        });
      });
    }, 250);
  });
}
