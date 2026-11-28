// ============================================================================
// 18. ROSTER, PROFILE & CHANGE PASSWORD
// ============================================================================
function switchCatalogTab(tabName) {
  currentCatalogTab = tabName;
  const dropdown = document.getElementById('catalog-filter-dropdown');
  if (dropdown && dropdown.value !== tabName) dropdown.value = tabName;
  renderTonCatalog();
}

function renderTonCatalog() {
  const tableBody = document.getElementById('ton-catalog-table');
  if (!tableBody) return;

  const searchQuery = (document.getElementById('roster-search-input')?.value || '').toLowerCase().trim();
  const tabLower = String(currentCatalogTab || 'All').toLowerCase().trim();

  const filteredUsers = Object.keys(savedProfiles).filter(user => {
    const profile = savedProfiles[user] || {};
    if (user.toLowerCase() === 'developer' || String(profile.job || '').toLowerCase() === 'developer') return false;
    if (!tabLower.includes('all')) {
      const grp = String(profile.groupType || 'Family').toLowerCase().trim();
      if (grp !== tabLower) return false;
    }
    if (searchQuery) {
      const hay = `${user} ${profile.name || ''} ${profile.job || ''} ${profile.groupType || ''}`.toLowerCase();
      if (!hay.includes(searchQuery)) return false;
    }
    return true;
  });

  const canModify = isDonTier(getUserRank());
  const thActions = document.getElementById('th-roster-actions');
  const noteAdmin = document.getElementById('roster-admin-note');
  if (thActions) thActions.style.display = canModify ? 'table-cell' : 'none';
  if (noteAdmin) noteAdmin.style.display = canModify ? 'inline' : 'none';

  if (filteredUsers.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="${canModify ? 4 : 3}" class="p-6 text-center text-zinc-500 italic">Tidak ada anggota ditemukan.</td></tr>`;
    return;
  }

  tableBody.innerHTML = filteredUsers.map((username, idx) => {
    const prof = savedProfiles[username] || {};
    const rankInputId = `catalog-rank-${idx}`;
    const groupSelectId = `catalog-group-${idx}`;
    const currentJob = prof.job || 'Soldiers';
    const currentGroup = prof.groupType || 'Family';
    const defaultAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`;
    const avatarUrl = sanitizeImageUrl(prof.avatar, defaultAvatar);
    const safeUserArg = escapeHtml(JSON.stringify(username));

    let groupCell = `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${currentGroup === 'Internal' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'}">${escapeHtml(currentGroup)}</span>`;
    let rankCell = `<span class="font-bold text-white">${escapeHtml(currentJob)}</span>`;
    let actionCell = '';

    if (canModify) {
      groupCell = `<select id="${groupSelectId}" class="bg-[#131622] border border-[#1e2230] text-white px-2 py-1 rounded-lg text-xs font-bold"><option value="Internal" ${currentGroup === 'Internal' ? 'selected' : ''}>Internal</option><option value="Family" ${currentGroup === 'Family' ? 'selected' : ''}>Family</option></select>`;
      rankCell = `<select id="${rankInputId}" class="w-full min-w-[130px] bg-[#131622] border border-[#1e2230] text-white px-2.5 py-1 rounded-lg text-xs font-bold">${RANK_OPTIONS.map(r => `<option value="${r}" ${currentJob === r ? 'selected' : ''}>${r}</option>`).join('')}</select>`;
      actionCell = `<td class="p-3.5 text-right whitespace-nowrap space-x-1.5"><button onclick="adminUpdateCatalogUser(${safeUserArg}, '${rankInputId}', '${groupSelectId}')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1 rounded-lg text-xs uppercase">Update</button><button onclick="adminDeleteUser(${safeUserArg})" class="bg-red-600 hover:bg-red-500 text-white font-bold px-2 py-1 rounded-lg text-xs"><i data-lucide="trash-2" class="w-3.5 h-3.5 inline"></i></button></td>`;
    }

    return `
      <tr class="hover:bg-white/[0.02] transition">
        <td class="p-3.5">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-full border border-[#1e2230] overflow-hidden shrink-0 bg-red-500/10">
              <img src="${escapeHtml(avatarUrl)}" onerror="this.src='${escapeHtml(defaultAvatar)}'" class="w-full h-full object-cover" loading="lazy">
            </div>
            <div>
              <p class="font-bold text-white text-xs">${escapeHtml(prof.name || username)}</p>
              <p class="font-mono text-[11px] text-zinc-500">${escapeHtml(username)}</p>
            </div>
          </div>
        </td>
        <td class="p-3.5">${groupCell}</td>
        <td class="p-3.5">${rankCell}</td>
        ${actionCell}
      </tr>`;
  }).join('');

  scheduleIconsRefresh();
}

