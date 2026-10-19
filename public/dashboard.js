// PulseEngine — Dashboard Logic (Version 4 — Lumineux, Vivant & Professionnel)

let currentMerchant = null;
let merchantsList = [];
let currentTab = 'overview';

// Alerte sonore discrète
function playNotificationChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch (e) {}
}

// Toast notification lumineuse & propre
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  const isError = type === 'error';

  const icon = isError
    ? `<div class="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
         <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
       </div>`
    : `<div class="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
         <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg>
       </div>`;

  toast.className = `p-3.5 rounded-xl border text-xs shadow-lg backdrop-blur flex items-center justify-between gap-3 transform transition-all duration-300 pointer-events-auto bg-white ${
    isError ? 'border-rose-200 text-slate-800' : 'border-slate-200 text-slate-800'
  }`;
  toast.innerHTML = `
    <div class="flex items-center gap-2.5">
      ${icon}
      <span class="font-semibold text-slate-800">${message}</span>
    </div>
    <button onclick="this.parentElement.remove()" class="text-slate-400 hover:text-slate-600 ml-2 text-xs font-bold">✕</button>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Initialisation
document.addEventListener('DOMContentLoaded', async () => {
  await initSession();
  setupEventListeners();
  switchTab('overview');
});

async function initSession() {
  try {
    const res = await fetch('/api/v1/merchants');
    const data = await res.json();
    if (data.success && data.data) {
      merchantsList = data.data;

      const savedMerchant = localStorage.getItem('pulse_merchant');
      if (savedMerchant) {
        try {
          const parsed = JSON.parse(savedMerchant);
          const found = merchantsList.find(m => m.id === parsed.id || m.apiKey === parsed.apiKey);
          if (found) {
            currentMerchant = found;
          } else {
            currentMerchant = parsed;
            merchantsList.unshift(parsed);
          }
        } catch (e) {}
      }

      if (!currentMerchant) {
        currentMerchant = merchantsList[0];
      }

      applyMerchantState();
    }
  } catch (err) {
    console.error('Erreur chargement session:', err);
    showToast('Connexion au serveur impossible', 'error');
  }
}

function logoutMerchant() {
  localStorage.removeItem('pulse_merchant');
  localStorage.removeItem('pulse_token');
  window.location.href = '/login';
}

function applyMerchantState() {
  if (!currentMerchant) return;

  const hasEvents = currentMerchant.activeModules.includes('events');
  const hasStock = currentMerchant.activeModules.includes('stock');

  // En-tête fixe
  const headerName = document.getElementById('merchantHeaderName');
  if (headerName) headerName.textContent = currentMerchant.name;
  const headerBadge = document.getElementById('merchantHeaderBadge');
  if (headerBadge) {
    headerBadge.textContent = hasEvents ? 'Pack Complet' : 'PulsePay Seul';
    headerBadge.className = hasEvents
      ? 'hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200'
      : 'hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200';
  }

  document.getElementById('merchantDisplayName').textContent = currentMerchant.name;
  document.getElementById('merchantCategoryDisplay').textContent =
    `${(currentMerchant.category || 'Commerce').toUpperCase()} — Lomé, Togo`;

  document.getElementById('settingsName').textContent = currentMerchant.name;
  document.getElementById('settingsCategory').textContent = currentMerchant.category || 'Commerce';
  document.getElementById('settingsPhone').textContent = currentMerchant.phone || 'Non renseigné';
  document.getElementById('settingsApiKey').value = currentMerchant.apiKey;

  // Pastilles modules (afficher uniquement les modules souscrits)
  const pillsContainer = document.getElementById('modulePillsList');
  const moduleConfig = [
    { key: 'payments', label: 'Paiements Mobile Money', active: currentMerchant.activeModules.includes('payments') },
    { key: 'events', label: 'Commandes & Cuisine', active: hasEvents },
    { key: 'stock', label: 'Stock & Ruptures', active: hasStock },
  ];

  pillsContainer.innerHTML = moduleConfig
    .filter(m => m.active)
    .map(m => `
      <span class="inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-full border bg-brand-50 text-brand-700 border-brand-200">
        ${m.label}
      </span>
    `).join('');

  // Masquer complètement les onglets non souscrits (friction zéro)
  const tabEvents = document.getElementById('tab-events');
  if (tabEvents) tabEvents.style.display = hasEvents ? 'flex' : 'none';

  const tabStock = document.getElementById('tab-stock');
  if (tabStock) tabStock.style.display = hasStock ? 'flex' : 'none';

  // Masquer les cartes KPI non souscrites sur l'accueil
  const kpiEvents = document.getElementById('kpiCardEvents');
  if (kpiEvents) kpiEvents.style.display = hasEvents ? 'flex' : 'none';

  const kpiStock = document.getElementById('kpiCardStock');
  if (kpiStock) kpiStock.style.display = hasStock ? 'flex' : 'none';

  const kpiGrid = document.getElementById('kpiGrid');
  if (kpiGrid) {
    if (!hasEvents && !hasStock) {
      kpiGrid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-4';
    } else {
      kpiGrid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4';
    }
  }

  // Mettre à jour les snippets d'intégration avec les données du marchand
  const initCode = document.getElementById('codeSnippetInit');
  if (initCode) initCode.textContent = `Pulse.init({ apiKey: '${currentMerchant.apiKey}' });`;

  const scriptCode = document.getElementById('codeSnippetScript');
  if (scriptCode) scriptCode.textContent = `<script src="${window.location.origin}/pulse.js"></script>`;

  updateButtonGenerator();
  refreshData();
}

// Navigation
function switchTab(tabName) {
  currentTab = tabName;

  const buttons = document.querySelectorAll('.tab-btn');
  buttons.forEach(btn => {
    btn.className = 'tab-btn flex items-center gap-2 px-3.5 py-3 text-xs sm:text-sm font-semibold text-slate-500 hover:text-slate-800 border-b-2 border-transparent transition-colors shrink-0';
  });

  const activeBtn = document.getElementById(`tab-${tabName}`);
  if (activeBtn) {
    activeBtn.className = 'tab-btn flex items-center gap-2 px-3.5 py-3 text-xs sm:text-sm font-bold text-brand-600 border-b-2 border-brand-600 transition-colors shrink-0';
  }

  ['overview', 'payments', 'events', 'stock', 'integration', 'settings'].forEach(sec => {
    const el = document.getElementById(`section-${sec}`);
    if (el) el.classList.add('hidden');
  });

  const activeSec = document.getElementById(`section-${tabName}`);
  if (activeSec) activeSec.classList.remove('hidden');

  refreshData();
}

function refreshData() {
  if (currentTab === 'overview') loadOverview();
  else if (currentTab === 'payments') loadPayments();
  else if (currentTab === 'events') loadEvents();
  else if (currentTab === 'stock') loadStock();
}

// Raccourci de montant rapide
function setQuickAmount(amount) {
  const input = document.getElementById('quickAmount');
  if (input) {
    input.value = amount;
    input.focus();
  }
}

function setupEventListeners() {
  const quickForm = document.getElementById('quickPaymentForm');
  if (quickForm) {
    quickForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentMerchant) return;

      const amount = Number(document.getElementById('quickAmount').value);
      const description = document.getElementById('quickDesc').value;
      const name = document.getElementById('quickName').value;
      const phone = document.getElementById('quickPhone').value;

      try {
        const res = await fetch('/api/v1/payments/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Pulse-Api-Key': currentMerchant.apiKey,
          },
          body: JSON.stringify({
            amount,
            currency: 'XOF',
            description,
            customer: { name, phone },
          }),
        });

        const json = await res.json();
        if (json.success) {
          showToast('Lien de paiement créé avec succès !');
          const resultBox = document.getElementById('quickResultBox');
          const linkInput = document.getElementById('quickResultLink');
          const openBtn = document.getElementById('quickResultOpen');
          const waBtn = document.getElementById('quickResultWhatsApp');

          resultBox.classList.remove('hidden');
          linkInput.value = json.data.checkoutUrl;
          openBtn.href = json.data.checkoutUrl;

          // Message WhatsApp pré-rempli professionnel
          const clientGreeting = name ? `Bonjour ${name}` : 'Bonjour';
          const waMessage = `${clientGreeting}, voici le lien de paiement sécurisé pour votre commande "${description}" (${amount.toLocaleString()} FCFA) : ${json.data.checkoutUrl}`;
          const waPhone = phone ? phone.replace(/[^0-9]/g, '') : '';
          waBtn.href = waPhone 
            ? `https://wa.me/${waPhone}?text=${encodeURIComponent(waMessage)}`
            : `https://wa.me/?text=${encodeURIComponent(waMessage)}`;

          quickForm.reset();
          loadOverview();
        } else {
          showToast(json.error || 'Erreur de génération', 'error');
        }
      } catch (err) {
        console.error(err);
        showToast('Erreur de connexion au serveur', 'error');
      }
    });
  }
}

