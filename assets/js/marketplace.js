// ============================================================================
// 11. MARKETPLACE & CART SYSTEM
// ============================================================================
function renderMarketplace(category = 'all') {
  const grid = document.getElementById('product-grid');
  if (!grid) return;

  let filtered = (vaultInventory || []).filter(item => {
    if (!item) return false;
    const itemCat = String(item.cat || 'weapon').toLowerCase();
    if (category === 'all') return true;
    if (category === 'durgs') return itemCat === 'durgs' || itemCat === 'package';
    if (category === 'attachments') return itemCat === 'attachments' || itemCat.includes('attach');
    return itemCat === category;
  });

  if (window.tonMarketSearch) {
    filtered = filtered.filter(item => {
      const matchName = String(item.name || '').toLowerCase().includes(window.tonMarketSearch);
      const matchDesc = String(item.desc || '').toLowerCase().includes(window.tonMarketSearch);
      return matchName || matchDesc;
    });
  }

  filtered.sort((a, b) => {
    if (window.tonMarketSort === 'name_asc') return String(a.name || '').localeCompare(String(b.name || ''));
    if (window.tonMarketSort === 'price_desc') return (Number(b.price) || 0) - (Number(a.price) || 0);
    if (window.tonMarketSort === 'price_asc') return (Number(a.price) || 0) - (Number(b.price) || 0);
    return 0;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full py-12 text-center text-zinc-500 italic"><i data-lucide="package-open" class="w-8 h-8 mx-auto mb-2 opacity-30"></i>Item tidak ditemukan.</div>`;
    scheduleIconsRefresh();
    return;
  }

  grid.innerHTML = filtered.map(item => {
    const originalIdx = vaultInventory.indexOf(item);
    const badge = String(item.badge || 'NORMAL').toUpperCase();
    const isComingSoon = badge === 'COMING SOON' || badge === 'COMING_SOON';
    const isPreOrder = badge === 'PRE-ORDER';
    const stockNum = Number(item.stock) || 0;
    const isOOS = stockNum <= 0 && !isComingSoon && !isPreOrder;

    let cardBorder = 'border-[#1e2230] hover:border-red-500/50 bg-[#0e1017] shadow-sm';
    if (isComingSoon) cardBorder = 'border-emerald-500/60 bg-[#0e1017] shadow-[0_0_15px_rgba(16,185,129,0.12)]';
    else if (isPreOrder) cardBorder = 'border-purple-500/50 hover:border-purple-400 bg-[#0e1017]';
    else if (isOOS) cardBorder = 'border-red-900/60 opacity-60 bg-red-950/10';

    const imgStyle = isOOS ? 'grayscale opacity-40' : 'group-hover:scale-105 transition duration-300 drop-shadow-md';

    let badgeText = String(item.cat || 'ITEM').toUpperCase();
    let badgeStyle = 'bg-[#131622] border-[#1e2230] text-zinc-400';
    if (isComingSoon) { badgeText = 'COMING SOON'; badgeStyle = 'bg-pink-500/10 border-pink-500/30 text-pink-500 font-bold'; }
    else if (isPreOrder) { badgeText = 'PRE-ORDER'; badgeStyle = 'bg-purple-500/10 border-purple-500/30 text-purple-400 font-bold'; }
    else if (isOOS) { badgeText = 'OUT OF STOCK'; badgeStyle = 'bg-red-500/10 border-red-500/20 text-red-500'; }

    let priceHtml = `<span class="text-emerald-400 font-bold text-sm shrink-0">$${(Number(item.price) || 0).toLocaleString()}</span>`;
    if (isComingSoon) priceHtml = `<span class="text-zinc-600 font-bold tracking-widest text-xs uppercase shrink-0">LOCKED</span>`;
    else if (isPreOrder) priceHtml = `<span class="text-purple-400 font-bold text-sm shrink-0">$${(Number(item.price) || 0).toLocaleString()}</span>`;

    let actionBtn = '';
    if (isComingSoon) {
      actionBtn = `<div class="w-full pt-1"><button disabled class="w-full bg-[#131622] border border-[#1e2230] text-zinc-600 font-bold py-2 rounded-xl text-xs uppercase tracking-wider cursor-not-allowed">UNAVAILABLE</button></div>`;
    } else if (isOOS) {
      actionBtn = `<span class="text-[10px] font-bold text-red-500 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-lg">STOK KOSONG</span><button disabled class="bg-[#131622] text-zinc-600 font-bold px-3 py-1.5 rounded-xl text-xs cursor-not-allowed">KOSONG</button>`;
    } else if (isPreOrder) {
      actionBtn = `<span class="text-[10px] text-purple-400 flex items-center gap-1.5 font-medium"><span class="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse"></span> Slot (${stockNum})</span><button onclick="addToCartSimple(${originalIdx})" class="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-3 py-1.5 rounded-xl text-xs transition flex items-center gap-1.5 ml-auto"><i data-lucide="clock" class="w-3.5 h-3.5"></i> Pre-Order</button>`;
    } else {
      actionBtn = `<span class="text-[10px] text-zinc-400 flex items-center gap-1.5 font-medium"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Ready (${stockNum})</span><button onclick="addToCartSimple(${originalIdx})" class="bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-1.5 rounded-xl text-xs transition flex items-center gap-1.5 ml-auto"><i data-lucide="shopping-cart" class="w-3.5 h-3.5"></i> Buy</button>`;
    }

    const safeImg = escapeHtml(sanitizeImageUrl(item.img));
    const safeName = escapeHtml(item.name || 'Unnamed Item');
    const safeDesc = escapeHtml(item.desc || '');

    return `
      <div class="product-card w-full h-full border rounded-2xl p-4 flex flex-col justify-between group transition duration-200 ${cardBorder}">
        <div>
          <div class="h-40 sm:h-44 bg-[#131622] rounded-xl border border-[#1e2230] flex items-center justify-center overflow-hidden mb-3 p-3 relative">
            <img src="${safeImg}" alt="${safeName}" class="h-full object-contain ${imgStyle}" loading="lazy">
            <span class="absolute top-2.5 right-2.5 px-2 py-0.5 border rounded-lg text-[9px] font-bold uppercase backdrop-blur-sm ${badgeStyle}">${escapeHtml(badgeText)}</span>
          </div>
          <div class="flex justify-between items-start gap-2 mb-1">
            <h3 class="text-sm sm:text-base font-bold text-white transition tracking-wide group-hover:text-red-400 leading-snug">${safeName}</h3>
            ${priceHtml}
          </div>
          <p class="text-[11px] text-zinc-400 line-clamp-2 min-h-[32px]">${safeDesc}</p>
        </div>
        <div class="pt-3 border-t border-[#1e2230] mt-4 flex items-center justify-between gap-2">
          ${actionBtn}
        </div>
      </div>`;
  }).join('');

  scheduleIconsRefresh();
}

function filterProducts(category) {
  currentMarketplaceFilter = category;
  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.className = 'cat-btn bg-[#131622] text-zinc-400 hover:text-white font-semibold px-4 py-2 border border-[#1e2230] rounded-xl transition text-xs';
  });
  const active = Array.from(document.querySelectorAll('.cat-btn')).find(b => (b.getAttribute('onclick') || '').includes(`'${category}'`));
  if (active) active.className = 'cat-btn bg-red-600 text-white font-semibold px-4 py-2 rounded-xl transition shadow-sm text-xs';
  renderMarketplace(category);
}

