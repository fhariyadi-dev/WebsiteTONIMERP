// ============================================================================
// 12. DASHBOARD & MY ORDERS
// ============================================================================
function updateDashboardWidgetsOnly() {
  recomputeLeaderboardLocal();
  updateGlobalBadges();

  const orgSpendTotal = orgLeaderboard.reduce((s, i) => s + (Number(i.spent) || 0), 0);
  const orgSpendElem = document.getElementById('hq-org-spending');
  if (orgSpendElem) orgSpendElem.textContent = "$" + orgSpendTotal.toLocaleString();

  const topName = document.getElementById('hq-top-spender-name');
  const topVal = document.getElementById('hq-top-spender-val');
  if (orgLeaderboard.length > 0) {
    if (topName) topName.textContent = orgLeaderboard[0].name;
    if (topVal) topVal.innerHTML = `$${Number(orgLeaderboard[0].spent).toLocaleString()} <span class="text-[10px] text-zinc-500">total</span>`;
  } else {
    if (topName) topName.textContent = "None";
    if (topVal) topVal.innerHTML = `$0 <span class="text-[10px] text-zinc-500">total</span>`;
  }

  // Real-time Crafting / Metal Scrap latest widget
  const craftLatest = document.getElementById('hq-crafting-latest');
  const craftSub = document.getElementById('hq-crafting-sub');
  if (craftLatest && craftSub) {
    if (metalScrapLogs.length > 0) {
      const latest = metalScrapLogs[0];
      craftLatest.textContent = `${latest.type === 'IN' ? '+' : '-'}${Number(latest.qty || 0).toLocaleString()} Scrap`;
      craftSub.textContent = `${latest.reason || 'Log'} • ${latest.user || 'ADMIN'}`;
    } else {
      craftLatest.textContent = "None";
      craftSub.textContent = "There are no crafting logs yet.";
    }
  }

  // Real-time Critical Stock Alert widget
  const criticalItems = vaultInventory.filter(item => {
    if (!item) return false;
    const b = String(item.badge || '').toUpperCase();
    if (b === 'COMING SOON' || b === 'COMING_SOON') return false;
    return Number(item.stock || 0) <= 5;
  });
  const critElem = document.getElementById('hq-critical-stock');
  const critSub = document.getElementById('hq-critical-sub');
  if (critElem) critElem.textContent = criticalItems.length;
  if (critSub) {
    critSub.textContent = criticalItems.length > 0
      ? `${criticalItems.length} item perlu restock segera.`
      : 'All stock is secure.';
    critSub.className = criticalItems.length > 0 ? 'text-[11px] text-red-400 mt-0.5 font-medium' : 'text-[11px] text-zinc-500 mt-0.5';
  }

  renderLeaderboard();
  renderStaffKPITable();
  updateLockdownUI();
}

function updateDashboardData() {
  updateDashboardWidgetsOnly();
  renderMyOrdersList();
  if (currentActiveTab === 'transaction-process') renderTxProcessTable();
  if (currentActiveTab === 'release-outstanding') renderReleaseOutstanding();
  if (currentActiveTab === 'vault-history') renderVaultHistory();
}

function renderMyOrdersList() {
  const myOrdersList = document.getElementById('my-orders-list');
  if (!myOrdersList) return;
  const lowerMe = (currentLoggedInUser || '').toLowerCase();
  const myOrders = adminTransactions.filter(o => o && String(o.buyer || '').toLowerCase() === lowerMe);

  if (myOrders.length === 0) {
    myOrdersList.innerHTML = `<p class="text-zinc-500 italic py-4">Belum ada riwayat pesanan.</p>`;
    return;
  }

  myOrdersList.innerHTML = myOrders.map(o => {
    const itemsText = o.items ? o.items.map(i => `${i.name} (x${i.qty})`).join(', ') : 'Weapon Items';
    const statusClass = (o.status === 'Released' || o.status === 'Approved')
      ? 'text-emerald-400'
      : (o.status === 'Rejected' ? 'text-red-400' : 'text-amber-400');
    return `
      <div class="bg-[#131622] p-3.5 rounded-xl border border-[#1e2230] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-mono text-zinc-400 text-[11px] font-bold">${escapeHtml(o.id)}</span>
            <span class="text-[10px] text-zinc-500">${escapeHtml(o.time || '')}</span>
          </div>
          <p class="font-semibold text-white text-xs mt-1 break-words">${escapeHtml(itemsText)}</p>
        </div>
        <div class="sm:text-right shrink-0 flex sm:block items-center justify-between border-t sm:border-0 border-[#1e2230] pt-2 sm:pt-0">
          <span class="font-tech font-bold text-amber-400 text-base">$${Number(o.total || 0).toLocaleString()}</span>
          <p class="text-[10px] font-bold uppercase ${statusClass}">${escapeHtml(o.status)}</p>
        </div>
      </div>`;
  }).join('');
}