function copyGeneratedLink() {
  const input = document.getElementById('quickResultLink');
  navigator.clipboard.writeText(input.value);
  const btn = document.getElementById('btnCopyQuick');
  btn.textContent = 'Copié !';
  setTimeout(() => btn.textContent = 'Copier', 2000);
  showToast('Lien copié dans le presse-papier');
}

function copySettingsApiKey() {
  const input = document.getElementById('settingsApiKey');
  navigator.clipboard.writeText(input.value);
  const btn = document.getElementById('btnCopySettingsKey');
  btn.textContent = 'Copié !';
  setTimeout(() => btn.textContent = 'Copier', 2000);
  showToast('Clé marchande copiée');
}

// =====================================================================
// VUE D'ENSEMBLE & KPIS
// =====================================================================
async function loadOverview() {
  if (!currentMerchant) return;

  let revenue = 0;
  let txCount = 0;
  let activities = [];

  try {
    const pRes = await fetch('/api/v1/payments', {
      headers: { 'X-Pulse-Api-Key': currentMerchant.apiKey },
    });
    const pJson = await pRes.json();
    if (pJson.success && pJson.data) {
      txCount = pJson.data.length;
      pJson.data.forEach(p => {
        if (p.status === 'PAID') revenue += p.amount;
        activities.push({
          type: 'payment',
          title: `Encaissement de ${p.amount.toLocaleString()} FCFA`,
          sub: p.description,
          status: p.status,
          date: new Date(p.createdAt),
        });
      });
    }
  } catch (e) {}

  document.getElementById('kpiRevenue').textContent = revenue.toLocaleString();
  document.getElementById('kpiTransactions').textContent = txCount;

  if (currentMerchant.activeModules.includes('events')) {
    try {
      const eRes = await fetch('/api/v1/events', {
        headers: { 'X-Pulse-Api-Key': currentMerchant.apiKey },
      });
      const eJson = await eRes.json();
      if (eJson.success && eJson.data) {
        const total = eJson.data.length;
        const active = eJson.data.filter(e => e.status !== 'DELIVERED').length;
        document.getElementById('kpiEventsActive').textContent = active;
        document.getElementById('kpiEventsTotal').textContent = `/ ${total} au total`;

        eJson.data.forEach(e => {
          activities.push({
            type: 'event',
            title: `Commande #${e.id} — ${e.customerName}`,
            sub: `${e.items.length} article(s) • Statut : ${e.status}`,
            status: e.status,
            date: new Date(e.createdAt),
          });
        });
      }
    } catch (e) {}
  } else {
    document.getElementById('kpiEventsActive').textContent = '—';
    document.getElementById('kpiEventsTotal').textContent = 'Non souscrit';
  }

  if (currentMerchant.activeModules.includes('stock')) {
    try {
      const sRes = await fetch('/api/v1/stock', {
        headers: { 'X-Pulse-Api-Key': currentMerchant.apiKey },
      });
      const sJson = await sRes.json();
      if (sJson.success && sJson.data) {
        const out = sJson.data.filter(i => !i.isAvailable).length;
        document.getElementById('kpiOutOfStock').textContent = out;
      }
    } catch (e) {}
  } else {
    document.getElementById('kpiOutOfStock').textContent = '—';
  }

  // Activité récente
  activities.sort((a, b) => b.date - a.date);
  const listEl = document.getElementById('activityList');
  if (activities.length === 0) {
    listEl.innerHTML = `<div class="text-slate-400 italic py-8 text-center font-medium">Aucune activité enregistrée.</div>`;
  } else {
    listEl.innerHTML = activities.slice(0, 6).map(act => {
      const time = act.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `
        <div class="p-3 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors flex items-start gap-3 shadow-xs">
          <div class="w-8 h-8 rounded-lg ${
            act.type === 'payment' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-brand-600'
          } flex items-center justify-center shrink-0 mt-0.5">
            ${act.type === 'payment'
              ? `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>`
              : `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
            }
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex justify-between items-baseline">
              <span class="font-bold text-slate-900 truncate">${act.title}</span>
              <span class="font-mono text-[11px] text-slate-400">${time}</span>
            </div>
            <span class="text-slate-500 block truncate text-[11px] font-medium">${act.sub}</span>
          </div>
        </div>
      `;
    }).join('');
  }
}

// =====================================================================
// ENCAISSEMENTS (PULSEPAY)
// =====================================================================
async function loadPayments() {
  if (!currentMerchant) return;
  const tbody = document.getElementById('paymentsTableBody');
  tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-slate-400 font-medium">Chargement...</td></tr>`;

  try {
    const res = await fetch('/api/v1/payments', {
      headers: { 'X-Pulse-Api-Key': currentMerchant.apiKey },
    });
    const json = await res.json();

    if (json.success) {
      const payments = json.data || [];
      if (payments.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-slate-400 font-medium">Aucun paiement enregistré pour le moment.</td></tr>`;
        return;
      }

      tbody.innerHTML = payments.map(p => {
        const isPaid = p.status === 'PAID';
        const dateStr = new Date(p.createdAt).toLocaleDateString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

        return `
          <tr class="hover:bg-slate-50 transition-colors">
            <td class="p-3.5 font-mono text-brand-600">
              <a href="/checkout/${p.id}" target="_blank" class="hover:underline flex items-center gap-1 font-bold">
                ${p.id}
                <svg class="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
              </a>
              <span class="text-[11px] text-slate-400 font-normal block mt-0.5">${dateStr}</span>
            </td>
            <td class="p-3.5 font-black font-mono text-slate-900 text-sm">${p.amount.toLocaleString()} FCFA</td>
            <td class="p-3.5 text-slate-700 max-w-xs font-medium">${p.description}</td>
            <td class="p-3.5 text-slate-700 font-medium">
              ${p.customerName || 'Client'}
              ${p.customerPhone ? `<br><span class="text-[10px] font-mono text-slate-400">${p.customerPhone}</span>` : ''}
            </td>
            <td class="p-3.5">
              ${p.provider === 'TMONEY'
                ? `<span class="px-2 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200 text-[10px]">T-Money</span>`
                : p.provider === 'FLOOZ'
                ? `<span class="px-2 py-0.5 rounded-full font-bold bg-blue-50 text-blue-800 border border-blue-200 text-[10px]">Moov Flooz</span>`
                : `<span class="text-slate-400 text-xs">—</span>`
              }
            </td>
            <td class="p-3.5">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                isPaid ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
              }">
                <span class="w-1.5 h-1.5 rounded-full ${isPaid ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}"></span>
                ${isPaid ? 'Payé' : 'En attente'}
              </span>
            </td>
            <td class="p-3.5 text-right">
              ${!isPaid ? `
                <button onclick="simulatePayment('${p.id}')" class="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold transition-colors shadow-xs">
                  Simuler
                </button>
              ` : `
                <span class="text-[11px] font-mono text-slate-400 font-medium">Réf: ${p.providerTxId || 'OK'}</span>
              `}
            </td>
          </tr>
        `;
      }).join('');
    }
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-rose-500 font-medium">Erreur lors du chargement des données.</td></tr>`;
  }
}

async function simulatePayment(paymentId) {
  try {
    const res = await fetch('/api/v1/payments/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentId,
        provider: 'TMONEY',
        providerTxId: `TM_${Date.now().toString().slice(-6)}`,
      }),
    });
    const json = await res.json();
    if (json.success) {
      showToast(`Paiement de ${paymentId} encaissé avec succès !`);
      playNotificationChime();
      loadPayments();
      loadOverview();
    }
  } catch (err) {
    console.error(err);
    showToast('Erreur de simulation', 'error');
  }
}