function handleMarketplaceSearch(query) {
  window.tonMarketSearch = String(query || '').toLowerCase().trim();
  renderMarketplace(currentMarketplaceFilter);
}

function handleMarketplaceSort(sortVal) {
  window.tonMarketSort = sortVal;
  renderMarketplace(currentMarketplaceFilter);
}

function addToCartSimple(index) {
  if (isVaultLockdown && !isDonTier(getUserRank())) {
    showToast("VAULT LOCKDOWN", "Brangkas sedang DIKUNCI oleh Moderator! Transaksi dinonaktifkan.", "error");
    return;
  }
  if (blacklistedUsers.includes((currentLoggedInUser || '').toLowerCase())) {
    showToast("ACCOUNT FROZEN", "Akun Anda dibekukan (Blacklist)!", "error");
    return;
  }

  const item = vaultInventory[index];
  if (!item || Number(item.stock) <= 0) {
    showToast("OUT OF STOCK", "Barang ini sedang kosong!", "error");
    return;
  }
  if (isAssociate(getUserRank()) && item.restricted) {
    showToast("ACCESS DENIED", "Rank Associates hanya diizinkan membeli Amunisi, Vest & Attachments!", "error");
    return;
  }

  const existingIndex = userCart.findIndex(i => i.name === item.name);
  if (existingIndex > -1) {
    if (userCart[existingIndex].qty + 1 > item.stock) {
      showToast("STOK KURANG", `Maksimal pembelian untuk item ini adalah ${item.stock} unit!`, "error");
      return;
    }
    userCart[existingIndex].qty += 1;
  } else {
    userCart.push({ name: item.name, unitPrice: Number(item.price) || 0, qty: 1 });
  }

  renderCartPageUI();
  showToast("VAULT ARMORY", `Berhasil menambah 1x ${item.name} ke keranjang!`, "success");
}

