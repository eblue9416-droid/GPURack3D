
    const PLATFORMS = {
      rubin: { name: 'DGX Rubin NVL8', gpusPerRack: 64, nodesPerRack: 8, kwPerRack: 120, hbmGb: 288, pflops: 50, osfpPerNode: 10, cloudPerHr: 4.5, unit: 'NVFP4' },
      gb200: { name: 'GB200 NVL72',    gpusPerRack: 72, nodesPerRack: 18, kwPerRack: 120, hbmGb: 192, pflops: 20, osfpPerNode: 4,  cloudPerHr: 3.6, unit: 'FP4' },
      h200:  { name: 'HGX H200',       gpusPerRack: 32, nodesPerRack: 4,  kwPerRack: 44,  hbmGb: 141, pflops: 4,  osfpPerNode: 8,  cloudPerHr: 2.5, unit: 'FP8' }
    };
    function applyPreset(arch, gpus) {
      document.getElementById('arch').value = arch;
      document.getElementById('gpus').value = gpus;
      calc();
    }
    function calc() {
      const p = PLATFORMS[document.getElementById('arch').value];
      const gpus = parseInt(document.getElementById('gpus').value, 10);
      const pue = parseFloat(document.getElementById('pue').value);
      const rate = parseFloat(document.getElementById('rate').value);
      const util = parseInt(document.getElementById('util').value, 10) / 100;

      document.getElementById('lbl-gpus').textContent = gpus.toLocaleString() + ' GPUs';
      document.getElementById('lbl-rate').textContent = '$' + rate.toFixed(2) + ' / kWh';
      document.getElementById('lbl-util').textContent = Math.round(util * 100) + '%';

      const racks = Math.ceil(gpus / p.gpusPerRack);
      const nodes = racks * p.nodesPerRack;
      const itMw = (racks * p.kwPerRack) / 1000;
      const facMw = itMw * pue;
      const exaflops = (gpus * p.pflops) / 1000;
      const hbmTb = (gpus * p.hbmGb) / 1024;
      const cdus = Math.max(1, Math.ceil(itMw / 1.35));
      const flowLpm = Math.round(itMw * 1340);
      const osfpTotal = nodes * p.osfpPerNode * 2;
      const monthlyKwh = facMw * 1000 * 730 * (0.35 + 0.65 * util);
      const elecCost = Math.round(monthlyKwh * rate);
      const cloudCost = Math.round(gpus * p.cloudPerHr * 730 * util);

      document.getElementById('out-racks').textContent = racks.toLocaleString();
      document.getElementById('out-nodes').textContent = `${nodes.toLocaleString()} Compute Nodes`;
      document.getElementById('out-flops').textContent = `${exaflops.toFixed(1)} EF`;
      document.getElementById('out-hbm').textContent = `${hbmTb.toFixed(1)} TB Total HBM (${p.unit})`;
      document.getElementById('out-mw').textContent = `${facMw.toFixed(2)} MW`;
      document.getElementById('out-itmw').textContent = `IT Load: ${itMw.toFixed(2)} MW (PUE ${pue.toFixed(2)})`;
      document.getElementById('out-cdu').textContent = `${cdus} × 1.5MW`;
      document.getElementById('out-flow').textContent = `~${flowLpm.toLocaleString()} LPM Coolant Flow`;
      document.getElementById('out-osfp').textContent = osfpTotal.toLocaleString();
      document.getElementById('out-elec').textContent = '$' + elecCost.toLocaleString();
      document.getElementById('out-cloud').textContent = `vs Cloud Rent: ~$${(cloudCost / 1e6).toFixed(2)}M/mo`;

      document.getElementById('out-summary').innerHTML =
        `Deploying <b>${gpus.toLocaleString()}× ${p.name}</b> requires <b>${racks} compute racks</b> (${nodes} nodes) drawing <b>${itMw.toFixed(2)} MW</b> of IT load and <b>${facMw.toFixed(2)} MW</b> total facility power at PUE ${pue.toFixed(2)}. ` +
        `Plan for at least <b>${cdus}× 1.5 MW DLC CDUs</b> (${flowLpm.toLocaleString()} LPM total chilled loop) and roughly <b>${osfpTotal.toLocaleString()} optical transceivers</b> across compute and Spine/Leaf switching layers.`;
    }
    calc();