function renderLeaderboard() {
  const container = document.getElementById('spending-leaderboard-list');
  if (!container) return;
  container.className = "flex flex-col gap-2.5 max-h-[360px] overflow-y-auto pr-1 scrollbar-thin";

  if (orgLeaderboard.length === 0) {
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-10 text-center bg-[#131622]/50 border border-dashed border-[#1e2230] rounded-xl">
        <i data-lucide="bar-chart-2" class="w-5 h-5 text-zinc-600 mb-2"></i>
        <p class="text-zinc-500 text-xs">Belum ada riwayat pembelanjaan yang selesai.</p>
      </div>`;
    scheduleIconsRefresh();
    return;
  }

  container.innerHTML = orgLeaderboard.map((user, idx) => {
    let rankBadge = '';
    let rankBoxStyle = 'bg-[#0e1017] border-[#1e2230] text-zinc-400';
    if (idx === 0) {
      rankBadge = '<span class="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold text-[9px] rounded uppercase hidden sm:inline-block">Top 1</span>';
      rankBoxStyle = 'bg-amber-500/20 border-amber-500/30 text-amber-400';
    } else if (idx === 1) {
      rankBadge = '<span class="px-2 py-0.5 bg-zinc-400/10 text-zinc-300 border border-zinc-400/20 font-bold text-[9px] rounded uppercase hidden sm:inline-block">Top 2</span>';
      rankBoxStyle = 'bg-zinc-500/20 border-zinc-400/30 text-zinc-300';
    } else if (idx === 2) {
      rankBadge = '<span class="px-2 py-0.5 bg-orange-700/10 text-orange-500 border border-orange-700/20 font-bold text-[9px] rounded uppercase hidden sm:inline-block">Top 3</span>';
      rankBoxStyle = 'bg-orange-900/40 border-orange-700/30 text-orange-500';
    }
    return `
      <div class="flex items-center justify-between py-2.5 px-3.5 bg-[#131622] hover:bg-[#161a29] rounded-xl border border-[#1e2230] transition w-full">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 border ${rankBoxStyle}">${idx + 1}</div>
          <div class="flex flex-col min-w-0">
            <span class="font-bold text-white text-[13px] truncate max-w-[140px] sm:max-w-[220px]">${escapeHtml(user.name)}</span>
            <span class="text-[9px] text-zinc-500 uppercase font-semibold tracking-wider truncate">${escapeHtml(user.role || 'SOLDIERS')}</span>
          </div>
        </div>
        <div class="flex items-center gap-2.5 shrink-0">
          ${rankBadge}
          <span class="text-sm font-bold text-emerald-400 font-mono">$${Number(user.spent || 0).toLocaleString()}</span>
        </div>
      </div>`;
  }).join('');
}

function renderStaffKPITable() {
  const tbody = document.getElementById('staff-kpi-table');
  if (!tbody) return;

  const staffStats = {};
  adminTransactions.forEach(tx => {
    if (tx && ['Approved', 'Released', 'Rejected'].includes(tx.status) && tx.processed && tx.processed !== 'Pending') {
      const staffName = String(tx.processed).toUpperCase();
      if (!staffStats[staffName]) staffStats[staffName] = { approved: 0, rejected: 0, totalVal: 0 };
      if (tx.status === 'Approved' || tx.status === 'Released') {
        staffStats[staffName].approved++;
        staffStats[staffName].totalVal += Number(tx.total) || 0;
      } else if (tx.status === 'Rejected') {
        staffStats[staffName].rejected++;
      }
    }
  });

  const staffNames = Object.keys(staffStats).sort((a, b) => staffStats[b].approved - staffStats[a].approved);
  if (staffNames.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-zinc-500 italic">Belum ada aktivitas pemrosesan pesanan oleh staf.</td></tr>`;
    return;
  }

  tbody.innerHTML = staffNames.map((name, idx) => {
    const st = staffStats[name];
    const totalHandled = st.approved + st.rejected;
    const rate = totalHandled > 0 ? Math.round((st.approved / totalHandled) * 100) : 0;
    const badgeColor = idx === 0 ? "bg-amber-500 text-black font-bold" : "bg-[#131622] text-zinc-300 border border-[#1e2230]";
    return `
      <tr class="hover:bg-white/[0.02] transition">
        <td class="p-3 font-semibold text-white flex items-center gap-2"><span class="w-5 h-5 rounded-lg flex items-center justify-center text-[10px] ${badgeColor}">#${idx + 1}</span>${escapeHtml(name)}</td>
        <td class="p-3 text-center font-semibold text-emerald-400">${st.approved}</td>
        <td class="p-3 text-center font-semibold text-red-500">${st.rejected}</td>
        <td class="p-3 text-center font-mono text-zinc-300">${rate}%</td>
        <td class="p-3 text-right font-bold text-amber-400">$${st.totalVal.toLocaleString()}</td>
      </tr>`;
  }).join('');
}
