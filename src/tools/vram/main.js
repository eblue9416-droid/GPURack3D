
    const GPUS = [
      { name: 'RTX 5090 (32 GB)',          vram: 32,  hr: 0.65 },
      { name: 'NVIDIA H100 SXM (80 GB)',   vram: 80,  hr: 1.99 },
      { name: 'NVIDIA H200 SXM (141 GB)',  vram: 141, hr: 2.50 },
      { name: 'NVIDIA B200 / GB200 (192 GB)', vram: 192, hr: 3.60 },
      { name: 'NVIDIA Rubin (288 GB HBM4)', vram: 288, hr: 4.50 }
    ];
    function setPreset(params, quant, ctx) {
      document.getElementById('params').value = params;
      document.getElementById('quant').value = String(quant);
      document.getElementById('ctx').value = ctx;
      calc();
    }
    function calc() {
      const params = parseFloat(document.getElementById('params').value);
      const qBytes = parseFloat(document.getElementById('quant').value);
      const mode = document.getElementById('mode').value;
      const ctx = parseInt(document.getElementById('ctx').value, 10);
      const batch = parseInt(document.getElementById('batch').value, 10);

      document.getElementById('lbl-params').textContent = params + ' B';
      document.getElementById('lbl-ctx').textContent = ctx.toLocaleString() + ' tokens';
      document.getElementById('lbl-batch').textContent = batch;

      const weightsGb = params * qBytes;
      // Approximate GQA-compressed KV cache: ~0.00011 GB per 1K tokens per 1B params * batch (scales sub-linearly for MoE/GQA)
      const kvGb = Math.max(0.5, (Math.pow(params, 0.72) * (ctx / 1024) * batch * 0.0048));
      let overheadGb = Math.max(2.0, weightsGb * 0.12);
      if (mode === 'lora') overheadGb = weightsGb * 0.45 + 6.0;
      if (mode === 'full') overheadGb = params * 12.0; // FP32 master weights + gradients + AdamW moments

      const totalGb = weightsGb + kvGb + overheadGb;

      document.getElementById('out-total').textContent = totalGb.toFixed(1) + ' GB';
      document.getElementById('out-mode').textContent = mode === 'infer' ? 'Inference Ready' : (mode === 'lora' ? 'LoRA / QLoRA Fine-Tune' : 'Full Fine-Tuning');
      document.getElementById('out-weights').textContent = weightsGb.toFixed(1) + ' GB';
      document.getElementById('out-kv').textContent = (kvGb + overheadGb).toFixed(1) + ' GB';

      document.getElementById('lg-w').textContent = weightsGb.toFixed(1) + ' GB';
      document.getElementById('lg-kv').textContent = kvGb.toFixed(1) + ' GB';
      document.getElementById('lg-ov').textContent = overheadGb.toFixed(1) + ' GB';
      document.getElementById('bar-w').style.width = ((weightsGb / totalGb) * 100).toFixed(1) + '%';
      document.getElementById('bar-kv').style.width = ((kvGb / totalGb) * 100).toFixed(1) + '%';
      document.getElementById('bar-ov').style.width = ((overheadGb / totalGb) * 100).toFixed(1) + '%';

      const tbody = document.getElementById('hw-tbody');
      tbody.innerHTML = '';
      let best = null;
      GPUS.forEach(g => {
        const count = Math.max(1, Math.ceil(totalGb / (g.vram * 0.92)));
        const hrCost = count * g.hr;
        if (!best && count <= 8) best = { g, count, hrCost };
        const tr = document.createElement('tr');
        tr.innerHTML = `<td><b>${g.name}</b></td><td>${g.vram} GB</td><td><b>${count}×</b></td><td>${(count * g.vram).toLocaleString()} GB</td><td>~$${hrCost.toFixed(2)} / hr</td>`;
        tbody.appendChild(tr);
      });
      if (!best) {
        const g = GPUS[GPUS.length - 1];
        const count = Math.ceil(totalGb / (g.vram * 0.92));
        best = { g, count, hrCost: count * g.hr };
      }
      document.getElementById('out-fit').textContent = `${best.count}× ${best.g.name.split(' (')[0]}`;
      document.getElementById('out-est').textContent = `Est. Cloud: ~$${best.hrCost.toFixed(2)} / hr`;
    }
    calc();