function adminUpdateCatalogUser(targetUsername, rankInputId, groupSelectId) {
  if (!targetUsername || !isDonTier(getUserRank())) return;
  const newRank = document.getElementById(rankInputId)?.value || 'Soldiers';
  const newGroup = document.getElementById(groupSelectId)?.value || 'Family';
  const lowerTarget = targetUsername.toLowerCase();

  if (savedProfiles[lowerTarget]) {
    savedProfiles[lowerTarget].job = newRank;
    savedProfiles[lowerTarget].groupType = newGroup;
    savedProfiles[lowerTarget].lastUpdated = new Date().toISOString();
    syncSingleProfile(lowerTarget, savedProfiles[lowerTarget]);
  }
  if (customAccounts[lowerTarget]) {
    customAccounts[lowerTarget].rank = newRank;
    syncSingleAccount(lowerTarget, customAccounts[lowerTarget]);
  }

  renderTonCatalog();
  showToast("ROSTER UPDATED", `Data ${targetUsername} diperbarui jadi ${newRank}!`, "success");
}

function adminDeleteUser(targetUsername) {
  if (!isTopAdmin(getUserRank())) {
    return showToast("ACCESS DENIED", "Hanya Moderator yang berhak menghapus data member!", "error");
  }
  showCustomConfirm("REMOVE MEMBER", `Hapus permanen member ${targetUsername} dari sistem?`, () => {
    const lowerTarget = targetUsername.toLowerCase();
    const deletedName = savedProfiles[lowerTarget]?.name || targetUsername;
    const deletedRank = savedProfiles[lowerTarget]?.job || 'No Rank';
    delete savedProfiles[lowerTarget];
    delete savedProfiles[targetUsername];
    if (customAccounts[lowerTarget]) delete customAccounts[lowerTarget];
    try { localStorage.removeItem('ton_profile_backup_' + toFirebaseKey(lowerTarget)); } catch (e) {}

    syncNodes({ savedProfiles, customAccounts });
    renderTonCatalog();
    sendDiscordWebhook(PROFILE_WEBHOOK_URL, "🗑️ ROSTER MEMBER REMOVED", `Admin **${currentLoggedInUser || 'ADMIN'}** menghapus member dari roster.`, [
      { name: "Member", value: `**${targetUsername}**`, inline: true },
      { name: "IC Name", value: deletedName, inline: true },
      { name: "Last Rank", value: deletedRank, inline: true }
    ], 15158332);
    showToast("MEMBER DELETED", `Member [${targetUsername}] telah dihapus!`, "error");
  });
}

async function handleProfileImageUpload(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  try {
    icUploadedBase64 = await compressImageFile(file, 280, 0.72);
    updateUserAvatars(icUploadedBase64, currentLoggedInUser);

    // Auto-simpan foto profil ke profil aktif agar tidak hilang walau user langsung logout/tutup web!
    if (currentLoggedInUser) {
      const profileKey = currentLoggedInUser.toLowerCase();
      const existing = mergeProfileEntry(getUserProfileBackup(profileKey), savedProfiles[profileKey]) || {};
      const updatedProfile = {
        name: document.getElementById('ic-name')?.value.trim() || existing.name || currentLoggedInUser.toUpperCase(),
        phone: document.getElementById('ic-phone')?.value.trim() || existing.phone || '-',
        idcard: document.getElementById('ic-idcard')?.value.trim() || existing.idcard || ('TON-' + Math.floor(1000 + Math.random() * 9000)),
        job: existing.job || currentUserRole || 'Soldiers',
        groupType: existing.groupType || 'Family',
        ...existing,
        avatar: icUploadedBase64,
        lastUpdated: new Date().toISOString()
      };
      await syncSingleProfile(profileKey, updatedProfile);
      renderSavedAccounts();
    }

    if (event.target) event.target.value = '';
    showToast("FOTO TERSIMPAN", "Foto profil otomatis dikompres & disimpan permanen!", "success");
  } catch (e) {
    showToast("UPLOAD GAGAL", e.message, "error");
  }
}

