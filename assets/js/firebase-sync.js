// ============================================================================
// 5. GRANULAR REAL-TIME FIREBASE SYNC ENGINE (ANTI-LAG & ANTI-OVERWRITE)
// ============================================================================
function updateConnectionBadge(status) {
  const badge = document.getElementById('firebase-status-badge');
  const dot = document.getElementById('firebase-status-dot');
  const text = document.getElementById('firebase-status-text');
  const mobDot = document.getElementById('mobile-sync-dot');
  const mobLabel = document.getElementById('mobile-sync-label');

  const states = {
    online: {
      badgeClass: 'px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full text-xs font-medium flex items-center gap-2',
      dotClass: 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse',
      mobDotClass: 'w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse',
      label: 'Live Sync'
    },
    syncing: {
      badgeClass: 'px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full text-xs font-medium flex items-center gap-2',
      dotClass: 'w-2 h-2 rounded-full bg-amber-400 animate-pulse',
      mobDotClass: 'w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse',
      label: 'Syncing...'
    },
    offline: {
      badgeClass: 'px-3 py-1.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full text-xs font-medium flex items-center gap-2',
      dotClass: 'w-2 h-2 rounded-full bg-red-500',
      mobDotClass: 'w-1.5 h-1.5 rounded-full bg-red-500',
      label: 'Offline Mode'
    }
  };

  const cfg = states[status] || states.offline;
  if (badge) badge.className = cfg.badgeClass;
  if (dot) dot.className = cfg.dotClass;
  if (text) text.textContent = cfg.label;
  if (mobDot) mobDot.className = cfg.mobDotClass;
  if (mobLabel) mobLabel.textContent = cfg.label;
}

// Simpan HANYA node yang berubah ke Firebase (tidak menimpa node lain!)
function syncNodes(partialUpdates) {
  if (!partialUpdates || typeof partialUpdates !== 'object') return Promise.resolve();
  persistLocalNodes(partialUpdates);

  if (!db) return Promise.resolve();
  if (!isFirebaseSynced) {
    console.warn("Menunggu sinkronisasi awal Firebase sebelum menulis.");
    return Promise.resolve();
  }

  return db.ref('ton_global_state').update(partialUpdates).catch(err => {
    console.error("Gagal sinkronisasi parsial ke Firebase:", err);
    if (err && err.code === 'PERMISSION_DENIED') {
      updateConnectionBadge('offline');
      showToast("SYNC DITOLAK", "Izin tulis Firebase ditolak (PERMISSION_DENIED). Cek Database Rules.", "error");
    }
  });
}

// Fallback kompatibilitas penuh (dipakai restore backup / system reset)
function saveAppData() {
  const allData = getFullStateObject();
  persistLocalState(allData);
  if (db && isFirebaseSynced) {
    return db.ref('ton_global_state').update(allData).catch(err => {
      console.error("Gagal menyimpan perubahan ke Firebase:", err);
    });
  }
  return Promise.resolve();
}

// Tulis spesifik 1 profil user (tidak menimpa profil user lain & langsung simpan lokal + backup!)
function syncSingleProfile(profileKey, profileData) {
  const safeKey = String(profileKey || '').toLowerCase();
  if (!safeKey || !profileData) return Promise.resolve();
  savedProfiles[safeKey] = profileData;
  window.savedProfiles = savedProfiles;
  persistLocalNodes({ savedProfiles });
  saveUserProfileBackup(safeKey, profileData);

  if (!db) return Promise.resolve();
  return db.ref('ton_global_state/savedProfiles/' + toFirebaseKey(safeKey)).set(profileData).catch(err => {
    console.warn("Gagal sinkronisasi profil ke Firebase (tetap aman di penyimpanan lokal):", err);
  });
}

// Tulis spesifik 1 akun login (password/rank) agar perubahan akun tidak hilang saat logout/reload
function syncSingleAccount(usernameKey, accountData) {
  const safeKey = String(usernameKey || '').toLowerCase();
  if (!safeKey || !accountData) return Promise.resolve();
  customAccounts[safeKey] = accountData;
  window.customAccounts = customAccounts;
  persistLocalNodes({ customAccounts });

  if (!db) return Promise.resolve();
  return db.ref('ton_global_state/customAccounts/' + toFirebaseKey(safeKey)).set(accountData).catch(err => {
    console.warn("Gagal sinkronisasi akun ke Firebase (tetap aman di penyimpanan lokal):", err);
  });
}

