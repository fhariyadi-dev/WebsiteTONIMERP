// ============================================================================
// 13. TRANSACTION PROCESSING & RELEASE OUTSTANDING
// ============================================================================
function filterTxStatus(status) {
  activeTxStatusFilter = status;
  activeTxPage = 1;
  document.querySelectorAll('[id^="tx-btn-"]').forEach(btn => {
    btn.className = "bg-[#131622] text-zinc-400 border border-[#1e2230] hover:text-white px-4 py-1.5 rounded-xl transition flex items-center gap-1.5";
  });
  const activeBtn = document.getElementById('tx-btn-' + status);
  if (activeBtn) activeBtn.className = "bg-amber-500 text-black font-semibold px-4 py-1.5 rounded-xl transition flex items-center gap-1.5 shadow-sm";
  renderTxProcessTable();
}

function handleTxSearch(q) { activeTxSearchQuery = String(q || '').toLowerCase().trim(); activeTxPage = 1; renderTxProcessTable(); }
function handleTxSort(v) { activeTxSortOrder = v; activeTxPage = 1; renderTxProcessTable(); }
function handleTxItemFilter(v) { activeTxItemFilter = v; activeTxPage = 1; renderTxProcessTable(); }
function handleTxPerPage(v) { activeTxPerPage = parseInt(v, 10) || 10; activeTxPage = 1; renderTxProcessTable(); }
function changeTxPage(delta) { activeTxPage += delta; renderTxProcessTable(); }

function getTxTimestamp(tx, fallbackIndex = 0) {
  if (tx && tx.serverTimestamp) return Number(tx.serverTimestamp);
  if (tx && tx.time) {
    const parsed = Date.parse(tx.time);
    if (!isNaN(parsed)) return parsed;
  }
  return -fallbackIndex;
}

