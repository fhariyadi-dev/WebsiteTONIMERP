// ============================================================================
// 6. TOAST, CONFIRM & PROMPT MODALS
// ============================================================================
function showToast(title, message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  // Batasi maksimal 4 toast bersamaan agar tidak memenuhi layar HP
  while (container.children.length >= 4) {
    container.firstElementChild.remove();
  }

  const toast = document.createElement('div');
  const variant = ['error', 'warning', 'info'].includes(type) ? type : 'success';
  const iconNames = { error: 'circle-alert', warning: 'triangle-alert', info: 'info', success: 'circle-check' };
  toast.className = `ton-toast ton-toast-${variant}`;
  toast.setAttribute('role', variant === 'error' ? 'alert' : 'status');

  const iconWrap = document.createElement('span');
  iconWrap.className = 'ton-toast-icon';
  const icon = document.createElement('i');
  icon.setAttribute('data-lucide', iconNames[variant]);
  iconWrap.appendChild(icon);

  const content = document.createElement('div');
  content.className = 'ton-toast-content';
  const heading = document.createElement('h4');
  heading.textContent = title;
  const detail = document.createElement('p');
  detail.textContent = message;
  content.append(heading, detail);

  const progress = document.createElement('span');
  progress.className = 'ton-toast-progress';
  toast.append(iconWrap, content, progress);

  container.appendChild(toast);
  scheduleIconsRefresh();
  requestAnimationFrame(() => toast.classList.add('is-visible'));

  setTimeout(() => {
    toast.classList.remove('is-visible');
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 220);
  }, 4000);
}

let confirmCallback = null;
function showCustomConfirm(title, message, onYes) {
  const backdrop = document.getElementById('custom-confirm-backdrop');
  const box = document.getElementById('custom-confirm-box');
  const titleElem = document.getElementById('custom-confirm-title');
  const msgElem = document.getElementById('custom-confirm-message');
  const btnYes = document.getElementById('custom-confirm-btn-yes');

  if (!backdrop || !box || !btnYes) {
    if (confirm(message)) onYes();
    return;
  }

  titleElem.textContent = title || "KONFIRMASI TINDAKAN";
  msgElem.textContent = message || "Apakah Anda yakin ingin melanjutkan?";
  confirmCallback = onYes;

  btnYes.onclick = () => {
    closeCustomConfirm();
    if (typeof confirmCallback === 'function') confirmCallback();
  };

  backdrop.classList.remove('hidden');
  requestAnimationFrame(() => {
    box.classList.remove('scale-95', 'opacity-0');
    box.classList.add('scale-100', 'opacity-100');
  });
}

function closeCustomConfirm() {
  const backdrop = document.getElementById('custom-confirm-backdrop');
  const box = document.getElementById('custom-confirm-box');
  if (backdrop && box) {
    box.classList.remove('scale-100', 'opacity-100');
    box.classList.add('scale-95', 'opacity-0');
    setTimeout(() => backdrop.classList.add('hidden'), 180);
  }
}

let promptCallback = null;
function showCustomPrompt(title, message, defaultValue, onSubmitted, inputType = 'text') {
  const backdrop = document.getElementById('custom-prompt-backdrop');
  const titleElem = document.getElementById('custom-prompt-title');
  const msgElem = document.getElementById('custom-prompt-message');
  const inputElem = document.getElementById('custom-prompt-input');

  if (!backdrop || !inputElem) {
    const val = prompt(message, defaultValue);
    if (val !== null && typeof onSubmitted === 'function') onSubmitted(val);
    return;
  }

  titleElem.textContent = title || "INPUT DATA";
  msgElem.textContent = message || "Masukkan nilai:";
  inputElem.type = inputType || 'text';
  inputElem.value = defaultValue || "";
  promptCallback = onSubmitted;

  backdrop.classList.remove('hidden');
  setTimeout(() => { inputElem.focus(); inputElem.select(); }, 50);

  inputElem.onkeydown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); submitCustomPrompt(); }
    if (e.key === 'Escape') { e.preventDefault(); closeCustomPrompt(); }
  };
}

function closeCustomPrompt() {
  const backdrop = document.getElementById('custom-prompt-backdrop');
  const inputElem = document.getElementById('custom-prompt-input');
  if (inputElem) inputElem.type = 'text';
  if (backdrop) backdrop.classList.add('hidden');
  promptCallback = null;
}