// Smart merge profil: pertahankan data & foto terbaru, jangan pernah menimpa foto dengan string kosong!
function mergeProfileEntry(localProf, cloudProf) {
  if (!localProf && !cloudProf) return null;
  if (!localProf) return { ...cloudProf };
  if (!cloudProf) return { ...localProf };

  const localTs = Date.parse(localProf.lastUpdated || '') || 0;
  const cloudTs = Date.parse(cloudProf.lastUpdated || '') || 0;
  const primary = localTs > cloudTs ? localProf : cloudProf;
  const secondary = localTs > cloudTs ? cloudProf : localProf;

  return {
    ...secondary,
    ...primary,
    name: primary.name || secondary.name || '',
    phone: primary.phone || secondary.phone || '',
    idcard: primary.idcard || secondary.idcard || '',
    job: primary.job || secondary.job || 'Soldiers',
    groupType: primary.groupType || secondary.groupType || 'Family',
    avatar: primary.avatar || secondary.avatar || '',
    lastUpdated: primary.lastUpdated || secondary.lastUpdated || ''
  };
}

function normalizeProfilesMap(rawProfiles, existingLocal = null) {
  const result = {};
  const addFrom = (source) => {
    if (!source || typeof source !== 'object') return;
    Object.keys(source).forEach(key => {
      const p = source[key];
      if (p && typeof p === 'object') {
        const lower = String(key).toLowerCase();
        result[lower] = mergeProfileEntry(result[lower], p);
      }
    });
  };

  addFrom(existingLocal);
  addFrom(rawProfiles);

  // Pulihkan backup per-user lokal bila lebih baru atau memiliki foto yang hilang di snapshot
  Object.keys(result).forEach(lower => {
    const backup = getUserProfileBackup(lower);
    if (backup) result[lower] = mergeProfileEntry(backup, result[lower]);
  });

  if (customAccounts) {
    Object.keys(customAccounts).forEach(acc => {
      const safeAcc = acc.toLowerCase();
      if (!safeAcc) return;
      const backup = getUserProfileBackup(safeAcc);
      if (!result[safeAcc]) {
        result[safeAcc] = backup || {
          name: acc.toUpperCase(),
          job: customAccounts[acc].rank || 'Soldiers',
          groupType: 'Family',
          phone: '0812-XXXX',
          idcard: 'TON-' + String(Math.abs(safeAcc.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 9000 + 1000),
          avatar: ''
        };
      } else if (backup) {
        result[safeAcc] = mergeProfileEntry(backup, result[safeAcc]);
      }
    });
  }
  return result;
}

function toArraySafe(val) {
  if (Array.isArray(val)) return val.filter(item => item !== null && item !== undefined);
  if (val && typeof val === 'object') return Object.values(val).filter(item => item !== null && item !== undefined);
  return [];
}

function initEmergencyAccounts() {
  if (!customAccounts || typeof customAccounts !== 'object') customAccounts = {};
  if (!savedProfiles || typeof savedProfiles !== 'object') savedProfiles = {};
  Object.keys(AKUN_MANUAL).forEach(user => {
    const data = AKUN_MANUAL[user];
    if (!customAccounts[user]) customAccounts[user] = { pass: data.pass, rank: data.rank };
    const existing = savedProfiles[user] || getUserProfileBackup(user);
    if (!existing) {
      savedProfiles[user] = {
        name: user.toUpperCase(),
        phone: '0812-9999',
        idcard: 'TON-9999',
        job: data.rank,
        avatar: '',
        groupType: data.divisi
      };
    } else {
      savedProfiles[user] = existing;
    }
  });
  window.customAccounts = customAccounts;
  window.savedProfiles = savedProfiles;
}

// PENTING: Hanya seed developer jika belum ada — JANGAN menimpa foto, profil, atau password yang sudah diedit!
function ensureDeveloperAccountSeed() {
  if (!customAccounts || typeof customAccounts !== 'object') customAccounts = {};
  if (!savedProfiles || typeof savedProfiles !== 'object') savedProfiles = {};

  if (!customAccounts.developer) {
    customAccounts.developer = { pass: 'dev123', rank: 'Developer' };
  } else {
    customAccounts.developer.rank = customAccounts.developer.rank || 'Developer';
  }

  const backupDev = getUserProfileBackup('developer');
  const existingDev = mergeProfileEntry(backupDev, savedProfiles.developer);
  savedProfiles.developer = {
    name: existingDev?.name || 'DEVELOPER',
    phone: existingDev?.phone || '0812-0000',
    idcard: existingDev?.idcard || 'TON-DEV-0001',
    job: existingDev?.job || 'Developer',
    avatar: existingDev?.avatar || '',
    groupType: existingDev?.groupType || 'Internal',
    ...(existingDev?.lastUpdated ? { lastUpdated: existingDev.lastUpdated } : {})
  };

  window.customAccounts = customAccounts;
  window.savedProfiles = savedProfiles;
}

// Recompute leaderboard dari adminTransactions (murni lokal, TANPA menulis balik ke Firebase!)
function recomputeLeaderboardLocal() {
  const map = new Map();
  (adminTransactions || []).forEach(tx => {
    if (tx && (tx.status === 'Released' || tx.status === 'Approved')) {
      const key = String(tx.buyer || 'UNKNOWN');
      const existing = map.get(key);
      if (existing) {
        existing.spent += Number(tx.total) || 0;
      } else {
        map.set(key, { name: key, role: tx.role || 'Soldiers', spent: Number(tx.total) || 0, top: false });
      }
    }
  });
  orgLeaderboard = Array.from(map.values()).sort((a, b) => b.spent - a.spent);
}

// Smart render: hanya update widget global + tab yang sedang dibuka user!
const _renderTimers = {};
function scheduleRender(key, fn, delay = 60) {
  clearTimeout(_renderTimers[key]);
  _renderTimers[key] = setTimeout(() => {
    try { fn(); } catch (err) { console.error(`Render error [${key}]:`, err); }
  }, delay);
}

function updateGlobalBadges() {
  const pendingCount = adminTransactions.filter(t => t && t.status === 'Pending').length;
  const waitingCount = adminTransactions.filter(t => t && t.status === 'Waiting Release').length;

  const sidePending = document.getElementById('sidebar-pending-badge');
  if (sidePending) sidePending.textContent = pendingCount;

  const mobDot = document.getElementById('mobile-pending-dot');
  if (mobDot) {
    if (pendingCount > 0 && canViewAdminPanel(getUserRank())) mobDot.classList.remove('hidden');
    else mobDot.classList.add('hidden');
  }

  document.querySelectorAll('#out-waiting-count, #sidebar-waiting-count, [data-waiting-count]').forEach(el => {
    el.textContent = waitingCount;
  });

  const balElem = document.getElementById('sidebar-vault-balance');
  if (balElem) balElem.textContent = "$" + Number(vaultBalance || 0).toLocaleString();

  const syncTime = document.getElementById('synced-time');
  if (syncTime) syncTime.textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function renderActiveTabOnly() {
  if (!currentLoggedInUser) return;
  updateGlobalBadges();
  switch (currentActiveTab) {
    case 'admin-dashboard': updateDashboardWidgetsOnly(); break;
    case 'weapon-shop': renderMarketplace(currentMarketplaceFilter); renderCartPageUI(); break;
    case 'my-orders': renderMyOrdersList(); break;
    case 'internal-board': renderInternalMessages(); break;
    case 'transaction-process': renderTxProcessTable(); break;
    case 'vault-stock': renderVaultInventory(); break;
    case 'release-outstanding': renderReleaseOutstanding(); break;
    case 'vault-history': renderVaultHistory(); break;
    case 'stock-proof': renderStockProofHistory(); break;
    case 'metal-scrap': renderMetalScrapLogs(); break;
    case 'the-old-norse': renderTonCatalog(); break;
    case 'profile': renderProfilePage(); break;
    case 'voucher-manager': renderVoucherManager(); break;
    case 'account-manager': renderCustomAccountsTable(); break;
    case 'blacklist-manager': renderBlacklistTable(); break;
    case 'backup-audit': renderAuditLog(); break;
    case 'laundry-section': renderLaundryTable(); break;
    case 'finance-archive': if (typeof renderFinanceArchives === 'function') renderFinanceArchives(); break;
  }
}

function applyGlobalState(data) {
  if (!data || typeof data !== 'object') return;
  adminTransactions = toArraySafe(data.adminTransactions);
  if (data.vaultInventory !== undefined) vaultInventory = toArraySafe(data.vaultInventory);
  vaultBalance = Number(data.vaultBalance) || 0;
  if (data.syndVouchers !== undefined) syndVouchers = toArraySafe(data.syndVouchers);
  metalScrapLogs = toArraySafe(data.metalScrapLogs);
  laundryData = toArraySafe(data.laundryData);
  financeArchives = toArraySafe(data.financeArchives);
  stockProofLogs = toArraySafe(data.stockProofLogs);
  auditLogs = toArraySafe(data.auditLogs);
  internalMessages = toArraySafe(data.internalMessages);
  isVaultLockdown = Boolean(data.isVaultLockdown);
  blacklistedUsers = toArraySafe(data.blacklistedUsers);
  customAccounts = data.customAccounts ? { ...defaultCustomAccounts, ...data.customAccounts } : { ...defaultCustomAccounts };
  savedProfiles = normalizeProfilesMap(data.savedProfiles);
  ensureDeveloperAccountSeed();
  recomputeLeaderboardLocal();
  checkAndApplyRankChanges();
}

let _lastKnownTxIds = new Set();
let _txInitialized = false;

function initCloudRealtimeSync() {
  if (!db) {
    updateConnectionBadge('offline');
    if (localStorage.getItem('ton_factory_reset') === 'true') {
      applyGlobalState(getEmptyAppState());
      localStorage.removeItem('ton_factory_reset');
    } else {
      const backup = getSafeStorage('ton_global_state');
      if (backup) applyGlobalState(backup);
    }
    isFirebaseSynced = true;
    renderActiveTabOnly();
    return;
  }

  updateConnectionBadge('syncing');

  // Monitor status koneksi Firebase secara real-time (.info/connected)
  db.ref('.info/connected').on('value', (snap) => {
    isFirebaseConnected = Boolean(snap.val());
    updateConnectionBadge(isFirebaseConnected ? 'online' : 'offline');
  });

  const stateRef = db.ref('ton_global_state');

  // Cek inisialisasi awal 1x (migrasi jika kosong atau factory reset)
  stateRef.once('value').then((snap) => {
    const exists = snap.exists();
    if (!exists) {
      if (localStorage.getItem('ton_factory_reset') === 'true') {
        const emptyState = getEmptyAppState();
        applyGlobalState(emptyState);
        persistLocalState(emptyState);
        stateRef.set(emptyState).then(() => localStorage.removeItem('ton_factory_reset')).catch(() => {});
      } else {
        const localState = getSafeStorage('ton_global_state') || getFullStateObject();
        applyGlobalState(localState);
        stateRef.set(localState).catch(() => {});
      }
    }
    isFirebaseSynced = true;
    attachGranularListeners(stateRef);
  }).catch((err) => {
    console.warn("Firebase initial read error:", err);
    isFirebaseSynced = true;
    updateConnectionBadge('offline');
    attachGranularListeners(stateRef);
  });
}

function attachGranularListeners(stateRef) {
  // 1. Transaksi (update dashboard, tx process, release, history, my-orders + notif live!)
  stateRef.child('adminTransactions').on('value', (snap) => {
    const incoming = toArraySafe(snap.val());
    if (_txInitialized && currentLoggedInUser) {
      const newPending = incoming.filter(tx =>
        tx && tx.status === 'Pending' && !_lastKnownTxIds.has(tx.id) &&
        String(tx.buyer || '').toLowerCase() !== currentLoggedInUser.toLowerCase()
      );
      if (newPending.length > 0 && canViewAdminPanel(getUserRank())) {
        if (typeof playNotificationSound === 'function') playNotificationSound('order');
        showToast("PESANAN BARU MASUK", `${newPending[0].buyer} mengirim pesanan ${newPending[0].id} ($${Number(newPending[0].total || 0).toLocaleString()})`, "info");
      }
    }
    _lastKnownTxIds = new Set(incoming.map(t => t && t.id).filter(Boolean));
    _txInitialized = true;

    adminTransactions = incoming;
    recomputeLeaderboardLocal();
    persistLocalNodes({ adminTransactions, orgLeaderboard });
    updateGlobalBadges();

    if (['admin-dashboard', 'transaction-process', 'release-outstanding', 'vault-history', 'my-orders'].includes(currentActiveTab)) {
      scheduleRender('tx', renderActiveTabOnly, 50);
    }
  });

  // 2. Inventory (update marketplace, vault stock, critical stock)
  stateRef.child('vaultInventory').on('value', (snap) => {
    const val = snap.val();
    if (val !== null) {
      vaultInventory = toArraySafe(val);
      persistLocalNodes({ vaultInventory });
    }
    if (['weapon-shop', 'vault-stock', 'admin-dashboard'].includes(currentActiveTab)) {
      scheduleRender('inv', renderActiveTabOnly, 50);
    }
  });

  // 3. Vault Balance
  stateRef.child('vaultBalance').on('value', (snap) => {
    vaultBalance = Number(snap.val()) || 0;
    persistLocalNodes({ vaultBalance });
    updateGlobalBadges();
  });

  // 4. Money Laundry
  stateRef.child('laundryData').on('value', (snap) => {
    laundryData = toArraySafe(snap.val());
    persistLocalNodes({ laundryData });
    if (currentActiveTab === 'laundry-section') scheduleRender('laundry', renderLaundryTable, 40);
  });

  // 5. Internal Message Board
  stateRef.child('internalMessages').on('value', (snap) => {
    internalMessages = toArraySafe(snap.val());
    persistLocalNodes({ internalMessages });
    if (currentActiveTab === 'internal-board') scheduleRender('msg', renderInternalMessages, 40);
  });

  // 6. Vouchers
  stateRef.child('syndVouchers').on('value', (snap) => {
    syndVouchers = toArraySafe(snap.val());
    persistLocalNodes({ syndVouchers });
    if (currentActiveTab === 'voucher-manager') scheduleRender('vouch', renderVoucherManager, 40);
  });

  // 7. Metal Scrap
  stateRef.child('metalScrapLogs').on('value', (snap) => {
    metalScrapLogs = toArraySafe(snap.val());
    persistLocalNodes({ metalScrapLogs });
    if (currentActiveTab === 'metal-scrap' || currentActiveTab === 'admin-dashboard') {
      scheduleRender('scrap', renderActiveTabOnly, 40);
    }
  });

  // 8. Stock Proof Logs (hanya download saat stockProofLogs berubah!)
  stateRef.child('stockProofLogs').on('value', (snap) => {
    stockProofLogs = toArraySafe(snap.val());
    persistLocalNodes({ stockProofLogs });
    if (currentActiveTab === 'stock-proof') scheduleRender('proof', renderStockProofHistory, 50);
  });

  // 9. Custom Accounts (merge aman: jangan hapus akun lokal jika cloud null)
  stateRef.child('customAccounts').on('value', (snap) => {
    const val = snap.val();
    if (val && typeof val === 'object') {
      customAccounts = { ...defaultCustomAccounts, ...customAccounts, ...val };
    }
    ensureDeveloperAccountSeed();
    persistLocalNodes({ customAccounts });
    checkAndApplyRankChanges();
    if (currentActiveTab === 'account-manager') scheduleRender('acc', renderCustomAccountsTable, 50);
  });

  // 10. Saved Profiles (merge aman per-user berdasarkan lastUpdated & backup foto)
  stateRef.child('savedProfiles').on('value', (snap) => {
    const val = snap.val();
    savedProfiles = normalizeProfilesMap(val, savedProfiles);
    ensureDeveloperAccountSeed();
    persistLocalNodes({ savedProfiles });
    checkAndApplyRankChanges();

    if (currentLoggedInUser) {
      const meProf = savedProfiles[currentLoggedInUser.toLowerCase()];
      if (meProf && typeof updateUserAvatars === 'function') {
        updateUserAvatars(meProf.avatar, currentLoggedInUser);
      }
      if (typeof renderSavedAccounts === 'function') renderSavedAccounts();
    }

    if (currentActiveTab === 'the-old-norse') scheduleRender('roster', renderTonCatalog, 50);
    if (currentActiveTab === 'profile') scheduleRender('prof', renderProfilePage, 50);
  });

  // 11. Lockdown Status
  stateRef.child('isVaultLockdown').on('value', (snap) => {
    isVaultLockdown = Boolean(snap.val());
    persistLocalNodes({ isVaultLockdown });
    updateLockdownUI();
  });

  // 12. Blacklist Users
  stateRef.child('blacklistedUsers').on('value', (snap) => {
    blacklistedUsers = toArraySafe(snap.val());
    persistLocalNodes({ blacklistedUsers });
    checkAndApplyRankChanges();
    if (currentActiveTab === 'blacklist-manager') scheduleRender('bl', renderBlacklistTable, 40);
  });

  // 13. Audit Logs
  stateRef.child('auditLogs').on('value', (snap) => {
    auditLogs = toArraySafe(snap.val());
    persistLocalNodes({ auditLogs });
    if (currentActiveTab === 'backup-audit') scheduleRender('audit', renderAuditLog, 50);
  });

  // 14. Finance Archives (Arsip Tutup Buku Keuangan Mingguan/Bulanan)
  stateRef.child('financeArchives').on('value', (snap) => {
    financeArchives = toArraySafe(snap.val());
    persistLocalNodes({ financeArchives });
    if (currentActiveTab === 'finance-archive' && typeof renderFinanceArchives === 'function') {
      scheduleRender('finarch', renderFinanceArchives, 50);
    }
  });
}

function refreshAllUIDisplays() {
  renderActiveTabOnly();
  updateLockdownUI();
}
