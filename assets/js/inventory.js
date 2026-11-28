// ============================================================================
// 14. VAULT INVENTORY MANAGEMENT
// ============================================================================
function filterVaultInventory(category) {
  activeInventoryFilter = category;
  document.querySelectorAll('#vault-inventory-filters button').forEach(btn => {
    btn.className = 'cat-btn-inv bg-[#131622] text-zinc-400 border border-[#1e2230] hover:text-white px-4 py-2 rounded-xl transition text-xs';
  });
  const activeBtn = document.getElementById('inv-btn-' + category);
  if (activeBtn) activeBtn.className = 'cat-btn-inv bg-red-600 text-white px-4 py-2 rounded-xl transition shadow-sm text-xs';
  renderVaultInventory();
}

function renderVaultInventory() {
  const grid = document.getElementById('vault-inventory-grid');
  if (!grid) return;

  const filteredItems = (vaultInventory || []).filter(item => {
    if (!item) return false;
    const itemCat = String(item.cat || 'weapon').toLowerCase();
    if (activeInventoryFilter === 'all') return true;
    return itemCat === activeInventoryFilter ||
      (activeInventoryFilter === 'durgs' && itemCat === 'package') ||
      (activeInventoryFilter === 'attachments' && itemCat.includes('attach'));
  });

  const totCount = document.getElementById('total-inventory-count');
  if (totCount) totCount.textContent = filteredItems.length;

  if (filteredItems.length === 0) {
    grid.innerHTML = `<div class="col-span-full py-12 text-center text-zinc-500 italic">Data inventaris kosong.</div>`;
    return;
  }

  const isWritable = isBisnisTier(getUserRank());

  grid.innerHTML = filteredItems.map(item => {
    const originalIdx = vaultInventory.indexOf(item);
    const badge = String(item.badge || 'NORMAL').toUpperCase();
    let badgeStyle = 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
    if (badge === 'COMING SOON') badgeStyle = 'bg-pink-500/10 text-pink-500 border border-pink-500/30 font-bold';
    else if (badge === 'PRE-ORDER') badgeStyle = 'bg-purple-500/10 text-purple-400 border border-purple-500/30 font-bold';
    else if (badge === 'OUT OF STOCK') badgeStyle = 'bg-red-500/10 text-red-500 border border-red-500/20';
    else if (badge === 'LOW') badgeStyle = 'bg-amber-500/10 text-amber-400 border border-amber-500/20';

    const stockBtns = isWritable ? `
      <button onclick="changeStock(${originalIdx}, -1)" class="w-7 h-7 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 flex items-center justify-center font-bold">-</button>
      <button onclick="changeStock(${originalIdx}, 1)" class="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold">+</button>
      <button onclick="openEditItemModal(${originalIdx})" class="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center"><i data-lucide="edit-3" class="w-3.5 h-3.5"></i></button>
      <button onclick="deleteInventoryItem(${originalIdx})" class="w-7 h-7 rounded-lg bg-[#131622] text-zinc-400 hover:bg-red-600 hover:text-white flex items-center justify-center border border-[#1e2230]"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>` : '';

    return `
      <div class="bg-[#0e1017] border border-[#1e2230] rounded-2xl p-4 sm:p-5 flex flex-col justify-between hover:border-zinc-500 transition shadow-sm">
        <div>
          <div class="h-36 bg-[#131622] rounded-xl border border-[#1e2230] flex items-center justify-center overflow-hidden mb-4 p-3 relative group">
            <img src="${escapeHtml(sanitizeImageUrl(item.img))}" alt="${escapeHtml(item.name)}" class="h-full object-contain group-hover:scale-105 transition duration-300" loading="lazy">
          </div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <h3 class="font-bold text-white text-sm sm:text-base truncate">${escapeHtml(item.name)}</h3>
            <span class="px-2 py-0.5 text-[9px] font-bold rounded-full uppercase shrink-0 ${badgeStyle}">${escapeHtml(badge)}</span>
          </div>
          <p class="text-xs text-zinc-400 line-clamp-2 min-h-[32px]">${escapeHtml(item.desc || '')}</p>
        </div>
        <div class="border-t border-[#1e2230] pt-3 mt-4 space-y-3">
          <div class="w-full bg-[#131622]/60 p-2.5 rounded-xl border border-[#1e2230]">
            <span class="text-[10px] text-zinc-500 block uppercase font-semibold">Selling / Base Price</span>
            <div class="flex items-baseline gap-1.5 mt-0.5">
              <span class="text-lg font-bold font-tech text-amber-400">$${Number(item.price || 0).toLocaleString()}</span>
              <span class="text-xs text-zinc-500 font-mono">($${Number(item.base || item.price || 0).toLocaleString()})</span>
            </div>
          </div>
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-1.5 bg-[#131622] px-2.5 py-1.5 rounded-xl border border-[#1e2230]">
              <span class="text-[10px] text-zinc-400 uppercase font-semibold">Stock:</span>
              <span class="text-sm font-bold text-white font-mono">${Number(item.stock || 0)}</span>
            </div>
            <div class="flex items-center gap-1 ml-auto">${stockBtns}</div>
          </div>
        </div>
      </div>`;
  }).join('');

  scheduleIconsRefresh();
}