function removeFromCart(index) { userCart.splice(index, 1); renderCartPageUI(); }

function clearCart() {
  if (userCart.length > 0) {
    showCustomConfirm("KOSONGKAN KERANJANG", "Kosongkan seluruh pesanan di keranjang belanja?", () => {
      userCart = [];
      appliedDiscount = 0;
      appliedPromoName = '';
      renderCartPageUI();
      showToast("CART CLEARED", "Keranjang berhasil dikosongkan.", "info");
    });
  }
}

function openCartDrawer() {
  const backdrop = document.getElementById('cart-drawer-backdrop');
  const drawer = document.getElementById('cart-drawer');
  if (backdrop && drawer) {
    backdrop.classList.remove('hidden');
    requestAnimationFrame(() => drawer.classList.remove('translate-x-full'));
    renderCartPageUI();
  }
}

function closeCartDrawer() {
  const backdrop = document.getElementById('cart-drawer-backdrop');
  const drawer = document.getElementById('cart-drawer');
  if (backdrop && drawer) {
    drawer.classList.add('translate-x-full');
    setTimeout(() => backdrop.classList.add('hidden'), 280);
  }
}

function changeCartItemQty(index, delta) {
  if (!userCart[index]) return;
  const itemObj = vaultInventory.find(i => i.name === userCart[index].name);
  const maxStk = itemObj ? Number(itemObj.stock) : 999;

  userCart[index].qty += delta;
  if (userCart[index].qty <= 0) {
    userCart.splice(index, 1);
  } else if (userCart[index].qty > maxStk) {
    userCart[index].qty = maxStk;
    showToast("STOK KURANG", `Maksimal stok untuk ${itemObj.name} adalah ${maxStk} unit!`, "error");
  }
  renderCartPageUI();
}

function setCartItemQty(index, newQty) {
  if (!userCart[index]) return;
  const itemObj = vaultInventory.find(i => i.name === userCart[index].name);
  const maxStk = itemObj ? Number(itemObj.stock) : 999;
  const val = parseInt(newQty, 10) || 1;
  if (val <= 0) userCart.splice(index, 1);
  else if (val > maxStk) {
    userCart[index].qty = maxStk;
    showToast("STOK KURANG", `Maksimal stok untuk ${itemObj.name} adalah ${maxStk} unit!`, "error");
  } else {
    userCart[index].qty = val;
  }
  renderCartPageUI();
}