function submitCustomPrompt() {
  const inputElem = document.getElementById('custom-prompt-input');
  const val = inputElem ? inputElem.value : "";
  const cb = promptCallback;
  closeCustomPrompt();
  if (typeof cb === 'function') cb(val);
}

// ============================================================================
// 10. NAVIGATION, SIDEBAR, MOBILE DRAWER & THEME
// ============================================================================
function toggleMenu(menuId, iconId) {
  const menu = document.getElementById(menuId);
  const icon = document.getElementById(iconId);
  if (menu) {
    menu.classList.toggle('hidden');
    if (icon) icon.classList.toggle('rotate-180');
  }
}

function toggleMobileSidebar() {
  const sidebar = document.getElementById('app-sidebar');
  const backdrop = document.getElementById('mobile-sidebar-backdrop');
  if (!sidebar || !backdrop) return;

  const isOpen = sidebar.classList.contains('mobile-open');
  if (isOpen) {
    closeMobileSidebar();
  } else {
    sidebar.classList.add('mobile-open');
    sidebar.classList.remove('-translate-x-full');
    backdrop.classList.remove('hidden');
    document.body.classList.add('mobile-drawer-open');
  }
}

function closeMobileSidebar() {
  const sidebar = document.getElementById('app-sidebar');
  const backdrop = document.getElementById('mobile-sidebar-backdrop');
  if (sidebar) {
    sidebar.classList.remove('mobile-open');
    sidebar.classList.add('-translate-x-full');
  }
  if (backdrop) backdrop.classList.add('hidden');
  document.body.classList.remove('mobile-drawer-open');
}

function getLucideIconForSubmenu(tabId) {
  const iconMap = {
    'weapon-shop': 'shopping-bag',
    'my-orders': 'clock',
    'admin-dashboard': 'layout-dashboard',
    'transaction-process': 'clipboard-list',
    'vault-stock': 'boxes',
    'release-outstanding': 'wallet-cards',
    'vault-history': 'history',
    'stock-proof': 'camera',
    'metal-scrap': 'cpu',
    'the-old-norse': 'users',
    'laundry-section': 'refresh-cw',
    'profile': 'user',
    'voucher-manager': 'ticket',
    'account-manager': 'key',
    'blacklist-manager': 'shield-alert',
    'finance-archive': 'archive',
    'backup-audit': 'database-backup',
    'internal-board': 'message-square'
  };
  return iconMap[tabId] || 'box';
}

