/**
 * SLM Prompt Optimizer & LLM Evaluation Hub
 * Frontend Application Controller (app.js)
 */

// Application State
const state = {
  activeTab: 'chat',
  dashboardMode: 'benchmark', // 'benchmark' (13,338 test set) or 'live'
  benchmarkActiveModel: 'all', // 'all', 'flan_adafactor', 'flan_adamw', 't5_adafactor', 't5_adamw'
  slmModels: [],
  downstreamProviders: {},
  downstreamModels: [],
  selectedProvider: 'ollama',
  presets: [],
  benchmarksSummary: null,
  historicalSamples: [],
  liveMetrics: null,
  charts: {}
};

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', async () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  // Bind textarea input and keyboard shortcuts
  const promptInput = document.getElementById('prompt-input-text');
  if (promptInput) {
    promptInput.addEventListener('input', () => handlePromptInput(promptInput));
    promptInput.addEventListener('keydown', (e) => handlePromptKeyDown(e));
  }

  // Global Ctrl+K / Cmd+K for New Chat
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      startNewChat();
    }
  });

  // Downstream select change listener to update header pill
  const downstreamSelect = document.getElementById('select-downstream-model');
  if (downstreamSelect) {
    downstreamSelect.addEventListener('change', updateHeaderDownstreamPill);
  }

  // Load initial data
  await Promise.all([
    fetchSystemStatus(),
    fetchSLMs(),
    fetchDownstreamModels(),
    fetchPresets(),
    fetchBenchmarksSummary(),
    fetchHistoricalBenchmarks()
  ]);

  renderPathwaysComparisonCards();
  if (state.dashboardMode === 'benchmark') {
    updateBenchmarkKPIs();
  }
});

// -----------------------------------------------------------------------------
// Navigation & Tab Switching
// -----------------------------------------------------------------------------

function switchTab(tabId) {
  state.activeTab = tabId;

  // Toggle tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  const activeBtn = document.getElementById(`tab-btn-${tabId}`);
  if (activeBtn) activeBtn.classList.add('active');

  // Toggle tab panels
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.add('hidden');
  });
  const activePanel = document.getElementById(`tab-content-${tabId}`);
  if (activePanel) {
    activePanel.classList.remove('hidden');
  }

  // Initialize or re-render charts when dashboard opens
  if (tabId === 'dashboard') {
    renderPathwaysComparisonCards();
    if (state.dashboardMode === 'benchmark') {
      updateBenchmarkKPIs();
    } else {
      updateLiveKPIs();
    }
    renderDashboardCharts();
    renderBenchmarkTable();
  }

  if (window.lucide) {
    lucide.createIcons();
  }
}

// -----------------------------------------------------------------------------
// Data Fetching
// -----------------------------------------------------------------------------

async function fetchSystemStatus() {
  try {
    const res = await fetch('/api/status');
    if (!res.ok) return;
    const data = await res.json();
    
    // Update GPU badge
    const gpuText = document.getElementById('gpu-name-text');
    if (gpuText) {
      gpuText.innerText = data.cuda_available ? `${data.gpu_name} (CUDA)` : 'CPU Mode';
    }

    // Update Ollama status badge
    const ollamaText = document.getElementById('ollama-text');
    const ollamaOnline = data.providers?.ollama?.online;
    if (ollamaText) {
      if (ollamaOnline) {
        const m = data.providers.ollama.models[0] || 'online';
        ollamaText.innerText = `Ollama: ${m}`;
      } else {
        ollamaText.innerText = 'Ollama: Offline';
      }
    }

    // Update settings badges
    const setOllamaStatus = document.getElementById('settings-ollama-status');
    if (setOllamaStatus) {
      setOllamaStatus.innerText = ollamaOnline ? 'Online' : 'Offline';
      setOllamaStatus.className = ollamaOnline 
        ? 'text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono'
        : 'text-[11px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-mono';
    }
  } catch (err) {
    console.error('Failed to fetch system status:', err);
  }
}

async function fetchSLMs() {
  try {
    const res = await fetch('/api/slms');
    if (!res.ok) return;
    state.slmModels = await res.json();

    const select = document.getElementById('select-slm');
    if (select) {
      select.innerHTML = '';
      state.slmModels.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.id;
        let suffix = '';
        if (m.recommended) suffix += ' [Recommended]';
        if (m.params > 0) suffix += ` (${(m.params / 1e6).toFixed(1)}M)`;
        opt.innerText = `${m.name}${suffix}`;
        if (m.recommended) opt.selected = true;
        select.appendChild(opt);
      });
      onSlmChanged();
    }

    renderModelRegistry();
  } catch (err) {
    console.error('Failed to fetch SLMs:', err);
  }
}

function onSlmChanged() {
  const select = document.getElementById('select-slm');
  const mid = select?.value;
  const model = state.slmModels.find(m => m.id === mid);
  if (!model) return;

  const badge = document.getElementById('slm-param-badge');
  if (badge) {
    badge.innerText = model.params > 0 ? `${(model.params / 1e6).toFixed(1)}M` : 'Rule-Engine';
  }

  const desc = document.getElementById('slm-desc');
  if (desc) {
    desc.innerText = model.description || '';
  }

  const pill = document.getElementById('active-slm-pill');
  if (pill) {
    pill.innerText = model.name;
  }
}

async function fetchDownstreamModels() {
  try {
    const res = await fetch('/api/downstream-models');
    if (!res.ok) return;
    const data = await res.json();
    state.downstreamProviders = data.providers;
    state.downstreamModels = data.models;
    populateDownstreamModels();
  } catch (err) {
    console.error('Failed to fetch downstream models:', err);
  }
}

function setDownstreamProvider(provider) {
  state.selectedProvider = provider;

  // Update button active states
  ['ollama', 'lmstudio', 'none'].forEach(p => {
    const btn = document.getElementById(`btn-provider-${p}`);
    if (btn) {
      if (p === provider) {
        btn.className = 'py-1 px-1.5 text-[11px] rounded border border-emerald-500/40 bg-emerald-500/20 text-emerald-200 font-medium text-center transition';
      } else {
        btn.className = 'py-1 px-1.5 text-[11px] rounded border border-[#424242] bg-[#212121] text-[#8e8e8e] font-medium text-center hover:border-[#676767] transition';
      }
    }
  });

  populateDownstreamModels();
}

function updateHeaderDownstreamPill() {
  const select = document.getElementById('select-downstream-model');
  const pill = document.getElementById('header-downstream-pill');
  if (pill && select) {
    pill.innerText = select.value || state.selectedProvider;
  }
}

function populateDownstreamModels() {
  const select = document.getElementById('select-downstream-model');
  if (!select) return;

  select.innerHTML = '';
  const filtered = state.downstreamModels.filter(m => m.provider === state.selectedProvider);

  if (filtered.length === 0) {
    const opt = document.createElement('option');
    opt.value = 'default';
    opt.innerText = state.selectedProvider === 'none' ? 'None (Optimize Only)' : 'No models detected (Check Connection)';
    select.appendChild(opt);
    updateHeaderDownstreamPill();
    return;
  }

  filtered.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.model_name;
    opt.innerText = m.display_name;
    select.appendChild(opt);
  });

  updateHeaderDownstreamPill();
}

async function fetchPresets() {
  try {
    const res = await fetch('/api/presets');
    if (!res.ok) return;
    state.presets = await res.json();
  } catch (err) {
    console.error('Failed to fetch presets:', err);
  }
}

function loadSamplePreset(presetId) {
  const preset = state.presets.find(p => p.id === presetId);
  if (!preset) return;

  switchTab('chat');
  const promptInput = document.getElementById('prompt-input-text');
  if (promptInput) {
    promptInput.value = preset.prompt;
    handlePromptInput(promptInput);
  }

  const jsonInput = document.getElementById('json-data-input');
  const toonToggle = document.getElementById('toggle-use-toon');

  if (preset.data) {
    if (toonToggle) toonToggle.checked = true;
    if (jsonInput) jsonInput.value = JSON.stringify(preset.data, null, 2);
  } else {
    if (jsonInput) jsonInput.value = '';
  }
  updateToonAttachmentState();
}

function loadArenaPreset(presetId) {
  const preset = state.presets.find(p => p.id === presetId);
  if (!preset) return;
  const arenaInput = document.getElementById('arena-prompt-input');
  if (arenaInput) arenaInput.value = preset.prompt;
}

function toggleToonDataEditor() {
  const checked = document.getElementById('toggle-use-toon')?.checked;
  const container = document.getElementById('toon-editor-container');
  if (container) {
    container.style.display = checked ? 'block' : 'none';
  }
  updateToonAttachmentState();
}

function clearJsonData() {
  const jsonInput = document.getElementById('json-data-input');
  if (jsonInput) jsonInput.value = '';
  updateToonAttachmentState();
}

function openToonModal() {
  const modal = document.getElementById('toon-modal');
  if (modal) {
    modal.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }
}

function closeToonModal() {
  const modal = document.getElementById('toon-modal');
  if (modal) modal.classList.add('hidden');
  updateToonAttachmentState();
}