function renderCartPageUI() {
  const totalQty = userCart.reduce((sum, item) => sum + item.qty, 0);

  const floatBadge = document.getElementById('floating-cart-badge');
  const floatTotal = document.getElementById('floating-cart-total');
  const sideBadge = document.getElementById('sidebar-cart-badge');
  const mobBadge = document.getElementById('mobile-cart-badge');

  if (floatBadge) floatBadge.textContent = totalQty;
  if (sideBadge) {
    sideBadge.textContent = totalQty;
    sideBadge.style.display = totalQty > 0 ? '' : 'none';
  }
  if (mobBadge) {
    mobBadge.textContent = totalQty;
    mobBadge.classList.toggle('hidden', totalQty === 0);
  }

  const subtotal = userCart.reduce((s, item) => s + item.unitPrice * item.qty, 0);
  const finalTotal = appliedDiscount > 0
    ? (appliedDiscount < 1 ? Math.round(subtotal - subtotal * appliedDiscount) : Math.max(0, subtotal - appliedDiscount))
    : subtotal;

  if (floatTotal) floatTotal.textContent = "$" + finalTotal.toLocaleString();

  const drawerItems = document.getElementById('drawer-cart-items');
  const drawerSubtotal = document.getElementById('drawer-subtotal');
  const drawerTotal = document.getElementById('drawer-cart-total');

  if (drawerSubtotal) drawerSubtotal.textContent = "$" + subtotal.toLocaleString();
  if (drawerTotal) drawerTotal.textContent = "$" + finalTotal.toLocaleString();
  if (!drawerItems) return;

  if (userCart.length === 0) {
    drawerItems.innerHTML = `
      <div class="flex flex-col items-center justify-center h-full text-center px-4 opacity-70 py-12">
        <div class="w-16 h-16 rounded-full bg-[#131622] border border-[#1e2230] flex items-center justify-center text-zinc-500 mb-4 shadow-inner">
          <i data-lucide="shopping-cart" class="w-7 h-7"></i>
        </div>
        <p class="text-sm font-bold text-white tracking-wide uppercase">Keranjang Kosong</p>
        <p class="text-[11px] text-zinc-500 mt-1">Pilih barang dari katalog persenjataan.</p>
      </div>`;
    scheduleIconsRefresh();
    return;
  }

  drawerItems.innerHTML = userCart.map((item, idx) => {
    const itemObj = vaultInventory.find(i => i.name === item.name);
    const maxStk = itemObj ? itemObj.stock : 999;
    return `
      <div class="group flex items-center justify-between bg-[#131622]/80 hover:bg-[#161a29] p-3.5 rounded-xl border border-[#1e2230] transition mb-2.5 gap-2">
        <div class="flex flex-col flex-grow min-w-0 pr-2">
          <h4 class="font-bold text-white text-[13px] truncate">${escapeHtml(item.name)}</h4>
          <span class="text-[10px] text-zinc-500 font-mono mt-0.5">$${item.unitPrice.toLocaleString()} / unit</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <div class="flex items-center bg-[#0e1017] border border-[#1e2230] rounded-lg p-0.5">
            <button onclick="changeCartItemQty(${idx}, -1)" class="w-6 h-6 rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white flex items-center justify-center"><i data-lucide="minus" class="w-3 h-3"></i></button>
            <input type="number" value="${item.qty}" min="1" max="${maxStk}" onchange="setCartItemQty(${idx}, this.value)" class="w-8 bg-transparent text-center font-bold text-white text-[11px] focus:outline-none p-0">
            <button onclick="changeCartItemQty(${idx}, 1)" class="w-6 h-6 rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white flex items-center justify-center"><i data-lucide="plus" class="w-3 h-3"></i></button>
          </div>
          <span class="font-bold text-emerald-400 text-xs font-mono min-w-[54px] text-right">$${(item.unitPrice * item.qty).toLocaleString()}</span>
          <button onclick="removeFromCart(${idx})" class="text-zinc-500 hover:text-red-400 p-1 rounded-lg hover:bg-red-500/10 transition" title="Hapus"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
        </div>
      </div>`;
  }).join('');

  scheduleIconsRefresh();
}

