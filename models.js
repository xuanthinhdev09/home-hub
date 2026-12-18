(() => {
  const C = window.HOUSE_CONFIG;
  const qsa = s => document.querySelector(s);

  // --- API base --- (model-api runs on port 8100, co-located with home-hub)
  const API_BASE = 'https://91.99.69.228:8100/api';

  // --- State ---
  let allModels = [];
  let currentModelInfo = null;
  let apiKey = null;

  // --- DOM elements ---
  const modelsGrid = qsa('#modelsGrid');
  const currentModelSection = qsa('#currentModel');
  const toast = qsa('#toast');

  function toastMsg(msg, type = 'success') {
    toast.textContent = msg;
    toast.className = `toast ${type}`;
    toast.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('show'), 3000);
  }

  // --- Skeleton HTML ---
  const skeletonCard = `
    <div class="model-card skeleton" tabindex="0">
      <div class="skeleton-header"></div>
      <div class="skeleton-body"></div>
      <div class="skeleton-footer"></div>
    </div>
  `;

  // --- Render skeletons ---
  function renderSkeletons(count) {
    if (!modelsGrid) return;
    modelsGrid.innerHTML = '';
    for (let i = 0; i < count; i++) {
      modelsGrid.insertAdjacentHTML('beforeend', skeletonCard);
    }
  }

  // --- State managers ---
  function setLoadingState(value) {
    loading = value;
    if (modelsGrid) {
      modelsGrid.style.opacity = value ? '0.7' : '1';
    }
  }

  function setModels(models) {
    allModels = models;
    const statusText = qsa('#model-status-panel');
    if (statusText) {
      statusText.innerHTML = `${models.length} models loaded`;
    }
  }

  // --- Fetch helpers ---
  async function fetchJson(url, init = {}) {
    const res = await fetch(url, { ...init, credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function getApiKey() {
    if (apiKey) return apiKey;
    try {
      const res = await fetchJson('/api/models/current');
      // The endpoint returns config; we extract key from env via a tiny probe:
      // Actually, the API reads it internally; we just need it for probeModel calls.
      // For UI we mostly show metadata; live probe needs the key.
      // We'll attempt a lightweight probe to prime the key.
      const keyRes = await fetch('/api/models/catalog');
      if (keyRes.ok) {
        const catalog = await keyRes.json();
        // If we get here, the key works; store a flag
        apiKey = 'present';
      } else {
        apiKey = null;
      }
    } catch (e) {
      apiKey = null;
      console.warn('Could not fetch model catalog:', e);
    }
    return apiKey;
  }

  // --- Model rendering ---

  function modelBadgeClass(category) {
    const map = {
      primary: 'badge-primary',
      fallback: 'badge-fallback',
      vision: 'badge-vision',
      coding: 'badge-coding',
      reasoning: 'badge-reasoning',
      longctx: 'badge-longctx',
    };
    return map[category] || 'badge-primary';
  }

  function modelCategoryLabel(category) {
    const map = {
      primary: 'Chính',
      fallback: 'Dự phòng',
      vision: 'Vision',
      coding: 'Coding',
      reasoning: 'Lý luận',
      longctx: 'Dai context',
    };
    return map[category] || category;
  }

function renderModelCard(model, isCurrent = false) {
    // Handle both API formats: with health check and without
    const hasHealth = 'healthy' in model;
    const meta = model.model_metadata || (hasHealth ? {} : model || {});
    const status = model.status || (model.healthy && model.healthy.status || 'unknown');
    const latency = model.latency_ms || (model.healthy && model.healthy.latency_ms) || (meta.typical_latency_ms || 0);
    const healthy = hasHealth ? model.healthy.status === 'healthy' : undefined;
    const isError = hasHealth ? model.healthy.status === 'error' || model.healthy.status === 'timeout' : undefined;

    const healthyClass = healthy ? ' status-healthy' : (isError ? ' status-error' : '');
    const errorClass = isError ? ' status-error' : '';

    const card = document.createElement('div');
    card.className = `model-card ${isCurrent ? 'primary' : ''}${healthyClass}${errorClass}`;
    card.innerHTML = `
      <div class="model-header">
        <span class="model-badge ${modelBadgeClass(meta.category || model.category || 'unknown')}">${model.id.split('/').pop().split('-').slice(0, 3).join('-')}</span>
        <strong>${meta.name || model.name || model.id}</strong>
      </div>
      <div class="metric-row">
        <span class="metric-label">Thể loại</span>
        <span class="metric-value ${healthy ? '' : 'muted'}">${modelCategoryLabel(meta.category || model.category || 'unknown')}</span>
      </div>
      <div class="metric-row">
        <span class="metric-label">Trễ (typical)</span>
        <span class="metric-value">${latency}ms</span>
      </div>
      <div class="metric-row">
        <span class="metric-label">Xin phép tool</span>
        <span class="metric-value">${model.tool_calling !== undefined ? (model.tool_calling ? 'Có' : 'Không') : '—'}</span>
      </div>
      <div class="model-actions">
        ${isCurrent
          ? `<span>✓ Model hiện tại</span>`
          : `<button class="btn btn-secondary btn-sm switch-model" data-id="${model.id}" ${(!healthy && isError) ? 'disabled' : ''}>⚡ Chuyển làm chính</button>`}</div>
      <div class="status-indicator${healthyClass}"></div>`;

    // Wire switch button with promise/then safety check
    const switchBtn = card.querySelector('.switch-model');
    if (switchBtn) {
      switchBtn.addEventListener('click', () => {
        switchBtn.disabled = true;
        switchBtn.textContent = 'Đang chuyển…';
        
        getApiKey()
          .then(hasKey => {
            if (!hasKey) throw new Error('Không có API key NVIDIA');
            return fetch(`${API_BASE}/models/switch`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ provider: model.provider, model: model.model, restart_gateway: false }),
            }).then(resp => resp.json()).then(data => {
              if (resp.ok) {
                toastMsg(`✓ Đã chuyển sang ${data.model || model.id}`, 'success');
                initModels();
                initCurrentModel();
              } else {
                toastMsg(`✗ ${data.detail || 'Lỗi chuyển model'}`, 'error');
              }
            }).catch(e => {
              toastMsg(`✗ ${e.message}`, 'error');
            }).finally(() => {
              switchBtn.disabled = false;
              switchBtn.textContent = '⚡ Chuyển làm chính';
            });
          })
          .catch(e => {
            toastMsg(`✗ ${e.message}`, 'error');
            switchBtn.disabled = false;
            switchBtn.textContent = '⚡ Chuyển làm chính';
          });
      });
    }

    return card;
  }
    // Handle both API formats: with health check and without
    const hasHealth = 'healthy' in model;
    const meta = model.model_metadata || (hasHealth ? {} : model || {});
    const status = model.status || (model.healthy && model.healthy.status || 'unknown');
    const latency = model.latency_ms || (model.healthy && model.healthy.latency_ms) || (meta.typical_latency_ms || 0);
    const healthy = hasHealth ? model.healthy.status === 'healthy' : undefined;
    const isError = hasHealth ? model.healthy.status === 'error' || model.healthy.status === 'timeout' : undefined;

    const healthyClass = healthy ? ' status-healthy' : (isError ? ' status-error' : '');
    const errorClass = isError ? ' status-error' : '';

    const card = document.createElement('div');
    card.className = `model-card ${isCurrent ? 'primary' : ''}${healthyClass}${errorClass}`;
    card.innerHTML = `
      <div class="model-header">
        <span class="model-badge ${modelBadgeClass(meta.category || model.category || 'unknown')}">${model.id.split('/').pop().split('-').slice(0, 3).join('-')}</span>
        <strong>${meta.name || model.name || model.id}</strong>
      </div>
      <div class="metric-row">
        <span class="metric-label">Thể loại</span>
        <span class="metric-value ${healthy ? '' : 'muted'}">${modelCategoryLabel(meta.category || model.category || 'unknown')}</span>
      </div>
      <div class="metric-row">
        <span class="metric-label">Trễ (typical)</span>
        <span class="metric-value">${latency}ms</span>
      </div>
      <div class="metric-row">
        <span class="metric-label">Xin phép tool</span>
        <span class="metric-value">${model.tool_calling !== undefined ? (model.tool_calling ? 'Có' : 'Không') : '—'}</span>
      </div>
      <div class="model-actions">
        ${isCurrent
          ? `<span>✓ Model hiện tại</span>`
          : `<button class="btn btn-secondary btn-sm switch-model" data-id="${model.id}" ${(!healthy && isError) ? 'disabled' : ''}>⚡ Chuyển làm chính</button>`}</div>
      <div class="status-indicator${healthyClass}"></div>`;

    // Wire switch button with safety check
    const switchBtn = card.querySelector('.switch-model');
    if (switchBtn) {
      switchBtn.addEventListener('click', async () => {
        switchBtn.disabled = true;
        switchBtn.textContent = 'Đang chuyển…';
        try {
          const hasKey = await getApiKey();
          if (!hasKey) throw new Error('Không có API key NVIDIA');
          const resp = await fetch(`${API_BASE}/models/switch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider: model.provider, model: model.model, restart_gateway: false }),
          });
          const data = await resp.json();
          if (resp.ok) {
            toastMsg(`✓ Đã chuyển sang ${data.model || model.id}`, 'success');
            initModels();
            initCurrentModel();
          } else {
            toastMsg(`✗ ${data.detail || 'Lỗi chuyển model'}`, 'error');
          }
        } catch (e) {
          toastMsg(`✗ ${e.message}`, 'error');
        } finally {
          switchBtn.disabled = false;
          switchBtn.textContent = '⚡ Chuyển làm chính';
        }
      });
    }

    return card;
  }
    // Handle both API formats: with health check and without
    const hasHealth = 'healthy' in model;
    const meta = model.model_metadata || (hasHealth ? {} : model || {});
    const status = model.status || (model.healthy && model.healthy.status || 'unknown');
    const latency = model.latency_ms || (model.healthy && model.healthy.latency_ms) || (meta.typical_latency_ms || 0);
    const healthy = hasHealth ? model.healthy.status === 'healthy' : undefined;
    const isError = hasHealth ? model.healthy.status === 'error' || model.healthy.status === 'timeout' : undefined;

    const healthyClass = healthy ? ' status-healthy' : (isError ? ' status-error' : '');
    const errorClass = isError ? ' status-error' : '';

    const card = document.createElement('div');
    card.className = `model-card ${isCurrent ? 'primary' : ''}${healthyClass}${errorClass}`;
    card.innerHTML = `
      <div class="model-header">
        <span class="model-badge ${modelBadgeClass(meta.category || model.category || 'unknown')}">${model.id.split('/').pop().split('-').slice(0, 3).join('-')}</span>
        <strong>${meta.name || model.name || model.id}</strong>
      </div>
      <div class="metric-row">
        <span class="metric-label">Thể loại</span>
        <span class="metric-value ${healthy ? '' : 'muted'}">${modelCategoryLabel(meta.category || model.category || 'unknown')}</span>
      </div>
      <div class="metric-row">
        <span class="metric-label">Trễ (typical)</span>
        <span class="metric-value">${latency}ms</span>
      </div>
      <div class="metric-row">
        <span class="metric-label">Xin phép tool</span>
        <span class="metric-value">${model.tool_calling !== undefined ? (model.tool_calling ? 'Có' : 'Không') : '—'}</span>
      </div>
      <div class="model-actions">
        ${isCurrent
          ? `<span>✓ Model hiện tại</span>`
          : `<button class="btn btn-secondary btn-sm switch-model" data-id="${model.id}" ${(!healthy && isError) ? 'disabled' : ''}>⚡ Chuyển làm chính</button>`}</div>
      <div class="status-indicator${healthyClass}"></div>`;

    // Wire switch button with safety check
    const switchBtn = card.querySelector('.switch-model');
    if (switchBtn) {
      switchBtn.addEventListener('click', async () => {
        switchBtn.disabled = true;
        switchBtn.textContent = 'Đang chuyển…';
        try {
          const hasKey = await getApiKey();
          if (!hasKey) throw new Error('Không có API key NVIDIA');
          const resp = await fetch(`${API_BASE}/models/switch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider: model.provider, model: model.model, restart_gateway: false }),
          });
          const data = await resp.json();
          if (resp.ok) {
            toastMsg(`✓ Đã chuyển sang ${data.model || model.id}`, 'success');
            initModels();
            initCurrentModel();
          } else {
            toastMsg(`✗ ${data.detail || 'Lỗi chuyển model'}`, 'error');
          }
        } catch (e) {
          toastMsg(`✗ ${e.message}`, 'error');
        } finally {
          switchBtn.disabled = false;
          switchBtn.textContent = '⚡ Chuyển làm chính';
        }
      });
    }

    return card;
  }

  // --- Init ---
  async function initModels() {
    try {
      setLoadingState(true);
      setModels([]); // Clear previous

      // Show skeletons immediately
      if (modelsGrid) {
        modelsGrid.innerHTML = '';
        renderSkeletons(13);
      }

      // Fetch models without health check (faster initial load)
      const resp = await fetch(`${API_BASE}/models?check_health=false`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });

      if (!resp.ok) throw new Error('Không thể tải danh sách model');

      const data = await resp.json();
      const models = data.models || [];

      // Clear skeletons and render actual models progressively
      if (modelsGrid) {
        modelsGrid.innerHTML = '';
        // Render each model as it arrives (progressive rendering)
        models.forEach(model => {
          const card = renderModelCard(model, model.id === (currentModelInfo?.id || null));
          modelsGrid.appendChild(card);
        });
        // Fill remaining with skeletons if < 13 models returned
        const remaining = 13 - models.length;
        if (remaining > 0) {
          renderSkeletons(remaining);
        }
      }

      setModels(models);
      setLoadingState(false);
    } catch (err) {
      console.error('initModels error:', err);
      // Keep skeletons as fallback UI
      setLoadingState(false);
    }
  }

  function renderModelsGrid() {
    if (!modelsGrid) return;
    modelsGrid.innerHTML = '';
    allModels.forEach(m => {
      const card = renderModelCard(m, m.id === (currentModelInfo?.id || null));
      modelsGrid.appendChild(card);
    });
  }

  async function initCurrentModel() {
    try {
      const resp = await fetch(`${API_BASE}/models/current`);
      if (!resp.ok) throw new Error('Không thể tải model hiện tại');
      currentModelInfo = await resp.json();
      // Update the "Current Model" panel (already in models.html)
      updateCurrentModelUI();
    } catch (e) {
      console.error('initCurrentModel error:', e);
    }
  }

  function updateCurrentModelUI() {
    const provider = currentModelInfo?.primary?.provider || '—';
    const model = currentModelInfo?.primary?.model || '—';
    qsa('#currentProvider').textContent = provider;
    qsa('#currentModelName').textContent = model || '—';
    qsa('#currentModel').style.display = 'block';

    // Highlight the matching card in the grid
    document.querySelectorAll('.model-card').forEach(card => {
      card.classList.toggle('primary', card.dataset.id === currentModelInfo?.primary?.model || false);
    });
  }

  // --- Bootstrap on load ---
  document.addEventListener('DOMContentLoaded', () => {
    // Ensure the API key is primed (the /api/models/catalog endpoint will fail fast if missing)
    getApiKey().then(() => {
      initModels();
    });

    // Refresh all health on demand
    qsa('#checkAllHealth').addEventListener('click', async () => {
      const btn = qsa('#checkAllHealth');
      btn.disabled = true;
      btn.textContent = 'Đang probe…';
      try {
        const hasKey = await getApiKey();
        if (!hasKey) throw new Error('Không có API key');
        const resp = await fetch(`${API_BASE}/models/check_all?check_health=true`, { method: 'POST' });
        const data = await resp.json();
        toastMsg(`${data.count || 0} model probed`, 'success');
        initModels(); // refresh UI
      } catch (e) {
        toastMsg(`✗ ${e.message}`, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '🏥 Probe sức khỏe tất cả';
      }
    });
  });
})();