// =====================================================================
// COMMANDES (PULSEEVENTS)
// =====================================================================
async function loadEvents() {
  if (!currentMerchant || !currentMerchant.activeModules.includes('events')) return;

  try {
    const res = await fetch('/api/v1/events', {
      headers: { 'X-Pulse-Api-Key': currentMerchant.apiKey },
    });
    const json = await res.json();
    if (json.success) {
      renderKanban(json.data || []);
    }
  } catch (err) {
    console.error(err);
  }
}

function renderKanban(events) {
  const groups = {
    CREATED: events.filter(e => e.status === 'CREATED'),
    PREPARING: events.filter(e => e.status === 'PREPARING'),
    READY: events.filter(e => e.status === 'READY'),
    DELIVERED: events.filter(e => e.status === 'DELIVERED'),
  };

  document.getElementById('badgeCount-created').textContent = groups.CREATED.length;
  document.getElementById('badgeCount-preparing').textContent = groups.PREPARING.length;
  document.getElementById('badgeCount-ready').textContent = groups.READY.length;
  document.getElementById('badgeCount-delivered').textContent = groups.DELIVERED.length;

  const emptyMsg = '<div class="text-xs text-slate-400 italic p-6 text-center font-medium">Aucune commande</div>';
  document.getElementById('col-created').innerHTML = groups.CREATED.map(e => renderOrderCard(e, 'CREATED')).join('') || emptyMsg;
  document.getElementById('col-preparing').innerHTML = groups.PREPARING.map(e => renderOrderCard(e, 'PREPARING')).join('') || emptyMsg;
  document.getElementById('col-ready').innerHTML = groups.READY.map(e => renderOrderCard(e, 'READY')).join('') || emptyMsg;
  document.getElementById('col-delivered').innerHTML = groups.DELIVERED.map(e => renderOrderCard(e, 'DELIVERED')).join('') || emptyMsg;
}