function applyPromoCode() {
  const codeElem = document.getElementById('promo-code-input');
  if (!codeElem) return;
  const code = codeElem.value.trim().toUpperCase();
  const userRank = getUserRank();

  if (!code) {
    if (appliedDiscount > 0) {
      appliedDiscount = 0; appliedPromoName = '';
      showToast("VOUCHER DIHAPUS", "Penggunaan voucher dibatalkan.", "info");
      renderCartPageUI();
    } else {
      showToast("WARNING", "Masukkan kode voucher terlebih dahulu!", "error");
    }
    return;
  }

  const v = syndVouchers.find(item => item && item.code === code);
  if (!v) {
    appliedDiscount = 0; appliedPromoName = ''; codeElem.value = '';
    showToast("VOUCHER DITOLAK", "Voucher tidak tersedia.", "error");
    renderCartPageUI();
    return;
  }
  if (v.expiresAt && Date.now() > v.expiresAt) {
    appliedDiscount = 0; appliedPromoName = ''; codeElem.value = '';
    showToast("VOUCHER EXPIRED", `Voucher ${code} sudah kadaluarsa!`, "error");
    renderCartPageUI();
    return;
  }
  if (!v.active) {
    appliedDiscount = 0; appliedPromoName = ''; codeElem.value = '';
    showToast("VOUCHER NON-AKTIF", `Voucher ${code} belum diaktifkan!`, "error");
    renderCartPageUI();
    return;
  }
  if (v.allowed === 'don_tier' && !isDonTier(userRank)) {
    appliedDiscount = 0; appliedPromoName = ''; codeElem.value = '';
    showToast("VOUCHER EKSKLUSIF", "Voucher ini khusus untuk rank petinggi!", "error");
    renderCartPageUI();
    return;
  }

  if (v.type === 'percent') {
    appliedDiscount = v.val / 100;
    appliedPromoName = `${v.code} (${v.val}%)`;
    showToast("VOUCHER AKTIF", `Diskon ${v.val}% diterapkan!`, "success");
  } else {
    appliedDiscount = v.val;
    appliedPromoName = `${v.code} ($${v.val.toLocaleString()})`;
    showToast("VOUCHER AKTIF", `Potongan $${v.val.toLocaleString()} diterapkan!`, "success");
  }
  renderCartPageUI();
}

