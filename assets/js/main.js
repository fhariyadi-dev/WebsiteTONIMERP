// ============================================================================
// 22. BOOTSTRAP ON DOM READY
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  if (typeof updateSoundToggleUI === 'function') updateSoundToggleUI();
  initEmergencyAccounts();
  ensureDeveloperAccountSeed();
  checkDiscordOAuthResponse();
  initCloudRealtimeSync();

  // Daftarkan PWA Service Worker secara aman (hanya di http/https)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const discordLoginBtn = document.getElementById('discord-login-btn');
  if (discordLoginBtn) discordLoginBtn.addEventListener('click', handleDiscordLogin);

  const promoInput = document.getElementById('promo-code-input');
  if (promoInput) {
    promoInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); applyPromoCode(); }
    });
  }

  // Tutup mobile sidebar jika layar diperbesar ke desktop
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 768) closeMobileSidebar();
  });

  const savedSession = getSafeStorage('ton_current_session');
  if (savedSession && savedSession.name && savedSession.role) {
    initSession(savedSession.role, savedSession.name, false);
  }

  scheduleIconsRefresh();
});
