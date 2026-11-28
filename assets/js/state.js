// ============================================================================
// 4. APPLICATION STATE & STORAGE HELPERS
// ============================================================================
function getSafeStorage(key) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch (e) {
    return null;
  }
}

function setSafeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn("Memori lokal browser penuh/terblokir untuk key:", key);
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[ch]));
}

function sanitizeImageUrl(url, fallback = '') {
  const s = String(url || '').trim();
  if (!s) return fallback;
  if (s.startsWith('http://') || s.startsWith('https://') || s.startsWith('data:image/')) return s;
  return fallback;
}

// Debounced Lucide Icon Renderer (Maksimal 1x per animation frame — anti lag!)
let _iconRafId = null;
function scheduleIconsRefresh() {
  if (typeof lucide === 'undefined') return;
  if (_iconRafId !== null) return;
  _iconRafId = requestAnimationFrame(() => {
    _iconRafId = null;
    try { lucide.createIcons(); } catch (e) {}
  });
}

// Kompresi gambar otomatis via Canvas (mencegah bloat di Firebase & localStorage)
function compressImageFile(file, maxDim = 480, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error("File tidak ditemukan"));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak didukung"));
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > maxDim) { height = Math.round((height * maxDim) / width); width = maxDim; }
        } else {
          if (height > maxDim) { width = Math.round((width * maxDim) / height); height = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

let currentLoggedInUser = '';
let currentUserRole = '';
let currentActiveTab = 'admin-dashboard';
let userCart = [];

let currentCatalogTab = 'All';
let activeInventoryFilter = 'all';
let currentMarketplaceFilter = 'all';
let appliedDiscount = 0;
let appliedPromoName = '';

let icUploadedBase64 = '';
let uploadedProofThumbnails = [];
let currentEditItemIndex = null;
let editItemUploadedBase64 = '';
window.tonUploadImgBase64 = '';
window.tonMarketSearch = '';
window.tonMarketSort = 'name_asc';

let activeTxStatusFilter = 'Pending';
let activeTxSearchQuery = '';
let activeTxSortOrder = 'newest';
let activeTxItemFilter = 'all';
let activeTxPage = 1;
let activeTxPerPage = 10;

// Helper key aman untuk Firebase RTDB (menghindari karakter terlarang . # $ [ ] /)
function toFirebaseKey(key) {
  return String(key || '').trim().toLowerCase().replace(/[.#$\[\]\/]/g, '_');
}

function getUserProfileBackup(username) {
  const key = toFirebaseKey(username);
  if (!key) return null;
  return getSafeStorage('ton_profile_backup_' + key);
}

function saveUserProfileBackup(username, profileData) {
  const key = toFirebaseKey(username);
  if (!key || !profileData || typeof profileData !== 'object') return;
  setSafeStorage('ton_profile_backup_' + key, profileData);
}

// State persisten lokal (langsung tampil instan sebelum cloud snapshot tiba)
let adminTransactions = getSafeStorage('ton_admin_transactions') || [];
let orgLeaderboard = getSafeStorage('ton_org_leaderboard') || [];
let vaultBalance = Number(getSafeStorage('ton_vault_balance')) || 0;
let stockProofLogs = getSafeStorage('ton_stock_proof_logs') || [];
let metalScrapLogs = getSafeStorage('ton_metal_scrap') || [];
let auditLogs = getSafeStorage('ton_audit_logs') || [];
let internalMessages = getSafeStorage('ton_internal_messages') || [];
let laundryData = getSafeStorage('ton_laundry_data') || [];
let financeArchives = getSafeStorage('ton_finance_archives') || [];
let isVaultLockdown = Boolean(getSafeStorage('ton_vault_lockdown'));
let blacklistedUsers = getSafeStorage('ton_blacklisted_users') || [];
let savedProfiles = getSafeStorage('ton_all_profiles') || {};
// PENTING: data tersimpan di browser HARUS menang di atas default agar edit password/rank tidak ter-reset!
let customAccounts = { ...defaultCustomAccounts, ...(getSafeStorage('ton_custom_accounts') || {}) };

const _savedInv = getSafeStorage('ton_vault_inventory');
let vaultInventory = (_savedInv && Array.isArray(_savedInv) && _savedInv.length > 0) ? _savedInv : defaultInventory.map(i => ({ ...i }));

const _savedVouch = getSafeStorage('ton_vouchers');
let syndVouchers = (_savedVouch && Array.isArray(_savedVouch)) ? _savedVouch : [];

const LOCAL_KEY_MAP = {
  adminTransactions: 'ton_admin_transactions',
  orgLeaderboard: 'ton_org_leaderboard',
  vaultInventory: 'ton_vault_inventory',
  vaultBalance: 'ton_vault_balance',
  syndVouchers: 'ton_vouchers',
  metalScrapLogs: 'ton_metal_scrap',
  customAccounts: 'ton_custom_accounts',
  stockProofLogs: 'ton_stock_proof_logs',
  auditLogs: 'ton_audit_logs',
  internalMessages: 'ton_internal_messages',
  isVaultLockdown: 'ton_vault_lockdown',
  blacklistedUsers: 'ton_blacklisted_users',
  savedProfiles: 'ton_all_profiles',
  laundryData: 'ton_laundry_data',
  financeArchives: 'ton_finance_archives'
};

function getFullStateObject() {
  return {
    adminTransactions: Array.isArray(adminTransactions) ? adminTransactions : [],
    orgLeaderboard: Array.isArray(orgLeaderboard) ? orgLeaderboard : [],
    vaultInventory: Array.isArray(vaultInventory) ? vaultInventory : [],
    vaultBalance: Number(vaultBalance) || 0,
    syndVouchers: Array.isArray(syndVouchers) ? syndVouchers : [],
    metalScrapLogs: Array.isArray(metalScrapLogs) ? metalScrapLogs : [],
    customAccounts: customAccounts || {},
    stockProofLogs: Array.isArray(stockProofLogs) ? stockProofLogs : [],
    auditLogs: Array.isArray(auditLogs) ? auditLogs : [],
    internalMessages: Array.isArray(internalMessages) ? internalMessages : [],
    isVaultLockdown: Boolean(isVaultLockdown),
    blacklistedUsers: Array.isArray(blacklistedUsers) ? blacklistedUsers : [],
    savedProfiles: savedProfiles || {},
    laundryData: Array.isArray(laundryData) ? laundryData : [],
    financeArchives: Array.isArray(financeArchives) ? financeArchives : []
  };
}

function getEmptyAppState() {
  return {
    adminTransactions: [],
    orgLeaderboard: [],
    vaultInventory: [],
    vaultBalance: 0,
    syndVouchers: [],
    metalScrapLogs: [],
    customAccounts: {},
    stockProofLogs: [],
    auditLogs: [],
    internalMessages: [],
    isVaultLockdown: false,
    blacklistedUsers: [],
    savedProfiles: {},
    laundryData: [],
    financeArchives: []
  };
}

function persistLocalNodes(partialObj) {
  Object.keys(partialObj).forEach(node => {
    const lsKey = LOCAL_KEY_MAP[node];
    if (lsKey) setSafeStorage(lsKey, partialObj[node]);
  });
}

function persistLocalState(allData) {
  persistLocalNodes(allData);
  setSafeStorage('ton_global_state', allData);
}
