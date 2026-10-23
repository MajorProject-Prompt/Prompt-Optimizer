/**
 * SLM Prompt Optimizer & LLM Evaluation Hub
 * Frontend Application Controller (app.js)
 */

// Application State
const state = {
  activeTab: 'chat',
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

  // Bind textarea character counter
  const promptInput = document.getElementById('prompt-input-text');
  if (promptInput) {
    promptInput.addEventListener('input', () => {
      document.getElementById('char-count-text').innerText = `${promptInput.value.length} chars`;
    });
    promptInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleChatSubmit(e);
      }
    });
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
    renderDashboardCharts();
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
        btn.className = 'py-1 px-2 text-xs rounded border border-indigo-500/40 bg-indigo-500/20 text-indigo-200 font-medium text-center transition';
      } else {
        btn.className = 'py-1 px-2 text-xs rounded border border-slate-700 bg-slate-900 text-slate-400 font-medium text-center hover:border-slate-600 transition';
      }
    }
  });

  populateDownstreamModels();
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
    return;
  }

  filtered.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.model_name;
    opt.innerText = m.display_name;
    select.appendChild(opt);
  });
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

  const promptInput = document.getElementById('prompt-input-text');
  if (promptInput) {
    promptInput.value = preset.prompt;
    promptInput.dispatchEvent(new Event('input'));
  }

  const jsonInput = document.getElementById('json-data-input');
  const toonToggle = document.getElementById('toggle-use-toon');

  if (preset.data) {
    if (toonToggle) toonToggle.checked = true;
    toggleToonDataEditor();
    if (jsonInput) jsonInput.value = JSON.stringify(preset.data, null, 2);
  } else {
    if (jsonInput) jsonInput.value = '';
  }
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
}

function clearJsonData() {
  const jsonInput = document.getElementById('json-data-input');
  if (jsonInput) jsonInput.value = '';
}