function updateUserAvatars(customUrl, userName) {
  const activeName = userName || currentLoggedInUser || 'GUEST';
  const defaultAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(activeName)}`;
  const finalUrl = sanitizeImageUrl(customUrl, defaultAvatar);
  const profileImg = document.getElementById('profile-avatar-img');
  const sidebarImg = document.getElementById('sidebar-user-avatar');
  const sidebarInitials = document.getElementById('sidebar-user-initials');

  if (profileImg) { profileImg.src = finalUrl; profileImg.onerror = () => { profileImg.src = defaultAvatar; }; }
  if (sidebarImg && sidebarInitials) {
    sidebarImg.src = finalUrl;
    sidebarImg.classList.remove('hidden');
    sidebarInitials.classList.add('hidden');
    sidebarImg.onerror = () => { sidebarImg.src = defaultAvatar; sidebarImg.onerror = null; };
  }
}

function renderProfilePage() {
  const activeName = currentLoggedInUser || 'GUEST';
  const activeRole = getUserRank();
  const lowerKey = activeName.toLowerCase();

  // Pastikan selalu mengambil versi terbaru (termasuk backup lokal)
  const backup = getUserProfileBackup(lowerKey);
  if (backup) {
    savedProfiles[lowerKey] = mergeProfileEntry(backup, savedProfiles[lowerKey]);
  }
  const prof = savedProfiles[lowerKey] || { name: activeName.toUpperCase(), phone: '', idcard: '', job: activeRole, avatar: '' };

  const nameElem = document.getElementById('profile-name');
  const badgeElem = document.getElementById('profile-rank-badge');
  if (nameElem) nameElem.textContent = prof.name || activeName;
  if (badgeElem) badgeElem.textContent = (prof.job || activeRole).toUpperCase();

  // Tampilkan tombol Ganti Password jika terdaftar di customAccounts
  const pwdBtn = document.getElementById('change-pwd-btn-force');
  if (pwdBtn) pwdBtn.classList.toggle('hidden', !customAccounts[lowerKey]);

  updateUserAvatars(icUploadedBase64 || prof.avatar, activeName);

  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal('ic-name', prof.name || '');
  setVal('ic-phone', prof.phone || '');
  setVal('ic-idcard', prof.idcard || '');
  setVal('ic-avatar', (prof.avatar && prof.avatar.startsWith('data:image')) ? '' : (prof.avatar || ''));

  const icJob = document.getElementById('ic-job');
  const icJobLabel = document.getElementById('ic-job-label');
  if (icJob && icJobLabel) {
    icJob.value = prof.job || activeRole || 'Soldiers';
    if (!isDonTier(activeRole)) {
      icJob.disabled = true;
      icJob.classList.add('opacity-50', 'cursor-not-allowed');
      icJobLabel.innerHTML = 'Rank <span class="text-red-500 font-bold">(🔒 LOCKED BY ADMIN)</span>';
    } else {
      icJob.disabled = false;
      icJob.classList.remove('opacity-50', 'cursor-not-allowed');
      icJobLabel.innerHTML = 'Rank / Jabatan <span class="text-emerald-400 font-bold">(🔓 ADMIN ACCESS)</span>';
    }
  }
}

async function saveUserProfile() {
  const activeName = currentLoggedInUser || 'GUEST';
  const profileKey = activeName.toLowerCase();
  const existing = mergeProfileEntry(getUserProfileBackup(profileKey), savedProfiles[profileKey]) || {};

  const name = document.getElementById('ic-name')?.value.trim();
  const phone = document.getElementById('ic-phone')?.value.trim();
  const idcard = document.getElementById('ic-idcard')?.value.trim();
  const jobInput = document.getElementById('ic-job');
  const urlVal = document.getElementById('ic-avatar')?.value.trim() || '';

  if (!name || !phone || !idcard) {
    return showToast("WARNING", "Lengkapi Nama Karakter, Telepon, dan ID Card!", "error");
  }

  let validatedJob = existing.job || currentUserRole || 'Soldiers';
  if (isDonTier(getUserRank()) && jobInput && jobInput.value) validatedJob = jobInput.value;

  const finalAvatar = icUploadedBase64 || urlVal || existing.avatar || '';
  const updatedProfile = {
    ...existing,
    name,
    phone,
    idcard,
    job: validatedJob,
    avatar: finalAvatar,
    groupType: existing.groupType || 'Family',
    lastUpdated: new Date().toISOString()
  };

  await syncSingleProfile(profileKey, updatedProfile);

  // Sinkronkan juga rank di customAccounts & sesi aktif agar tidak berubah saat logout/login ulang
  if (customAccounts[profileKey] && customAccounts[profileKey].rank !== validatedJob) {
    customAccounts[profileKey].rank = validatedJob;
    await syncSingleAccount(profileKey, customAccounts[profileKey]);
  }
  if (currentLoggedInUser) {
    currentUserRole = validatedJob;
    setSafeStorage('ton_current_session', { role: currentUserRole, name: currentLoggedInUser });
    const dispName = document.getElementById('user-display-name');
    if (dispName) dispName.textContent = name.toUpperCase();
    updateRoleBadgeUI(currentUserRole);
    updateRBACUI();
  }

  updateUserAvatars(finalAvatar, activeName);
  renderSavedAccounts();
  renderProfilePage();

  const isBase64 = finalAvatar.startsWith('data:image');
  sendDiscordWebhook(
    PROFILE_WEBHOOK_URL,
    "NEW IN-CHARACTER (IC) PROFILE UPDATED",
    `Profil IC diperbarui oleh **${activeName}**`,
    [
      { name: "🪪 Akun", value: `**${activeName}** (${getUserRank().toUpperCase()})`, inline: false },
      { name: "👤 IC Name", value: name, inline: true },
      { name: "📞 Phone", value: phone, inline: true },
      { name: "🆔 ID Card", value: idcard, inline: true },
      { name: "💼 Rank", value: validatedJob, inline: true }
    ],
    3447003,
    isBase64 ? null : finalAvatar,
    isBase64 ? [finalAvatar] : []
  );

  icUploadedBase64 = '';
  showToast("PROFILE SAVED", "Data akun & foto profil tersimpan permanen!", "success");
}

function promptChangePasswordModal() {
  const activeName = (currentLoggedInUser || '').toLowerCase();
  if (!customAccounts[activeName]) {
    return showToast("AKSES DITOLAK", "Fitur ini khusus akun member (Roster).", "error");
  }
  showCustomPrompt("VERIFIKASI KEAMANAN (1/2)", "Masukkan Password LAMA Anda:", "", (oldPass) => {
    if (!oldPass) return;
    if (customAccounts[activeName].pass !== oldPass) {
      return showToast("GAGAL", "Password lama yang Anda masukkan SALAH!", "error");
    }
    setTimeout(() => {
      showCustomPrompt("UBAH PASSWORD (2/2)", "Masukkan Password BARU (Min. 4 karakter):", "", async (newPass) => {
        if (!newPass || newPass.length < 4) {
          return showToast("GAGAL", "Password minimal 4 karakter!", "error");
        }
        customAccounts[activeName].pass = newPass;
        await syncSingleAccount(activeName, customAccounts[activeName]);
        showToast("BERHASIL", "Password Anda berhasil diubah permanen!", "success");
      }, 'password');
    }, 200);
  }, 'password');
}