function changeStock(index, delta) {
  if (!isBisnisTier(getUserRank()) || !vaultInventory[index]) return;
  const item = vaultInventory[index];
  item.stock = Math.max(0, Number(item.stock || 0) + delta);
  if (item.badge !== 'PRE-ORDER' && item.badge !== 'COMING SOON') {
    item.badge = item.stock === 0 ? 'OUT OF STOCK' : (item.stock <= 5 ? 'LOW' : 'NORMAL');
  }
  syncNodes({ vaultInventory });
  renderVaultInventory();
}

function deleteInventoryItem(index) {
  if (!isBisnisTier(getUserRank()) || !vaultInventory[index]) {
    showToast("ACCESS DENIED", "Anda tidak memiliki izin menghapus item!", "error");
    return;
  }
  const itemName = vaultInventory[index].name;
  showCustomConfirm("DELETE ITEM", `Hapus permanen [${itemName}] dari katalog?`, () => {
    vaultInventory.splice(index, 1);
    syncNodes({ vaultInventory });
    renderVaultInventory();
    showToast("ITEM DELETED", `Item [${itemName}] telah dihapus!`, "error");
  });
}

function addNewInventoryItem() {
  if (!isBisnisTier(getUserRank())) {
    showToast("ACCESS DENIED", "Mode Read-Only tidak dapat menambah barang!", "error");
    return;
  }
  openAddItemModal();
}

function openAddItemModal() {
  const modal = document.getElementById('add-item-modal');
  if (!modal) return;
  ['new-item-name', 'new-item-price', 'new-item-base', 'new-item-img-url', 'new-item-desc'].forEach(id => {
    const el = document.getElementById(id); if (el) el.value = '';
  });
  const stk = document.getElementById('new-item-stock'); if (stk) stk.value = '10';
  const fileEl = document.getElementById('new-item-file'); if (fileEl) fileEl.value = '';
  window.tonUploadImgBase64 = '';
  modal.classList.remove('hidden');
  scheduleIconsRefresh();
}

function closeAddItemModal() { document.getElementById('add-item-modal')?.classList.add('hidden'); }

async function handleNewItemImageUpload(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  try {
    window.tonUploadImgBase64 = await compressImageFile(file, 420, 0.72);
    showToast("IMAGE READY", "Foto barang otomatis dikompres & siap disimpan!", "success");
  } catch (e) {
    showToast("UPLOAD GAGAL", e.message, "error");
  }
}