function switchTab(tabId) {
  if (!isDeveloper(getUserRank()) && blacklistedUsers.includes((currentLoggedInUser || '').toLowerCase())) {
    logout();
    showToast("ACCOUNT FROZEN", "Sesi dihentikan! Akun Anda dibekukan.", "error");
    triggerBlockedModal();
    return;
  }

  const rank = getUserRank();
  const canView = canViewAdminPanel(rank);
  const adminOnlyTabs = ['transaction-process', 'vault-stock', 'release-outstanding', 'vault-history', 'stock-proof', 'metal-scrap', 'laundry-section'];

  if (adminOnlyTabs.includes(tabId) && !canView) {
    showToast("ACCESS DENIED", "Area Manajemen Vault bersifat rahasia!", "error");
    tabId = 'weapon-shop';
  }
  if (['voucher-manager', 'account-manager', 'blacklist-manager', 'finance-archive'].includes(tabId) && !isTopAdmin(rank)) {
    showToast("ACCESS DENIED", "Fitur ini eksklusif untuk Moderator!", "error");
    tabId = 'weapon-shop';
  }
  if (tabId === 'backup-audit' && !isDeveloper(rank)) {
    showToast("ACCESS DENIED", "Backup & Audit Log hanya dapat diakses Developer!", "error");
    tabId = 'weapon-shop';
  }

  currentActiveTab = tabId;

  // Update active nav button (desktop sidebar)
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const isTarget = btn.getAttribute('data-tab') === tabId;
    btn.classList.toggle('bg-white/10', isTarget);
    btn.classList.toggle('text-white', isTarget);
    btn.classList.toggle('font-bold', isTarget);
    if (!isTarget) {
      btn.classList.remove('bg-white/10', 'font-bold');
    }
  });

  // Update active mobile bottom nav
  document.querySelectorAll('.mobile-bottom-btn').forEach(btn => {
    btn.classList.toggle('is-active', btn.getAttribute('data-mobile-tab') === tabId);
  });

  // Toggle tab panels
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.add('hidden');
    panel.style.display = 'none';
  });

  const target = document.getElementById('tab-' + tabId);
  if (target) {
    target.classList.remove('hidden');
    target.style.display = 'block';
  }

  const titleMap = {
    'weapon-shop': ['Marketplace Armory', 'Pesan persenjataan dan selesaikan transaksi secara live.'],
    'my-orders': ['Processing Order', 'Status pemrosesan dan riwayat pesanan Anda.'],
    'admin-dashboard': ['Dashboard', 'Ringkasan identitas, rank, dan operasional vault The Old Norse.'],
    'transaction-process': ['Resident Order Processing', 'Tinjau, setujui, atau tolak pesanan masuk dari anggota.'],
    'vault-stock': ['Catalog Inventory', 'Kelola item inventaris, harga jual, dan pantau level stok.'],
    'release-outstanding': ['Release Held Balance', 'Kelola saldo tertahan sebelum dicairkan ke kas brangkas.'],
    'vault-history': ['Cash Flow History Archive', 'Riwayat lengkap transaksi pemasukan dan pengeluaran The Old Norse.'],
    'stock-proof': ['Upload Stock Photo Proof', 'Lampirkan screenshot inventaris untuk validasi log Discord.'],
    'metal-scrap': ['Metal Scrap Inventory', 'Catatan resmi pemasukan dan pengeluaran material scrap.'],
    'the-old-norse': ['List Roster The Old Norse', 'Daftar resmi anggota Internal dan Family The Old Norse.'],
    'laundry-section': ['Money Laundry', 'Pencatatan dan kalkulasi pencucian uang internal faksi.'],
    'profile': ['IC Character Profile', 'Kelola identitas karakter In-Character dan kata sandi akun.'],
    'voucher-manager': ['Syndicate Voucher Manager', 'Kelola kode promo dan kuota diskon persenjataan.'],
    'account-manager': ['Account Login Credentials', 'Buat dan kelola akun login custom untuk anggota & staf.'],
    'blacklist-manager': ['Account Blacklist Control', 'Kelola pembekuan akun yang melanggar aturan IC/OOC.'],
    'finance-archive': ['Arsip & Reset Keuangan', 'Tutup buku keuangan mingguan/bulanan dan simpan laporan periode sebelumnya secara terpisah.'],
    'backup-audit': ['Backup & Audit Log', 'Cadangkan data aplikasi dan pantau aktivitas sistem.'],
    'internal-board': ['Internal Message Board', 'Papan komunikasi internal untuk pengumuman dan koordinasi anggota.']
  };

  const info = titleMap[tabId] || [tabId.toUpperCase(), 'Dynamic Vault System'];
  const iconName = getLucideIconForSubmenu(tabId);
  const viewTitle = document.getElementById('view-title');
  const viewSub = document.getElementById('view-subtitle');
  const mobileTitle = document.getElementById('mobile-view-title');
  if (viewTitle) viewTitle.innerHTML = `<i data-lucide="${iconName}" class="w-5 h-5 text-amber-400 inline"></i> ${escapeHtml(info[0])}`;
  if (viewSub) viewSub.textContent = info[1];
  if (mobileTitle) mobileTitle.textContent = info[0];

  const floatCartBtn = document.getElementById('floating-cart-btn');
  if (floatCartBtn) floatCartBtn.style.display = tabId === 'weapon-shop' ? 'flex' : 'none';

  // Auto-isi form Stock Proof saat dibuka
  if (tabId === 'stock-proof') {
    const dateAuto = document.getElementById('proof-date-auto');
    const memberName = document.getElementById('proof-member-name');
    if (dateAuto) dateAuto.value = new Date().toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
    if (memberName) memberName.value = (currentLoggedInUser || 'ADMIN').toUpperCase();
    renderProofThumbnails();
  }

  // Render hanya tab yang dibuka
  renderActiveTabOnly();
  scheduleIconsRefresh();

  // Auto-close sidebar di HP & scroll ke atas
  if (window.innerWidth < 768) {
    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else {
    const mainEl = document.querySelector('#main-app > main');
    if (mainEl) mainEl.scrollTop = 0;
  }
}