function updateToonAttachmentState() {
  const jsonRaw = document.getElementById('json-data-input')?.value.trim();
  const pill = document.getElementById('attached-toon-pill');
  const countEl = document.getElementById('attached-toon-count');
  const sidebarLabel = document.getElementById('toon-sidebar-label');
  const toonToggle = document.getElementById('toggle-use-toon');

  if (jsonRaw) {
    try {
      const parsed = JSON.parse(jsonRaw);
      const count = Array.isArray(parsed) ? `${parsed.length} items` : 'Object';
      if (pill) pill.classList.remove('hidden');
      if (countEl) countEl.innerText = count;
      if (sidebarLabel) sidebarLabel.innerText = `Data Attached (${count})`;
      if (toonToggle) toonToggle.checked = true;
    } catch (e) {
      if (pill) pill.classList.remove('hidden');
      if (countEl) countEl.innerText = 'JSON Attached';
      if (sidebarLabel) sidebarLabel.innerText = 'Data Attached (JSON)';
    }
  } else {
    if (pill) pill.classList.add('hidden');
    if (sidebarLabel) sidebarLabel.innerText = 'Attach Structured JSON Data';
  }
}

function loadJsonSample(type) {
  const jsonInput = document.getElementById('json-data-input');
  if (!jsonInput) return;
  if (type === 'ecommerce') {
    jsonInput.value = JSON.stringify([
      { id: 101, item: "Wireless Mechanical Keyboard", price: 89.99, qty: 1, status: "Shipped" },
      { id: 102, item: "Ergonomic Vertical Mouse", price: 49.50, qty: 2, status: "Delivered" },
      { id: 103, item: "USB-C Dual 4K Docking Station", price: 149.00, qty: 1, status: "Processing" },
      { id: 104, item: "Braided Thunderbolt 4 Cable 2m", price: 29.95, qty: 3, status: "Shipped" },
      { id: 105, item: "Aluminum Monitor Riser Stand", price: 39.99, qty: 1, status: "Delivered" }
    ], null, 2);
  } else if (type === 'telemetry') {
    jsonInput.value = JSON.stringify([
      { node_id: "us-east-prod-01", cpu_pct: 94.2, mem_pct: 88.5, status: "CRITICAL" },
      { node_id: "us-east-prod-02", cpu_pct: 34.1, mem_pct: 42.0, status: "HEALTHY" },
      { node_id: "eu-west-prod-01", cpu_pct: 41.8, mem_pct: 51.3, status: "HEALTHY" },
      { node_id: "ap-south-prod-01", cpu_pct: 98.7, mem_pct: 91.2, status: "ALERT" }
    ], null, 2);
  }
  updateToonAttachmentState();
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  sidebar.classList.toggle('hidden');
}

function handlePromptInput(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 180) + 'px';
  const val = el.value.trim();
  const btn = document.getElementById('btn-send-prompt');
  const count = document.getElementById('char-count-text');
  if (btn) {
    btn.disabled = val.length === 0;
    if (val.length > 0) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  }
  if (count) {
    count.innerText = `${el.value.length} chars`;
  }
}

function handlePromptKeyDown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleChatSubmit(e);
  }
}