function submitNewItem() {
  const name = document.getElementById('new-item-name')?.value.trim();
  const cat = document.getElementById('new-item-cat')?.value || 'weapon';
  const price = parseInt(document.getElementById('new-item-price')?.value, 10) || 0;
  const base = parseInt(document.getElementById('new-item-base')?.value, 10) || price;
  let stock = parseInt(document.getElementById('new-item-stock')?.value, 10) || 0;
  const restricted = document.getElementById('new-item-restricted')?.value === 'true';
  const desc = document.getElementById('new-item-desc')?.value.trim() || 'Custom Syndicate Armory Item';
  const urlImg = document.getElementById('new-item-img-url')?.value.trim();
  const statusVal = document.getElementById('new-item-status')?.value || 'ready';
  const finalImg = window.tonUploadImgBase64 || urlImg;

  if (!name || price <= 0 || !finalImg) {
    showToast("WARNING", "Lengkapi Nama, Harga (>0), dan Foto barang!", "error");
    return;
  }

  let badgeVal = "NORMAL";
  if (statusVal === 'coming_soon') { badgeVal = "COMING SOON"; stock = 0; }
  else if (stock <= 0) badgeVal = "OUT OF STOCK";
  else if (statusVal === 'pre_order') badgeVal = "PRE-ORDER";
  else if (stock <= 5) badgeVal = "LOW";

  vaultInventory.unshift({ name, cat, badge: badgeVal, desc, price, base, stock, img: finalImg, restricted });
  syncNodes({ vaultInventory });
  renderActiveTabOnly();
  closeAddItemModal();
  showToast("ITEM ADDED", `${name} berhasil ditambahkan!`, "success");
}

function openEditItemModal(index) {
  if (!isBisnisTier(getUserRank())) {
    showToast("ACCESS DENIED", "Mode Read-Only tidak dapat mengedit barang!", "error");
    return;
  }
  const item = vaultInventory[index];
  if (!item) return;
  currentEditItemIndex = index;
  editItemUploadedBase64 = '';

  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  setVal('edit-item-name', item.name || '');
  setVal('edit-item-cat', item.cat || 'weapon');
  setVal('edit-item-price', item.price || 0);
  setVal('edit-item-base', item.base || 0);
  setVal('edit-item-stock', item.stock || 0);
  setVal('edit-item-restricted', String(Boolean(item.restricted)));
  setVal('edit-item-desc', item.desc || '');
  setVal('edit-item-img-url', '');
  const fileEl = document.getElementById('edit-item-file'); if (fileEl) fileEl.value = '';

  const statusSelect = document.getElementById('edit-item-status');
  if (statusSelect) {
    if (item.badge === 'COMING SOON') statusSelect.value = 'coming_soon';
    else if (item.badge === 'PRE-ORDER') statusSelect.value = 'pre_order';
    else statusSelect.value = 'ready';
  }

  document.getElementById('edit-item-modal')?.classList.remove('hidden');
  scheduleIconsRefresh();
}

function closeEditItemModal() {
  document.getElementById('edit-item-modal')?.classList.add('hidden');
  currentEditItemIndex = null;
}

async function handleEditItemImageUpload(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  try {
    editItemUploadedBase64 = await compressImageFile(file, 420, 0.72);
    showToast("IMAGE READY", "Foto baru otomatis dikompres & siap disimpan!", "success");
  } catch (e) {
    showToast("UPLOAD GAGAL", e.message, "error");
  }
}

function submitEditItem() {
  if (currentEditItemIndex === null || !vaultInventory[currentEditItemIndex]) return;
  const item = vaultInventory[currentEditItemIndex];
  const name = document.getElementById('edit-item-name')?.value.trim();
  const cat = document.getElementById('edit-item-cat')?.value || 'weapon';
  const price = parseInt(document.getElementById('edit-item-price')?.value, 10) || 0;
  const base = parseInt(document.getElementById('edit-item-base')?.value, 10) || price;
  let stock = parseInt(document.getElementById('edit-item-stock')?.value, 10) || 0;
  const restricted = document.getElementById('edit-item-restricted')?.value === 'true';
  const desc = document.getElementById('edit-item-desc')?.value.trim() || '';
  const urlImg = document.getElementById('edit-item-img-url')?.value.trim();
  const statusVal = document.getElementById('edit-item-status')?.value || 'ready';

  if (!name || price <= 0) {
    showToast("WARNING", "Nama dan harga jual wajib valid!", "error");
    return;
  }

  const finalImg = editItemUploadedBase64 || urlImg || item.img;
  let badgeVal = "NORMAL";
  if (statusVal === 'coming_soon') { badgeVal = "COMING SOON"; stock = 0; }
  else if (stock <= 0) badgeVal = "OUT OF STOCK";
  else if (statusVal === 'pre_order') badgeVal = "PRE-ORDER";
  else if (stock <= 5) badgeVal = "LOW";

  vaultInventory[currentEditItemIndex] = { name, cat, badge: badgeVal, desc, price, base, stock, img: finalImg, restricted };
  syncNodes({ vaultInventory });
  renderActiveTabOnly();
  closeEditItemModal();
  showToast("ITEM UPDATED", `Barang [${name}] diperbarui (${badgeVal})!`, "success");
}