function clearChatFeed() {
  const container = document.getElementById('chat-messages-container');
  if (container) {
    container.innerHTML = `
      <div id="chat-welcome-card" class="p-6 rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 text-center space-y-4">
        <div class="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 mx-auto flex items-center justify-center">
          <i data-lucide="sparkles" class="w-6 h-6"></i>
        </div>
        <div class="max-w-md mx-auto">
          <h3 class="text-base font-semibold text-slate-200">Chat Feed Cleared</h3>
          <p class="text-xs text-slate-400 mt-1">Enter a prompt below to start a new optimization run.</p>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }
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

  // Clear input
  promptInput.value = '';
  document.getElementById('char-count-text').innerText = '0 chars';

  // Hide welcome card
  const welcomeCard = document.getElementById('chat-welcome-card');
  if (welcomeCard) welcomeCard.remove();

  const container = document.getElementById('chat-messages-container');

  // Render User Message Card
  const userMsgId = 'msg-' + Date.now();
  const userCardHtml = `
    <div id="${userMsgId}" class="flex flex-col gap-2 max-w-4xl mx-auto">
      <div class="flex items-center justify-between text-xs text-slate-400 px-1">
        <span class="flex items-center gap-1.5 font-medium text-indigo-300">
          <i data-lucide="user" class="w-3.5 h-3.5"></i> User Prompt
        </span>
        <span class="font-mono text-[11px] text-slate-500">${new Date().toLocaleTimeString()}</span>
      </div>
      <div class="glass-card rounded-2xl p-4 border border-slate-700/60 bg-slate-900/90 text-slate-100 text-sm whitespace-pre-wrap leading-relaxed shadow-lg">
        ${escapeHtml(prompt)}
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', userCardHtml);

  // Render Loading Card
  const loadingId = 'loading-' + Date.now();
  const loadingHtml = `
    <div id="${loadingId}" class="glass-panel rounded-2xl p-5 max-w-4xl mx-auto loading-pulse border border-indigo-500/30 space-y-3">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <div class="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
          <span class="text-xs font-semibold text-indigo-300">Dual-Stage Pipeline In Progress...</span>
        </div>
        <span class="text-[11px] font-mono text-slate-400">SLM: ${slmId} &rarr; ${downstreamProvider}</span>
      </div>
      <div class="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
        <div class="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 animate-pulse w-3/4"></div>
      </div>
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
      <div class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs max-w-4xl mx-auto flex items-start gap-2">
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
      <div class="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-xs space-y-2 mb-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5 font-semibold text-cyan-300">
            <i data-lucide="minimize-2" class="w-3.5 h-3.5"></i>
            Stage 1: TOON Structured Data Compression
          </div>
          <span class="badge-glow-cyan text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
            ${ts.token_savings_pct || 0}% Tokens Saved
          </span>
        </div>
        <div class="grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-300">
          <div>JSON Chars: <span class="text-slate-100 font-bold">${ts.raw_json_chars || ts.json_char_length || 0}</span></div>
          <div>TOON Chars: <span class="text-slate-100 font-bold">${ts.toon_chars || ts.toon_char_length || 0}</span></div>
          <div>Saved: <span class="text-emerald-400 font-bold">${ts.saved_tokens || opt.toon_tokens_saved || 0} tokens</span></div>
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
      <div id="${cardId}" class="max-w-6xl mx-auto space-y-4">
        ${toonSectionHtml}

        <!-- Dual-Pathway Scorecard Header -->
        <div class="glass-panel rounded-2xl p-4 border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-slate-900/90 to-indigo-500/10 space-y-3 shadow-xl">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></span>
              <h3 class="text-sm font-bold text-amber-200 flex items-center gap-1.5">
                <i data-lucide="git-compare" class="w-4 h-4 text-amber-400"></i>
                Dual-Pathway Evaluation Scorecard
              </h3>
            </div>
            <span class="text-xs px-2.5 py-1 rounded-full font-bold font-mono ${isLlmFaster ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-300'}">
              ${comp.summary_verdict || (isLlmFaster ? `⚡ Pathway 1 saved ${comp.time_saved_ms}ms on LLM` : 'Dual evaluation complete')}
            </span>
          </div>

          <!-- Key Comparative Metric Badges Grid -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
            <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
              <div class="text-[10px] text-slate-400 uppercase font-sans">LLM Generation Latency</div>
              <div class="text-sm font-bold text-white mt-0.5">
                ${down.latency_ms} ms <span class="text-slate-400 text-xs font-normal">vs ${base.latency_ms} ms</span>
              </div>
              <div class="text-[10px] ${isLlmFaster ? 'text-emerald-400' : 'text-amber-400'} font-bold">
                ${isLlmFaster ? `⚡ -${comp.time_saved_ms} ms (${Math.round((comp.time_saved_ms / base.latency_ms) * 100)}% faster)` : `+${Math.abs(comp.time_saved_ms)} ms`}
              </div>
            </div>

            <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
              <div class="text-[10px] text-slate-400 uppercase font-sans">Total Turnaround (E2E)</div>
              <div class="text-sm font-bold text-white mt-0.5">
                ${Math.round(opt.slm_latency_ms + down.latency_ms)} ms <span class="text-slate-400 text-xs font-normal">vs ${base.latency_ms} ms</span>
              </div>
              <div class="text-[10px] ${isTotalFaster ? 'text-emerald-400' : 'text-slate-400'}">
                SLM Overhead: ${opt.slm_latency_ms} ms
              </div>
            </div>

            <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
              <div class="text-[10px] text-slate-400 uppercase font-sans">Prompt Context Tokens</div>
              <div class="text-sm font-bold text-white mt-0.5">
                ${opt.optimized_tokens} <span class="text-slate-400 text-xs font-normal">vs ${opt.raw_tokens} raw</span>
              </div>
              <div class="text-[10px] ${opt.reduction_pct >= 0 ? 'text-emerald-400' : 'text-purple-400'}">
                ${opt.reduction_pct >= 0 ? '-' : '+'}${Math.abs(opt.reduction_pct)}% prompt delta
              </div>
            </div>

            <div class="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800">
              <div class="text-[10px] text-slate-400 uppercase font-sans">Completion Tokens</div>
              <div class="text-sm font-bold text-white mt-0.5">
                ${down.completion_tokens || 0} <span class="text-slate-400 text-xs font-normal">vs ${base.completion_tokens || 0}</span>
              </div>
              <div class="text-[10px] ${tokensSaved > 0 ? 'text-emerald-400' : 'text-slate-400'} font-bold">
                ${tokensSaved > 0 ? `🎯 ${tokensSaved} fewer output tokens` : `${Math.abs(tokensSaved)} more output tokens`}
              </div>
            </div>
          </div>
        </div>

        <!-- Side-by-Side Dual-Pathway Response Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          
          <!-- LEFT COLUMN: Pathway 2 (Direct: Prompt -> LLM) -->
          <div class="glass-card rounded-2xl p-4 border border-rose-500/20 bg-slate-900/80 space-y-3 flex flex-col justify-between">
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-slate-800 pb-2">
                <div class="flex items-center gap-1.5 font-bold text-rose-300 text-xs">
                  <span class="w-5 h-5 rounded-full bg-rose-500/20 text-rose-300 flex items-center justify-center font-mono text-[10px]">2</span>
                  <span>Pathway 2: Direct (Prompt &rarr; LLM Baseline)</span>
                </div>
                <span class="text-[10px] font-mono text-slate-400">${base.latency_ms} ms</span>
              </div>

              <!-- Raw Prompt Snippet -->
              <div class="p-2.5 rounded-lg bg-slate-950/90 border border-slate-800 text-[11px] font-mono text-slate-400">
                <span class="text-rose-400/80 uppercase font-bold text-[9px] block mb-0.5">Unoptimized Raw Input (${opt.raw_tokens} tokens):</span>
                ${escapeHtml(opt.raw_prompt)}
              </div>

              <!-- Direct LLM Response Body -->
              <div class="prose-chat text-xs text-slate-200 leading-relaxed max-h-96 overflow-y-auto pr-1">
                ${rawMarkdown}
              </div>
            </div>

            <div class="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>Output: <strong class="text-white">${base.completion_tokens || 0}</strong> tok</span>
              <span>Speed: <strong class="text-slate-200">${base.tokens_per_sec || 0} tok/s</strong></span>
              <span>Time: <strong class="text-rose-300">${base.latency_ms} ms</strong></span>
            </div>
          </div>

          <!-- RIGHT COLUMN: Pathway 1 (Optimized: Prompt -> SLM -> LLM) -->
          <div class="glass-card rounded-2xl p-4 border border-emerald-500/30 bg-slate-900/80 space-y-3 flex flex-col justify-between shadow-lg">
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-slate-800 pb-2">
                <div class="flex items-center gap-1.5 font-bold text-emerald-300 text-xs">
                  <span class="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-mono text-[10px]">1</span>
                  <span>Pathway 1: Optimized (Prompt &rarr; SLM &rarr; LLM)</span>
                </div>
                <div class="flex items-center gap-2 text-[10px] font-mono">
                  <span class="text-purple-300">SLM: ${opt.slm_latency_ms} ms</span>
                  <span class="text-emerald-400 font-bold">LLM: ${down.latency_ms} ms</span>
                </div>
              </div>

              <!-- SLM Rewritten Prompt Snippet -->
              <div class="p-2.5 rounded-lg bg-purple-950/20 border border-purple-500/20 text-[11px] font-mono text-slate-200">
                <span class="text-purple-400 uppercase font-bold text-[9px] block mb-0.5">SLM Rewritten Prompt (${opt.optimized_tokens} tokens):</span>
                ${escapeHtml(opt.optimized_prompt)}
              </div>

              <!-- Optimized LLM Response Body -->
              <div class="prose-chat text-xs text-slate-200 leading-relaxed max-h-96 overflow-y-auto pr-1">
                ${optMarkdown}
              </div>
            </div>

            <div class="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>Output: <strong class="text-white">${down.completion_tokens || 0}</strong> tok</span>
              <span>Speed: <strong class="text-emerald-400">${down.tokens_per_sec || 0} tok/s</strong></span>
              <span>Total: <strong class="text-emerald-300">${Math.round(opt.slm_latency_ms + down.latency_ms)} ms</strong></span>
            </div>
          </div>

        </div>

        <!-- Comparative Telemetry Matrix Table -->
        <div class="glass-panel rounded-xl p-3 border border-slate-800 text-[11px] overflow-x-auto font-mono">
          <table class="w-full text-left">
            <thead class="text-slate-500 border-b border-slate-800 text-[10px] uppercase">
              <tr>
                <th class="py-1 px-2">Parameter</th>
                <th class="py-1 px-2 text-rose-300">Pathway 2: Direct (Prompt &rarr; LLM)</th>
                <th class="py-1 px-2 text-emerald-300">Pathway 1: Optimized (Prompt &rarr; SLM &rarr; LLM)</th>
                <th class="py-1 px-2 text-right">Delta / Optimization Gain</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800/40 text-slate-300">
              <tr>
                <td class="py-1 px-2 font-sans font-medium text-slate-400">Prompt Context Tokens</td>
                <td class="py-1 px-2">${opt.raw_tokens} tokens</td>
                <td class="py-1 px-2">${opt.optimized_tokens} tokens</td>
                <td class="py-1 px-2 text-right font-bold ${opt.reduction_pct >= 0 ? 'text-emerald-400' : 'text-purple-400'}">${opt.reduction_pct >= 0 ? '-' : '+'}${Math.abs(opt.reduction_pct)}%</td>
              </tr>
              <tr>
                <td class="py-1 px-2 font-sans font-medium text-slate-400">SLM Preprocessing Latency</td>
                <td class="py-1 px-2">0 ms (Bypassed)</td>
                <td class="py-1 px-2 text-purple-300">${opt.slm_latency_ms} ms (${opt.model_id})</td>
                <td class="py-1 px-2 text-right text-slate-400">+${opt.slm_latency_ms} ms overhead</td>
              </tr>
              <tr>
                <td class="py-1 px-2 font-sans font-medium text-slate-400">Downstream LLM Latency</td>
                <td class="py-1 px-2 text-rose-300">${base.latency_ms} ms</td>
                <td class="py-1 px-2 text-emerald-300">${down.latency_ms} ms</td>
                <td class="py-1 px-2 text-right font-bold ${isLlmFaster ? 'text-emerald-400' : 'text-slate-400'}">${isLlmFaster ? '-' + comp.time_saved_ms + ' ms faster' : '+' + Math.abs(comp.time_saved_ms) + ' ms'}</td>
              </tr>
              <tr>
                <td class="py-1 px-2 font-sans font-medium text-slate-400">Total Roundtrip E2E Time</td>
                <td class="py-1 px-2">${base.latency_ms} ms</td>
                <td class="py-1 px-2">${Math.round(opt.slm_latency_ms + down.latency_ms)} ms</td>
                <td class="py-1 px-2 text-right font-bold ${isTotalFaster ? 'text-emerald-400' : 'text-slate-400'}">${isTotalFaster ? '-' + comp.total_time_saved_ms + ' ms faster' : '+' + Math.abs(comp.total_time_saved_ms) + ' ms'}</td>
              </tr>
              <tr>
                <td class="py-1 px-2 font-sans font-medium text-slate-400">Output Completion Tokens</td>
                <td class="py-1 px-2">${base.completion_tokens || 0} tokens</td>
                <td class="py-1 px-2">${down.completion_tokens || 0} tokens</td>
                <td class="py-1 px-2 text-right font-bold ${tokensSaved > 0 ? 'text-emerald-400' : 'text-slate-400'}">${tokensSaved > 0 ? '-' + tokensSaved + ' tokens saved' : '+' + Math.abs(tokensSaved) + ' tokens'}</td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>
    `;

    container.insertAdjacentHTML('beforeend', dualPathwayHtml);
    if (window.lucide) lucide.createIcons();
    return;
  }

  // Single-Pathway Fallback (When compare_mode was toggled off or downstream is 'none')
  const slmHtml = `
    <div class="p-4 rounded-xl bg-slate-900/90 border border-purple-500/20 text-xs space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="badge-glow-purple px-2 py-0.5 rounded-full font-semibold font-mono text-[11px]">
            Stage 2: SLM Optimizer (${opt.model_meta?.name || opt.model_id})
          </span>
          <span class="text-slate-400 font-mono text-[10px]">&bull; ${opt.slm_latency_ms} ms</span>
        </div>
        <div class="flex items-center gap-2 font-mono text-[11px]">
          <span class="text-slate-400">Tokens: ${opt.raw_tokens} &rarr; <span class="text-white font-bold">${opt.optimized_tokens}</span></span>
          <span class="px-2 py-0.5 rounded-full ${opt.reduction_pct >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-purple-500/20 text-purple-300'} font-bold">
            ${opt.reduction_pct >= 0 ? '-' : '+'}${Math.abs(opt.reduction_pct)}%
          </span>
        </div>
      </div>
      <div class="p-3 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 font-mono text-[11px] leading-relaxed select-all">
        ${escapeHtml(opt.optimized_prompt)}
      </div>
    </div>
  `;

  let downstreamHtml = '';
  if (down.provider !== 'none') {
    const renderedMarkdown = marked.parse(down.response || '');
    downstreamHtml = `
      <div class="p-5 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-xs space-y-3 shadow-xl">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div class="flex items-center gap-2">
            <span class="badge-glow-emerald px-2.5 py-0.5 rounded-full font-semibold font-mono text-[11px] flex items-center gap-1">
              <i data-lucide="bot" class="w-3.5 h-3.5"></i>
              ${down.provider.toUpperCase()}: ${down.model}
            </span>
            <span class="text-slate-400 font-mono text-[11px]">${down.latency_ms} ms</span>
          </div>
          <div class="flex items-center gap-3 font-mono text-[11px] text-slate-400">
            <span>Tokens: <strong class="text-white">${down.completion_tokens || 0}</strong></span>
            <span>Speed: <strong class="text-emerald-400">${down.tokens_per_sec || 0} tok/s</strong></span>
          </div>
        </div>
        <div class="prose-chat text-sm text-slate-200 leading-relaxed max-w-none">
          ${renderedMarkdown}
        </div>
      </div>
    `;
  }

  const turnHtml = `
    <div id="${cardId}" class="max-w-4xl mx-auto space-y-3">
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
  } catch (err) {
    console.error('Failed to fetch benchmarks summary:', err);
  }
}

async function fetchLiveMetrics() {
  try {
    const res = await fetch('/api/metrics/live');
    if (!res.ok) return;
    state.liveMetrics = await res.json();

    // Update KPI cards with true live data
    const lm = state.liveMetrics;
    const totalRuns = lm.total_runs || 0;

    const elTotal = document.getElementById('kpi-total-evals');
    if (elTotal) elTotal.innerText = totalRuns.toLocaleString();

    const elRed = document.getElementById('kpi-avg-reduction');
    if (elRed) elRed.innerText = `${lm.avg_token_savings_pct || 0}%`;

    const elWin = document.getElementById('kpi-win-rate');
    if (elWin) elWin.innerText = totalRuns > 0 ? `${lm.win_rate_pct}%` : '--';

    const elLat = document.getElementById('kpi-t5-latency');
    if (elLat) elLat.innerText = totalRuns > 0 ? `${lm.avg_slm_latency_ms} ms` : '--';

    const elToon = document.getElementById('kpi-toon-savings');
    if (elToon) elToon.innerText = (lm.total_toon_tokens_saved || 0).toLocaleString();

    const elCost = document.getElementById('kpi-cost-saved');
    if (elCost) elCost.innerText = `$${(lm.estimated_cost_saved_usd || 0).toFixed(4)}`;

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
      alert('All analytics have been reset to 0! Ready for fresh evaluations.');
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
    tbody.innerHTML = `<tr><td colspan="9" class="p-6 text-center text-slate-500 italic">No dual-pathway runs recorded in this session yet. Go to Chat & Pipeline to start your fresh evaluations!</td></tr>`;
    return;
  }

  tbody.innerHTML = runs.slice().reverse().map(r => {
    const c = r.comparison || {};
    const promptSnippet = (r.raw_prompt || '').replace(/\n/g, ' ').substring(0, 45) + '...';
    const isOptFaster = (c.time_saved_ms || 0) > 0;
    return `
      <tr class="hover:bg-slate-800/40 transition font-mono text-[11px]">
        <td class="p-3 font-sans text-slate-200" title="${escapeHtml(r.raw_prompt)}">${escapeHtml(promptSnippet)}</td>
        <td class="p-3 text-purple-300 font-bold">${r.slm_id}</td>
        <td class="p-3 text-slate-400">${r.downstream_model}</td>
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
  const lm = state.liveMetrics;
  const cd = lm?.chart_data || {
    labels: [],
    direct_latencies: [],
    opt_latencies: [],
    reduction_pcts: [],
    tokens_saved_cumulative: [],
    models_tested: {}
  };

  const hasRuns = (lm?.total_runs || 0) > 0;

  // Chart 1: Dual-Pathway Latency Comparison (Direct LLM vs SLM+LLM)
  const ctxWin = document.getElementById('chart-win-rate')?.getContext('2d');
  if (ctxWin) {
    if (state.charts.winRate) state.charts.winRate.destroy();
    state.charts.winRate = new Chart(ctxWin, {
      type: 'bar',
      data: {
        labels: hasRuns ? cd.labels : ['Awaiting queries'],
        datasets: [
          {
            label: 'Pathway 2: Direct (Prompt -> LLM)',
            data: hasRuns ? cd.direct_latencies : [0],
            backgroundColor: 'rgba(244, 63, 94, 0.75)',
            borderColor: '#f43f5e',
            borderWidth: 1,
            borderRadius: 4
          },
          {
            label: 'Pathway 1: Optimized (Prompt -> SLM -> LLM)',
            data: hasRuns ? cd.opt_latencies : [0],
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

  // Chart 2: Prompt Token Reduction (%) per Run
  const ctxLat = document.getElementById('chart-latency')?.getContext('2d');
  if (ctxLat) {
    if (state.charts.latency) state.charts.latency.destroy();
    state.charts.latency = new Chart(ctxLat, {
      type: 'bar',
      data: {
        labels: hasRuns ? cd.labels : ['Awaiting queries'],
        datasets: [{
          label: 'Token Reduction (%)',
          data: hasRuns ? cd.reduction_pcts : [0],
          backgroundColor: hasRuns ? cd.reduction_pcts.map(v => v >= 0 ? '#10b981' : '#a855f7') : ['#334155'],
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
            title: { display: true, text: 'Compression / Expansion %', color: '#64748b', font: { size: 10 } }
          },
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
        },
        plugins: {
          legend: { display: false }
        }
      }
    });
  }

  // Chart 3: Cumulative Tokens Saved Over Time
  const ctxToon = document.getElementById('chart-toon')?.getContext('2d');
  if (ctxToon) {
    if (state.charts.toon) state.charts.toon.destroy();
    state.charts.toon = new Chart(ctxToon, {
      type: 'line',
      data: {
        labels: hasRuns ? cd.labels : ['Awaiting queries'],
        datasets: [{
          label: 'Cumulative Tokens Saved',
          data: hasRuns ? cd.tokens_saved_cumulative : [0],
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

  // Chart 4: Average SLM Latency by Model
  const ctxLoss = document.getElementById('chart-loss')?.getContext('2d');
  if (ctxLoss) {
    if (state.charts.loss) state.charts.loss.destroy();
    const modelLabels = Object.keys(cd.models_tested || {});
    const modelVals = Object.values(cd.models_tested || {});
    state.charts.loss = new Chart(ctxLoss, {
      type: 'bar',
      data: {
        labels: modelLabels.length > 0 ? modelLabels : ['No models tested yet'],
        datasets: [{
          label: 'Avg SLM Latency (ms)',
          data: modelVals.length > 0 ? modelVals : [0],
          backgroundColor: '#8b5cf6',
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

function renderBenchmarkTable() {
  const tbody = document.getElementById('benchmark-table-body');
  if (!tbody) return;

  if (state.historicalSamples.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="p-4 text-center text-slate-500">No matching prompts found.</td></tr>`;
    return;
  }

  tbody.innerHTML = state.historicalSamples.map(s => `
    <tr class="hover:bg-slate-800/40 transition">
      <td class="p-3 font-mono text-slate-500">${s.index}</td>
      <td class="p-3 max-w-xs truncate text-slate-200" title="${escapeHtml(s.raw_prompt)}">${escapeHtml(s.raw_prompt)}</td>
      <td class="p-3 max-w-xs truncate text-slate-400 font-mono text-[11px]" title="${escapeHtml(s.t5_output)}">${escapeHtml(s.t5_output)}</td>
      <td class="p-3 max-w-xs truncate text-slate-300 font-mono text-[11px]" title="${escapeHtml(s.flan_output)}">${escapeHtml(s.flan_output)}</td>
      <td class="p-3 text-right font-mono font-bold text-white">${s.flan_comp_tokens}</td>
      <td class="p-3 text-right font-mono font-bold ${s.flan_reduction_pct >= 0 ? 'text-emerald-400' : 'text-purple-400'}">
        ${s.flan_reduction_pct >= 0 ? '-' : '+'}${Math.abs(s.flan_reduction_pct)}%
      </td>
      <td class="p-3 text-center">
        <button onclick="loadHistoricalPrompt('${escapeHtml(s.raw_prompt)}')" class="px-2.5 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 hover:text-white font-medium text-[10px] transition">
          Test in Chat
        </button>
      </td>
    </tr>
  `).join('');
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

  container.innerHTML = realModels.map(m => `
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