function filterSidebarMenu(query) {
  const q = String(query || '').toLowerCase().trim();
  const nav = document.querySelector('#app-sidebar nav');
  if (!nav) return;

  const allButtons = nav.querySelectorAll('button');
  const dropdownMenus = nav.querySelectorAll('#menu-order, #menu-vault');

  if (!q) {
    allButtons.forEach(btn => btn.style.display = '');
    dropdownMenus.forEach(menu => menu.classList.add('hidden'));
    updateRBACUI();
    return;
  }

  allButtons.forEach(btn => {
    const rbacContainer = btn.closest('.admin-only, .mod-only, .developer-only, #nav-group-hq');
    if (rbacContainer && rbacContainer.classList.contains('hidden')) {
      btn.style.display = 'none';
      return;
    }
    const text = (btn.textContent || '').toLowerCase();
    if (text.includes(q)) {
      btn.style.display = 'flex';
      const parentDropdown = btn.closest('#menu-order, #menu-vault');
      if (parentDropdown) {
        parentDropdown.classList.remove('hidden');
        const parentToggle = nav.querySelector(`[onclick*="${parentDropdown.id}"]`);
        if (parentToggle) parentToggle.style.display = 'flex';
      }
    } else {
      btn.style.display = 'none';
    }
  });
}

function applyTheme(theme) {
  const htmlEl = document.documentElement;
  const safeTheme = theme === 'light' ? 'light' : 'dark';
  htmlEl.setAttribute('data-theme', safeTheme);
  htmlEl.classList.toggle('dark', safeTheme === 'dark');
  localStorage.setItem('theme', safeTheme);

  const themeIcon = document.getElementById('theme-icon');
  const themeText = document.getElementById('theme-text');
  if (themeIcon) themeIcon.textContent = safeTheme === 'light' ? '🌙' : '☀️';
  if (themeText) themeText.textContent = safeTheme === 'light' ? 'Dark Mode' : 'Light Mode';
}

function initThemeToggle() {
  applyTheme(localStorage.getItem('theme') || 'dark');
  const btn = document.getElementById('theme-toggle');
  if (btn && !btn.dataset.bound) {
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      applyTheme(current === 'light' ? 'dark' : 'light');
    });
  }
}

// Suara Notifikasi Ringan via Web Audio API (tanpa file audio eksternal)
let _audioCtx = null;
function isNotificationSoundEnabled() {
  return localStorage.getItem('ton_sound_enabled') !== 'false';
}

function updateSoundToggleUI() {
  const enabled = isNotificationSoundEnabled();
  document.querySelectorAll('[data-sound-toggle]').forEach(btn => {
    const icon = btn.querySelector('[data-lucide]');
    const label = btn.querySelector('[data-sound-label]');
    if (icon) icon.setAttribute('data-lucide', enabled ? 'volume-2' : 'volume-x');
    if (label) label.textContent = enabled ? 'Suara Aktif' : 'Suara Mati';
    btn.title = enabled ? 'Matikan suara notifikasi' : 'Aktifkan suara notifikasi';
    btn.classList.toggle('text-emerald-400', enabled);
    btn.classList.toggle('text-zinc-500', !enabled);
  });
  scheduleIconsRefresh();
}

function toggleNotificationSound() {
  const next = !isNotificationSoundEnabled();
  localStorage.setItem('ton_sound_enabled', String(next));
  updateSoundToggleUI();
  if (next) {
    playNotificationSound('info');
    showToast('SUARA AKTIF', 'Notifikasi suara real-time diaktifkan.', 'info');
  } else {
    showToast('SUARA DIMATIKAN', 'Notifikasi suara sementara dibisukan.', 'info');
  }
}

function playNotificationSound(kind = 'order') {
  if (!isNotificationSoundEnabled()) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!_audioCtx) _audioCtx = new AudioContextClass();
    if (_audioCtx.state === 'suspended') _audioCtx.resume().catch(() => {});

    const now = _audioCtx.currentTime;
    const notes = kind === 'order' ? [660, 880] : [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = _audioCtx.createOscillator();
      const gain = _audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.07, now + idx * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.22);
      osc.connect(gain);
      gain.connect(_audioCtx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.24);
    });
  } catch (e) {}
}