function renderOrderCard(event, currentStatus) {
  const timeStr = new Date(event.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const itemsHtml = event.items.map(i => `
    <div class="flex justify-between py-1 text-xs">
      <span class="text-slate-800 font-semibold">${i.quantity}x ${i.name}</span>
      <span class="font-mono text-slate-500">${(i.quantity * i.unitPrice).toLocaleString()}</span>
    </div>
  `).join('');

  let actionBtn = '';
  if (currentStatus === 'CREATED') {
    actionBtn = `
      <button onclick="advanceOrderStatus('${event.id}', 'PREPARING')" class="w-full mt-2 py-2 px-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"/></svg>
        <span>Lancer en cuisine</span>
      </button>
    `;
  } else if (currentStatus === 'PREPARING') {
    actionBtn = `
      <button onclick="advanceOrderStatus('${event.id}', 'READY')" class="w-full mt-2 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg>
        <span>Marquer prêt à servir</span>
      </button>
    `;
  } else if (currentStatus === 'READY') {
    actionBtn = `
      <button onclick="advanceOrderStatus('${event.id}', 'DELIVERED')" class="w-full mt-2 py-2 px-3 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
        <span>Commande livrée</span>
      </button>
    `;
  }

  return `
    <div class="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2.5 text-xs hover:border-slate-300 transition-colors">
      <div class="flex items-center justify-between border-b border-slate-100 pb-2">
        <span class="font-mono font-extrabold text-slate-900">${event.id}</span>
        <span class="text-[11px] text-slate-400 font-mono font-medium">${timeStr}</span>
      </div>
      <div>
        <span class="font-bold text-slate-900 text-sm block">${event.customerName}</span>
        <span class="text-slate-500 font-mono text-[11px]">${event.customerPhone}</span>
        ${event.customerAddress ? `<span class="text-slate-400 text-[10px] block truncate mt-0.5">${event.customerAddress}</span>` : ''}
      </div>
      <div class="border-t border-b border-slate-100 py-2 divide-y divide-slate-50">
        ${itemsHtml}
      </div>
      <div class="flex justify-between items-baseline font-bold pt-0.5">
        <span class="text-slate-500 text-xs">Total</span>
        <span class="font-mono text-brand-700 text-sm font-extrabold">${event.totalAmount.toLocaleString()} FCFA</span>
      </div>
      <div class="pt-1 flex items-center justify-between">
        <a href="${event.trackingUrl}" target="_blank" class="text-brand-600 hover:text-brand-800 font-bold text-[11px] flex items-center gap-1">
          <span>Suivi client en direct</span>
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
        </a>
      </div>
      ${actionBtn}
    </div>
  `;
}

async function advanceOrderStatus(eventId, newStatus) {
  try {
    const res = await fetch(`/api/v1/events/${eventId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Pulse-Api-Key': currentMerchant.apiKey,
      },
      body: JSON.stringify({ status: newStatus }),
    });

    const json = await res.json();
    if (json.success) {
      showToast(`Statut mis à jour : ${newStatus}`);
      playNotificationChime();
      loadEvents();
      loadOverview();
    }
  } catch (err) {
    console.error(err);
    showToast('Erreur de mise à jour', 'error');
  }
}

async function simulateCustomerOrder() {
  if (!currentMerchant) return;

  const names = ['Koffi Mensah', 'Afiwa Lawson', 'Kodjo Amégan', 'Enyonam D.'];
  const name = names[Math.floor(Math.random() * names.length)];

  try {
    const res = await fetch('/api/v1/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Pulse-Api-Key': currentMerchant.apiKey,
      },
      body: JSON.stringify({
        eventType: 'order',
        customer: { name, phone: '+22890123456', address: 'Lomé Centre' },
        items: [
          { name: 'Burger Brïm Signature', quantity: 1, unitPrice: 3500 },
          { name: 'Frites Fraîches', quantity: 1, unitPrice: 1500 },
        ],
        totalAmount: 5000,
      }),
    });

    const json = await res.json();
    if (json.success) {
      showToast(`Nouvelle commande reçue (#${json.data.eventId}) !`);
      playNotificationChime();
      loadEvents();
      loadOverview();
    }
  } catch (err) {
    console.error(err);
    showToast('Erreur création commande', 'error');
  }
}

// =====================================================================
// PRODUITS & RUPTURES (PULSESTOCK)
// =====================================================================
async function loadStock() {
  if (!currentMerchant || !currentMerchant.activeModules.includes('stock')) return;
  const grid = document.getElementById('stockItemsGrid');
  grid.innerHTML = `<div class="p-8 text-center text-slate-400 font-medium col-span-full">Chargement...</div>`;

  try {
    const res = await fetch('/api/v1/stock', {
      headers: { 'X-Pulse-Api-Key': currentMerchant.apiKey },
    });
    const json = await res.json();

    if (json.success) {
      const items = json.data || [];
      if (items.length === 0) {
        grid.innerHTML = `<div class="p-8 text-center text-slate-400 font-medium col-span-full">Aucun article configuré pour cet établissement.</div>`;
        return;
      }

      grid.innerHTML = items.map(item => {
        const isAvailable = item.isAvailable;
        return `
          <div class="${isAvailable ? 'bg-white border-slate-200' : 'bg-rose-50/50 border-rose-200'} border rounded-xl p-5 flex flex-col justify-between shadow-xs hover:border-slate-300 transition-all">
            <div class="flex items-start justify-between gap-3">
              <div>
                <span class="font-bold text-sm text-slate-900 block">${item.name}</span>
                <span class="text-xs font-mono text-slate-400 font-medium">Réf : ${item.ref}</span>
              </div>
              <span class="text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                isAvailable ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-100 text-rose-800 border border-rose-300'
              }">
                ${isAvailable ? 'En Stock' : 'Épuisé'}
              </span>
            </div>

            <div class="mt-5 pt-3.5 border-t ${isAvailable ? 'border-slate-100' : 'border-rose-200'} flex items-center justify-between">
              <span class="text-xs text-slate-500 font-medium">Disponibilité :</span>
              <button onclick="toggleProductStock('${item.ref}', ${!isAvailable}, '${item.name.replace(/'/g, "\\'")}')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                isAvailable
                  ? 'bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 shadow-xs'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
              }">
                ${isAvailable ? 'Déclarer Rupture' : 'Remettre en Vente'}
              </button>
            </div>
          </div>
        `;
      }).join('');
    }
  } catch (err) {
    console.error(err);
    grid.innerHTML = `<div class="p-8 text-center text-rose-500 font-medium col-span-full">Erreur de chargement.</div>`;
  }
}

async function toggleProductStock(ref, newAvailability, name) {
  try {
    const res = await fetch('/api/v1/stock/toggle', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'X-Pulse-Api-Key': currentMerchant.apiKey,
      },
      body: JSON.stringify({ ref, isAvailable: newAvailability, name }),
    });

    const json = await res.json();
    if (json.success) {
      showToast(`${name} : ${newAvailability ? 'Remis en vente' : 'Déclaré en rupture'}`);
      loadStock();
      loadOverview();
    }
  } catch (err) {
    console.error(err);
    showToast('Erreur de mise à jour', 'error');
  }
}