// ============================================================================
// 16. STOCK PROOF (AUTO-COMPRESSED + PERSISTED TO FIREBASE!)
// ============================================================================
async function handleProofFileUpload(event) {
  if (!isBisnisTier(getUserRank())) {
    showToast("ACCESS DENIED", "Mode Read-Only tidak dapat mengunggah bukti!", "error");
    return;
  }
  const files = Array.from(event.target?.files || []);
  if (files.length === 0) return;

  if (uploadedProofThumbnails.length + files.length > 10) {
    showToast("WARNING", "Maksimal total lampiran adalah 10 foto!", "error");
    return;
  }

  let added = 0;
  for (const file of files) {
    try {
      const compressed = await compressImageFile(file, 720, 0.70);
      uploadedProofThumbnails.push(compressed);
      added++;
    } catch (e) {}
  }
  if (event.target) event.target.value = '';
  renderProofThumbnails();
  if (added > 0) showToast("UPLOAD SUKSES", `${added} foto dikompres & siap dikirim!`, "success");
}

function renderProofThumbnails() {
  const container = document.getElementById('proof-thumbnails-container');
  const countText = document.getElementById('proof-image-count-text');
  if (countText) countText.textContent = `${uploadedProofThumbnails.length} / 10 images selected`;
  if (!container) return;

  if (uploadedProofThumbnails.length === 0) {
    container.innerHTML = `<div class="col-span-full py-6 text-center text-zinc-500 italic"><i data-lucide="image-off" class="w-6 h-6 mx-auto mb-1 opacity-40"></i>Belum ada bukti gambar yang dipilih.</div>`;
    scheduleIconsRefresh();
    return;
  }

  container.innerHTML = uploadedProofThumbnails.map((url, idx) => `
    <div class="relative group h-20 bg-[#131622] rounded-xl border border-[#1e2230] overflow-hidden shadow-sm">
      <img src="${escapeHtml(sanitizeImageUrl(url))}" class="w-full h-full object-cover">
      <button onclick="removeProofThumbnail(${idx})" class="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center shadow text-[10px]">✕</button>
    </div>`).join('');
}

function promptAddProofUrl() {
  if (!isBisnisTier(getUserRank())) {
    showToast("ACCESS DENIED", "Mode Read-Only tidak dapat mengunggah bukti!", "error");
    return;
  }
  if (uploadedProofThumbnails.length >= 10) {
    showToast("WARNING", "Maksimal 10 gambar!", "error");
    return;
  }
  showCustomPrompt("TAMBAH URL GAMBAR", "Masukkan URL Gambar / Discord Attachment (https://...):", "", (url) => {
    const clean = String(url || '').trim();
    if (clean.startsWith('http://') || clean.startsWith('https://')) {
      uploadedProofThumbnails.push(clean);
      renderProofThumbnails();
      showToast("URL DITAMBAHKAN", "Gambar berhasil ditambahkan.", "success");
    } else if (clean) {
      showToast("URL TIDAK VALID", "URL harus diawali http:// atau https://", "error");
    }
  });
}

function removeProofThumbnail(idx) { uploadedProofThumbnails.splice(idx, 1); renderProofThumbnails(); }
function clearProofForm() {
  const el = document.getElementById('proof-details-input');
  if (el) el.value = '';
  uploadedProofThumbnails = [];
  renderProofThumbnails();
}