function calculateWaitingDuration(tx) {
  const ts = tx?.serverTimestamp || (tx?.time ? Date.parse(tx.time) : NaN);
  if (!ts || isNaN(ts)) return tx?.waiting || "Just now";
  const diffMins = Math.floor((Date.now() - ts) / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffHours / 24)}d ago`;
}

function renderTxProcessTable(isRefresh = false) {
  const table = document.getElementById('transaction-process-table');
  if (!table) return;
  if (isRefresh) {
    const el = document.getElementById('tx-refreshed-time');
    if (el) el.textContent = new Date().toLocaleTimeString('id-ID');
  }

  const counts = { Pending: 0, "Waiting Release": 0, Released: 0, Approved: 0, Rejected: 0 };
  adminTransactions.forEach(tx => {
    if (tx && counts[tx.status] !== undefined) counts[tx.status]++;
  });

  Object.keys(counts).forEach(k => {
    const el = document.getElementById('count-' + k);
    if (el) el.textContent = counts[k];
  });
  const pendToday = document.getElementById('tx-pending-today-count');
  if (pendToday) pendToday.textContent = counts.Pending;

  let filtered = adminTransactions.map((tx, i) => ({ tx, i })).filter(({ tx }) => {
    if (!tx) return false;
    if (activeTxStatusFilter !== 'All' && tx.status !== activeTxStatusFilter) return false;
    if (activeTxSearchQuery) {
      const mId = String(tx.id || '').toLowerCase().includes(activeTxSearchQuery);
      const mBuyer = String(tx.buyer || '').toLowerCase().includes(activeTxSearchQuery);
      if (!mId && !mBuyer) return false;
    }
    if (activeTxItemFilter !== 'all') {
      const fLow = activeTxItemFilter.toLowerCase();
      const hasItem = Array.isArray(tx.items) && tx.items.some(item => {
        const inv = vaultInventory.find(v => v.name === item.name);
        const cat = String(inv?.cat || '').toLowerCase();
        return String(item.name || '').toLowerCase().includes(fLow) ||
          cat === fLow ||
          (fLow === 'drugs' && cat === 'durgs') ||
          (fLow === 'attachment' && cat.includes('attach')) ||
          (fLow === 'tool heist' && cat === 'tool-heist');
      });
      if (!hasItem) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (activeTxSortOrder === 'newest') return getTxTimestamp(b.tx, b.i) - getTxTimestamp(a.tx, a.i);
    if (activeTxSortOrder === 'oldest') return getTxTimestamp(a.tx, a.i) - getTxTimestamp(b.tx, b.i);
    if (activeTxSortOrder === 'highest') return (Number(b.tx.total) || 0) - (Number(a.tx.total) || 0);
    if (activeTxSortOrder === 'lowest') return (Number(a.tx.total) || 0) - (Number(b.tx.total) || 0);
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / activeTxPerPage));
  activeTxPage = Math.min(Math.max(1, activeTxPage), totalPages);
  const pageData = filtered.slice((activeTxPage - 1) * activeTxPerPage, activeTxPage * activeTxPerPage);

  const curP = document.getElementById('tx-current-page-num');
  const totP = document.getElementById('tx-total-page-num');
  const prevBtn = document.getElementById('tx-btn-prev');
  const nextBtn = document.getElementById('tx-btn-next');
  if (curP) curP.textContent = activeTxPage;
  if (totP) totP.textContent = totalPages;
  if (prevBtn) prevBtn.disabled = activeTxPage <= 1;
  if (nextBtn) nextBtn.disabled = activeTxPage >= totalPages;

  if (pageData.length === 0) {
    table.innerHTML = `<tr><td colspan="12" class="p-8 text-center text-zinc-500 italic">Tidak ada transaksi yang sesuai filter.</td></tr>`;
    return;
  }

  const rank = getUserRank();
  const isWritable = isBisnisTier(rank);
  const isTop = isTopAdmin(rank);

  table.innerHTML = pageData.map(({ tx }) => {
    const prioColor = tx.priority === 'HIGH' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20';
    const statColor = (tx.status === 'Released' || tx.status === 'Approved')
      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
      : (tx.status === 'Rejected' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-amber-500 text-black font-semibold');

    const safeIdArg = escapeHtml(JSON.stringify(tx.id));
    let actions = `<button onclick="openTxDetailModal(${safeIdArg})" class="p-1.5 bg-blue-500/10 text-blue-400 hover:bg-blue-600 hover:text-white rounded-lg transition" title="View Detail"><i data-lucide="eye" class="w-3.5 h-3.5"></i></button>`;

    if (isWritable) {
      if (tx.status === 'Pending') {
        actions += `
          <button onclick="quickApproveTx(${safeIdArg})" class="p-1.5 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-600 hover:text-white rounded-lg transition ml-1" title="Approve"><i data-lucide="check" class="w-3.5 h-3.5"></i></button>
          <button onclick="quickRejectTx(${safeIdArg})" class="p-1.5 bg-red-500/10 text-red-400 hover:bg-red-600 hover:text-white rounded-lg transition ml-1" title="Reject"><i data-lucide="x" class="w-3.5 h-3.5"></i></button>`;
      } else if (tx.status === 'Rejected' && isTop) {
        actions += `<button onclick="quickRejectTx(${safeIdArg})" class="p-1.5 bg-zinc-500/10 text-zinc-400 hover:bg-red-600 hover:text-white rounded-lg transition ml-1" title="Hapus Permanen"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`;
      }
    }

    const voucherBadge = tx.promoName
      ? `<span class="block text-[10px] bg-purple-500/10 text-purple-300 border border-purple-500/20 px-1.5 py-0.5 rounded-md mt-1 w-max"><i data-lucide="ticket" class="w-2.5 h-2.5 inline mr-0.5"></i>${escapeHtml(tx.promoName)}</span>`
      : '';

    return `
      <tr class="hover:bg-white/[0.02] transition">
        <td class="p-3.5 font-mono text-zinc-300 font-semibold" data-label="TXID">${escapeHtml(tx.id)}</td>
        <td class="p-3.5 font-semibold text-white whitespace-nowrap" data-label="Pembeli">${escapeHtml(tx.buyer)}</td>
        <td class="p-3.5" data-label="Rank"><span class="px-2 py-0.5 bg-[#131622] border border-[#1e2230] text-zinc-300 rounded-full text-[10px] font-semibold uppercase">${escapeHtml(tx.role)}</span></td>
        <td class="p-3.5 text-zinc-400 max-w-[160px] truncate" data-label="Paket">${escapeHtml(tx.package || '-')}</td>
        <td class="p-3.5 font-semibold text-white" data-label="Qty">${Number(tx.qty) || 0}</td>
        <td class="p-3.5" data-label="Total"><span class="font-bold text-amber-400 text-sm block">$${Number(tx.total || 0).toLocaleString()}</span>${voucherBadge}</td>
        <td class="p-3.5 text-zinc-300" data-label="Diproses">${escapeHtml(tx.processed || 'Pending')}</td>
        <td class="p-3.5 font-mono text-zinc-400 text-[11px] whitespace-nowrap" data-label="Waktu">${escapeHtml(tx.time || '-')}</td>
        <td class="p-3.5 text-amber-400 font-semibold font-mono whitespace-nowrap" data-label="Durasi">${escapeHtml(calculateWaitingDuration(tx))}</td>
        <td class="p-3.5" data-label="Prioritas"><span class="px-2.5 py-0.5 text-[10px] font-semibold rounded-full uppercase ${prioColor}">${escapeHtml(tx.priority || 'MEDIUM')}</span></td>
        <td class="p-3.5" data-label="Status"><span class="px-2.5 py-0.5 text-[10px] font-semibold rounded-full uppercase whitespace-nowrap ${statColor}">${escapeHtml(tx.status)}</span></td>
        <td class="p-3.5 text-right whitespace-nowrap" data-label="Aksi">${actions}</td>
      </tr>`;
  }).join('');

  scheduleIconsRefresh();
}

let currentModalTxId = null;
function openTxDetailModal(txId) {
  const tx = adminTransactions.find(t => t && t.id === txId);
  if (!tx) return;
  currentModalTxId = txId;

  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setText('modal-tx-id', `Transaction Detail — ${tx.id}`);
  setText('modal-tx-buyer', tx.buyer || '-');
  setText('modal-tx-role', tx.role || '-');
  setText('modal-tx-date', tx.time || '-');
  setText('modal-tx-duration', calculateWaitingDuration(tx));
  setText('modal-tx-priority', `${tx.priority || 'MEDIUM'} PRIORITY`);
  setText('modal-tx-subtotal', "$" + Number(tx.subtotal || tx.total || 0).toLocaleString());
  setText('modal-tx-total', "$" + Number(tx.total || 0).toLocaleString());
  setText('modal-tx-profit', "$" + Math.round((Number(tx.total) || 0) * 0.05).toLocaleString());

  const vouElem = document.getElementById('modal-tx-voucher');
  if (vouElem) {
    if (tx.promoName) {
      vouElem.innerHTML = `${escapeHtml(tx.promoName)} <span class="text-red-400 font-mono">[- $${Number(tx.discountAmount || 0).toLocaleString()}]</span>`;
    } else {
      vouElem.textContent = "None (No Voucher Used)";
    }
  }

  const itemsContainer = document.getElementById('modal-tx-items');
  if (itemsContainer) {
    itemsContainer.innerHTML = (tx.items || []).map(i => {
      const unit = Number(i.unitPrice ?? i.price) || 0;
      return `
        <div class="flex justify-between items-center py-1.5 border-b border-[#1e2230] last:border-0 gap-2">
          <span class="text-white font-medium truncate">${escapeHtml(i.name)}</span>
          <span class="text-zinc-400 shrink-0">x${Number(i.qty) || 1}</span>
          <span class="text-zinc-400 font-mono shrink-0">$${unit.toLocaleString()}</span>
          <span class="text-amber-400 font-bold font-mono shrink-0">$${((Number(i.qty) || 1) * unit).toLocaleString()}</span>
        </div>`;
    }).join('');
  }

  const modalActions = document.getElementById('modal-action-buttons');
  if (modalActions) {
    const isFinalized = ['Released', 'Approved', 'Rejected'].includes(tx.status);
    modalActions.style.display = (isBisnisTier(getUserRank()) && (!isFinalized || isTopAdmin(getUserRank()))) ? 'grid' : 'none';
  }

  document.getElementById('tx-detail-modal')?.classList.remove('hidden');
  scheduleIconsRefresh();
}

function closeTxDetailModal() { document.getElementById('tx-detail-modal')?.classList.add('hidden'); }

async function approveModalOrder() {
  if (!currentModalTxId) return;
  await quickApproveTx(currentModalTxId);
  closeTxDetailModal();
}

async function rejectModalOrder() {
  if (!currentModalTxId) return;
  closeTxDetailModal();
  quickRejectTx(currentModalTxId);
}

async function quickApproveTx(txId) {
  if (!isBisnisTier(getUserRank())) {
    showToast("ACCESS DENIED", "Mode Read-Only tidak dapat memvalidasi pesanan!", "error");
    return;
  }
  const tx = adminTransactions.find(t => t && t.id === txId);
  if (!tx) return;

  if (tx.status === 'Pending') {
    tx.status = 'Waiting Release';
    tx.processed = currentLoggedInUser || 'ADMIN';
    await syncNodes({ adminTransactions });
    showToast("APPROVED", `Pesanan ${tx.id} dipindahkan ke Waiting Release.`, "success");
  } else if (tx.status === 'Waiting Release') {
    const addAmt = Number(tx.total) || 0;
    tx.status = 'Released';
    tx.processed = currentLoggedInUser || 'ADMIN';
    vaultBalance += addAmt;

    if (db && isFirebaseSynced) {
      await db.ref('ton_global_state/vaultBalance').transaction(curr => (Number(curr) || 0) + addAmt).catch(() => {});
    }
    await syncNodes({ adminTransactions });
    showToast("RELEASED", `Saldo $${addAmt.toLocaleString()} masuk ke kas brangkas!`, "success");
  }

  renderActiveTabOnly();
  updateGlobalBadges();
}

function quickRejectTx(txId) {
  const rank = getUserRank();
  if (!isBisnisTier(rank)) {
    showToast("ACCESS DENIED", "Mode Read-Only tidak dapat menolak pesanan!", "error");
    return;
  }
  const txIndex = adminTransactions.findIndex(t => t && t.id === txId);
  if (txIndex === -1) return;
  const tx = adminTransactions[txIndex];

  if (tx.status === 'Rejected') {
    if (!isTopAdmin(rank)) {
      showToast("ACCESS DENIED", "Hanya Moderator yang berhak menghapus riwayat permanen!", "error");
      return;
    }
    showCustomConfirm("HAPUS PERMANEN", `Hapus riwayat pesanan ${tx.id} secara permanen?`, async () => {
      adminTransactions.splice(txIndex, 1);
      await syncNodes({ adminTransactions });
      renderActiveTabOnly();
      showToast("DELETED", "Riwayat pesanan berhasil dihapus permanen.", "success");
    });
    return;
  }

  if (['Released', 'Approved'].includes(tx.status) && !isTopAdmin(rank)) {
    showToast("ACCESS DENIED", "Tidak memiliki izin mengubah transaksi selesai!", "error");
    return;
  }

  showCustomConfirm("REJECT ORDER", `Tolak pesanan ${tx.id} dari ${tx.buyer}? Stok akan dikembalikan.`, async () => {
    if (Array.isArray(tx.items)) {
      for (const cartItem of tx.items) {
        const invIndex = vaultInventory.findIndex(i => i.name === cartItem.name);
        if (invIndex !== -1) {
          vaultInventory[invIndex].stock = Number(vaultInventory[invIndex].stock || 0) + Number(cartItem.qty || 0);
          if (vaultInventory[invIndex].badge !== 'PRE-ORDER') {
            vaultInventory[invIndex].badge = vaultInventory[invIndex].stock > 5 ? 'NORMAL' : 'LOW';
          }
        }
      }
    }
    tx.status = 'Rejected';
    tx.processed = currentLoggedInUser || 'ADMIN';
    recomputeLeaderboardLocal();
    await syncNodes({ adminTransactions, vaultInventory });
    renderActiveTabOnly();
    showToast("ORDER REJECTED", `Pesanan ${tx.id} ditolak dan stok dikembalikan.`, "error");
  });
}

function releaseAllOutstanding() {
  if (!isBisnisTier(getUserRank())) {
    showToast("ACCESS DENIED", "Mode Read-Only tidak dapat merilis saldo!", "error");
    return;
  }
  const waitingReleaseTx = adminTransactions.filter(t => t && t.status === 'Waiting Release');
  if (waitingReleaseTx.length === 0) {
    showToast("WARNING", "Tidak ada pesanan dengan status Waiting Release!", "error");
    return;
  }

  showCustomConfirm("RELEASE ALL BALANCES", `Rilis total ${waitingReleaseTx.length} pesanan ke kas brangkas?`, async () => {
    let totalReleasedCash = 0;
    waitingReleaseTx.forEach(tx => {
      tx.status = 'Released';
      tx.processed = currentLoggedInUser || 'ADMIN';
      totalReleasedCash += Number(tx.total) || 0;
    });
    vaultBalance += totalReleasedCash;

    if (db && isFirebaseSynced) {
      await db.ref('ton_global_state/vaultBalance').transaction(curr => (Number(curr) || 0) + totalReleasedCash).catch(() => {});
    }
    await syncNodes({ adminTransactions });
    renderActiveTabOnly();
    updateGlobalBadges();

    sendDiscordWebhook(ORDERS_WEBHOOK_URL, "🟢 MASS SALDO RELEASED", `Sebanyak **${waitingReleaseTx.length} pesanan** dirilis oleh **${currentLoggedInUser.toUpperCase()}**. Total **$${totalReleasedCash.toLocaleString()}** masuk ke brangkas!`, [], 3066993);
    showToast("SUCCESS", `Berhasil merilis ${waitingReleaseTx.length} pesanan sebesar $${totalReleasedCash.toLocaleString()}!`, "success");
  });
}

function renderReleaseOutstanding() {
  const table = document.getElementById('release-outstanding-table');
  if (!table) return;

  const query = (document.getElementById('out-search-input')?.value || '').toLowerCase().trim();
  const allWaiting = adminTransactions.filter(t => t && t.status === 'Waiting Release');
  const totalOutstanding = allWaiting.reduce((sum, tx) => sum + (Number(tx.total) || 0), 0);

  const totalElem = document.getElementById('out-total-held');
  if (totalElem) totalElem.textContent = "$" + totalOutstanding.toLocaleString();
  updateGlobalBadges();

  const canRelease = isBisnisTier(getUserRank());
  const releaseBtn = document.querySelector('button[onclick="releaseAllOutstanding()"]');
  if (releaseBtn) releaseBtn.style.display = canRelease && allWaiting.length > 0 ? 'inline-flex' : 'none';

  const waitingTx = query
    ? allWaiting.filter(tx => String(tx.id || '').toLowerCase().includes(query) || String(tx.buyer || '').toLowerCase().includes(query))
    : allWaiting;

  if (waitingTx.length === 0) {
    table.innerHTML = `<tr><td colspan="8" class="p-8 text-center text-zinc-500 italic">Tidak ada transaksi menunggu rilis.</td></tr>`;
    return;
  }

  table.innerHTML = waitingTx.map(tx => {
    const itemNames = Array.isArray(tx.items) ? tx.items.map(i => `${i.name} (x${i.qty})`).join(", ") : `${tx.qty} items`;
    const safeIdArg = escapeHtml(JSON.stringify(tx.id));
    const actionBtn = canRelease
      ? `<button onclick="quickApproveTx(${safeIdArg})" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition inline-flex items-center gap-1.5"><i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i> Release</button>`
      : `<span class="text-[10px] text-zinc-500 italic">Read Only</span>`;

    return `
      <tr class="hover:bg-white/[0.02] transition">
        <td class="p-3.5 hidden md:table-cell"><input type="checkbox" class="rounded bg-zinc-800 border-[#1e2230]" disabled></td>
        <td class="p-3.5 font-mono text-zinc-400 text-[11px] whitespace-nowrap" data-label="Tanggal">${escapeHtml(tx.time)}</td>
        <td class="p-3.5 font-mono text-white font-bold text-xs" data-label="Order ID">${escapeHtml(tx.id)}</td>
        <td class="p-3.5 font-bold text-white whitespace-nowrap" data-label="Pembeli">${escapeHtml(tx.buyer)}</td>
        <td class="p-3.5 text-zinc-300 max-w-xs truncate" data-label="Item" title="${escapeHtml(itemNames)}">${escapeHtml(itemNames)}</td>
        <td class="p-3.5" data-label="Disetujui"><span class="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold uppercase rounded-full">${escapeHtml(tx.processed)}</span></td>
        <td class="p-3.5 font-bold text-amber-400" data-label="Saldo Tertahan">$${Number(tx.total || 0).toLocaleString()}</td>
        <td class="p-3.5 text-right whitespace-nowrap" data-label="Aksi">${actionBtn}</td>
      </tr>`;
  }).join('');

  scheduleIconsRefresh();
}

