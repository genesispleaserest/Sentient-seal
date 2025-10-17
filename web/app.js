function toBigInt(v) {
  if (typeof v === 'bigint') return v;
  if (typeof v === 'number') return BigInt(Math.trunc(v));
  return BigInt(String(v).trim());
}

function checkPolicy(params, policy) {
  const amt = toBigInt(params.amount);
  const q = toBigInt(params.quotePrice);
  const e = toBigInt(params.execPrice);
  const maxAmt = toBigInt(policy.maxAmount);
  const maxSlip = toBigInt(policy.maxSlippageBps);

  if (amt > maxAmt) {
    throw new Error('amount exceeds maxAmount');
  }

  const diff = e >= q ? (e - q) : (q - e);
  const lhs = diff * 10000n; // basis points
  const rhs = q * maxSlip;
  if (lhs > rhs) {
    throw new Error('slippage exceeds maxSlippageBps');
  }

  return true;
}

function run(outputEl, kind) {
  const policy = {
    maxAmount: document.getElementById('maxAmount').value,
    maxSlippageBps: document.getElementById('maxSlippageBps').value
  };

  const base = {
    symbol: document.getElementById('symbol').value,
    amount: document.getElementById('amount').value,
    quotePrice: document.getElementById('quotePrice').value,
    execPrice: document.getElementById('execPrice').value
  };

  // For the non-compliant case, push amount over the limit.
  const params = { ...base };
  if (kind === 'fail') {
    params.amount = String(toBigInt(policy.maxAmount) + 1n);
  }

  try {
    checkPolicy(params, policy);
    const result = {
      status: 'PASS (offline, attestation skipped)',
      symbol: params.symbol,
      amount: String(params.amount),
      executedAt: Date.now()
    };
    outputEl.innerHTML = `<span class="ok">${result.status}</span>\n` + JSON.stringify(result, null, 2);
  } catch (e) {
    const msg = e?.message || String(e);
    outputEl.innerHTML = `<span class="err">FAIL (expected, offline): ${msg}</span>`;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const outputEl = document.getElementById('output');
  const img = document.getElementById('logo');
  const upload = document.getElementById('logoUpload');
  const btn = document.getElementById('logoBtn');

  const FALLBACK_LOGO = 'data:image/svg+xml;utf8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#8b3a2f"/>
          <stop offset="100%" stop-color="#c66a44"/>
        </linearGradient>
      </defs>
      <rect width="220" height="220" rx="16" fill="#12151c"/>
      <circle cx="110" cy="110" r="80" fill="url(#g)"/>
      <circle cx="110" cy="110" r="72" fill="#b4543f"/>
      <g fill="#f0d2c2">
        <path d="M110 70 l18 0 6 16 16 6 0 18 -16 6 -6 16 -18 0 -6 -16 -16 -6 0 -18 16 -6 z" opacity="0.9"/>
      </g>
      <text x="110" y="192" text-anchor="middle" font-family="Segoe UI, Arial" font-size="16" fill="#f0d2c2">Sentient</text>
    </svg>
  `);

  // Always show something immediately
  img.src = FALLBACK_LOGO;

  // Persist custom logo between reloads
  const saved = localStorage.getItem('sentient_logo_dataurl');
  if (saved) {
    img.src = saved;
  } else {
    // Try to use local file if it exists; otherwise keep fallback
    const probe = new Image();
    probe.onload = () => { img.src = 'assets/logo.png'; };
    probe.onerror = () => { /* keep fallback */ };
    probe.src = 'assets/logo.png';
  }

  function chooseFile() { upload.click(); }
  btn.addEventListener('click', chooseFile);
  // If any later change fails, restore fallback
  img.addEventListener('error', () => { img.src = FALLBACK_LOGO; });
  upload.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      try { localStorage.setItem('sentient_logo_dataurl', dataUrl); } catch (_) {}
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
  document.getElementById('btnPass').addEventListener('click', () => run(outputEl, 'pass'));
  document.getElementById('btnFail').addEventListener('click', () => run(outputEl, 'fail'));
});