function startNewChat() {
  switchTab('chat');
  const container = document.getElementById('chat-messages-container');
  if (container) {
    container.innerHTML = `
      <div id="chat-welcome-card" class="my-auto py-12 flex flex-col items-center justify-center text-center space-y-6">
        <div class="w-12 h-12 rounded-2xl bg-[#2f2f2f] border border-[#424242] text-white flex items-center justify-center shadow-md">
          <i data-lucide="sparkles" class="w-6 h-6 text-emerald-400"></i>
        </div>
        <div class="space-y-1.5 max-w-md">
          <h2 class="text-xl font-semibold text-white">How can I optimize your prompt today?</h2>
          <p class="text-xs text-[#8e8e8e]">
            Fine-tuned semantic SLMs enrich prompts & TOON compresses structured data before dispatching to Ollama / LM Studio.
          </p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl text-left pt-2">
          <button onclick="loadSamplePreset('ecommerce_catalog')" class="starter-card group">
            <div class="text-xs font-semibold text-white group-hover:text-emerald-400 transition flex items-center justify-between">
              <span>📦 Orders & Inventory (TOON)</span>
              <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 text-[#8e8e8e] group-hover:text-emerald-400 transition"></i>
            </div>
            <p class="text-[11px] text-[#8e8e8e] mt-1 leading-snug">
              Compress 5 tabular order records by 56.5% tokens and draft an executive shipping alert.
            </p>
          </button>
          <button onclick="loadSamplePreset('vague_budget')" class="starter-card group">
            <div class="text-xs font-semibold text-white group-hover:text-emerald-400 transition flex items-center justify-between">
              <span>✈️ Trip Budget Planning</span>
              <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 text-[#8e8e8e] group-hover:text-emerald-400 transition"></i>
            </div>
            <p class="text-[11px] text-[#8e8e8e] mt-1 leading-snug">
              Enrich vague prompts with accommodation, transport, and itemized cost constraints.
            </p>
          </button>
          <button onclick="loadSamplePreset('server_telemetry')" class="starter-card group">
            <div class="text-xs font-semibold text-white group-hover:text-emerald-400 transition flex items-center justify-between">
              <span>🖥️ Server Telemetry Array</span>
              <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 text-[#8e8e8e] group-hover:text-emerald-400 transition"></i>
            </div>
            <p class="text-[11px] text-[#8e8e8e] mt-1 leading-snug">
              Convert sensor stream JSON to TOON format and summarize CPU/memory anomalies.
            </p>
          </button>
          <button onclick="loadSamplePreset('code_refactor')" class="starter-card group">
            <div class="text-xs font-semibold text-white group-hover:text-emerald-400 transition flex items-center justify-between">
              <span>🐍 Python Code Refactoring</span>
              <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 text-[#8e8e8e] group-hover:text-emerald-400 transition"></i>
            </div>
            <p class="text-[11px] text-[#8e8e8e] mt-1 leading-snug">
              Anticipate performance edge cases, type hints, and asymptotic complexity in one prompt.
            </p>
          </button>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }
  const promptInput = document.getElementById('prompt-input-text');
  if (promptInput) {
    promptInput.value = '';
    handlePromptInput(promptInput);
  }
}

function clearChatFeed() {
  startNewChat();
}

function escapeForAttribute(str) {
  if (!str) return '';
  return str.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
}

function copyToClipboard(text, btnElement) {
  if (!navigator.clipboard) return;
  navigator.clipboard.writeText(text).then(() => {
    if (btnElement) {
      const origHtml = btnElement.innerHTML;
      btnElement.innerHTML = `<i data-lucide="check" class="w-3 h-3 text-emerald-400"></i><span class="text-emerald-400">Copied</span>`;
      if (window.lucide) lucide.createIcons();
      setTimeout(() => {
        btnElement.innerHTML = origHtml;
        if (window.lucide) lucide.createIcons();
      }, 2000);
    }
  });
}

// -----------------------------------------------------------------------------
// TAB 1: Chat Pipeline Execution
// -----------------------------------------------------------------------------

async function handleChatSubmit(e) {
  if (e) e.preventDefault();

  const promptInput = document.getElementById('prompt-input-text');
  const prompt = promptInput?.value.trim();
  if (!prompt) return;

  const slmId = document.getElementById('select-slm')?.value || 'flan_adamw';
  const downstreamProvider = state.selectedProvider;
  const downstreamModel = document.getElementById('select-downstream-model')?.value || 'llama3:latest';
  const useToon = document.getElementById('toggle-use-toon')?.checked || false;
  const compareMode = document.getElementById('toggle-compare-mode')?.checked || false;

  let structuredData = null;
  const jsonRaw = document.getElementById('json-data-input')?.value.trim();
  if (useToon && jsonRaw) {
    try {
      structuredData = JSON.parse(jsonRaw);
    } catch (err) {
      alert('Invalid JSON in structured data field. Please correct before submitting.');
      return;
    }
  }

  // Clear input & reset height
  promptInput.value = '';
  promptInput.style.height = 'auto';
  const btnSend = document.getElementById('btn-send-prompt');
  if (btnSend) {
    btnSend.disabled = true;
    btnSend.classList.remove('active');
  }
  document.getElementById('char-count-text').innerText = '0 chars';

  // Hide welcome card
  const welcomeCard = document.getElementById('chat-welcome-card');
  if (welcomeCard) welcomeCard.remove();

  const container = document.getElementById('chat-messages-container');

  // Render User Message Bubble (ChatGPT Style)
  const userMsgId = 'msg-' + Date.now();
  const userCardHtml = `
    <div id="${userMsgId}" class="flex justify-end w-full">
      <div class="user-bubble">
        ${escapeHtml(prompt)}
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', userCardHtml);

  // Render Minimalist Loading Card (ChatGPT Style)
  const loadingId = 'loading-' + Date.now();
  const loadingHtml = `
    <div id="${loadingId}" class="flex items-center space-x-2.5 text-xs text-[#8e8e8e] py-3">
      <div class="w-3.5 h-3.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
      <span class="chatgpt-pulse">Optimizing prompt & running dual pathways...</span>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', loadingHtml);
  container.scrollTop = container.scrollHeight;
  if (window.lucide) lucide.createIcons();

  // Send API Request
  try {
    const payload = {
      prompt: prompt,
      slm_id: slmId,
      downstream_provider: downstreamProvider,
      downstream_model: downstreamModel,
      data: structuredData,
      use_toon: useToon,
      compare_mode: compareMode
    };

    const res = await fetch('/api/pipeline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    document.getElementById(loadingId)?.remove();

    if (!res.ok) {
      throw new Error(data.detail || 'Pipeline execution failed');
    }

    // Render Pipeline Results
    renderPipelineTurn(data, container);
    container.scrollTop = container.scrollHeight;

    // Refresh live metrics in background
    fetchLiveMetrics();

  } catch (err) {
    document.getElementById(loadingId)?.remove();
    const errorHtml = `
      <div class="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs w-full flex items-start gap-2">
        <i data-lucide="alert-circle" class="w-4 h-4 flex-shrink-0 mt-0.5"></i>
        <div>
          <div class="font-bold">Pipeline Error:</div>
          <div>${escapeHtml(err.message)}</div>
        </div>
      </div>
    `;
    container.insertAdjacentHTML('beforeend', errorHtml);
    if (window.lucide) lucide.createIcons();
  }
}

function renderPipelineTurn(data, container) {
  const opt = data.optimization || {};
  const down = data.downstream || {};
  const base = data.baseline;
  const comp = data.comparison;
  const p1 = data.pathway_slm_llm;
  const p2 = data.pathway_direct;

  const cardId = 'result-' + Date.now();

  let toonSectionHtml = '';
  if (opt.toon_stats) {
    const ts = opt.toon_stats;
    toonSectionHtml = `
      <div class="p-3 rounded-2xl bg-[#171717] border border-cyan-500/30 text-xs space-y-1.5 mb-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5 font-semibold text-cyan-300">
            <i data-lucide="minimize-2" class="w-3.5 h-3.5"></i>
            Stage 1: TOON Structured Compression
          </div>
          <span class="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
            ${ts.token_savings_pct || 0}% Tokens Saved
          </span>
        </div>
        <div class="grid grid-cols-3 gap-2 font-mono text-[11px] text-[#8e8e8e]">
          <div>JSON Chars: <span class="text-white font-bold">${ts.raw_json_chars || ts.json_char_length || 0}</span></div>
          <div>TOON Chars: <span class="text-white font-bold">${ts.toon_chars || ts.toon_char_length || 0}</span></div>
          <div>Saved: <span class="text-emerald-400 font-bold">${ts.saved_tokens || opt.toon_tokens_saved || 0} tok</span></div>
        </div>
      </div>
    `;
  }

  // Dual-Pathway Side-by-Side Hero Card (When compare_mode was active)
  if (base && comp) {
    const isLlmFaster = (comp.time_saved_ms || 0) > 0;
    const isTotalFaster = (comp.total_time_saved_ms || 0) > 0;
    const tokensSaved = comp.token_savings || 0;
    const rawMarkdown = marked.parse(base.response || '');
    const optMarkdown = marked.parse(down.response || '');

    const dualPathwayHtml = `
      <div id="${cardId}" class="space-y-4 w-full">
        ${toonSectionHtml}

        <!-- Dual-Pathway Minimal Scorecard Bar (Neumorphic Soft Raised) -->
        <div class="neu-raised-sm p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span class="font-bold text-white flex items-center gap-1.5">
              <i data-lucide="git-compare" class="w-3.5 h-3.5 text-amber-400"></i>
              Dual-Pathway A/B Comparison
            </span>
          </div>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="neu-pill-badge px-3 py-1 font-bold ${isLlmFaster ? 'text-emerald-300' : 'text-[#94a3b8]'}">
              ${comp.summary_verdict || (isLlmFaster ? `⚡ Pathway 1 saved ${comp.time_saved_ms}ms on LLM` : 'Dual evaluation complete')}
            </span>
          </div>
        </div>

        <!-- Side-by-Side Dual-Pathway Response Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          
          <!-- LEFT COLUMN: Pathway 2 (Direct LLM Baseline) -->
          <div class="neu-raised-sm p-4 flex flex-col justify-between space-y-3">
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-[#2c3342]/40 pb-2">
                <div class="flex items-center gap-1.5 font-bold text-rose-300 text-xs">
                  <span class="w-5 h-5 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center font-mono text-[10px] neu-pill-badge">2</span>
                  <span>Pathway 2: Direct (Baseline)</span>
                </div>
                <span class="text-[10px] font-mono neu-pill-badge text-[#94a3b8]">${base.latency_ms} ms</span>
              </div>

              <!-- Direct LLM Response Body -->
              <div class="prose-chat text-xs text-[#f1f5f9] leading-relaxed max-h-96 overflow-y-auto pr-1">
                ${rawMarkdown}
              </div>
            </div>

            <div class="pt-2 border-t border-[#2c3342]/40 flex items-center justify-between text-[11px] font-mono text-[#94a3b8]">
              <span>${base.completion_tokens || 0} tok &bull; ${base.tokens_per_sec || 0} tok/s</span>
              <button onclick="copyToClipboard(\`${escapeForAttribute(base.response || '')}\`, this)" class="neu-btn px-2.5 py-1 text-[10px] text-[#94a3b8] hover:text-white flex items-center gap-1">
                <i data-lucide="copy" class="w-3 h-3"></i>
                <span>Copy</span>
              </button>
            </div>
          </div>

          <!-- RIGHT COLUMN: Pathway 1 (SLM + LLM Optimized) -->
          <div class="neu-raised-sm p-4 flex flex-col justify-between space-y-3 border-emerald-500/20">
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-[#2c3342]/40 pb-2">
                <div class="flex items-center gap-1.5 font-bold text-emerald-300 text-xs">
                  <span class="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-mono text-[10px] neu-pill-badge">1</span>
                  <span>Pathway 1: Optimized (${opt.model_id})</span>
                </div>
                <div class="flex items-center gap-2 text-[10px] font-mono">
                  <span class="text-emerald-400 font-bold neu-pill-badge">${down.latency_ms} ms</span>
                </div>
              </div>

              <!-- Collapsible SLM Prompt Rewrite Disclosure -->
              <details class="text-xs neu-sunken p-2.5 cursor-pointer">
                <summary class="font-semibold text-emerald-400 flex items-center justify-between">
                  <span>SLM Rewritten Prompt (${opt.optimized_tokens} tokens)</span>
                  <span class="text-[10px] text-[#94a3b8] font-mono">${opt.slm_latency_ms} ms</span>
                </summary>
                <div class="mt-2 text-xs font-mono text-[#f1f5f9] select-all bg-[#181b22] p-2.5 rounded-lg border border-[#2c3342]/30">
                  ${escapeHtml(opt.optimized_prompt)}
                </div>
              </details>

              <!-- Optimized LLM Response Body -->
              <div class="prose-chat text-xs text-[#f1f5f9] leading-relaxed max-h-96 overflow-y-auto pr-1">
                ${optMarkdown}
              </div>
            </div>

            <div class="pt-2 border-t border-[#2c3342]/40 flex items-center justify-between text-[11px] font-mono text-[#94a3b8]">
              <span>${down.completion_tokens || 0} tok &bull; ${down.tokens_per_sec || 0} tok/s</span>
              <button onclick="copyToClipboard(\`${escapeForAttribute(down.response || '')}\`, this)" class="neu-btn px-2.5 py-1 text-[10px] text-[#94a3b8] hover:text-white flex items-center gap-1">
                <i data-lucide="copy" class="w-3 h-3"></i>
                <span>Copy</span>
              </button>
            </div>
          </div>

        </div>

        <!-- Expandable Detailed Metrics Table (Neumorphic Inset) -->
        <details class="text-xs neu-raised-sm p-3.5 cursor-pointer">
          <summary class="font-semibold text-[#94a3b8] hover:text-white transition flex items-center gap-2">
            <i data-lucide="activity" class="w-3.5 h-3.5 text-indigo-400"></i>
            <span>View Comparative Telemetry Breakdown</span>
          </summary>
          <div class="mt-3 overflow-x-auto font-mono text-[11px] neu-sunken p-1">
            <table class="w-full text-left">
              <thead class="text-[#94a3b8] border-b border-[#2c3342]/40 text-[10px] uppercase">
                <tr>
                  <th class="py-1 px-2">Parameter</th>
                  <th class="py-1 px-2 text-rose-300">Pathway 2: Direct LLM</th>
                  <th class="py-1 px-2 text-emerald-300">Pathway 1: SLM + LLM</th>
                  <th class="py-1 px-2 text-right">Delta</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#2c3342]/30 text-[#f1f5f9]">
                <tr>
                  <td class="py-1.5 px-2 font-sans text-[#94a3b8]">Prompt Tokens</td>
                  <td class="py-1.5 px-2">${opt.raw_tokens} tokens</td>
                  <td class="py-1.5 px-2">${opt.optimized_tokens} tokens</td>
                  <td class="py-1.5 px-2 text-right font-bold ${opt.reduction_pct >= 0 ? 'text-emerald-400' : 'text-purple-400'}">${opt.reduction_pct >= 0 ? '-' : '+'}${Math.abs(opt.reduction_pct)}%</td>
                </tr>
                <tr>
                  <td class="py-1.5 px-2 font-sans text-[#94a3b8]">LLM Generation Latency</td>
                  <td class="py-1.5 px-2 text-rose-300">${base.latency_ms} ms</td>
                  <td class="py-1.5 px-2 text-emerald-300">${down.latency_ms} ms</td>
                  <td class="py-1.5 px-2 text-right font-bold ${isLlmFaster ? 'text-emerald-400' : 'text-[#94a3b8]'}">${isLlmFaster ? '-' + comp.time_saved_ms + ' ms faster' : '+' + Math.abs(comp.time_saved_ms) + ' ms'}</td>
                </tr>
                <tr>
                  <td class="py-1.5 px-2 font-sans text-[#94a3b8]">Total E2E Latency</td>
                  <td class="py-1.5 px-2">${base.latency_ms} ms</td>
                  <td class="py-1.5 px-2">${Math.round(opt.slm_latency_ms + down.latency_ms)} ms</td>
                  <td class="py-1.5 px-2 text-right font-bold ${isTotalFaster ? 'text-emerald-400' : 'text-[#94a3b8]'}">${isTotalFaster ? '-' + comp.total_time_saved_ms + ' ms' : '+' + Math.abs(comp.total_time_saved_ms) + ' ms'}</td>
                </tr>
                <tr>
                  <td class="py-1.5 px-2 font-sans text-[#94a3b8]">Completion Tokens</td>
                  <td class="py-1.5 px-2">${base.completion_tokens || 0} tokens</td>
                  <td class="py-1.5 px-2">${down.completion_tokens || 0} tokens</td>
                  <td class="py-1.5 px-2 text-right font-bold ${tokensSaved > 0 ? 'text-emerald-400' : 'text-[#94a3b8]'}">${tokensSaved > 0 ? '-' + tokensSaved + ' tokens saved' : '+' + Math.abs(tokensSaved) + ' tokens'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </details>
      </div>
    `;

    container.insertAdjacentHTML('beforeend', dualPathwayHtml);
    if (window.lucide) lucide.createIcons();
    return;
  }

  // Single-Pathway Fallback
  const slmHtml = `
    <div class="neu-raised-sm p-4 text-xs space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="neu-pill-badge font-semibold font-mono text-[11px] text-purple-300">
            Stage 1: SLM (${opt.model_meta?.name || opt.model_id})
          </span>
          <span class="text-[#94a3b8] font-mono text-[10px]">&bull; ${opt.slm_latency_ms} ms</span>
        </div>
        <div class="flex items-center gap-2 font-mono text-[11px]">
          <span class="text-[#94a3b8]">Tokens: ${opt.raw_tokens} &rarr; <span class="text-white font-bold">${opt.optimized_tokens}</span></span>
        </div>
      </div>
      <div class="neu-sunken p-3 text-[#f1f5f9] font-mono text-xs select-all">
        ${escapeHtml(opt.optimized_prompt)}
      </div>
    </div>
  `;

  let downstreamHtml = '';
  if (down.provider !== 'none') {
    const renderedMarkdown = marked.parse(down.response || '');
    downstreamHtml = `
      <div class="neu-raised p-5 text-xs space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#2c3342]/40 pb-2">
          <div class="flex items-center gap-2">
            <span class="neu-pill-badge font-semibold font-mono text-[11px] flex items-center gap-1 text-emerald-300">
              <i data-lucide="bot" class="w-3.5 h-3.5"></i>
              ${down.provider.toUpperCase()}: ${down.model}
            </span>
            <span class="text-[#94a3b8] font-mono text-[11px] neu-pill-badge">${down.latency_ms} ms</span>
          </div>
          <div class="flex items-center gap-3 font-mono text-[11px] text-[#94a3b8]">
            <span>Tokens: <strong class="text-white">${down.completion_tokens || 0}</strong></span>
            <span>Speed: <strong class="text-emerald-400">${down.tokens_per_sec || 0} tok/s</strong></span>
          </div>
        </div>
        <div class="prose-chat text-sm text-[#f1f5f9] leading-relaxed max-w-none">
          ${renderedMarkdown}
        </div>
        <div class="pt-2 border-t border-[#2c3342]/40 flex justify-end">
          <button onclick="copyToClipboard(\`${escapeForAttribute(down.response || '')}\`, this)" class="neu-btn px-3 py-1 text-[10px] text-[#94a3b8] hover:text-white flex items-center gap-1">
            <i data-lucide="copy" class="w-3 h-3"></i>
            <span>Copy</span>
          </button>
        </div>
      </div>
    `;
  }

  const turnHtml = `
    <div id="${cardId}" class="w-full space-y-3">
      ${toonSectionHtml}
      ${slmHtml}
      ${downstreamHtml}
    </div>
  `;

  container.insertAdjacentHTML('beforeend', turnHtml);
  if (window.lucide) lucide.createIcons();
}

// -----------------------------------------------------------------------------
// TAB 2: Multi-SLM Head-to-Head Arena
// -----------------------------------------------------------------------------

async function runArenaTournament() {
  const prompt = document.getElementById('arena-prompt-input')?.value.trim();
  if (!prompt) {
    alert('Please enter a test prompt for the Arena Tournament.');
    return;
  }

  const checkboxes = document.querySelectorAll('.arena-model-cb:checked');
  const selectedModels = Array.from(checkboxes).map(cb => cb.value);

  if (selectedModels.length === 0) {
    alert('Please select at least one SLM model.');
    return;
  }

  const container = document.getElementById('arena-results-container');
  const btn = document.getElementById('btn-run-arena');
  if (btn) btn.disabled = true;

  container.innerHTML = `
    <div class="glass-panel rounded-2xl p-8 text-center loading-pulse space-y-3">
      <div class="w-8 h-8 border-3 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
      <div class="text-sm font-bold text-amber-300">Arena Tournament in Progress...</div>
      <p class="text-xs text-slate-400">Evaluating ${selectedModels.length} fine-tuned models on NVIDIA GeForce RTX 4070...</p>
    </div>
  `;

  try {
    const res = await fetch('/api/arena', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: prompt,
        model_ids: selectedModels
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Arena run failed');

    renderArenaResults(data);
  } catch (err) {
    container.innerHTML = `
      <div class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
        <strong>Tournament Error:</strong> ${escapeHtml(err.message)}
      </div>
    `;
  } finally {
    if (btn) btn.disabled = false;
  }
}

function renderArenaResults(data) {
  const container = document.getElementById('arena-results-container');
  const leaderboard = data.leaderboard || [];

  if (leaderboard.length === 0) {
    container.innerHTML = `<div class="text-xs text-slate-400">No models returned results.</div>`;
    return;
  }

  // Find winners
  const bestReduction = [...leaderboard].sort((a, b) => (b.reduction_pct || 0) - (a.reduction_pct || 0))[0];
  const lowestLatency = [...leaderboard].sort((a, b) => (a.latency_ms || 9999) - (b.latency_ms || 9999))[0];

  let cardsHtml = '';
  leaderboard.forEach((m, idx) => {
    const isCompWinner = m.model_id === bestReduction?.model_id && (m.reduction_pct || 0) > 0;
    const isSpeedWinner = m.model_id === lowestLatency?.model_id;

    cardsHtml += `
      <div class="glass-card rounded-2xl p-5 border ${isCompWinner ? 'border-amber-500/50 bg-amber-950/10' : 'border-slate-800'} space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center space-x-2">
            <span class="w-6 h-6 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-mono font-bold text-xs">
              #${idx + 1}
            </span>
            <span class="font-bold text-slate-100 text-sm">${m.model_name}</span>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
              ${m.params ? (m.params / 1e6).toFixed(1) + 'M' : 'Rule'}
            </span>
            ${isCompWinner ? '<span class="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">🏆 Best Compression</span>' : ''}
            ${isSpeedWinner ? '<span class="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30">⚡ Fastest Latency</span>' : ''}
          </div>

          <div class="flex items-center space-x-4 font-mono text-xs">
            <span class="text-slate-400">Latency: <strong class="text-white">${m.latency_ms} ms</strong></span>
            <span class="text-slate-400">Tokens: ${m.raw_tokens} &rarr; <strong class="text-white">${m.optimized_tokens}</strong></span>
            <span class="px-2 py-0.5 rounded-full font-bold ${m.reduction_pct >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-purple-500/20 text-purple-300'}">
              ${m.reduction_pct >= 0 ? '-' : '+'}${Math.abs(m.reduction_pct)}%
            </span>
          </div>
        </div>

        <!-- Output Prompt -->
        <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 font-mono text-xs leading-relaxed select-all">
          ${escapeHtml(m.rewritten_prompt || '')}
        </div>

        <div class="flex justify-end">
          <button onclick="dispatchArenaOutputToChat('${escapeHtml(m.rewritten_prompt || '')}')" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-semibold flex items-center gap-1.5 transition">
            <i data-lucide="send" class="w-3.5 h-3.5"></i>
            <span>Test Output in Chat</span>
          </button>
        </div>
      </div>
    `;
  });

  container.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-center justify-between px-1">
        <span class="text-xs font-semibold text-slate-300">Tournament Scorecard (${leaderboard.length} Models Tested)</span>
        <span class="text-xs font-mono text-slate-500">Baseline Prompt: ${data.raw_tokens} tokens</span>
      </div>
      ${cardsHtml}
    </div>
  `;

  if (window.lucide) lucide.createIcons();
}

function dispatchArenaOutputToChat(promptText) {
  switchTab('chat');
  const input = document.getElementById('prompt-input-text');
  if (input) {
    input.value = promptText;
    input.dispatchEvent(new Event('input'));
    input.focus();
  }
}

// -----------------------------------------------------------------------------
// TAB 3: Evaluation Dashboard & Charts
// -----------------------------------------------------------------------------

async function fetchBenchmarksSummary() {
  try {
    const res = await fetch('/api/benchmarks/summary');
    if (!res.ok) return;
    state.benchmarksSummary = await res.json();
    renderPathwaysComparisonCards();
    if (state.dashboardMode === 'benchmark') {
      updateBenchmarkKPIs();
      if (state.activeTab === 'dashboard') {
        renderDashboardCharts();
      }
    }
  } catch (err) {
    console.error('Failed to fetch benchmarks summary:', err);
  }
}

function switchDashboardMode(mode) {
  state.dashboardMode = mode;
  const btnBenchmark = document.getElementById('btn-mode-benchmark');
  const btnLive = document.getElementById('btn-mode-live');

  if (mode === 'benchmark') {
    if (btnBenchmark) {
      btnBenchmark.className = 'px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 bg-indigo-600 text-white shadow-sm';
    }
    if (btnLive) {
      btnLive.className = 'px-3.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-200 transition flex items-center gap-1.5';
    }
    updateBenchmarkKPIs();
  } else {
    if (btnLive) {
      btnLive.className = 'px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 bg-amber-600 text-white shadow-sm';
    }
    if (btnBenchmark) {
      btnBenchmark.className = 'px-3.5 py-1.5 rounded-lg text-slate-400 hover:text-slate-200 transition flex items-center gap-1.5';
    }
    updateLiveKPIs();
  }
  renderDashboardCharts();
}

function updateBenchmarkKPIs() {
  const summary = state.benchmarksSummary;

  const elEvals = document.getElementById('kpi-total-evals');
  if (elEvals) elEvals.innerText = (summary?.dataset_total_samples || 13338).toLocaleString();
  const subEvals = document.getElementById('kpi-sub-evals');
  if (subEvals) subEvals.innerText = 'Held-Out Test Set';
  const titleEvals = document.getElementById('kpi-title-evals');
  if (titleEvals) titleEvals.innerText = 'Total Samples';

  const elRed = document.getElementById('kpi-avg-reduction');
  if (elRed) elRed.innerText = '71.5%';
  const subRed = document.getElementById('kpi-sub-reduction');
  if (subRed) subRed.innerText = 'Flan-T5 Adafactor';
  const titleRed = document.getElementById('kpi-title-reduction');
  if (titleRed) titleRed.innerText = 'Top Token Reduction';

  const elWin = document.getElementById('kpi-win-rate');
  if (elWin) elWin.innerText = '84.3%';
  const subWin = document.getElementById('kpi-sub-winrate');
  if (subWin) subWin.innerText = '11,246 Wins (Adafactor)';
  const titleWin = document.getElementById('kpi-title-winrate');
  if (titleWin) titleWin.innerText = 'Tournament Win Rate';

  const elLat = document.getElementById('kpi-t5-latency');
  if (elLat) elLat.innerText = '13.4 ms';
  const subLat = document.getElementById('kpi-sub-latency');
  if (subLat) subLat.innerText = 'T5-Small(Adafactor) GPU';
  const titleLat = document.getElementById('kpi-title-latency');
  if (titleLat) titleLat.innerText = 'Fastest SLM Latency';

  const elToon = document.getElementById('kpi-toon-savings');
  if (elToon) elToon.innerText = '983,970';
  const subToon = document.getElementById('kpi-sub-tokens');
  if (subToon) subToon.innerText = 'Across 13,338 Queries';
  const titleToon = document.getElementById('kpi-title-tokens');
  if (titleToon) titleToon.innerText = 'Total Tokens Saved';

  const elCost = document.getElementById('kpi-cost-saved');
  if (elCost) elCost.innerText = '$0.1476';
  const subCost = document.getElementById('kpi-sub-cost');
  if (subCost) subCost.innerText = '$1,107 / 100M Tokens';
  const titleCost = document.getElementById('kpi-title-cost');
  if (titleCost) titleCost.innerText = 'Est. API Cost Saved';
}

function updateLiveKPIs() {
  const lm = state.liveMetrics;
  const totalRuns = lm?.total_runs || 0;

  const elEvals = document.getElementById('kpi-total-evals');
  if (elEvals) elEvals.innerText = totalRuns.toLocaleString();
  const subEvals = document.getElementById('kpi-sub-evals');
  if (subEvals) subEvals.innerText = 'Live Session Runs';
  const titleEvals = document.getElementById('kpi-title-evals');
  if (titleEvals) titleEvals.innerText = 'Total Evaluations';

  const elRed = document.getElementById('kpi-avg-reduction');
  if (elRed) elRed.innerText = `${lm?.avg_token_savings_pct || 0}%`;
  const subRed = document.getElementById('kpi-sub-reduction');
  if (subRed) subRed.innerText = 'Prompt Context Delta';
  const titleRed = document.getElementById('kpi-title-reduction');
  if (titleRed) titleRed.innerText = 'Avg Token Reduction';

  const elWin = document.getElementById('kpi-win-rate');
  if (elWin) elWin.innerText = totalRuns > 0 ? `${lm?.win_rate_pct}%` : '--';
  const subWin = document.getElementById('kpi-sub-winrate');
  if (subWin) subWin.innerText = 'Faster / More Concise';
  const titleWin = document.getElementById('kpi-title-winrate');
  if (titleWin) titleWin.innerText = 'SLM Win Rate';

  const elLat = document.getElementById('kpi-t5-latency');
  if (elLat) elLat.innerText = totalRuns > 0 ? `${lm?.avg_slm_latency_ms} ms` : '--';
  const subLat = document.getElementById('kpi-sub-latency');
  if (subLat) subLat.innerText = 'RTX 4070 GPU Overhead';
  const titleLat = document.getElementById('kpi-title-latency');
  if (titleLat) titleLat.innerText = 'Avg SLM Latency';

  const elToon = document.getElementById('kpi-toon-savings');
  if (elToon) elToon.innerText = (lm?.total_toon_tokens_saved || 0).toLocaleString();
  const subToon = document.getElementById('kpi-sub-tokens');
  if (subToon) subToon.innerText = 'Structured Context Saved';
  const titleToon = document.getElementById('kpi-title-tokens');
  if (titleToon) titleToon.innerText = 'TOON Tokens Saved';

  const elCost = document.getElementById('kpi-cost-saved');
  if (elCost) elCost.innerText = `$${(lm?.estimated_cost_saved_usd || 0).toFixed(4)}`;
  const subCost = document.getElementById('kpi-sub-cost');
  if (subCost) subCost.innerText = '@ $0.15/1M Tokens';
  const titleCost = document.getElementById('kpi-title-cost');
  if (titleCost) titleCost.innerText = 'Estimated Cost Saved';
}

function renderPathwaysComparisonCards() {
  const container = document.getElementById('pathways-comparison-cards');
  if (!container) return;

  const pa = state.benchmarksSummary?.pathway_analytics;
  if (!pa) return;

  const baseline = pa.direct_baseline || {
    name: 'Pathway 2: Direct (Prompt -> LLM)',
    total_input_tokens: 1375688,
    avg_input_tokens: 103.14,
    avg_prefill_latency_ms: 206.28
  };

  const pathways = pa.pathways || [];

  // 1. Direct LLM Baseline Card
  let html = `
    <div class="glass-card rounded-xl p-4 border border-rose-500/30 bg-rose-950/10 flex flex-col justify-between relative overflow-hidden">
      <div class="absolute top-0 right-0 w-16 h-16 bg-rose-500/10 rounded-bl-full pointer-events-none"></div>
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
            Baseline Standard
          </span>
          <span class="text-[10px] font-mono text-slate-400">Direct LLM</span>
        </div>
        <h4 class="text-xs font-bold text-slate-100 leading-tight">Pathway 2: Direct (Prompt &rarr; LLM)</h4>
        <p class="text-[11px] text-slate-400 mt-1 leading-normal">
          Unoptimized raw prompt evaluated directly by downstream LLM without pre-processing overhead.
        </p>

        <div class="mt-3.5 space-y-2 border-t border-slate-800/80 pt-2.5 text-[11px]">
          <div class="flex justify-between items-center">
            <span class="text-slate-400">SLM Overhead:</span>
            <span class="font-mono text-slate-500 font-semibold">0.0 ms (None)</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-400">LLM Prefill Latency:</span>
            <span class="font-mono text-rose-300 font-bold">${baseline.avg_prefill_latency_ms.toFixed(1)} ms</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-400">Total Turnaround:</span>
            <span class="font-mono text-rose-200 font-bold">${baseline.avg_prefill_latency_ms.toFixed(1)} ms</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-400">Avg Prompt Tokens:</span>
            <span class="font-mono text-slate-300">${baseline.avg_input_tokens.toFixed(1)} tok</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-slate-400">Token Reduction:</span>
            <span class="font-mono text-slate-500 font-bold">0.0% (Baseline)</span>
          </div>
        </div>
      </div>

      <div class="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between">
        <span class="text-[10px] font-mono text-slate-400">Amortization:</span>
        <span class="text-[10px] font-bold text-slate-400 font-mono">1.0x (Standard)</span>
      </div>
    </div>
  `;

  // 2. The 4 SLM Pathway Cards
  const borderColors = {
    'flan_adafactor': 'border-emerald-500/40 bg-emerald-950/15',
    'flan_adamw': 'border-blue-500/40 bg-blue-950/15',
    't5_adafactor': 'border-cyan-500/40 bg-cyan-950/15',
    't5_adamw': 'border-purple-500/40 bg-purple-950/15'
  };
  const badgeColors = {
    'flan_adafactor': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    'flan_adamw': 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    't5_adafactor': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    't5_adamw': 'bg-purple-500/20 text-purple-300 border-purple-500/40'
  };
  const highlightTexts = {
    'flan_adafactor': 'text-emerald-400',
    'flan_adamw': 'text-blue-400',
    't5_adafactor': 'text-cyan-400',
    't5_adamw': 'text-purple-400'
  };

  pathways.forEach(p => {
    const cardBorder = borderColors[p.id] || 'border-slate-800';
    const badgeCls = badgeColors[p.id] || 'bg-slate-800 text-slate-300';
    const hlText = highlightTexts[p.id] || 'text-white';

    html += `
      <div class="glass-card rounded-xl p-4 border ${cardBorder} flex flex-col justify-between relative overflow-hidden">
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold border ${badgeCls}">
              ${escapeHtml(p.badge || p.optimizer)}
            </span>
            <span class="text-[10px] font-mono text-slate-400">${p.parameters}</span>
          </div>
          <h4 class="text-xs font-bold text-slate-100 leading-tight">${escapeHtml(p.slm_name)}</h4>
          <p class="text-[11px] text-slate-400 mt-1 leading-normal">
            <strong class="text-white">SLM &rarr; LLM</strong> pipeline with ${escapeHtml(p.optimizer)} optimization.
          </p>

          <div class="mt-3.5 space-y-2 border-t border-slate-800/80 pt-2.5 text-[11px]">
            <div class="flex justify-between items-center">
              <span class="text-slate-400">SLM Latency:</span>
              <span class="font-mono text-white font-semibold">${p.slm_latency_ms.toFixed(1)} ms</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-slate-400">LLM Prefill:</span>
              <span class="font-mono text-slate-300">${p.llm_prefill_ms.toFixed(1)} ms</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-slate-400">Total Turnaround:</span>
              <span class="font-mono ${hlText} font-bold">${p.total_latency_ms.toFixed(1)} ms</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-slate-400">Net Time Saved:</span>
              <span class="font-mono font-bold ${p.time_saved_ms > 0 ? 'text-emerald-400' : 'text-slate-400'}">
                ${p.time_saved_ms > 0 ? '+' + p.time_saved_ms.toFixed(1) + ' ms' : p.time_saved_ms.toFixed(1) + ' ms'}
              </span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-slate-400">Token Reduction:</span>
              <span class="font-mono font-bold ${hlText}">${p.token_reduction_pct.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <div class="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between">
          <span class="text-[10px] font-mono text-slate-400">${p.tournament_win_rate_pct.toFixed(1)}% Win Rate</span>
          <span class="text-[10px] font-bold ${hlText} font-mono">${escapeHtml(p.speed_vs_direct)}</span>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

async function fetchLiveMetrics() {
  try {
    const res = await fetch('/api/metrics/live');
    if (!res.ok) return;
    state.liveMetrics = await res.json();

    if (state.dashboardMode === 'live') {
      updateLiveKPIs();
    }
    renderDualPathwayHistoryTable();
    if (state.activeTab === 'dashboard') {
      renderDashboardCharts();
    }
  } catch (err) {
    console.error('Failed to fetch live metrics:', err);
  }
}

async function resetAnalytics() {
  if (!confirm('Are you sure you want to clear all live evaluation records and start completely fresh?')) {
    return;
  }
  try {
    const res = await fetch('/api/metrics/reset', { method: 'POST' });
    if (res.ok) {
      await fetchLiveMetrics();
      renderDashboardCharts();
      clearChatFeed();
      alert('All live analytics have been reset to 0! Ready for fresh evaluations.');
    }
  } catch (err) {
    alert('Failed to reset analytics: ' + err.message);
  }
}

function renderDualPathwayHistoryTable() {
  const tbody = document.getElementById('dual-pathway-history-body');
  if (!tbody) return;

  const history = state.liveMetrics?.history || [];
  const runs = history.filter(h => h.compare_mode && h.comparison);

  if (runs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="p-6 text-center text-slate-500 italic">No dual-pathway runs recorded in this live session yet. Evaluate queries in the Chat & Pipeline tab to log live runs!</td></tr>`;
    return;
  }

  tbody.innerHTML = runs.slice().reverse().map(r => {
    const c = r.comparison || {};
    const promptSnippet = (r.raw_prompt || '').replace(/\n/g, ' ').substring(0, 45) + '...';
    const isOptFaster = (c.time_saved_ms || 0) > 0;
    return `
      <tr class="hover:bg-slate-800/40 transition font-mono text-[11px]">
        <td class="p-3 font-sans text-slate-200" title="${escapeHtml(r.raw_prompt)}">${escapeHtml(promptSnippet)}</td>
        <td class="p-3 text-purple-300 font-bold">${escapeHtml(r.slm_id)}</td>
        <td class="p-3 text-slate-400">${escapeHtml(r.downstream_model)}</td>
        <td class="p-3 text-right text-slate-400">${r.slm_latency_ms} ms</td>
        <td class="p-3 text-right text-rose-300 font-bold">${c.baseline_latency_ms || 0} ms</td>
        <td class="p-3 text-right text-emerald-300 font-bold">${c.optimized_latency_ms || 0} ms</td>
        <td class="p-3 text-right font-bold ${isOptFaster ? 'text-emerald-400' : 'text-slate-400'}">
          ${isOptFaster ? '-' + c.time_saved_ms + ' ms' : '+' + Math.abs(c.time_saved_ms) + ' ms'}
        </td>
        <td class="p-3 text-right font-bold text-white">
          ${c.token_savings || 0} tok
        </td>
        <td class="p-3 text-center">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isOptFaster ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">
            ${isOptFaster ? '🚀 Pathway 1' : '🎯 Pathway 2'}
          </span>
        </td>
      </tr>
    `;
  }).join('');
}

function renderDashboardCharts() {
  const isBenchmark = state.dashboardMode === 'benchmark';
  const pa = state.benchmarksSummary?.pathway_analytics;
  const bc = pa?.benchmarks_charts;
  const lm = state.liveMetrics;
  const cd = lm?.chart_data || {
    labels: [],
    direct_latencies: [],
    opt_latencies: [],
    reduction_pcts: [],
    tokens_saved_cumulative: [],
    models_tested: {}
  };
  const hasLiveRuns = (lm?.total_runs || 0) > 0;

  // Chart 1: Dual-Pathway Latency Comparison (Direct LLM vs SLM+LLM)
  const ctxWin = document.getElementById('chart-win-rate')?.getContext('2d');
  const title1 = document.getElementById('chart-win-rate-title');
  const badge1 = document.getElementById('chart-win-rate-badge');

  if (title1) {
    title1.innerHTML = `<i data-lucide="zap" class="w-4 h-4 text-amber-400"></i> ${isBenchmark ? 'Dual-Pathway Turnaround Latency: Direct LLM vs SLM+LLM' : 'Dual-Pathway Latency: Direct LLM vs SLM+LLM'}`;
  }
  if (badge1) {
    badge1.innerText = isBenchmark ? '13,338 Samples (ms)' : 'Live Session (ms)';
  }

  if (ctxWin) {
    if (state.charts.winRate) state.charts.winRate.destroy();

    const chart1Labels = isBenchmark
      ? (bc?.latency_comparison?.labels || ['Flan-Adafactor', 'Flan-AdamW', 'T5-Adafactor', 'T5-AdamW'])
      : (hasLiveRuns ? cd.labels : ['Awaiting queries']);

    const chart1Direct = isBenchmark
      ? (bc?.latency_comparison?.direct_latencies || [206.3, 206.3, 191.3, 191.3])
      : (hasLiveRuns ? cd.direct_latencies : [0]);

    const chart1Opt = isBenchmark
      ? (bc?.latency_comparison?.total_opt_latencies || [116.5, 172.1, 132.1, 134.7])
      : (hasLiveRuns ? cd.opt_latencies : [0]);

    state.charts.winRate = new Chart(ctxWin, {
      type: 'bar',
      data: {
        labels: chart1Labels,
        datasets: [
          {
            label: 'Pathway 2: Direct (Prompt -> LLM Baseline)',
            data: chart1Direct,
            backgroundColor: 'rgba(244, 63, 94, 0.75)',
            borderColor: '#f43f5e',
            borderWidth: 1,
            borderRadius: 4
          },
          {
            label: 'Pathway 1: Optimized (Prompt -> SLM -> LLM)',
            data: chart1Opt,
            backgroundColor: 'rgba(16, 185, 129, 0.75)',
            borderColor: '#10b981',
            borderWidth: 1,
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { 
            grid: { color: 'rgba(255,255,255,0.05)' }, 
            ticks: { color: '#94a3b8' },
            title: { display: true, text: 'Total Latency (ms)', color: '#64748b', font: { size: 10 } }
          },
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
        },
        plugins: {
          legend: { position: 'bottom', labels: { color: '#94a3b8', boxWidth: 12 } }
        }
      }
    });
  }

  // Chart 2: Prompt Token Reduction (%) Across Models / Runs
  const ctxLat = document.getElementById('chart-latency')?.getContext('2d');
  const title2 = document.getElementById('chart-latency-title');
  const badge2 = document.getElementById('chart-latency-badge');

  if (title2) {
    title2.innerHTML = `<i data-lucide="bar-chart-2" class="w-4 h-4 text-emerald-400"></i> ${isBenchmark ? 'Prompt Token Reduction (%) Across 4 SLMs' : 'Prompt Token Reduction (%) per Run'}`;
  }
  if (badge2) {
    badge2.innerText = isBenchmark ? '13,338 Samples' : 'Session &Delta;';
  }

  if (ctxLat) {
    if (state.charts.latency) state.charts.latency.destroy();

    const chart2Labels = isBenchmark
      ? (bc?.token_reduction?.labels || ['Flan-T5-Base (Adafactor)', 'Flan-T5-Base (AdamW)', 'T5-Small(Adafactor)', 'T5-Small(AdamW)'])
      : (hasLiveRuns ? cd.labels : ['Awaiting queries']);

    const chart2Data = isBenchmark
      ? (bc?.token_reduction?.reduction_pcts || [71.53, 43.34, 37.95, 37.13])
      : (hasLiveRuns ? cd.reduction_pcts : [0]);

    const chart2Colors = isBenchmark
      ? ['#10b981', '#3b82f6', '#06b6d4', '#8b5cf6']
      : (hasLiveRuns ? cd.reduction_pcts.map(v => v >= 0 ? '#10b981' : '#a855f7') : ['#334155']);

    state.charts.latency = new Chart(ctxLat, {
      type: 'bar',
      data: {
        labels: chart2Labels,
        datasets: [{
          label: 'Token Reduction (%)',
          data: chart2Data,
          backgroundColor: chart2Colors,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { 
            grid: { color: 'rgba(255,255,255,0.05)' }, 
            ticks: { color: '#94a3b8' },
            title: { display: true, text: 'Token Compression %', color: '#64748b', font: { size: 10 } }
          },
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  // Chart 3: Cumulative Context Tokens Processed: Direct Baseline vs 4 SLMs
  const ctxToon = document.getElementById('chart-toon')?.getContext('2d');
  const title3 = document.getElementById('chart-toon-title');
  const badge3 = document.getElementById('chart-toon-badge');

  if (title3) {
    title3.innerHTML = `<i data-lucide="trending-up" class="w-4 h-4 text-cyan-400"></i> ${isBenchmark ? 'Total Context Tokens Processed: Direct Baseline vs 4 SLMs' : 'Cumulative Tokens Saved Over Time'}`;
  }
  if (badge3) {
    badge3.innerText = isBenchmark ? '13,338 Samples' : 'Session Total';
  }

  if (ctxToon) {
    if (state.charts.toon) state.charts.toon.destroy();

    if (isBenchmark) {
      const labels = bc?.total_tokens_processed?.labels || ['Direct LLM (Baseline)', 'Flan-Adafactor', 'Flan-AdamW', 'T5-Adafactor', 'T5-AdamW'];
      const data = bc?.total_tokens_processed?.tokens || [1375688, 391718, 779439, 791413, 801887];
      const colors = ['#f43f5e', '#10b981', '#3b82f6', '#06b6d4', '#8b5cf6'];

      state.charts.toon = new Chart(ctxToon, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [{
            label: 'Total Tokens Processed',
            data: data,
            backgroundColor: colors,
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: {
              grid: { color: 'rgba(255,255,255,0.05)' },
              ticks: { color: '#94a3b8' },
              title: { display: true, text: 'Tokens Processed (13k Samples)', color: '#64748b', font: { size: 10 } }
            },
            x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
          },
          plugins: {
            legend: { display: false }
          }
        }
      });
    } else {
      state.charts.toon = new Chart(ctxToon, {
        type: 'line',
        data: {
          labels: hasLiveRuns ? cd.labels : ['Awaiting queries'],
          datasets: [{
            label: 'Cumulative Tokens Saved',
            data: hasLiveRuns ? cd.tokens_saved_cumulative : [0],
            borderColor: '#06b6d4',
            backgroundColor: 'rgba(6, 182, 212, 0.15)',
            fill: true,
            tension: 0.3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { 
              grid: { color: 'rgba(255,255,255,0.05)' }, 
              ticks: { color: '#94a3b8' },
              title: { display: true, text: 'Tokens Saved', color: '#64748b', font: { size: 10 } }
            },
            x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
          },
          plugins: {
            legend: { position: 'bottom', labels: { color: '#94a3b8', boxWidth: 12 } }
          }
        }
      });
    }
  }

  // Chart 4: Average SLM Latency by Model
  const ctxLoss = document.getElementById('chart-loss')?.getContext('2d');
  const title4 = document.getElementById('chart-loss-title');
  const badge4 = document.getElementById('chart-loss-badge');

  if (title4) {
    title4.innerHTML = `<i data-lucide="cpu" class="w-4 h-4 text-purple-400"></i> ${isBenchmark ? 'Standalone SLM GPU Overhead Latency' : 'Average SLM Inference Latency by Model'}`;
  }
  if (badge4) {
    badge4.innerText = isBenchmark ? 'RTX 4070 (ms)' : 'Live Session (ms)';
  }

  if (ctxLoss) {
    if (state.charts.loss) state.charts.loss.destroy();

    const chart4Labels = isBenchmark
      ? (bc?.slm_standalone_latency?.labels || ['T5-Small(Adafactor)', 'T5-Small(AdamW)', 'Flan-T5-Base (AdamW)', 'Flan-T5-Base (Adafactor)'])
      : (Object.keys(cd.models_tested || {}).length > 0 ? Object.keys(cd.models_tested) : ['No models tested yet']);

    const chart4Data = isBenchmark
      ? (bc?.slm_standalone_latency?.latencies || [13.39, 14.45, 55.26, 57.73])
      : (Object.values(cd.models_tested || {}).length > 0 ? Object.values(cd.models_tested) : [0]);

    const chart4Colors = isBenchmark
      ? ['#06b6d4', '#8b5cf6', '#3b82f6', '#10b981']
      : ['#8b5cf6'];

    state.charts.loss = new Chart(ctxLoss, {
      type: 'bar',
      data: {
        labels: chart4Labels,
        datasets: [{
          label: 'Avg SLM Latency (ms)',
          data: chart4Data,
          backgroundColor: chart4Colors,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { 
            grid: { color: 'rgba(255,255,255,0.05)' }, 
            ticks: { color: '#94a3b8' },
            title: { display: true, text: 'Latency (ms)', color: '#64748b', font: { size: 10 } }
          },
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  if (window.lucide) {
    lucide.createIcons();
  }
}

async function fetchHistoricalBenchmarks(query = '') {
  try {
    const url = `/api/benchmarks/historical?limit=50&offset=0${query ? '&query=' + encodeURIComponent(query) : ''}`;
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    state.historicalSamples = data.samples || [];
    renderBenchmarkTable();
  } catch (err) {
    console.error('Failed to fetch historical benchmarks:', err);
  }
}

function filterBenchmarkTable() {
  const query = document.getElementById('benchmark-search-input')?.value.trim();
  fetchHistoricalBenchmarks(query);
}

function selectBenchmarkModel(modelId) {
  state.benchmarkActiveModel = modelId;

  // Update tabs UI
  const tabs = document.querySelectorAll('#benchmark-model-tabs button');
  tabs.forEach(btn => {
    if (btn.getAttribute('data-model') === modelId) {
      btn.className = 'px-2.5 py-1 rounded-md bg-indigo-600 text-white font-medium transition';
    } else {
      btn.className = 'px-2.5 py-1 rounded-md text-slate-400 hover:text-white transition';
    }
  });

  renderBenchmarkTable();
}

function renderBenchmarkTable() {
  const tbody = document.getElementById('benchmark-table-body');
  const thead = document.getElementById('benchmark-table-head');
  if (!tbody || !thead) return;

  const activeModel = state.benchmarkActiveModel || 'all';

  if (activeModel === 'all') {
    // 4 SLMs comparative overview table
    thead.innerHTML = `
      <tr>
        <th class="p-3">#</th>
        <th class="p-3">Raw User Prompt (Direct Baseline)</th>
        <th class="p-3">Flan-T5 Adafactor</th>
        <th class="p-3">Flan-T5 AdamW</th>
        <th class="p-3">T5-Small(Adafactor)</th>
        <th class="p-3">T5-Small(AdamW)</th>
        <th class="p-3 text-center">Action</th>
      </tr>
    `;

    if (state.historicalSamples.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-500">No matching benchmark prompts found.</td></tr>`;
      return;
    }

    tbody.innerHTML = state.historicalSamples.map(s => {
      const fAdaf = s.flan_adafactor || { output: s.flan_output || '', tokens: s.flan_comp_tokens || 0, reduction_pct: s.flan_reduction_pct || 0 };
      const fAdamw = s.flan_adamw || { output: s.flan_output || '', tokens: s.flan_comp_tokens || 0, reduction_pct: s.flan_reduction_pct || 0 };
      const tAdaf = s.t5_adafactor || { output: s.t5_output || '', tokens: s.t5_comp_tokens || 0, reduction_pct: s.t5_reduction_pct || 0 };
      const tAdamw = s.t5_adamw || { output: s.t5_output || '', tokens: s.t5_comp_tokens || 0, reduction_pct: s.t5_reduction_pct || 0 };

      return `
        <tr class="hover:bg-slate-800/40 transition text-[11px]">
          <td class="p-3 font-mono text-slate-500">${s.index}</td>
          <td class="p-3 max-w-xs font-sans text-slate-200">
            <div class="truncate" title="${escapeHtml(s.raw_prompt)}">${escapeHtml(s.raw_prompt)}</div>
            <div class="text-[10px] text-slate-400 font-mono mt-0.5">Raw: ${s.raw_tokens || s.flan_orig_tokens} tok</div>
          </td>
          <td class="p-3 max-w-xs">
            <div class="truncate text-slate-300 font-mono text-[10px]" title="${escapeHtml(fAdaf.output)}">${escapeHtml(fAdaf.output)}</div>
            <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[10px]">
              <span class="text-white font-bold">${fAdaf.tokens} tok</span>
              <span class="${fAdaf.reduction_pct >= 0 ? 'text-emerald-400' : 'text-purple-400'} font-bold">(${fAdaf.reduction_pct >= 0 ? '-' : '+'}${Math.abs(fAdaf.reduction_pct)}%)</span>
            </div>
          </td>
          <td class="p-3 max-w-xs">
            <div class="truncate text-slate-400 font-mono text-[10px]" title="${escapeHtml(fAdamw.output)}">${escapeHtml(fAdamw.output)}</div>
            <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[10px]">
              <span class="text-white font-bold">${fAdamw.tokens} tok</span>
              <span class="${fAdamw.reduction_pct >= 0 ? 'text-blue-400' : 'text-purple-400'} font-bold">(${fAdamw.reduction_pct >= 0 ? '-' : '+'}${Math.abs(fAdamw.reduction_pct)}%)</span>
            </div>
          </td>
          <td class="p-3 max-w-xs">
            <div class="truncate text-slate-400 font-mono text-[10px]" title="${escapeHtml(tAdaf.output)}">${escapeHtml(tAdaf.output)}</div>
            <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[10px]">
              <span class="text-white font-bold">${tAdaf.tokens} tok</span>
              <span class="${tAdaf.reduction_pct >= 0 ? 'text-cyan-400' : 'text-purple-400'} font-bold">(${tAdaf.reduction_pct >= 0 ? '-' : '+'}${Math.abs(tAdaf.reduction_pct)}%)</span>
            </div>
          </td>
          <td class="p-3 max-w-xs">
            <div class="truncate text-slate-400 font-mono text-[10px]" title="${escapeHtml(tAdamw.output)}">${escapeHtml(tAdamw.output)}</div>
            <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[10px]">
              <span class="text-white font-bold">${tAdamw.tokens} tok</span>
              <span class="${tAdamw.reduction_pct >= 0 ? 'text-purple-400' : 'text-purple-400'} font-bold">(${tAdamw.reduction_pct >= 0 ? '-' : '+'}${Math.abs(tAdamw.reduction_pct)}%)</span>
            </div>
          </td>
          <td class="p-3 text-center">
            <button onclick="loadHistoricalPrompt('${escapeHtml(s.raw_prompt)}')" class="px-2.5 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white font-medium text-[10px] transition whitespace-nowrap">
              Test in Chat
            </button>
          </td>
        </tr>
      `;
    }).join('');
  } else {
    // Single model deep-dive table
    const modelLabels = {
      'flan_adafactor': 'Flan-T5-Base (Adafactor)',
      'flan_adamw': 'Flan-T5-Base (AdamW)',
      't5_adafactor': 'T5-Small(Adafactor)',
      't5_adamw': 'T5-Small(AdamW)'
    };
    const mName = modelLabels[activeModel] || activeModel;

    thead.innerHTML = `
      <tr>
        <th class="p-3">#</th>
        <th class="p-3">Raw User Prompt (Direct Baseline)</th>
        <th class="p-3 text-right">Raw Tok</th>
        <th class="p-3">${escapeHtml(mName)} Output</th>
        <th class="p-3 text-right">SLM Tok</th>
        <th class="p-3 text-right">Reduction</th>
        <th class="p-3 text-right">SLM Latency</th>
        <th class="p-3 text-right">Turnaround &Delta;&tau;</th>
        <th class="p-3 text-center">Action</th>
      </tr>
    `;

    if (state.historicalSamples.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" class="p-6 text-center text-slate-500">No matching benchmark prompts found.</td></tr>`;
      return;
    }

    tbody.innerHTML = state.historicalSamples.map(s => {
      const mData = s[activeModel] || {
        output: s.flan_output || s.t5_output || '',
        tokens: s.flan_comp_tokens || s.t5_comp_tokens || 0,
        reduction_pct: s.flan_reduction_pct || s.t5_reduction_pct || 0,
        latency_ms: s.flan_latency_ms || s.t5_latency_ms || 30.0,
        time_saved_ms: 0
      };

      const rawTok = (activeModel.startsWith('t5') ? s.t5_orig_tokens : s.flan_orig_tokens) || s.raw_tokens || 100;
      const timeSaved = mData.time_saved_ms !== undefined ? mData.time_saved_ms : ((rawTok - mData.tokens) * 2.0 - mData.latency_ms);
      const isSavedPositive = timeSaved > 0;

      return `
        <tr class="hover:bg-slate-800/40 transition text-[11px]">
          <td class="p-3 font-mono text-slate-500">${s.index}</td>
          <td class="p-3 max-w-sm font-sans text-slate-200">
            <div class="truncate" title="${escapeHtml(s.raw_prompt)}">${escapeHtml(s.raw_prompt)}</div>
          </td>
          <td class="p-3 text-right font-mono text-slate-400 font-bold">${rawTok}</td>
          <td class="p-3 max-w-md font-mono text-[10px] text-slate-300">
            <div class="truncate" title="${escapeHtml(mData.output)}">${escapeHtml(mData.output)}</div>
          </td>
          <td class="p-3 text-right font-mono font-bold text-white">${mData.tokens}</td>
          <td class="p-3 text-right font-mono font-bold ${mData.reduction_pct >= 0 ? 'text-emerald-400' : 'text-purple-400'}">
            ${mData.reduction_pct >= 0 ? '-' : '+'}${Math.abs(mData.reduction_pct)}%
          </td>
          <td class="p-3 text-right font-mono text-slate-300">${mData.latency_ms} ms</td>
          <td class="p-3 text-right font-mono font-bold ${isSavedPositive ? 'text-emerald-400' : 'text-slate-400'}">
            ${isSavedPositive ? '+' + timeSaved.toFixed(1) + ' ms' : timeSaved.toFixed(1) + ' ms'}
          </td>
          <td class="p-3 text-center">
            <button onclick="loadHistoricalPrompt('${escapeHtml(s.raw_prompt)}')" class="px-2.5 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white font-medium text-[10px] transition whitespace-nowrap">
              Test in Chat
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }
}

function loadHistoricalPrompt(promptText) {
  switchTab('chat');
  const input = document.getElementById('prompt-input-text');
  if (input) {
    input.value = promptText;
    input.dispatchEvent(new Event('input'));
    input.focus();
  }
}

// -----------------------------------------------------------------------------
// TAB 4: Model Registry
// -----------------------------------------------------------------------------

function renderModelRegistry() {
  const container = document.getElementById('model-registry-grid');
  if (!container) return;

  const realModels = state.slmModels.filter(m => m.params > 0);
  const archived = state.benchmarksSummary?.models_archived || [];

  let html = realModels.map(m => `
    <div class="glass-card rounded-2xl p-5 border border-slate-800 space-y-3 flex flex-col justify-between">
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-mono font-bold px-2 py-0.5 rounded-full ${m.recommended ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-slate-800 text-slate-400'}">
            ${(m.params / 1e6).toFixed(1)}M Parameters
          </span>
          <span class="text-[10px] font-mono text-emerald-400 font-bold">Safetensors: ${m.disk_size_mb} MB</span>
        </div>
        <h4 class="font-bold text-slate-100 text-sm">${m.name}</h4>
        <p class="text-xs text-slate-400 leading-relaxed">${m.description}</p>
      </div>

      <div class="pt-3 border-t border-slate-800/80 space-y-1.5 font-mono text-[11px] text-slate-400">
        <div class="flex justify-between">
          <span>Optimizer:</span>
          <span class="text-slate-200">${m.optimizer}</span>
        </div>
        <div class="flex justify-between">
          <span>Trainable Params:</span>
          <span class="text-slate-200">${m.trainable_pct}% (${m.trainable_params ? (m.trainable_params / 1e6).toFixed(2) + 'M' : 'Full'})</span>
        </div>
        <div class="flex justify-between">
          <span>Dataset:</span>
          <span class="text-slate-200">${m.dataset ? m.dataset.split('/')[1] : 'prompt1000'}</span>
        </div>
      </div>
    </div>
  `).join('');

  if (archived.length > 0) {
    html += `
      <div class="col-span-full mt-4 pt-4 border-t border-slate-800">
        <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <i data-lucide="archive" class="w-3.5 h-3.5 text-slate-500"></i>
          Archived Pilot Models (archive_v1_t5/)
        </h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          ${archived.map(a => `
            <div class="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1.5 text-xs text-slate-400">
              <div class="flex items-center justify-between">
                <span class="font-bold text-slate-300">${escapeHtml(a.name)}</span>
                <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-400">${escapeHtml(a.status)}</span>
              </div>
              <div class="text-[11px] font-mono text-slate-500 flex justify-between">
                <span>Params: ${a.parameters}</span>
                <span>Loss: ${a.training_loss}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  container.innerHTML = html;
  if (window.lucide) {
    lucide.createIcons();
  }
}

// -----------------------------------------------------------------------------
// TAB 5: Settings & Connectivity
// -----------------------------------------------------------------------------

async function saveSettings() {
  const ollamaUrl = document.getElementById('settings-ollama-url')?.value.trim();
  const lmstudioUrl = document.getElementById('settings-lmstudio-url')?.value.trim();
  const geminiKey = document.getElementById('settings-gemini-key')?.value.trim();

  try {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ollama_url: ollamaUrl,
        lmstudio_url: lmstudioUrl,
        gemini_api_key: geminiKey || null
      })
    });
    if (res.ok) {
      alert('Settings updated successfully. Re-testing endpoints...');
      await fetchSystemStatus();
      await fetchDownstreamModels();
    }
  } catch (err) {
    alert('Failed to update settings: ' + err.message);
  }
}

// Utility: HTML Escaping
function escapeHtml(text) {
  if (!text) return '';
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return String(text).replace(/[&<>"']/g, m => map[m]);
}