function submitStockProof() {
  if (!isBisnisTier(getUserRank())) return;
  const detailsElem = document.getElementById('proof-details-input');
  const details = detailsElem?.value.trim();
  if (!details) return showToast("WARNING", "Harap isi Verification Details terlebih dahulu!", "error");
  if (uploadedProofThumbnails.length === 0) return showToast("WARNING", "Tambahkan minimal 1 foto/URL bukti!", "error");

  const dateStr = new Date().toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
  const activeMember = (currentLoggedInUser || "ADMIN").toUpperCase();
  const attachedImages = [...uploadedProofThumbnails];

  stockProofLogs.unshift({
    member: activeMember,
    date: dateStr,
    details,
    proofCount: attachedImages.length,
    images: attachedImages,
    posted: true
  });
  // Batasi maksimal 40 log bukti agar Firebase tetap kencang
  if (stockProofLogs.length > 40) stockProofLogs = stockProofLogs.slice(0, 40);

  syncNodes({ stockProofLogs });

  const firstImage = attachedImages[0];
  const isBase64 = firstImage.startsWith('data:image');
  sendDiscordWebhook(
    VAULT_LOGS_WEBHOOK_URL,
    "🚨 VAULT STOCK PROOF VERIFIED & LOGGED",
    `Bukti verifikasi stok diunggah oleh **${activeMember}**!`,
    [
      { name: "📋 Details", value: `\`\`\`${details}\`\`\``, inline: false },
      { name: "👤 Logged By", value: activeMember, inline: true },
      { name: "🖼️ Proofs", value: `${attachedImages.length} Screenshots`, inline: true },
      { name: "⏰ Time", value: dateStr, inline: false }
    ],
    3447003,
    isBase64 ? null : firstImage,
    isBase64 ? attachedImages : []
  );

  clearProofForm();
  renderStockProofHistory();
  showToast("SUCCESS", "Bukti verifikasi tersimpan di cloud & terkirim ke Discord!", "success");
}

function renderStockProofHistory() {
  const table = document.getElementById('stock-proof-history-table');
  if (!table) return;
  if (stockProofLogs.length === 0) {
    table.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-zinc-500 italic">Belum ada catatan verifikasi stok.</td></tr>`;
    return;
  }

  table.innerHTML = stockProofLogs.map((log, idx) => `
    <tr class="hover:bg-white/[0.02] transition">
      <td class="p-3.5 font-bold text-white whitespace-nowrap">${escapeHtml(log.member)}</td>
      <td class="p-3.5 font-mono text-zinc-400 text-[11px] whitespace-nowrap">${escapeHtml(log.date)}</td>
      <td class="p-3.5 font-semibold text-blue-400">${escapeHtml(log.details)}</td>
      <td class="p-3.5 text-center">
        <button onclick="openProofViewerModal(${idx})" class="px-3 py-1 bg-blue-500/10 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-500/20 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1.5">
          <i data-lucide="eye" class="w-3.5 h-3.5"></i> Lihat (${log.proofCount || (log.images ? log.images.length : 1)})
        </button>
      </td>
      <td class="p-3.5 text-right whitespace-nowrap">
        <span class="px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-[10px] font-semibold uppercase">Sent to Discord</span>
      </td>
    </tr>`).join('');

  scheduleIconsRefresh();
}