// ===============================================================
// FONCTIONS DE L'ESPACE INTÉGRATION FACILE (ZÉRO FRICTION)
// ===============================================================

function copySnippet(elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;
  navigator.clipboard.writeText(el.textContent.trim()).then(() => {
    showToast('Code copié dans le presse-papier !');
  }).catch(() => {
    showToast('Erreur lors de la copie', 'error');
  });
}

function updateButtonGenerator() {
  const amountInput = document.getElementById('genBtnAmount');
  const textInput = document.getElementById('genBtnText');
  const previewText = document.getElementById('genBtnPreviewText');
  const codeTextarea = document.getElementById('genBtnCode');

  if (!amountInput || !textInput || !previewText || !codeTextarea) return;

  const amount = Number(amountInput.value) || 3500;
  const text = textInput.value || `Payer ${amount.toLocaleString('fr-FR')} FCFA`;
  previewText.textContent = text;

  const origin = window.location.origin;
  const apiKey = currentMerchant ? currentMerchant.apiKey : 'pk_live_votre_cle';

  const generatedHtml = `<!-- Bouton PulsePay Clé en Main -->
<script src="${origin}/pulse.js"></script>
<button onclick="Pulse.init({ apiKey: '${apiKey}' }); Pulse.pay({ amount: ${amount}, description: '${text.replace(/'/g, "\\'")}' })" style="background:#16a34a;color:#ffffff;font-weight:700;padding:12px 24px;border-radius:10px;border:none;cursor:pointer;font-family:sans-serif;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,0.12);">
  ${text}
</button>`;

  codeTextarea.value = generatedHtml;
}