let _isCheckingOut = false;
async function checkoutCart() {
  if (_isCheckingOut) return;
  if (isVaultLockdown && !isDonTier(getUserRank())) {
    showToast("VAULT LOCKDOWN", "Brangkas sedang DIKUNCI oleh Moderator!", "error");
    return;
  }
  if (!userCart || userCart.length === 0) {
    showToast("WARNING", "Keranjang kosong! Pilih barang terlebih dahulu.", "error");
    return;
  }

  // Validasi stok terbaru sebelum checkout
  for (const cartItem of userCart) {
    const inv = vaultInventory.find(i => i.name === cartItem.name);
    if (!inv || Number(inv.stock) < cartItem.qty) {
      showToast("STOK BERUBAH", `Stok ${cartItem.name} tidak mencukupi (tersisa ${inv ? inv.stock : 0}).`, "error");
      return;
    }
  }

  _isCheckingOut = true;
  Swal.fire({
    background: '#0e1017',
    showConfirmButton: false,
    allowOutsideClick: false,
    customClass: { popup: 'border border-[#1e2230] rounded-2xl' },
    html: `<div class="flex flex-col items-center p-4"><i data-lucide="loader-2" class="w-10 h-10 text-emerald-400 animate-spin mb-3"></i><h3 class="text-white font-bold text-base uppercase">Memproses Pesanan</h3><p class="text-zinc-400 text-xs">Menyinkronkan stok ke Firebase...</p></div>`,
    didOpen: () => scheduleIconsRefresh()
  });

  try {
    const orderId = "ORD-" + Math.random().toString(36).substring(2, 10).toUpperCase();
    const subtotal = userCart.reduce((s, i) => s + (Number(i.unitPrice) || 0) * (Number(i.qty) || 1), 0);
    let discountNominal = 0;
    let finalSpent = subtotal;

    if (appliedDiscount > 0) {
      if (appliedDiscount < 1) {
        discountNominal = Math.round(subtotal * appliedDiscount);
        finalSpent = subtotal - discountNominal;
      } else {
        discountNominal = appliedDiscount;
        finalSpent = Math.max(0, subtotal - appliedDiscount);
      }
    }

    const activeUser = currentLoggedInUser || "BUYER";
    const userRank = String(getUserRank()).toUpperCase();
    const icName = savedProfiles[activeUser.toLowerCase()]?.name || activeUser;

    const newTx = {
      id: orderId,
      buyer: activeUser,
      role: userRank,
      package: userCart.length === 1 ? userCart[0].name : `${userCart.length} Items`,
      qty: userCart.reduce((s, i) => s + (Number(i.qty) || 1), 0),
      total: finalSpent,
      subtotal,
      promoName: appliedPromoName || '',
      discountAmount: discountNominal,
      processed: "Pending",
      time: new Date().toLocaleString('en-US', { hour12: true }),
      waiting: "Just now",
      priority: finalSpent > 50000 ? "HIGH" : "MEDIUM",
      status: "Pending",
      items: JSON.parse(JSON.stringify(userCart)),
      icCharacterName: icName,
      paymentMethod: "MAZE BANK WIRE",
      serverTimestamp: Date.now()
    };

    // Kurangi stok secara atomik via Firebase transaction (anti overselling!)
    for (const cartItem of userCart) {
      const invIndex = vaultInventory.findIndex(i => i.name === cartItem.name);
      if (invIndex !== -1) {
        const invItem = vaultInventory[invIndex];
        const nextStock = Math.max(0, Number(invItem.stock) - Number(cartItem.qty));
        invItem.stock = nextStock;
        if (invItem.badge !== 'PRE-ORDER') {
          if (nextStock === 0) invItem.badge = 'OUT OF STOCK';
          else if (nextStock <= 5) invItem.badge = 'LOW';
        }
        if (db && isFirebaseSynced) {
          await db.ref(`ton_global_state/vaultInventory/${invIndex}/stock`).transaction(curr => {
            const c = Number(curr);
            if (isNaN(c)) return nextStock;
            return Math.max(0, c - Number(cartItem.qty));
          }).catch(() => {});
          await db.ref(`ton_global_state/vaultInventory/${invIndex}/badge`).set(invItem.badge).catch(() => {});
        }
      }
    }

    adminTransactions.unshift(newTx);
    _lastKnownTxIds.add(orderId);
    await syncNodes({ adminTransactions, vaultInventory });

    sendDiscordWebhook(ORDERS_WEBHOOK_URL, "PESANAN BARU MASUK", `Pesanan dari **${activeUser}** (${icName})`, [
      { name: "Order ID", value: orderId, inline: true },
      { name: "Total Payable", value: "$" + finalSpent.toLocaleString(), inline: true },
      { name: "Items", value: newTx.items.map(i => `${i.name} x${i.qty}`).join(', '), inline: false }
    ], 15844367);

    userCart = [];
    appliedDiscount = 0;
    appliedPromoName = '';
    const promoEl = document.getElementById('promo-code-input');
    if (promoEl) promoEl.value = '';

    renderCartPageUI();
    closeCartDrawer();
    renderActiveTabOnly();

    Swal.fire({
      background: '#0e1017',
      icon: 'success',
      title: '<span class="text-white">Pesanan Terkirim</span>',
      html: `<span class="text-zinc-400 text-sm">Order <b>${escapeHtml(orderId)}</b> berhasil dicatat secara real-time.</span>`,
      showConfirmButton: false,
      timer: 1600,
      customClass: { popup: 'border border-[#1e2230] rounded-2xl' }
    });
  } catch (err) {
    console.error("Checkout error:", err);
    Swal.fire({ background: '#0e1017', icon: 'error', title: '<span class="text-white">Gagal</span>', text: 'Terjadi kesalahan saat memproses pesanan.' });
  } finally {
    _isCheckingOut = false;
  }
}