function openProofViewerModal(index) {
  const log = stockProofLogs[index];
  if (!log || !Array.isArray(log.images) || log.images.length === 0) {
    return showToast("WARNING", "Tidak ada foto tersimpan pada log ini.", "error");
  }
  document.getElementById('proof-viewer-modal')?.remove();

  const modal = document.createElement('div');
  modal.id = 'proof-viewer-modal';
  modal.className = 'fixed inset-0 z-[1050] bg-black/85 backdrop-blur-md overflow-y-auto p-4';
  const imgsHtml = log.images.map((url, i) => `
    <div class="space-y-1">
      <span class="text-[10px] font-mono text-zinc-400">Lampiran #${i + 1}</span>
      <div class="bg-black rounded-lg border border-[#1e2230] overflow-hidden flex items-center justify-center max-h-[65dvh]">
        <img src="${escapeHtml(sanitizeImageUrl(url))}" class="max-w-full max-h-[65dvh] object-contain mx-auto" alt="Proof">
      </div>
    </div>`).join('');

  modal.innerHTML = `
    <div class="min-h-full flex items-center justify-center">
      <div class="w-full max-w-4xl bg-[#0e1017] border border-blue-500/50 rounded-2xl p-5 sm:p-6 relative flex flex-col max-h-[90dvh]">
        <div class="flex items-center justify-between border-b border-[#1e2230] pb-3 mb-4 shrink-0">
          <div>
            <h3 class="font-bold font-tech text-white uppercase text-base">VISUAL PROOF VIEWER</h3>
            <p class="text-[10px] text-zinc-400 font-mono">Uploaded by ${escapeHtml(log.member)} on ${escapeHtml(log.date)}</p>
          </div>
          <button onclick="document.getElementById('proof-viewer-modal').remove()" class="text-zinc-400 hover:text-white p-1.5 rounded-lg bg-[#131622] hover:bg-red-600 transition"><i data-lucide="x" class="w-5 h-5"></i></button>
        </div>
        <div class="text-xs text-blue-300 bg-blue-500/10 border border-blue-500/20 p-3 rounded-xl mb-4 shrink-0">
          <strong>Details:</strong> ${escapeHtml(log.details)}
        </div>
        <div class="overflow-y-auto space-y-4 pr-1 flex-1 scrollbar-thin">${imgsHtml}</div>
        <div class="mt-4 pt-3 border-t border-[#1e2230] flex justify-end shrink-0">
          <button onclick="document.getElementById('proof-viewer-modal').remove()" class="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase rounded-xl">Tutup</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);
  scheduleIconsRefresh();
}

// ============================================================================
// 17. METAL SCRAP & MONEY LAUNDRY
// ============================================================================
function renderMetalScrapLogs() {
  const table = document.getElementById('metal-scrap-table');
  if (!table) return;

  let totalIn = 0, totalOut = 0;
  metalScrapLogs.forEach(l => {
    if (!l) return;
    if (l.type === 'IN') totalIn += Number(l.qty) || 0;
    else totalOut += Number(l.qty) || 0;
  });

  const sEl = document.getElementById('scrap-total-stock');
  const iEl = document.getElementById('scrap-total-in');
  const oEl = document.getElementById('scrap-total-out');
  if (sEl) sEl.textContent = `${(totalIn - totalOut).toLocaleString()} unit`;
  if (iEl) iEl.textContent = `+${totalIn.toLocaleString()} unit`;
  if (oEl) oEl.textContent = `-${totalOut.toLocaleString()} unit`;

  if (metalScrapLogs.length === 0) {
    table.innerHTML = `<tr><td colspan="5" class="p-6 text-center text-zinc-500 italic">Belum ada catatan metal scrap.</td></tr>`;
    return;
  }

  table.innerHTML = metalScrapLogs.map(log => {
    const isIn = log.type === 'IN';
    const badge = isIn
      ? `<span class="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold text-[10px] rounded-full uppercase">PEMASUKAN (IN)</span>`
      : `<span class="px-2.5 py-0.5 bg-red-500/10 text-red-500 border border-red-500/20 font-bold text-[10px] rounded-full uppercase">PENGELUARAN (OUT)</span>`;
    return `
      <tr class="hover:bg-white/[0.02] transition">
        <td class="p-3.5 font-mono text-zinc-400 text-[11px] whitespace-nowrap" data-label="Waktu">${escapeHtml(log.time)}</td>
        <td class="p-3.5 whitespace-nowrap" data-label="Tipe">${badge}</td>
        <td class="p-3.5 font-bold text-sm ${isIn ? 'text-emerald-400' : 'text-red-500'}" data-label="Jumlah">${isIn ? '+' : '-'}${Number(log.qty || 0).toLocaleString()} unit</td>
        <td class="p-3.5 text-zinc-300 font-medium" data-label="Keterangan">${escapeHtml(log.reason)}</td>
        <td class="p-3.5 text-right font-bold text-white uppercase" data-label="Dicatat Oleh">${escapeHtml(log.user)}</td>
      </tr>`;
  }).join('');
}

function addScrapLog(type) {
  if (!isBisnisTier(getUserRank())) return;
  showCustomPrompt(
    type === 'IN' ? "Pemasukan Metal Scrap" : "Pengeluaran Metal Scrap",
    `Masukkan jumlah (unit) besi scrap yang ${type === 'IN' ? 'MASUK' : 'KELUAR'}:`,
    "100",
    (qtyStr) => {
      const qty = parseInt(qtyStr, 10);
      if (isNaN(qty) || qty <= 0) return showToast("WARNING", "Jumlah harus angka lebih dari 0!", "error");
      setTimeout(() => {
        showCustomPrompt(
          "Keterangan Alur Scrap",
          "Masukkan alasan atau keterangan material:",
          type === 'IN' ? "Hasil peleburan scrap" : "Bahan crafting senjata",
          async (reason) => {
            if (!reason || !reason.trim()) return;
            const timeStr = new Date().toLocaleString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
            const activeUser = (currentLoggedInUser || "ADMIN").toUpperCase();
            metalScrapLogs.unshift({ type, qty, reason: reason.trim(), time: timeStr, user: activeUser });
            await syncNodes({ metalScrapLogs });
            renderMetalScrapLogs();

            sendDiscordWebhook(METAL_SCRAP_WEBHOOK_URL, `🔩 METAL SCRAP LOG (${type === 'IN' ? 'IN' : 'OUT'})`, `Dicatat oleh **${activeUser}**`, [
              { name: "Tipe", value: type === 'IN' ? "🟢 Pemasukan (+IN)" : "🔴 Pengeluaran (-OUT)", inline: true },
              { name: "Qty", value: `${qty.toLocaleString()} Unit`, inline: true },
              { name: "Keterangan", value: reason.trim(), inline: false }
            ], type === 'IN' ? 3066993 : 15158332);

            showToast("SCRAP TERCATAT", `Log ${type} sebanyak ${qty.toLocaleString()} unit tersimpan.`, "success");
          }
        );
      }, 180);
    },
    'number'
  );
}

function calculateLaundry() {
  const dirtyAmt = parseFloat(document.getElementById('laundry-dirty-amount')?.value) || 0;
  const cut1 = parseFloat(document.getElementById('laundry-cut-1')?.value) || 0;
  const cut2 = parseFloat(document.getElementById('laundry-cut-2')?.value) || 0;
  const cleanInput = document.getElementById('laundry-clean-amount');
  if (!cleanInput) return;
  const after1 = dirtyAmt - (dirtyAmt * (cut1 / 100));
  const after2 = after1 - (after1 * (cut2 / 100));
  cleanInput.value = Math.max(0, Math.round(after2));
}

function submitLaundryJob() {
  if (!isBisnisTier(getUserRank())) {
    return showToast("ACCESS DENIED", "Hanya internal faksi yang berhak mengakses ini!", "error");
  }
  const dirtyInput = document.getElementById('laundry-dirty-amount');
  const cleanInput = document.getElementById('laundry-clean-amount');
  const washerInput = document.getElementById('laundry-washer-name');
  const dirtyAmt = parseInt(String(dirtyInput?.value || '').replace(/[^0-9]/g, ''), 10);
  const cleanAmt = parseInt(String(cleanInput?.value || '').replace(/[^0-9]/g, ''), 10);
  const washer = (washerInput?.value || '').trim();

  if (!dirtyAmt || !cleanAmt || !washer) {
    return showToast("WARNING", "Harap isi semua nominal dan nama pencuci!", "error");
  }

  const newJob = {
    id: "LND-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
    dirty: dirtyAmt,
    clean: cleanAmt,
    washer,
    status: 'WAITING',
    time: new Date().toLocaleTimeString('id-ID'),
    loggedBy: currentLoggedInUser || 'ADMIN'
  };

  laundryData.push(newJob);
  syncNodes({ laundryData });

  sendDiscordWebhook(LAUNDRY_WEBHOOK_URL, "🔴 LAUNDRY JOB SUBMITTED", `Uang merah diserahkan ke pencuci.`, [
    { name: "Ref ID", value: newJob.id, inline: true },
    { name: "Pencuci", value: washer, inline: true },
    { name: "Dicatat Oleh", value: newJob.loggedBy, inline: true },
    { name: "Uang Merah", value: `$${dirtyAmt.toLocaleString()}`, inline: true },
    { name: "Estimasi Bersih", value: `$${cleanAmt.toLocaleString()}`, inline: true }
  ], 16711680);

  if (dirtyInput) dirtyInput.value = '';
  if (washerInput) washerInput.value = '';
  if (cleanInput) cleanInput.value = '';
  renderLaundryTable();
  showToast("RECORDED", `Uang merah $${dirtyAmt.toLocaleString()} diserahkan ke ${washer}.`, "success");
}

function accLaundryJob(jobId) {
  if (!isBisnisTier(getUserRank())) return showToast("DENIED", "Read-only mode!", "error");
  const job = laundryData.find(j => j && j.id === jobId);
  if (!job || job.status !== 'WAITING') return;

  showCustomConfirm("ACC LAUNDRY", `Uang sudah bersih? $${Number(job.clean).toLocaleString()} akan masuk ke kas brangkas!`, async () => {
    const cleanVal = Number(job.clean) || 0;
    job.status = 'CLEARED';
    vaultBalance += cleanVal;

    if (db && isFirebaseSynced) {
      await db.ref('ton_global_state/vaultBalance').transaction(curr => (Number(curr) || 0) + cleanVal).catch(() => {});
    }
    await syncNodes({ laundryData });

    sendDiscordWebhook(LAUNDRY_WEBHOOK_URL, "🟢 LAUNDRY CLEARED", `Uang bersih masuk ke saldo Vault.`, [
      { name: "Ref ID", value: jobId, inline: true },
      { name: "Pencuci", value: job.washer, inline: true },
      { name: "Di-ACC Oleh", value: currentLoggedInUser || 'ADMIN', inline: true },
      { name: "Uang Masuk", value: `$${cleanVal.toLocaleString()}`, inline: true }
    ], 65280);

    renderLaundryTable();
    updateGlobalBadges();
    showToast("CLEARED", "Uang bersih berhasil masuk ke brangkas!", "success");
  });
}

function renderLaundryTable() {
  const tbody = document.getElementById('laundry-table-body');
  if (!tbody) return;
  if (laundryData.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-zinc-500 italic">Belum ada catatan pencucian uang.</td></tr>`;
    return;
  }

  const canAcc = isBisnisTier(getUserRank());
  tbody.innerHTML = [...laundryData].reverse().map(job => {
    const isWaiting = job.status === 'WAITING';
    const statBadge = isWaiting
      ? `<span class="px-2.5 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold rounded uppercase animate-pulse">WAITING</span>`
      : `<span class="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold rounded uppercase">CLEARED</span>`;
    const safeIdArg = escapeHtml(JSON.stringify(job.id));
    const actionBtn = isWaiting && canAcc
      ? `<button onclick="accLaundryJob(${safeIdArg})" class="px-3 py-1 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white border border-emerald-600/30 rounded text-xs font-bold transition">ACC CLEAR</button>`
      : `<span class="text-zinc-500 text-xs italic">${isWaiting ? 'Waiting' : 'Done'}</span>`;
    return `
      <tr class="border-b border-[#1e2230] hover:bg-[#161a29] transition">
        <td class="p-3.5 font-mono text-zinc-400 text-[11px]" data-label="Ref ID">${escapeHtml(job.id)}</td>
        <td class="p-3.5 font-semibold text-white" data-label="Pencuci">${escapeHtml(job.washer)}</td>
        <td class="p-3.5 font-bold text-red-400 font-mono" data-label="Uang Merah">$${Number(job.dirty || 0).toLocaleString()}</td>
        <td class="p-3.5 font-bold text-emerald-400 font-mono" data-label="Uang Bersih">$${Number(job.clean || 0).toLocaleString()}</td>
        <td class="p-3.5 text-zinc-400 text-xs" data-label="Dicatat Oleh">${escapeHtml(job.loggedBy)}</td>
        <td class="p-3.5" data-label="Status">${statBadge}</td>
        <td class="p-3.5 text-right" data-label="Aksi">${actionBtn}</td>
      </tr>`;
  }).join('');
}