function copyGeneratedButtonCode() {
  const textarea = document.getElementById('genBtnCode');
  if (!textarea) return;
  textarea.select();
  navigator.clipboard.writeText(textarea.value).then(() => {
    showToast('Code du bouton copié ! Prêt à être collé sur votre site.');
  }).catch(() => {
    showToast('Erreur lors de la copie', 'error');
  });
}

async function testLivePayment() {
  if (!currentMerchant) {
    showToast('Veuillez vous connecter d\'abord', 'error');
    return;
  }
  try {
    showToast('Génération de la session de paiement test...');
    const res = await fetch('/api/v1/payments/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Pulse-Api-Key': currentMerchant.apiKey,
      },
      body: JSON.stringify({
        amount: 500,
        currency: 'XOF',
        description: `Test d'encaissement direct — ${currentMerchant.name}`,
        customer: { name: 'Commerçant (Test)', phone: currentMerchant.phone || '+22890000000' },
      }),
    });
    const json = await res.json();
    if (json.success && json.data && json.data.checkoutUrl) {
      window.open(json.data.checkoutUrl, '_blank');
      showToast('Page de paiement ouverte dans un nouvel onglet !');
    } else {
      showToast(json.error || 'Erreur lors du test', 'error');
    }
  } catch (err) {
    console.error(err);
    showToast('Impossible de joindre le serveur', 'error');
  }
}