// ============================================================================
// 15. VAULT HISTORY & CSV EXPORT
// ============================================================================
function getFilteredVaultHistory() {
  const searchQuery = (document.getElementById('hist-search-input')?.value || '').toLowerCase().trim();
  const statusFilter = document.getElementById('hist-status-filter')?.value || 'ALL';
  const dateFilter = document.getElementById('hist-date-filter')?.value || 'ALL';
  const now = Date.now();

  return adminTransactions.filter(tx => {
    if (!tx) return false;
    if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
    if (searchQuery) {
      const mId = String(tx.id || '').toLowerCase().includes(searchQuery);
      const mBuyer = String(tx.buyer || '').toLowerCase().includes(searchQuery);
      if (!mId && !mBuyer) return false;
    }
    if (dateFilter !== 'ALL') {
      const ts = getTxTimestamp(tx, 0);
      if (ts > 0) {
        if (dateFilter === 'TODAY') {
          const d = new Date(ts), t = new Date();
          if (d.toDateString() !== t.toDateString()) return false;
        } else if (dateFilter === '7D' && (now - ts) > 7 * 86400000) return false;
        else if (dateFilter === '30D' && (now - ts) > 30 * 86400000) return false;
      }
    }
    return true;
  });
}

function renderVaultHistory() {
  const table = document.getElementById('vault-history-table');
  if (!table) return;

  let totalInflow = 0, completedCount = 0, rejectedCount = 0;
  adminTransactions.forEach(tx => {
    if (!tx) return;
    if (tx.status === 'Approved' || tx.status === 'Released') {
      totalInflow += Number(tx.total) || 0;
      completedCount++;
    } else if (tx.status === 'Rejected') {
      rejectedCount++;
    }
  });

  const inflowElem = document.getElementById('hist-total-inflow');
  const countElem = document.getElementById('hist-total-count');
  const rejElem = document.getElementById('hist-total-rejected');
  if (inflowElem) inflowElem.textContent = "$" + totalInflow.toLocaleString();
  if (countElem) countElem.textContent = completedCount;
  if (rejElem) rejElem.textContent = rejectedCount;

  const filtered = getFilteredVaultHistory().slice(0, 100);
  if (filtered.length === 0) {
    table.innerHTML = `<tr><td colspan="8" class="p-8 text-center text-zinc-500 italic">Tidak ada riwayat transaksi sesuai filter.</td></tr>`;
    return;
  }

  table.innerHTML = filtered.map(tx => {
    const statColor = (tx.status === 'Approved' || tx.status === 'Released')
      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
      : (tx.status === 'Rejected' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20');
    const itemNames = Array.isArray(tx.items) ? tx.items.map(i => `${i.name} (x${i.qty})`).join(", ") : `${tx.qty} items`;
    return `
      <tr class="hover:bg-white/[0.02] transition">
        <td class="p-3.5 font-mono text-zinc-400 text-[11px] whitespace-nowrap" data-label="Waktu">${escapeHtml(tx.time)}</td>
        <td class="p-3.5 font-mono text-white font-bold" data-label="TXID">${escapeHtml(tx.id)}</td>
        <td class="p-3.5 font-bold text-white whitespace-nowrap" data-label="Pembeli">${escapeHtml(tx.buyer)}</td>
        <td class="p-3.5" data-label="Rank"><span class="px-2 py-0.5 bg-[#131622] border border-[#1e2230] text-zinc-300 rounded-md text-[10px] font-semibold uppercase">${escapeHtml(tx.role)}</span></td>
        <td class="p-3.5 text-zinc-300 max-w-xs truncate" data-label="Item" title="${escapeHtml(itemNames)}">${escapeHtml(itemNames)}</td>
        <td class="p-3.5 font-bold text-emerald-400 text-sm" data-label="Total">$${Number(tx.total || 0).toLocaleString()}</td>
        <td class="p-3.5" data-label="Status"><span class="px-2.5 py-0.5 text-[10px] font-semibold rounded-full uppercase whitespace-nowrap ${statColor}">${escapeHtml(tx.status)}</span></td>
        <td class="p-3.5 text-right font-bold text-white uppercase" data-label="Otorisasi">${escapeHtml(tx.processed || 'ADMIN')}</td>
      </tr>`;
  }).join('');
}

function downloadCSV(filename, headers, rows) {
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportVaultHistoryCSV() {
  const rows = getFilteredVaultHistory().map(tx => [
    tx.time || '', tx.id || '', tx.buyer || '', tx.role || '',
    Array.isArray(tx.items) ? tx.items.map(i => `${i.name} x${i.qty}`).join('; ') : '',
    Number(tx.total) || 0, tx.status || '', tx.processed || ''
  ]);
  if (rows.length === 0) return showToast("KOSONG", "Tidak ada data transaksi untuk diekspor.", "warning");
  downloadCSV(`ton-history-${new Date().toISOString().slice(0, 10)}.csv`, ['Time', 'TXID', 'Buyer', 'Rank', 'Items', 'Total ($)', 'Status', 'Authorized By'], rows);
  showToast("EXPORT BERHASIL", `${rows.length} transaksi diekspor ke CSV.`, "success");
}

function exportLaundryCSV() {
  const rows = laundryData.map(j => [j.id, j.time, j.washer, j.dirty, j.clean, j.loggedBy, j.status]);
  if (rows.length === 0) return showToast("KOSONG", "Belum ada data laundry untuk diekspor.", "warning");
  downloadCSV(`ton-laundry-${new Date().toISOString().slice(0, 10)}.csv`, ['Ref ID', 'Time', 'Washer', 'Uang Merah ($)', 'Uang Bersih ($)', 'Dicatat Oleh', 'Status'], rows);
  showToast("EXPORT BERHASIL", `${rows.length} catatan laundry diekspor ke CSV.`, "success");
}

function exportMetalScrapCSV() {
  const rows = metalScrapLogs.map(l => [l.time, l.type, l.qty, l.reason, l.user]);
  if (rows.length === 0) return showToast("KOSONG", "Belum ada data metal scrap untuk diekspor.", "warning");
  downloadCSV(`ton-metal-scrap-${new Date().toISOString().slice(0, 10)}.csv`, ['Date & Time', 'Type', 'Qty', 'Reason', 'Recorded By'], rows);
  showToast("EXPORT BERHASIL", `${rows.length} log metal scrap diekspor ke CSV.`, "success");
}
