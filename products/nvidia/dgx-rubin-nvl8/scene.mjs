
    import * as THREE from 'three';
    import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

    const state = {
      lang: 'zh',
      stress: false,
      xray: false,
      showCables: true,
      muted: false,
      exitDoorOpen: false,
      epoTriggered: false,
      liftRaised: false,
      cduBoost: false,
      crahTurbo: false,
      pduBattery: false,
      esdCount: 0,
      extChecked: false,
      chairSpinVel: 0,
      aisleDoors: [],
      cduValves: [],
      crahScreens: [],
      pduMeters: [],
      inComputer: false,
      crouch: false,
      screenPage: 0,      // 0: Overview, 1: Thermal Digital Twin, 2: Power/GPU Waveforms, 3: IB Fabric Topology
      screenAuto: true,
      screenTimer: 0,
      powerHist: Array(48).fill(2.16),
      utilHist: Array(48).fill(64),
      racks: [],
      switchLeds: [],
      pulledTrays: new Map(), // rackIndex -> { meshGroup, targetZ, isOpen }
      recentLogs: [
        '[OK] POD-01 18x DGX RUBIN NVL8 (1,152 GPUs) initialized',
        '[OK] Quantum-X800 Q3400-RD 800G IB Fabric: LinkUp',
        '[OK] 2x 1.5MW DLC CDU Flow Nominal: 1,420 L/min'
      ],
      cmdHistory: [],
      histIdx: -1
    };

    // --- Bilingual i18n Dictionary (中文 / English) ---
    const I18N = {
      zh: {
        sTitle: 'DGX Rubin NVL8',
        sSub: '1,152 张 GPU　·　144 个节点　·　18 个机柜',
        sGrid: `<div><span class="keycap">W</span><span class="keycap">A</span><span class="keycap">S</span><span class="keycap">D</span> 自由走动</div>
                <div><span class="keycap">Shift</span> 疾跑 · <span class="keycap">C</span> 蹲下</div>
                <div><span class="keycap">E</span> 操作监控电脑 / 抽托盘</div>
                <div><span class="keycap">F</span> 点亮机柜 UID 蓝灯</div>
                <div><span class="keycap">R</span> 模拟/恢复机柜故障</div>
                <div><span class="keycap">L</span> 切换中英文 · <span class="keycap">ESC</span> 暂停</div>`,
        enterBtn: '自由漫游　·　Enter ↵',
        fpsHint: 'WASD 移动 · Shift 加速 · C 蹲下 · E 交互 · F 蓝灯 · R 故障 · 1-4 切大屏 · V 拖拽防抖 · M 静音 · L 中/EN · ESC 暂停',
        promptDoor: (open) => `🚪 机房安全出口 (EXIT) · 按 <span class="keycap">E</span> ${open ? '关闭安全门' : '刷卡推开安全门'}`,
        promptAisleDoor: (open) => `🚪 冷通道封闭玻璃门 · 按 <span class="keycap">E</span> ${open ? '自动关闭玻璃门' : '自动滑开玻璃门'}`,
        promptLift: (up) => `🏗️ 液压服务器升降车 (SL-500X) · 按 <span class="keycap">E</span> ${up ? '降下备用 Rubin 托盘' : '升起备用 Rubin 托盘至上层机位'}`,
        promptEpo: (on) => `🚨 EPO 紧急断电蘑菇按钮 · 按 <span class="keycap">E</span> ${on ? '复位并恢复 480V 供电' : '拍下触发全机房紧急断电演练'}`,
        promptEsd: (n) => `⚡ ESD 防静电手环测试站 (已检 ${n} 次) · 按 <span class="keycap">E</span> 踩踏板测试接地电阻`,
        promptValve: (boost) => `🔧 1.5MW CDU 液冷主截止阀 · 按 <span class="keycap">E</span> ${boost ? '旋回标准流量 (100%)' : '旋转开启强冷增压模式 (130% 泵速)'}`,
        promptCrah: (turbo, id) => `❄️ ${id} 精密空调机组 · 按 <span class="keycap">E</span> 切换 ${turbo ? 'ECO 节能 (62% 风速)' : 'TURBO 强冷 (100% 风速 · 18.5°C)'}`,
        promptKvm: '💻 移动 KVM 运维诊断车 · 按 <span class="keycap">E</span> 接入本机跑 nvidia-smi / ibstat 诊断',
        promptPdu: (batt) => `⚡ 480V 高压配电/UPS 柜 · 按 <span class="keycap">E</span> 切换 ${batt ? '回市电 480V 主供' : 'UPS 电池备电切换演练'}`,
        promptExt: (ok) => `🧯 FM-200 洁净气体灭火器 · 按 <span class="keycap">E</span> ${ok ? '再次点检压力表 (195 PSI 正常)' : '点检气压与铅封状态'}`,
        promptChair: '🪑 人体工学网布办公椅 · 按 <span class="keycap">E</span> 旋转座椅',
        osTitle: 'Ubuntu 24.04.2 LTS · dgx-noc-pod01 (NVIDIA DGX OS 7.2 监控工作站)',
        leavePc: '离开电脑 (ESC)',
        hTele: '集群实时遥测 (Live Telemetry)',
        lGpu: '在线 GPU', lFp4: '算力规模', lPwr: '总功耗', lDlc: '液冷进/回水', lHlth: '机柜健康',
        hMap: '18 机柜拓扑状态 (点击切 UID 蓝灯)',
        hCtrl: '机房硬件全局控制',
        btnStressOn: '⚡ 开启满载压测', btnStressOff: '⏹ 停止满载压测',
        btnFault: '🚨 注入 R05 故障', btnClear: '✅ 清除全部故障',
        btnXrayOn: '👁️ 开启机柜透视', btnXrayOff: '👁️ 关闭机柜透视',
        btnCables: '🧵 显隐前端跳线', btnPull: '🧩 抽出 R05 托盘',
        termPh: '输入运维命令 (nvidia-smi / ibstat / tray pull 05 / led blink 05 / stress start / help)',
        promptPc: '🖥️ NOC 监控工作站 &amp; 大屏 · 按 <span class="keycap">E</span> 坐下操作电脑',
        promptRack: (r, nodeIdx = 1, isOpen = false) => {
          const st = r.fault ? '🚨 故障中' : (r.beacon ? '🔵 定位灯亮' : '🟢 运行正常');
          const act = isOpen ? '推回当前 8×GPU 托盘' : '抽出当前 8×GPU 托盘';
          return `${r.id} · 节点 #${nodeIdx + 1} (${st}) · <span class="keycap">E</span> ${act} · <span class="keycap">F</span> UID 蓝灯 · <span class="keycap">R</span> 故障`;
        }
      },
      en: {
        sTitle: 'DGX Rubin NVL8',
        sSub: '1,152 GPUs　·　144 nodes　·　18 racks',
        sGrid: `<div><span class="keycap">W</span><span class="keycap">A</span><span class="keycap">S</span><span class="keycap">D</span> Walk Around</div>
                <div><span class="keycap">Shift</span> Sprint · <span class="keycap">C</span> Crouch</div>
                <div><span class="keycap">E</span> Use NOC PC / Pull Tray</div>
                <div><span class="keycap">F</span> Toggle Rack UID LED</div>
                <div><span class="keycap">R</span> Inject / Clear Fault</div>
                <div><span class="keycap">L</span> 中文/EN · <span class="keycap">ESC</span> Pause</div>`,
        enterBtn: 'Explore freely　·　Enter ↵',
        fpsHint: 'WASD Move · Shift Sprint · C Crouch · E Interact · F UID · R Fault · 1-4 Screen · V Drag-Look · M Mute · L 中/EN · ESC Pause',
        promptDoor: (open) => `🚪 Data Center Security Exit · Press <span class="keycap">E</span> to ${open ? 'Close Door' : 'Open Exit Door'}`,
        promptAisleDoor: (open) => `🚪 Cold Aisle Sliding Glass Door · Press <span class="keycap">E</span> to ${open ? 'Slide Closed' : 'Slide Open'}`,
        promptLift: (up) => `🏗️ Hydraulic Server Lift (SL-500X) · Press <span class="keycap">E</span> to ${up ? 'Lower Spare NVL8 Tray' : 'Raise Spare NVL8 Tray'}`,
        promptEpo: (on) => `🚨 Emergency Power Off (EPO) · Press <span class="keycap">E</span> to ${on ? 'Reset & Restore 480V Power' : 'Trigger Emergency Power-Off Drill'}`,
        promptEsd: (n) => `⚡ ESD Wrist-Strap Test Station (${n} checks) · Press <span class="keycap">E</span> to Test Grounding`,
        promptValve: (boost) => `🔧 1.5MW CDU Isolation Handwheel · Press <span class="keycap">E</span> to ${boost ? 'Return Nominal Flow (100%)' : 'Spin & Boost Coolant Flow (130%)'}`,
        promptCrah: (turbo, id) => `❄️ ${id} Precision AC Unit · Press <span class="keycap">E</span> for ${turbo ? 'ECO Mode (62% Fan)' : 'TURBO Cooling (100% Fan · 18.5°C)'}`,
        promptKvm: '💻 Mobile KVM Crash Cart · Press <span class="keycap">E</span> to Run Live nvidia-smi & ibstat Diagnostic',
        promptPdu: (batt) => `⚡ 480V HV-PDU / UPS Cabinet · Press <span class="keycap">E</span> to Switch to ${batt ? '480V Utility Grid' : 'UPS Battery Failover Drill'}`,
        promptExt: (ok) => `🧯 FM-200 Clean-Agent Extinguisher · Press <span class="keycap">E</span> to ${ok ? 'Re-verify Gauge (195 PSI OK)' : 'Inspect Pressure Gauge & Seal'}`,
        promptChair: '🪑 Ergonomic Mesh Chair · Press <span class="keycap">E</span> to Spin Chair',
        osTitle: 'Ubuntu 24.04.2 LTS · dgx-noc-pod01 (NVIDIA DGX OS 7.2 Workstation)',
        leavePc: 'Stand Up (ESC)',
        hTele: 'Cluster Live Telemetry',
        lGpu: 'Active GPUs', lFp4: 'Peak Compute', lPwr: 'Total Power', lDlc: 'DLC In / Out', lHlth: 'Rack Health',
        hMap: '18-Rack Topology (Click to Toggle UID)',
        hCtrl: 'Facility Hardware Controls',
        btnStressOn: '⚡ Start Stress Test', btnStressOff: '⏹ Stop Stress Test',
        btnFault: '🚨 Inject R05 Fault', btnClear: '✅ Clear All Faults',
        btnXrayOn: '👁️ Enable X-Ray', btnXrayOff: '👁️ Disable X-Ray',
        btnCables: '🧵 Toggle Front Cables', btnPull: '🧩 Pull R05 8×GPU Tray',
        termPh: 'Type CLI command (nvidia-smi / ibstat / tray pull 05 / led blink 05 / stress start / help)',
        promptPc: '🖥️ NOC Workstation &amp; Video Wall · Press <span class="keycap">E</span> to Operate Computer',
        promptRack: (r, nodeIdx = 1, isOpen = false) => {
          const st = r.fault ? '🚨 FAULT' : (r.beacon ? '🔵 UID ON' : '🟢 ONLINE');
          const act = isOpen ? 'Push 8×GPU Tray Back In' : 'Pull Out This 8×GPU Tray';
          return `${r.id} · Node #${nodeIdx + 1} (${st}) · <span class="keycap">E</span> ${act} · <span class="keycap">F</span> UID LED · <span class="keycap">R</span> Fault`;
        }
      }
    };

    function applyLang(lang) {
      state.lang = lang;
      document.getElementById('guided').textContent=lang==='zh'?'新手导览 · 3 站':'Guided tour · 3 stops';
      const t = I18N[lang];
      document.querySelectorAll('.lang-btn').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
      const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      const zh=lang==='zh';
      setT('btn-enter-fs',zh?'全屏漫游':'Full screen');
      setT('btn-enter-drag',zh?'拖拽视角':'Drag to look');
      document.querySelectorAll('.site-links a').forEach((a,i)=>a.textContent=(zh?['功耗估算','显存估算','硬件对比','更新日志']:['Power & cost','VRAM','Compare','Changelog'])[i]);
      document.querySelectorAll('.m-btn').forEach((a,i)=>a.textContent=(zh?['监控大屏','冷通道','计算托盘','出口','计算器']:['NOC','Aisle','Tray','Exit','Calculator'])[i]);
      setT('s-title', t.sTitle);
      setT('s-sub', t.sSub);
      const sg = document.getElementById('s-grid'); if (sg) sg.innerHTML = t.sGrid;
      setT('btn-enter', t.enterBtn);
      setT('fps-hint', t.fpsHint);
      setT('os-title', t.osTitle);
      setT('btn-leave-pc', t.leavePc);
      setT('os-h-tele', t.hTele);
      setT('os-l-gpu', t.lGpu);
      setT('os-l-fp4', t.lFp4);
      setT('os-l-pwr', t.lPwr);
      setT('os-l-dlc', t.lDlc);
      setT('os-l-hlth', t.lHlth);
      setT('os-h-map', t.hMap);
      const ti = document.getElementById('term-input'); if (ti) ti.placeholder = t.termPh;
      syncOSUI();
    }
    document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));

    // --- Three.js Scene ---
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcbd3de);
    scene.fog = new THREE.Fog(0xcbd3de, 26, 56);

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.04, 120);
    // Raised comfortable eye height (2.12m) facing BOTH the Giant 3D Monitoring Wall & Cold Aisle!
    camera.position.set(11.4, 2.12, 1.8);
    camera.lookAt(13.8, 2.25, -0.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    // --- Hardened Anti-Spin First-Person Controls (Fixes Windows DPI / Multi-Monitor / RDP PointerLock Spin Bugs!) ---
    class SafeFirstPersonControls extends THREE.EventDispatcher {
      constructor(camera, domElement) {
        super();
        this.camera = camera;
        this.domElement = domElement;
        this.isLocked = false;
        this.dragMode = false;
        this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
        this._euler.setFromQuaternion(this.camera.quaternion);
        this.yaw = this._euler.y;
        this.pitch = this._euler.x;
        this._vec = new THREE.Vector3();
        this._lockTime = 0;
        this._lastMx = 0;
        this._lastMy = 0;
        this._repeatCount = 0;
        this._dragging = false;
        this._lastX = 0;
        this._lastY = 0;
        this._switchingToDrag = false;

        this._onMouseMove = (e) => {
          if (!this.isLocked) return;
          if (this.dragMode) {
            if (!this._dragging) return;
            const dx = e.clientX - this._lastX;
            const dy = e.clientY - this._lastY;
            this._lastX = e.clientX;
            this._lastY = e.clientY;
            this._applyLook(dx * 1.15, dy * 1.15);
            return;
          }
          if (document.pointerLockElement !== this.domElement &&
              (e.target !== this.domElement || document.body.classList.contains('guiding'))) return;
          const now = performance.now();
          // 80ms grace period after lock to ignore initial browser cursor-recenter jump
          if (now - this._lockTime < 80) return;

          const mx = e.movementX || 0;
          const my = e.movementY || 0;
          // 1. Drop OS/RDP/DPI cursor-recenter teleport spikes (>250px in a single event)
          if (Math.abs(mx) > 250 || Math.abs(my) > 250) return;
          // 2. Drop phantom constant-drift loops (OS repeatedly sending exact same >=15px delta while mouse is still!)
          if ((Math.abs(mx) >= 15 || Math.abs(my) >= 15) && mx === this._lastMx && my === this._lastMy) {
            this._repeatCount++;
            if (this._repeatCount >= 5) return;
          } else {
            this._lastMx = mx;
            this._lastMy = my;
            this._repeatCount = 0;
          }
          this._applyLook(mx, my);
        };

        this._onMouseDown = (e) => {
          if (e.button !== 0 || document.body.classList.contains('guiding')) return;
          if (this.isLocked && this.dragMode) {
            this._dragging = true;
            this._lastX = e.clientX;
            this._lastY = e.clientY;
            return;
          }
          // If user clicks canvas while unlocked (and not in computer modal), immediately re-acquire PointerLock!
          if (!this.dragMode && !state.inComputer && document.pointerLockElement !== this.domElement && startOverlay.style.display === 'none') {
            this._requestRawPointerLock();
          }
        };
        this._onMouseUp = () => { this._dragging = false; };

        // Touch drag-to-look support for mobile visitors (e.g., opening from X.com on iOS/Android!)
        this._touchActive = false;
        domElement.addEventListener('touchstart', (e) => {
          if (e.touches.length === 1) {
            this._touchActive = true;
            this._lastX = e.touches[0].clientX;
            this._lastY = e.touches[0].clientY;
          }
        }, { passive: true });
        domElement.addEventListener('touchmove', (e) => {
          if (!this._touchActive || e.touches.length !== 1) return;
          const dx = e.touches[0].clientX - this._lastX;
          const dy = e.touches[0].clientY - this._lastY;
          this._lastX = e.touches[0].clientX;
          this._lastY = e.touches[0].clientY;
          this._applyLook(-dx * 1.45, -dy * 1.45);
        }, { passive: true });
        domElement.addEventListener('touchend', () => { this._touchActive = false; }, { passive: true });

        this._onPointerLockChange = () => {
          if (document.pointerLockElement === this.domElement) {
            this.dragMode = false;
            this.isLocked = true;
            this._lockTime = performance.now();
            document.getElementById("fps-hint").textContent=I18N[state.lang].fpsHint;
            this.dispatchEvent({ type: 'lock' });
          } else {
            if (this._switchingToDrag) {
              this._switchingToDrag = false;
              return;
            }
            if (!this.dragMode && this.isLocked) {
              this.isLocked = false;
              this.dispatchEvent({ type: 'unlock' });
            }
          }
        };

        window.addEventListener('blur', () => {
          // If user switches to another monitor/app, cleanly release so cursor state never desyncs
          if (this.isLocked && !this.dragMode && document.pointerLockElement !== this.domElement) {
            this.isLocked = false;
            this.dispatchEvent({ type: 'unlock' });
          }
        });
        document.addEventListener('mousemove', this._onMouseMove);
        domElement.addEventListener('mousedown', this._onMouseDown);
        window.addEventListener('mouseup', this._onMouseUp);
        document.addEventListener('pointerlockchange', this._onPointerLockChange);
      }

      _requestRawPointerLock() {
        // Use raw unadjustedMovement ONLY on Windows (fixes Windows 125%/150% DPI spin bug);
        // on macOS/Linux/Safari call standard requestPointerLock() synchronously so user gesture never expires!
        const isWin = /Windows/i.test(navigator.userAgent);
        try {
          const p = isWin
            ? this.domElement.requestPointerLock({ unadjustedMovement: true })
            : this.domElement.requestPointerLock();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              if (isWin) {
                try { const p2 = this.domElement.requestPointerLock(); if (p2 && p2.catch) p2.catch(() => {}); } catch {}
              }
            });
          }
        } catch {
          try { this.domElement.requestPointerLock(); } catch {}
        }
      }

      _applyLook(dx, dy) {
        // Persistent yaw/pitch guarantees infinite 360-degree horizontal rotation with zero quaternion-wrap glitches!
        const cx = Math.max(-55, Math.min(55, dx));
        const cy = Math.max(-55, Math.min(55, dy));
        this.yaw -= cx * 0.0020;
        this.pitch = Math.max(-Math.PI * 0.46, Math.min(Math.PI * 0.46, this.pitch - cy * 0.0020));
        this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
        this.camera.quaternion.setFromEuler(this._euler);
      }

      beginLook(guided=false) {
        this.dragMode=false;
        this._dragging=false;
        this.isLocked=true;
        this._lockTime=performance.now();
        this.dispatchEvent({type:'lock'});
        if(guided)return;
        document.getElementById('fps-hint').textContent=state.lang==='zh'
          ? '移动鼠标转向 · 点击画面尝试锁定鼠标 · WASD 移动 · V 拖拽 · Esc 暂停'
          : 'Move mouse to look · Click to lock pointer · WASD move · V drag · Esc pause';
        this._requestRawPointerLock();
      }

      enableDragMode() {
        this.dragMode = true;
        this.isLocked = true;
        this._dragging = false;
        if (document.pointerLockElement === this.domElement) {
          this._switchingToDrag = true;
          document.exitPointerLock();
        }
        this.dispatchEvent({ type: 'lock' });
        const hint = document.getElementById('fps-hint');
        if (hint) {
          hint.textContent = state.lang === 'zh'
            ? '🖱️ 拖拽视角模式：按住鼠标左键拖拽转视角 · WASD 移动 · E 交互 · V 切回锁定 · ESC 暂停'
            : '🖱️ Drag-Look Mode: Hold Left Mouse + Drag to Look · WASD Move · E Interact · V Toggle Lock · ESC Pause';
        }
      }

      lock() {
        if (this.dragMode) {
          this.isLocked = true;
          this.dispatchEvent({ type: 'lock' });
          return;
        }
        this._requestRawPointerLock();
      }

      unlock() {
        this._dragging = false;
        const wasLocked = this.isLocked;
        this.isLocked = false;
        if (document.pointerLockElement === this.domElement) {
          document.exitPointerLock();
        } else if (wasLocked) {
          this.dispatchEvent({ type: 'unlock' });
        }
      }

      moveForward(distance) {
        this._vec.setFromMatrixColumn(this.camera.matrix, 0);
        this._vec.crossVectors(this.camera.up, this._vec);
        this.camera.position.addScaledVector(this._vec, distance);
      }

      moveRight(distance) {
        this._vec.setFromMatrixColumn(this.camera.matrix, 0);
        this.camera.position.addScaledVector(this._vec, distance);
      }
    }

    const fpControls = new SafeFirstPersonControls(camera, renderer.domElement);
    const startOverlay = document.getElementById('start-overlay');
    const crosshair = document.getElementById('crosshair');
    const interactPrompt = document.getElementById('interact-prompt');
    const nocModal = document.getElementById('noc-os-modal');
    const interactiveObjects = []; // { mesh, type: 'computer'|'rack'|'door', rackIndex? }

    // --- Realistic Web Audio API Data Center Fan & Cooling Ambient Sound + Tactile UI Chimes ---
    let audioCtx = null, fanMasterGain = null, fanHighFilter = null, fanBaseGain = null;
    function playBeep(freq = 880, dur = 0.12, type = 'sine', vol = 0.14) {
      if (!audioCtx || state.muted) return;
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      g.gain.setValueAtTime(vol, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    }
    function initDataCenterAudio() {
      if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      const bufLen = audioCtx.sampleRate * 3;
      const noiseBuf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      // Pink-ish noise for smooth server fan air rush
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }

      const src1 = audioCtx.createBufferSource(); src1.buffer = noiseBuf; src1.loop = true;
      const lowFilter = audioCtx.createBiquadFilter(); lowFilter.type = 'lowpass'; lowFilter.frequency.value = 240;
      const lowGain = audioCtx.createGain(); lowGain.gain.value = 0.48;

      const src2 = audioCtx.createBufferSource(); src2.buffer = noiseBuf; src2.loop = true;
      fanHighFilter = audioCtx.createBiquadFilter(); fanHighFilter.type = 'bandpass'; fanHighFilter.frequency.value = 780; fanHighFilter.Q.value = 0.85;
      fanBaseGain = audioCtx.createGain(); fanBaseGain.gain.value = 0.24;

      // Subtle 120Hz PSU/transformer hum
      const osc = audioCtx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 120;
      const humGain = audioCtx.createGain(); humGain.gain.value = 0.016;

      fanMasterGain = audioCtx.createGain();
      fanMasterGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      fanMasterGain.gain.linearRampToValueAtTime(0.32, audioCtx.currentTime + 1.2);

      src1.connect(lowFilter).connect(lowGain).connect(fanMasterGain);
      src2.connect(fanHighFilter).connect(fanBaseGain).connect(fanMasterGain);
      osc.connect(humGain).connect(fanMasterGain);
      fanMasterGain.connect(audioCtx.destination);
      src1.start(); src2.start(); osc.start();
    }

    function enterRoom(fullscreen=false) {
      fpControls.beginLook();
      if (fullscreen && !document.fullscreenElement) {
        try { document.documentElement.requestFullscreen?.()?.catch(()=>{}); } catch {}
      }
      try { initDataCenterAudio(); } catch(err) { console.warn('Audio unavailable',err); }
    }
    document.getElementById('btn-enter').addEventListener('click', () => {
      enterRoom();
    });
    document.getElementById('btn-enter-fs').addEventListener('click', () => enterRoom(true));
    document.getElementById('btn-enter-drag').addEventListener('click', () => {
      initDataCenterAudio();
      fpControls.enableDragMode();
    });

    // Mobile Touch Guided Tour: auto-enable swipe-look + one-tap tour bar on touch devices!
    const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && window.innerWidth < 1024);
    const mobileTourBar = document.getElementById('mobile-tour-bar');
    if (isTouchDevice) {
      mobileTourBar.style.display = 'flex';
      document.getElementById('fps-hint').style.display = 'none';
    }
    const TOUR_SPOTS = {
      wall:  { pos: [10.8, 2.20,  1.2], look: [15.6, 2.35, 0.0] },
      aisle: { pos: [ 6.8, 2.12,  0.0], look: [-6.0, 2.00, 0.0] },
      tray:  { pos: [-1.25, 2.25, -0.58], look: [-1.28, 1.98, -2.15], pullR5: true },
      exit:  { pos: [7.8, 2.12,  7.2], look: [8.0, 1.75, 10.4] }
    };
    let mobileLerpTarget = null;
    mobileTourBar.querySelectorAll('button[data-tour]').forEach(btn => {
      btn.addEventListener('click', () => {
        initDataCenterAudio();
        startOverlay.style.display = 'none';
        const spot = TOUR_SPOTS[btn.dataset.tour];
        if (!spot) return;
        mobileLerpTarget = spot;
        if (spot.pullR5) toggleTray(5, 2);
      });
    });

    fpControls.addEventListener('lock', () => {
      if (startOverlay.contains(document.activeElement)) document.activeElement.blur();
      startOverlay.style.display = 'none';
      crosshair.style.display = 'block';
    });

    fpControls.addEventListener('unlock', () => {
      crosshair.style.display = 'none';
      interactPrompt.style.display = 'none';
      if (!state.inComputer) startOverlay.style.display = 'flex';
    });

    // Movement keys
    const keys = { w: false, a: false, s: false, d: false, shift: false };
    window.addEventListener('keydown', (e) => {
      if(e.target.closest?.('.locale') && !document.getElementById('languageList').hidden)return;
      if (state.inComputer) {
        if (e.key === 'Escape') closeComputerOS();
        return;
      }
      if (e.key==='Enter' && document.body.classList.contains('guiding') && !e.target.closest?.('button,a')) {
        e.preventDefault(); stopTour(); enterRoom(); return;
      }
      // Press Enter on the start/pause overlay to jump straight into first-person mode!
      if (e.key === 'Enter' && !fpControls.isLocked && !e.target.closest?.('button,a,input,textarea,select,[contenteditable]')) {
        e.preventDefault();
        enterRoom();
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keys.w = true;
      if (k === 's' || e.key === 'ArrowDown') keys.s = true;
      if (k === 'a' || e.key === 'ArrowLeft') keys.a = true;
      if (k === 'd' || e.key === 'ArrowRight') keys.d = true;
      if (e.key === 'Shift') keys.shift = true;
      if (k === 'c') state.crouch = !state.crouch;
      if(k==='l'&&!e.repeat)window.dispatchEvent(new CustomEvent('room-language',{detail:state.lang==='zh'?'en':'zh-CN'}));
      if (k === 'm') {
        state.muted = !state.muted;
        if (fanMasterGain && audioCtx) fanMasterGain.gain.setTargetAtTime(state.muted ? 0.0 : 0.32, audioCtx.currentTime, 0.15);
      }
      if (['1', '2', '3', '4', '5', '6'].includes(k)) {
        state.screenPage = parseInt(k, 10) - 1;
        state.screenAuto = false;
        renderBigScreenCanvas(performance.now() * 0.001);
      }
      if (k === '0') {
        state.screenAuto = true;
        state.screenTimer = 0;
      }

      if (e.key === 'Escape' && fpControls.isLocked && !document.pointerLockElement) {
        fpControls.unlock();
        return;
      }
      if (k === 'v' && !e.repeat && fpControls.isLocked && !document.body.classList.contains('guiding')) {
        if (fpControls.dragMode) {
          fpControls.beginLook();
        } else {
          fpControls.enableDragMode();
        }
        return;
      }
      if(document.body.classList.contains('guiding'))return;
      if (!fpControls.isLocked) return;
      if (k === 'e') triggerInteract('e');
      if (k === 'f') triggerInteract('f');
      if (k === 'r') triggerInteract('r');
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keys.w = false;
      if (k === 's' || e.key === 'ArrowDown') keys.s = false;
      if (k === 'a' || e.key === 'ArrowLeft') keys.a = false;
      if (k === 'd' || e.key === 'ArrowRight') keys.d = false;
      if (e.key === 'Shift') keys.shift = false;
    });

    // --- Lighting & Realistic Physical PBR Environment Reflections ---
    const pmremGen = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGen.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.52;
    scene.add(new THREE.HemisphereLight(0xf8fafc, 0x7b8ea8, 0.95));
    const dirMain = new THREE.DirectionalLight(0xffffff, 1.05);
    dirMain.position.set(6, 12, 8); scene.add(dirMain);
    const dirBack = new THREE.DirectionalLight(0xe2ecff, 0.65);
    dirBack.position.set(-8, 10, -8); scene.add(dirBack);
    for (const lx of [-8, -2, 4, 10, 13.5]) {
      const p = new THREE.PointLight(0xf4f8ff, 6.8, 14);
      p.position.set(lx, 4.7, 0); scene.add(p);
    }

    // --- Load Official NVIDIA Real Hardware Textures ---
    const texLoader = new THREE.TextureLoader();
    function loadTex(url) {
      const t = texLoader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    }
    const texNvl8     = loadTex('./textures/real_nvl8_front.jpg');
    const texPower110 = loadTex('./textures/real_power110kw.jpg');
    const texQ3400    = loadTex('./textures/real_q3400.jpg');
    const texSn5600   = loadTex('./textures/real_sn5600.jpg');
    const texSn2201   = loadTex('./textures/real_sn2201.jpg');
    const texCdu      = loadTex('./textures/cdu_front.jpg');

    function makeLabelTex(text, bg = '#151922', fg = '#e2c997', sub = '') {
      const c = document.createElement('canvas'); c.width = 320; c.height = 72;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 320, 72);
      ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.strokeRect(3, 3, 314, 66);
      ctx.fillStyle = fg; ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, 160, sub ? 24 : 37);
      if (sub) { ctx.fillStyle = '#cbd5e1'; ctx.font = '13px monospace'; ctx.fillText(sub, 160, 52); }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
    }

    function makeRealFloorTex() {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#c5cdd8'; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#9aa5b4'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 252, 252);
      ctx.fillStyle = '#64748b';
      for (const [cx, cy] of [[14,14],[242,14],[14,242],[242,242]]) { ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#8b97a8';
      for (let y = 34; y <= 222; y += 18) for (let x = 34; x <= 222; x += 18) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(44, 30); return tex;
    }

    function makeCeilingTex() {
      const c = document.createElement('canvas'); c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#e4e9ef'; ctx.fillRect(0, 0, 512, 512);
      // Subtle acoustic mineral-fiber grain
      ctx.fillStyle = '#d7dee7';
      for (let y = 8; y < 512; y += 16) for (let x = 8; x < 512; x += 16) if ((x + y) % 32 === 0) ctx.fillRect(x, y, 2, 2);
      ctx.strokeStyle = '#b4bfcc'; ctx.lineWidth = 3;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
      }
      // Frosted 5000K recessed LED panel troffers with thin aluminum trim
      for (const ty of [136, 392]) {
        ctx.fillStyle = '#f8fbff'; ctx.fillRect(136, ty, 240, 112);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(136, ty, 240, 112);
      }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 10); return tex;
    }

    function makeWallTex() {
      const c = document.createElement('canvas'); c.width = 512; c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#dfe5ec'; ctx.fillRect(0, 0, 512, 512);
      // Cleanroom sandwich-panel vertical seams
      ctx.fillStyle = '#cbd4df'; for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 3, 512);
      // Horizontal stainless-steel anti-collision bumper rail (腰线防撞条)
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, 365, 512, 12);
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 368, 512, 5);
      // Industrial dark-grey baseboard plinth
      ctx.fillStyle = '#475569'; ctx.fillRect(0, 466, 512, 46);
      ctx.fillStyle = '#64748b'; ctx.fillRect(0, 462, 512, 5);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(10, 1); return tex;
    }

    function makeGpuTopTex() {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#d1d5db'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#111827'; ctx.fillRect(22, 22, 212, 212);
      ctx.fillStyle = '#1f2937'; ctx.fillRect(36, 38, 86, 180); ctx.fillRect(134, 38, 86, 180);
      ctx.strokeStyle = '#76b900'; ctx.lineWidth = 5; ctx.strokeRect(22, 22, 212, 212);
      ctx.fillStyle = '#76b900'; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.fillText('NVIDIA RUBIN', 128, 120);
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 15px monospace'; ctx.fillText('288GB HBM4', 128, 148);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
    }

    // --- Shared Materials ---
    const matCabinet = new THREE.MeshStandardMaterial({ color: 0x161920, metalness: 0.65, roughness: 0.42 });
    const matShell = new THREE.MeshStandardMaterial({ color: 0x1a1e27, metalness: 0.68, roughness: 0.40, transparent: true, opacity: 0.98 });
    const matGoldTrim = new THREE.MeshStandardMaterial({ color: 0xa49068, metalness: 0.82, roughness: 0.28 });
    const matNvl8Face = new THREE.MeshStandardMaterial({ map: texNvl8, metalness: 0.38, roughness: 0.38 });
    const matPower110 = new THREE.MeshStandardMaterial({ map: texPower110, metalness: 0.48, roughness: 0.42 });
    const matQ3400 = new THREE.MeshStandardMaterial({ map: texQ3400, metalness: 0.44, roughness: 0.36 });
    const matSn5600 = new THREE.MeshStandardMaterial({ map: texSn5600, metalness: 0.44, roughness: 0.36 });
    const matSn2201 = new THREE.MeshStandardMaterial({ map: texSn2201, metalness: 0.48, roughness: 0.40 });
    const matCdu = new THREE.MeshStandardMaterial({ map: texCdu, metalness: 0.45, roughness: 0.36 });
    const matCopper = new THREE.MeshStandardMaterial({ color: 0xb87333, metalness: 0.88, roughness: 0.24 });
    const matSilverOsfp = new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.90, roughness: 0.22 });
    const matOsfpBoot = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.25, roughness: 0.65 });
    const matPullCyan = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35, metalness: 0.15 });
    const matPullOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.15 });
    const matVelcro = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.05 });
    const matPcb = new THREE.MeshStandardMaterial({ color: 0x0b3b24, metalness: 0.35, roughness: 0.55 });
    const matGpuTop = new THREE.MeshStandardMaterial({ map: makeGpuTopTex(), metalness: 0.65, roughness: 0.28 });
    const matPipeBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.50, roughness: 0.28 });
    const matPipeOrange = new THREE.MeshStandardMaterial({ color: 0xd9480f, metalness: 0.50, roughness: 0.28 });
    const matFireRed = new THREE.MeshStandardMaterial({ color: 0x8e2424, metalness: 0.32, roughness: 0.44 });
    // Authentic anodized brushed-aluminum Starline/Siemens 480V overhead busway finish
    const matBusYellow = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.72, roughness: 0.30 });
    const matSteelCol = new THREE.MeshStandardMaterial({ color: 0xcbd4de, metalness: 0.16, roughness: 0.52 });
    const matFiberAqua = new THREE.MeshStandardMaterial({ color: 0x2c94a3, roughness: 0.54, metalness: 0.06 });
    const matFiberYellow = new THREE.MeshStandardMaterial({ color: 0xbfa030, roughness: 0.54, metalness: 0.06 });
    const matCat6Blue = new THREE.MeshStandardMaterial({ color: 0x355c9c, roughness: 0.58, metalness: 0.05 });

    // Batched geometry arrays
    const silverShellGeos = [], bootGeos = [], rj45CrystalGeos = [], pullCyanGeos = [], pullOrangeGeos = [];
    const aquaCableGeos = [], yellowCableGeos = [], blueCableGeos = [], velcroGeos = [];
    const matRj45Crystal = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.18, transparent: true, opacity: 0.85 });
    function pushBox(arr, x, y, z, w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); arr.push(g); }
    function pushTube(arr, pts, radius = 0.0042, segs = 18) {
      const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal', 0.5);
      arr.push(new THREE.TubeGeometry(curve, segs, radius, 5, false));
    }
    // Physically realistic C1-continuous optical fiber router:
    // 1) High-resolution CubicBezierCurve3 from transceiver boot -> side vertical cable manager
    //    - Tangent at P0 is strictly +Z (straight out of OSFP/RJ45 strain-relief boot, zero kinking)
    //    - Natural wide bend radius & gentle gravity drape across convex hull (never clips faceplate)
    //    - Tangent at P3 is strictly +Y (seamlessly joins vertical riser with zero crease!)
    // 2) Clean straight vertical trunk inside the side cable manager up into the yellow FiberRunner
    function pushSmoothFiber(arr, toW, px, py, zExit, side, zDepth, mgrX, radius = 0.0036, segs = 16, dropY = 0.045) {
      const zOut = zExit + 0.056 + zDepth;
      const mgrZ = 0.892;
      const p0 = new THREE.Vector3(...toW(px, py, zExit));
      const p1 = new THREE.Vector3(...toW(px, py, zOut));
      const p2 = new THREE.Vector3(...toW(mgrX, py - dropY, mgrZ));
      const p3 = new THREE.Vector3(...toW(mgrX, py + 0.075, mgrZ));
      const whip = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
      arr.push(new THREE.TubeGeometry(whip, segs, radius, 6, false));

      // Vertical trunk inside cable manager up into overhead FiberRunner trough (y = 4.72m)
      const pTop = new THREE.Vector3(...toW(mgrX, 4.72, 0.885));
      const riser = new THREE.LineCurve3(p3, pTop);
      arr.push(new THREE.TubeGeometry(riser, 1, radius, 6, false));
    }
    function createCurvedPipe(points, radius, material) {
      const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal', 0.5);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, radius, 8, false), material));
    }

    // --- Enclosed Data Center Hall ---
    function buildDataCenterRoom() {
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(38, 24),
        new THREE.MeshStandardMaterial({ map: makeRealFloorTex(), roughness: 0.25, metalness: 0.28 })
      );
      floor.rotation.x = -Math.PI / 2; scene.add(floor);

      // Grounding Contact Shadow Strips under both 1.3-ton Rack Rows, PDU Wall & NOC Desk
      const matContactShadow = new THREE.MeshBasicMaterial({ color: 0x050810, transparent: true, opacity: 0.34, depthWrite: false });
      for (const sz of [-3.2, 3.2]) {
        const sh = new THREE.Mesh(new THREE.PlaneGeometry(20.6, 2.05), matContactShadow);
        sh.rotation.x = -Math.PI / 2; sh.position.set(0.0, 0.004, sz); scene.add(sh);
      }
      const pduSh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 11.4), matContactShadow);
      pduSh.rotation.x = -Math.PI / 2; pduSh.position.set(-14.2, 0.004, 0); scene.add(pduSh);

      // Continuous 5000K Cool-White Linear LED Light Bars down Cold Aisle & Hot Aisles (dims to red emergency lighting on EPO!)
      const matLedTube = new THREE.MeshBasicMaterial({ color: 0xf8fbff });
      state.ledTubeMat = matLedTube;
      const matFixtureHousing = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });
      for (const lz of [-6.4, 0.0, 6.4]) {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.06, 0.16), matFixtureHousing);
        housing.position.set(0.2, lz === 0 ? 4.44 : 6.18, lz);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.025, 0.10), matLedTube);
        strip.position.set(0.2, lz === 0 ? 4.405 : 6.145, lz);
        scene.add(housing, strip);
      }

      const ceiling = new THREE.Mesh(
        new THREE.PlaneGeometry(38, 24),
        new THREE.MeshStandardMaterial({ map: makeCeilingTex(), roughness: 0.75, metalness: 0.05 })
      );
      ceiling.rotation.x = Math.PI / 2; ceiling.position.y = 6.5; scene.add(ceiling);

      const wallMat = new THREE.MeshStandardMaterial({ map: makeWallTex(), roughness: 0.72, metalness: 0.12 });
      const wLeft  = new THREE.Mesh(new THREE.PlaneGeometry(24, 6.5), wallMat); wLeft.rotation.y = Math.PI / 2; wLeft.position.set(-16.5, 3.25, 0);
      const wRight = new THREE.Mesh(new THREE.PlaneGeometry(24, 6.5), wallMat); wRight.rotation.y = -Math.PI / 2; wRight.position.set(17.5, 3.25, 0);
      const wBack  = new THREE.Mesh(new THREE.PlaneGeometry(38, 6.5), wallMat); wBack.position.set(0.5, 3.25, -10.5);
      const wFront = new THREE.Mesh(new THREE.PlaneGeometry(38, 6.5), wallMat); wFront.rotation.y = Math.PI; wFront.position.set(0.5, 3.25, 10.5);
      scene.add(wLeft, wRight, wBack, wFront);

      // Realistic Light-Grey Fireproofed Structural Columns flush along perimeter walls (with steel plinths, safety bands & grid IDs!)
      const matColBase = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.38 });
      const matColBand = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.15 });
      const colXs = [-12, -4, 4, 12];
      for (let ci = 0; ci < colXs.length; ci++) {
        const cx = colXs[ci];
        for (const cz of [-10.22, 10.22]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.50, 6.5, 0.50), matSteelCol);
          col.position.set(cx, 3.25, cz);
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.58), matColBase);
          plinth.position.set(cx, 0.09, cz);
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.512, 0.09, 0.512), matColBand);
          band.position.set(cx, 1.15, cz);
          const colTag = new THREE.Mesh(
            new THREE.PlaneGeometry(0.36, 0.14),
            new THREE.MeshBasicMaterial({ map: makeLabelTex((cz < 0 ? 'COL-N' : 'COL-S') + (ci + 1), '#0f172a', '#e2e8f0', 'ZONE A') })
          );
          colTag.position.set(cx, 2.35, cz + (cz < 0 ? 0.255 : -0.255));
          colTag.rotation.y = cz < 0 ? 0 : Math.PI;
          scene.add(col, plinth, band, colTag);
        }
      }

      // 2× White/Light-Grey Industrial CRAH Precision Air Handling Units along the North Wall (z = -9.9)
      const matCrahBody = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.25, roughness: 0.42 });
      const matCrahGrille = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.60, roughness: 0.45 });
      for (let ai = 0; ai < 2; ai++) {
        const ax = ai === 0 ? -8.0 : 0.0;
        const crah = new THREE.Group(); crah.position.set(ax, 0, -9.95);
        const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.85, 1.05), matCrahBody); box.position.y = 1.425; crah.add(box);
        const grille = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.72, 0.04), matCrahGrille); grille.position.set(0, 2.32, 0.525); crah.add(grille);
        const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), new THREE.MeshBasicMaterial({ map: makeLabelTex(`CRAH-0${ai+1} · 21.2°C`, '#052e16', '#4ade80', 'FAN 62% · OK') }));
        lcd.position.set(-0.85, 1.55, 0.53); crah.add(lcd);
        state.crahScreens.push({ mesh: lcd, id: `CRAH-0${ai+1}` });
        const crahHit = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.9, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
        crahHit.position.set(0, 1.45, 0); crahHit.userData = { interactType: 'crah', crahId: `CRAH-0${ai+1}` };
        crah.add(crahHit); interactiveObjects.push(crahHit);
        const crahSh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.3), matContactShadow); crahSh.rotation.x = -Math.PI / 2; crahSh.position.set(0, 0.005, 0.1); crah.add(crahSh);
        scene.add(crah);
      }

      // Cold Aisle Glass Containment Skylight & Sliding Doors
      const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.20, roughness: 0.08, depthWrite: false });
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
      const roofGlass = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.04, 4.7), glassMat);
      roofGlass.position.set(0.1, 4.48, 0); scene.add(roofGlass);
      for (let gx = -9.8; gx <= 10.2; gx += 2.0) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 4.75), frameMat); m.position.set(gx, 4.48, 0); scene.add(m);
      }
      for (const dx of [-10.1, 10.2]) {
        const header = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 4.8), frameMat); header.position.set(dx, 4.26, 0); scene.add(header);
        // Defect #1 Fix: Overhead brushed-steel sliding door track + vertical stainless pull handles on all 4 glass leaves!
        const slideRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 4.76), matSilverOsfp); slideRail.position.set(dx, 4.04, 0); scene.add(slideRail);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.32), new THREE.MeshBasicMaterial({ map: makeLabelTex('COLD AISLE · POD-01', '#0f172a', '#38bdf8', 'DGX SUPERPOD RUBIN NVL8') }));
        sign.position.set(dx + (dx < 0 ? -0.08 : 0.08), 4.26, 0); sign.rotation.y = dx < 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(sign);
        const doorPair = { open: false, left: null, right: null };
        for (const side of [-1, 1]) {
          const leafGrp = new THREE.Group();
          leafGrp.position.set(dx, 0, side * 1.65);
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, 4.02, 1.30), glassMat); leaf.position.set(0, 2.01, 0);
          const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.02, 0.05), frameMat); edge.position.set(0, 2.01, -side * 0.65);
          const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 10), matSilverOsfp); handle.position.set(dx < 0 ? -0.05 : 0.05, 1.35, -side * 0.53);
          leafGrp.add(leaf, edge, handle);
          scene.add(leafGrp);
          if (side < 0) doorPair.left = leafGrp; else doorPair.right = leafGrp;
        }
        const adIdx = state.aisleDoors.length;
        state.aisleDoors.push(doorPair);
        const adHit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.0, 4.4), new THREE.MeshBasicMaterial({ visible: false }));
        adHit.position.set(dx, 2.0, 0); adHit.userData = { interactType: 'aisleDoor', doorIdx: adIdx };
        scene.add(adHit); interactiveObjects.push(adHit);
        // Defect #8 Fix: Ceiling-mounted smoked-glass CCTV Dome Camera at both Cold Aisle entrances!
        const camBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 14), matCabinet); camBase.position.set(dx + (dx < 0 ? -0.25 : 0.25), 4.46, 0);
        const camDome = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.9, roughness: 0.1 }));
        camDome.position.set(dx + (dx < 0 ? -0.25 : 0.25), 4.44, 0);
        scene.add(camBase, camDome);
      }

      // Defect #3 Fix: Full-Height Inter-Rack Thermal Blanking / Containment Seal Panels (prevents hot-air recirculation across Row A & Row B!)
      const matSealPanel = new THREE.MeshStandardMaterial({ color: 0x11151d, metalness: 0.58, roughness: 0.48 });
      const matGasket = new THREE.MeshStandardMaterial({ color: 0x262d3b, roughness: 0.82, metalness: 0.12 });
      const sealGaps = [
        { cx: -9.98, w: 0.26 },
        { cx: -8.18, w: 0.74 },
        ...Array.from({ length: 8 }, (_, i) => ({ cx: -7.2 + i * 1.48 + 0.74, w: 0.26 })),
        { cx: 6.115, w: 1.73, labeled: true },
        { cx: 8.40, w: 0.36 },
        { cx: 10.015, w: 0.39 }
      ];
      for (const sz of [-3.2, 3.2]) {
        const faceZ = sz < 0 ? sz + 0.79 : sz - 0.79;
        const gasketZ = sz < 0 ? sz + 0.81 : sz - 0.81;
        for (const sg of sealGaps) {
          const panel = new THREE.Mesh(new THREE.BoxGeometry(sg.w, 4.44, 0.05), matSealPanel);
          panel.position.set(sg.cx, 2.22, faceZ);
          scene.add(panel);
          for (const gx of [-sg.w / 2 + 0.015, sg.w / 2 - 0.015]) {
            const gsk = new THREE.Mesh(new THREE.BoxGeometry(0.025, 4.44, 0.06), matGasket);
            gsk.position.set(sg.cx + gx, 2.22, gasketZ);
            scene.add(gsk);
          }
          if (sg.labeled) {
            const sealFrame = new THREE.Mesh(new THREE.BoxGeometry(sg.w - 0.12, 4.24, 0.02), matSilverOsfp);
            sealFrame.position.set(sg.cx, 2.22, faceZ + (sz < 0 ? 0.022 : -0.022));
            const sealInner = new THREE.Mesh(new THREE.BoxGeometry(sg.w - 0.20, 4.14, 0.025), matSealPanel);
            sealInner.position.set(sg.cx, 2.22, faceZ + (sz < 0 ? 0.024 : -0.024));
            const sealTag = new THREE.Mesh(
              new THREE.PlaneGeometry(0.92, 0.24),
              new THREE.MeshBasicMaterial({ map: makeLabelTex('CONTAINMENT SEAL', '#0f172a', '#38bdf8', 'THERMAL BLANKING BAY') })
            );
            sealTag.position.set(sg.cx, 2.45, faceZ + (sz < 0 ? 0.042 : -0.042));
            sealTag.rotation.y = sz < 0 ? 0 : Math.PI;
            scene.add(sealFrame, sealInner, sealTag);
          }
        }
      }

      // 4. Interactive Data Center Security Exit Door on South Wall (x = 8.0, z = +10.45 — centered cleanly between columns x=4 and x=12!)
      const exitDoorPivot = new THREE.Group();
      exitDoorPivot.position.set(7.35, 0, 10.44);
      const doorSteelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.62, roughness: 0.36 });
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.30, 2.38, 0.08), doorSteelMat);
      doorLeaf.position.set(0.65, 1.19, 0);
      // Narrow vertical safety glass viewport
      const viewPort = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.85, 0.09), new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45, roughness: 0.1 }));
      viewPort.position.set(0.95, 1.55, 0);
      // Stainless steel horizontal panic push-bar
      const pushBar = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.075, 0.09), matSilverOsfp);
      pushBar.position.set(0.65, 1.02, -0.06);
      exitDoorPivot.add(doorLeaf, viewPort, pushBar);
      scene.add(exitDoorPivot);
      state.exitDoorPivot = exitDoorPivot;

      // Dark outer hallway recess behind the exit door + steel door frame
      const hallBg = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 2.40), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
      hallBg.rotation.y = Math.PI; hallBg.position.set(8.0, 1.20, 10.49); scene.add(hallBg);
      const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.10, 0.16), matCabinet); frameTop.position.set(8.0, 2.43, 10.44);
      const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.44, 0.16), matCabinet); frameL.position.set(7.30, 1.22, 10.44);
      const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.44, 0.16), matCabinet); frameR.position.set(8.70, 1.22, 10.44);
      scene.add(frameTop, frameL, frameR);

      // Glowing Green Illuminated "EXIT 安全出口" Overhead Sign!
      const exitBox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.10), matCabinet);
      exitBox.position.set(8.0, 2.74, 10.40);
      const exitFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.70, 0.19),
        new THREE.MeshBasicMaterial({ map: makeLabelTex('EXIT 安全出口', '#052e16', '#4ade80', 'EMERGENCY ACCESS') })
      );
      exitFace.rotation.y = Math.PI; exitFace.position.set(8.0, 2.74, 10.345);
      scene.add(exitBox, exitFace);

      // RFID Security Badge Reader next to Exit Door
      const reader = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.04), matCabinet);
      reader.position.set(8.95, 1.28, 10.42);
      const readerLed = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.01), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      readerLed.position.set(8.95, 1.33, 10.398);
      scene.add(reader, readerLed);

      const doorHitBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, 0.5), new THREE.MeshBasicMaterial({ visible: false }));
      doorHitBox.position.set(8.0, 1.25, 10.35);
      doorHitBox.userData = { interactType: 'door' };
      scene.add(doorHitBox);
      interactiveObjects.push(doorHitBox);

      // Red fire sprinkler mains extending cleanly wall-to-wall (-16.5 to +17.5) with ceiling hanger rods & sprinkler heads!
      const matRod = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.30 });
      for (const fz of [-6.0, 0.0, 6.0]) {
        const fPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 34.0, 10), matFireRed);
        fPipe.rotation.z = Math.PI / 2; fPipe.position.set(0.5, 6.15, fz); scene.add(fPipe);
        // Wall penetration flanges at West (-16.46) & East (+17.46) walls
        for (const wx of [-16.46, 17.46]) {
          const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), matCabinet);
          fl.rotation.z = Math.PI / 2; fl.position.set(wx, 6.15, fz); scene.add(fl);
        }
        // Ceiling hanger rods + brass sprinkler heads every 4.5m
        for (let hx = -13.0; hx <= 14.0; hx += 4.5) {
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.36, 6), matRod);
          rod.position.set(hx, 6.33, fz);
          const head = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.06, 8), matCopper);
          head.position.set(hx, 6.07, fz);
          scene.add(rod, head);
        }
      }

      const raceMat = new THREE.MeshStandardMaterial({ color: 0x768291, metalness: 0.75, roughness: 0.36 });
      const matFiberRunner = new THREE.MeshStandardMaterial({ color: 0xc89a22, roughness: 0.46, metalness: 0.10 });
      for (const zRow of [-3.2, 3.2]) {
        // Overhead steel ladder tray (x = -10.0 to +10.6) with solid end-caps & vertical ceiling suspension rods!
        for (const dz of [-0.36, 0.36]) { const r = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.08, 0.045), raceMat); r.position.set(0.3, 4.92, zRow + dz); scene.add(r); }
        for (let rx = -9.8; rx <= 10.4; rx += 0.65) { const rung = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 0.72), raceMat); rung.position.set(rx, 4.89, zRow); scene.add(rung); }
        // 480V Busway extending all the way from West HV-PDU (-13.8) to East Row End (+10.5) with West junction & East end-cap box!
        const bus = new THREE.Mesh(new THREE.BoxGeometry(24.3, 0.12, 0.12), matBusYellow); bus.position.set(-1.65, 5.32, zRow); scene.add(bus);
        const busFeedBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), matCabinet); busFeedBox.position.set(-13.8, 5.32, zRow); scene.add(busFeedBox);
        const busCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), matCabinet); busCap.position.set(10.55, 5.32, zRow); scene.add(busCap);

        // Overhead fiber trunk bundles terminating cleanly inside the Cross-Aisle Bridge (x = -9.6 to +10.3)
        const fAqua = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 19.9, 10), matFiberAqua); fAqua.rotation.z = Math.PI / 2; fAqua.position.set(0.35, 4.97, zRow - 0.16);
        const fYel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 19.9, 10), matFiberYellow); fYel.rotation.z = Math.PI / 2; fYel.position.set(0.35, 4.97, zRow + 0.02);
        const fBlu = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 19.9, 10), matCat6Blue); fBlu.rotation.z = Math.PI / 2; fBlu.position.set(0.35, 4.97, zRow + 0.18);
        scene.add(fAqua, fYel, fBlu);

        // Threaded steel ceiling suspension rods every 3.2m holding ladder tray + busway to ceiling (y = 6.5m)!
        for (let sx = -9.5; sx <= 10.2; sx += 3.2) {
          for (const dz of [-0.36, 0.36]) {
            const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1.60, 6), matRod);
            hanger.position.set(sx, 5.70, zRow + dz); scene.add(hanger);
          }
        }

        const zHdr = zRow < 0 ? -4.35 : 4.35;
        // Defect #1 Fix: Trimmed stainless primary row coolant headers (CDU x=-9.7 to DGX-R09 x=+5.6) with bolted blind-flange end-caps & pressure gauges!
        const matInsulPipe = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.55, roughness: 0.42 });
        const zHdrB = zHdr + (zRow < 0 ? -0.14 : 0.14);
        const zHdrR = zHdr + (zRow < 0 ? 0.14 : -0.14);
        const hBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 15.3, 14), matInsulPipe); hBlue.rotation.z = Math.PI / 2; hBlue.position.set(-2.05, 0.14, zHdrB);
        const hRed = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 15.3, 14), matInsulPipe); hRed.rotation.z = Math.PI / 2; hRed.position.set(-2.05, 0.14, zHdrR);
        scene.add(hBlue, hRed);
        for (const endX of [-9.7, 5.6]) {
          for (const hz of [zHdrB, zHdrR]) {
            const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.04, 14), matSilverOsfp);
            flange.rotation.z = Math.PI / 2; flange.position.set(endX, 0.14, hz); scene.add(flange);
          }
        }
        for (const [hz, gCol] of [[zHdrB, 0x38bdf8], [zHdrR, 0xfb923c]]) {
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), matSilverOsfp);
          stem.position.set(5.48, 0.25, hz);
          const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.024, 14), matSilverOsfp);
          dial.rotation.x = Math.PI / 2; dial.position.set(5.48, 0.31, hz);
          const face = new THREE.Mesh(new THREE.CircleGeometry(0.034, 14), new THREE.MeshBasicMaterial({ color: gCol }));
          face.rotation.y = zRow < 0 ? Math.PI : 0;
          face.position.set(5.48, 0.31, hz + (zRow < 0 ? -0.013 : 0.013));
          scene.add(stem, dial, face);
        }
        for (let bx = -8.5; bx <= 5.0; bx += 2.7) {
          const bandB = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.12, 12), matPipeBlue); bandB.rotation.z = Math.PI / 2; bandB.position.set(bx, 0.14, zHdrB);
          const bandR = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.12, 12), matPipeOrange); bandR.rotation.z = Math.PI / 2; bandR.position.set(bx, 0.14, zHdrR);
          const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.44), matCabinet); saddle.position.set(bx, 0.045, zHdr);
          scene.add(bandB, bandR, saddle);
        }

        // Iconic Bright Yellow Panduit FiberRunner Overhead Troughs + Paired Left/Right Waterfall Drop-outs + End-Caps!
        const frZ = zRow + (zRow < 0 ? 0.88 : -0.88);
        const frBase = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.025, 0.24), matFiberRunner); frBase.position.set(0.3, 4.72, frZ);
        const frWall1 = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.13, 0.02), matFiberRunner); frWall1.position.set(0.3, 4.78, frZ - 0.11);
        const frWall2 = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.13, 0.02), matFiberRunner); frWall2.position.set(0.3, 4.78, frZ + 0.11);
        const frCapW = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.24), matFiberRunner); frCapW.position.set(-10.0, 4.78, frZ);
        const frCapE = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.24), matFiberRunner); frCapE.position.set(10.6, 4.78, frZ);
        scene.add(frBase, frWall1, frWall2, frCapW, frCapE);
        // Defect #2 Fix: Paired left/right (±0.57m) waterfall drop-outs aligned over every compute rack & switch rack!
        const dropRackXs = [...Array.from({ length: 9 }, (_, i) => -7.2 + i * 1.48), 7.6, 9.2];
        for (const rx of dropRackXs) {
          for (const dxOff of [-0.57, 0.57]) {
            const drop = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.12), matFiberRunner);
            drop.position.set(rx + dxOff, 4.58, frZ);
            scene.add(drop);
          }
        }

        // Yellow Liquid Leak-Detection Sensing Rope enclosing ONLY the liquid-cooled CDU + DGX compute zone (x=-9.9 to +5.6) as a closed loop!
        const matLeakRope = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.45, metalness: 0.05 });
        const ropeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 15.5, 8), matLeakRope);
        ropeFront.rotation.z = Math.PI / 2; ropeFront.position.set(-2.15, 0.012, zRow + (zRow < 0 ? 0.96 : -0.96));
        const ropeRear = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 15.5, 8), matLeakRope);
        ropeRear.rotation.z = Math.PI / 2; ropeRear.position.set(-2.15, 0.012, zRow + (zRow < 0 ? -0.96 : 0.96));
        const ropeWest = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 1.92, 8), matLeakRope);
        ropeWest.rotation.x = Math.PI / 2; ropeWest.position.set(-9.9, 0.012, zRow);
        const ropeEast = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 1.92, 8), matLeakRope);
        ropeEast.rotation.x = Math.PI / 2; ropeEast.position.set(5.6, 0.012, zRow);
        scene.add(ropeFront, ropeRear, ropeWest, ropeEast);

        // Suspended Row Signage (POD-01 · ROW A / ROW B)
        const rowSign = new THREE.Mesh(
          new THREE.PlaneGeometry(2.1, 0.34),
          new THREE.MeshBasicMaterial({ map: makeLabelTex(zRow < 0 ? 'ROW A · R01 – R09' : 'ROW B · R10 – R18', '#0f172a', '#d4b882', '120kW DLC RUBIN NVL8'), side: THREE.DoubleSide })
        );
        rowSign.position.set(0.2, 4.22, zRow + (zRow < 0 ? 1.10 : -1.10));
        rowSign.rotation.y = zRow < 0 ? 0 : Math.PI;
        scene.add(rowSign);
      }

      // Cross-Aisle Overhead Bridge at East Switch End (x = 10.35) & West CDU End (x = -9.65) connecting Row A <-> Row B so NO tray or fiber ends in mid-air!
      for (const bx of [-9.65, 10.35]) {
        const bRail1 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 6.8), raceMat); bRail1.position.set(bx - 0.30, 4.92, 0);
        const bRail2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 6.8), raceMat); bRail2.position.set(bx + 0.30, 4.92, 0);
        const bAqua = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 6.4, 10), matFiberAqua); bAqua.rotation.x = Math.PI / 2; bAqua.position.set(bx - 0.12, 4.97, 0);
        const bYel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 6.4, 10), matFiberYellow); bYel.rotation.x = Math.PI / 2; bYel.position.set(bx + 0.06, 4.97, 0);
        const bBlu = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 6.4, 10), matCat6Blue); bBlu.rotation.x = Math.PI / 2; bBlu.position.set(bx + 0.18, 4.97, 0);
        const frCrossBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 4.8), matFiberRunner); frCrossBase.position.set(bx, 4.72, 0);
        const frCrossW1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 4.8), matFiberRunner); frCrossW1.position.set(bx - 0.11, 4.78, 0);
        const frCrossW2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 4.8), matFiberRunner); frCrossW2.position.set(bx + 0.11, 4.78, 0);
        scene.add(bRail1, bRail2, bAqua, bYel, bBlu, frCrossBase, frCrossW1, frCrossW2);
      }

      // Digital Cold-Aisle Environmental Temp/RH% Sensor Displays at both Containment Entrances
      for (const sx of [-10.0, 10.1]) {
        const sensorBox = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.42), matCabinet);
        sensorBox.position.set(sx, 2.35, -1.95);
        const sensorScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.38, 0.19),
          new THREE.MeshBasicMaterial({ map: makeLabelTex('21.4°C  |  44% RH', '#030712', '#38bdf8', 'COLD AISLE SENSOR') })
        );
        sensorScreen.position.set(sx + (sx < 0 ? -0.032 : 0.032), 2.35, -1.95);
        sensorScreen.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(sensorBox, sensorScreen);
      }

      // Overhead Stainless-Steel Chilled Water Main Pipes extending cleanly into West Wall (-16.5) + Industrial Red Handwheel Valves above CDUs!
      const matStainless = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 });
      for (const pz of [-3.2, 3.2]) {
        const mainIn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 7.3, 14), matStainless);
        mainIn.rotation.z = Math.PI / 2; mainIn.position.set(-12.85, 5.65, pz - 0.22);
        const mainOut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 7.3, 14), matStainless);
        mainOut.rotation.z = Math.PI / 2; mainOut.position.set(-12.85, 5.65, pz + 0.22);
        const elbowIn = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 10), matStainless); elbowIn.position.set(-9.2, 5.65, pz - 0.22);
        const elbowOut = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 10), matStainless); elbowOut.position.set(-9.2, 5.65, pz + 0.22);
        // Wall penetration flanges at West Wall (-16.46)
        const wf1 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14), matCabinet); wf1.rotation.z = Math.PI / 2; wf1.position.set(-16.46, 5.65, pz - 0.22);
        const wf2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14), matCabinet); wf2.rotation.z = Math.PI / 2; wf2.position.set(-16.46, 5.65, pz + 0.22);
        // Vertical risers down to CDU top + red isolation valve handwheels
        const rIn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.35, 12), matPipeBlue); rIn.position.set(-9.2, 5.02, pz - 0.22);
        const rOut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.35, 12), matPipeOrange); rOut.position.set(-9.2, 5.02, pz + 0.22);
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 16), matFireRed); wheel.position.set(-9.2, 5.15, pz - 0.36);
        const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.02), matFireRed); spoke1.position.set(0, 0, 0); wheel.add(spoke1);
        const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), matFireRed); spoke2.position.set(0, 0, 0); wheel.add(spoke2);
        state.cduValves.push(wheel);
        const vHit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
        vHit.position.set(-9.2, 4.8, pz - 0.36); vHit.userData = { interactType: 'cduValve' };
        scene.add(mainIn, mainOut, elbowIn, elbowOut, wf1, wf2, rIn, rOut, wheel, vHit);
        interactiveObjects.push(vHit);
      }

      // 480V HV-PDU Yellow/Black Hazard Floor Boundary Striping
      const hazC = document.createElement('canvas'); hazC.width = 256; hazC.height = 64;
      const hCtx = hazC.getContext('2d');
      hCtx.fillStyle = '#facc15'; hCtx.fillRect(0, 0, 256, 64);
      hCtx.fillStyle = '#111827';
      for (let x = -64; x < 320; x += 32) { hCtx.beginPath(); hCtx.moveTo(x, 0); hCtx.lineTo(x + 16, 0); hCtx.lineTo(x - 16, 64); hCtx.lineTo(x - 32, 64); hCtx.fill(); }
      const hazTex = new THREE.CanvasTexture(hazC); hazTex.colorSpace = THREE.SRGBColorSpace;
      hazTex.wrapS = hazTex.wrapT = THREE.RepeatWrapping; hazTex.repeat.set(14, 1);
      const hazStrip = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 0.16), new THREE.MeshBasicMaterial({ map: hazTex }));
      hazStrip.rotation.x = -Math.PI / 2; hazStrip.rotation.z = Math.PI / 2; hazStrip.position.set(-12.5, 0.008, 0);
      scene.add(hazStrip);

      // Realistic ServerLIFT SL-500X Style Hydraulic Server Lift Cart parked in aisle near DGX-R05!
      const liftCart = new THREE.Group();
      liftCart.position.set(-5.6, 0, 0.45); liftCart.rotation.y = 0.22;
      const matLiftBody = new THREE.MeshStandardMaterial({ color: 0x1e2532, metalness: 0.72, roughness: 0.34 });
      const matLiftPlat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.80, roughness: 0.28 });
      const matYellowSafe = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38, metalness: 0.18 });
      // Grounding contact shadow under cart
      const liftSh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.32), new THREE.MeshBasicMaterial({ color: 0x050810, transparent: true, opacity: 0.32, depthWrite: false }));
      liftSh.rotation.x = -Math.PI / 2; liftSh.position.y = 0.006; liftCart.add(liftSh);

      // Heavy steel lower chassis + wrap-around yellow bumper + 4 industrial swivel caster fork assemblies
      const lBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 1.12), matLiftBody); lBase.position.y = 0.145; liftCart.add(lBase);
      const lBumper = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.032, 1.15), matYellowSafe); lBumper.position.y = 0.125; liftCart.add(lBumper);
      for (const wx of [-0.30, 0.30]) for (const wz of [-0.45, 0.45]) {
        const fork = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.075), matStainless); fork.position.set(wx, 0.088, wz);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.042, 16), matCabinet);
        wheel.rotation.z = Math.PI / 2; wheel.position.set(wx, 0.056, wz);
        const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.046, 12), matStainless);
        hubCap.rotation.z = Math.PI / 2; hubCap.position.set(wx, 0.056, wz);
        liftCart.add(fork, wheel, hubCap);
      }

      // Dual anodized aluminum vertical mast columns + top crossbar + central chrome hydraulic lift piston + lift chain
      for (const mx of [-0.26, 0.26]) {
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.02, 0.095), matStainless); mast.position.set(mx, 1.18, -0.43); liftCart.add(mast);
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.022, 1.96, 0.02), matCabinet); slot.position.set(mx, 1.18, -0.378); liftCart.add(slot);
      }
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.11), matLiftBody); topBar.position.set(0, 2.18, -0.43); liftCart.add(topBar);
      const hydCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.35, 14), matLiftBody); hydCyl.position.set(0, 0.85, -0.43); liftCart.add(hydCyl);
      const hydRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.90, 14), matStainless); hydRod.position.set(0, 1.72, -0.43); liftCart.add(hydRod);

      // Interactive Lift Platform Sub-Group (smoothly rises/lowers electrically when pressing E!)
      const liftDeck = new THREE.Group();
      const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.12), matLiftBody); carriage.position.set(0, 1.05, -0.34); liftDeck.add(carriage);
      for (const sx of [-0.27, 0.27]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.66), matLiftBody);
        strut.position.set(sx, 0.98, 0.02); strut.rotation.x = -0.34; liftDeck.add(strut);
      }
      const lPlat = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.042, 0.88), matLiftPlat); lPlat.position.set(0, 1.12, 0.08); liftDeck.add(lPlat);
      for (const rx of [-0.365, 0.365]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.06, 0.88), matYellowSafe); rail.position.set(rx, 1.155, 0.08); liftDeck.add(rail);
      }
      const spareChassis = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.78), matCabinet); spareChassis.position.set(0, 1.21, 0.08); liftDeck.add(spareChassis);
      const spareFace = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.135, 0.02), matNvl8Face); spareFace.position.set(0, 1.21, 0.475); liftDeck.add(spareFace);
      for (const strapZ of [-0.14, 0.28]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.155, 0.035), matYellowSafe); strap.position.set(0, 1.21, strapZ); liftDeck.add(strap);
      }
      liftCart.add(liftDeck);
      state.liftDeck = liftDeck;
      const liftHit = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 1.3), new THREE.MeshBasicMaterial({ visible: false }));
      liftHit.position.set(0, 1.1, 0); liftHit.userData = { interactType: 'serverLift' };
      liftCart.add(liftHit); interactiveObjects.push(liftHit);

      // Welded U-bar push handle with solid mounting brackets + battery/hydraulics power cabinet with charge LED
      for (const hx of [-0.26, 0.26]) {
        const hArm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.18), matLiftBody); hArm.position.set(hx, 1.06, -0.54); liftCart.add(hArm);
      }
      const lHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.58, 10), matYellowSafe); lHandle.rotation.z = Math.PI / 2; lHandle.position.set(0, 1.06, -0.62); liftCart.add(lHandle);
      const battBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.24), matLiftBody); battBox.position.set(0, 0.35, -0.26); liftCart.add(battBox);
      const battLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: 0x22c55e })); battLed.position.set(0, 0.46, -0.138); liftCart.add(battLed);
      scene.add(liftCart);

      // Defect #6 Fix: Mobile KVM Crash Cart upgraded with 5-star caster wheel base, grounding shadow & keyboard shelf!
      const kvmCart = new THREE.Group();
      kvmCart.position.set(11.3, 0, -4.6); kvmCart.rotation.y = -0.55;
      const kvmSh = new THREE.Mesh(new THREE.CircleGeometry(0.38, 18), matContactShadow); kvmSh.rotation.x = -Math.PI / 2; kvmSh.position.y = 0.006; kvmCart.add(kvmSh);
      const kHub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.07, 12), matStainless); kHub.position.y = 0.095; kvmCart.add(kHub);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const arm = new THREE.Group(); arm.rotation.y = a;
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.024, 0.028), matStainless); leg.position.set(0.15, 0.085, 0);
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.036, 12), matCabinet); wh.rotation.x = Math.PI / 2; wh.position.set(0.28, 0.032, 0);
        arm.add(leg, wh); kvmCart.add(arm);
      }
      const kPole = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.034, 1.04, 10), matStainless); kPole.position.y = 0.61; kvmCart.add(kPole);
      const kTray = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.44), matLiftBody); kTray.position.set(0, 1.12, 0); kvmCart.add(kTray);
      const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.24), matStainless); lapBase.position.set(0, 1.145, 0.02); kvmCart.add(lapBase);
      const lapLid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.012), matLiftBody); lapLid.position.set(0, 1.25, -0.10); lapLid.rotation.x = -0.22; kvmCart.add(lapLid);
      const lapScr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.19), new THREE.MeshBasicMaterial({ map: makeLabelTex('nvidia-smi · 1,152 GPUs OK', '#050b16', '#4ade80', 'POD-01 CRASH CART') }));
      lapScr.position.set(0, 1.25, -0.092); lapScr.rotation.x = -0.22; kvmCart.add(lapScr);
      const kvmHit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.5, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
      kvmHit.position.set(0, 0.85, 0); kvmHit.userData = { interactType: 'kvmCart' };
      kvmCart.add(kvmHit); interactiveObjects.push(kvmHit);
      scene.add(kvmCart);

      // Wall-Mounted Clean-Agent Fire Extinguisher (FM-200), EPO Button, Fire Strobe Beacon & CCTV Dome beside Exit Door (x = 8.0)!
      const extCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.52, 14), matFireRed);
      extCyl.position.set(6.75, 1.12, 10.32);
      const extNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.10, 10), matCabinet); extNeck.position.set(6.75, 1.42, 10.32);
      const extHit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.45), new THREE.MeshBasicMaterial({ visible: false }));
      extHit.position.set(6.75, 1.18, 10.25); extHit.userData = { interactType: 'extinguisher' };
      scene.add(extCyl, extNeck, extHit); interactiveObjects.push(extHit);

      const epoBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.06), matYellowSafe); epoBox.position.set(9.35, 1.32, 10.42);
      const epoBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.035, 14), matFireRed); epoBtn.rotation.x = Math.PI / 2; epoBtn.position.set(9.35, 1.30, 10.38);
      const epoSign = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.10), new THREE.MeshBasicMaterial({ map: makeLabelTex('EPO 紧急断电', '#7f1d1d', '#fef08a', '') }));
      epoSign.rotation.y = Math.PI; epoSign.position.set(9.35, 1.50, 10.44);
      const epoHit = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.65, 0.45), new THREE.MeshBasicMaterial({ visible: false }));
      epoHit.position.set(9.35, 1.35, 10.30); epoHit.userData = { interactType: 'epo' };
      // Red FIRE Strobe Alarm Beacon + Exit CCTV Dome above door
      const strobeBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.08), matFireRed); strobeBox.position.set(8.88, 2.74, 10.41);
      const strobeLens = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0xfef2f2 })); strobeLens.position.set(8.88, 2.74, 10.36);
      state.strobeLens = strobeLens;
      const exitCam = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.9, roughness: 0.1 })); exitCam.position.set(7.15, 3.05, 10.35);
      scene.add(epoBox, epoBtn, epoSign, epoHit, strobeBox, strobeLens, exitCam); interactiveObjects.push(epoHit);

      // Defect #10 Fix: Wall-Mounted ESD Anti-Static Wrist-Strap Test Station + Steel Footplate + >85dB Hearing Protection Sign!
      const esdBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.08), matCabinet); esdBox.position.set(10.35, 1.48, 10.42);
      const esdScr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.16), new THREE.MeshBasicMaterial({ map: makeLabelTex('ESD PASS', '#052e16', '#4ade80', '1.2 MΩ OK') }));
      esdScr.rotation.y = Math.PI; esdScr.position.set(10.35, 1.52, 10.378);
      state.esdScreen = esdScr;
      const esdPad = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.018, 0.42), matStainless); esdPad.position.set(10.35, 0.009, 10.05);
      const esdHit = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.8, 0.7), new THREE.MeshBasicMaterial({ visible: false }));
      esdHit.position.set(10.35, 1.1, 10.20); esdHit.userData = { interactType: 'esd' };
      const noiseSign = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshBasicMaterial({ map: makeLabelTex('>85 dB 噪音区', '#1e3a8a', '#f8fafc', 'HEARING PROTECTION') }));
      noiseSign.rotation.y = Math.PI; noiseSign.position.set(10.35, 1.92, 10.44);
      scene.add(esdBox, esdScr, esdPad, esdHit, noiseSign); interactiveObjects.push(esdHit);
    }
    buildDataCenterRoom();

    // =========================================================================
    // PHYSICAL 3D NOC MONITORING BIG SCREEN + OPERATOR WORKSTATION DESK!
    // Located at East Operations Bay (x = 14.5 to 16.8, z = -3.0 to +3.0), facing -X
    // =========================================================================

    // Dynamic CanvasTexture for the Giant 5.4m x 2.6m Live Monitoring Video Wall!
    const wallCanvas = document.createElement('canvas');
    wallCanvas.width = 1280; wallCanvas.height = 640;
    const wallCtx = wallCanvas.getContext('2d');
    const wallScreenTex = new THREE.CanvasTexture(wallCanvas);
    wallScreenTex.colorSpace = THREE.SRGBColorSpace;

    function renderBigScreenCanvas(nowSec = 0) {
      const ctx = wallCtx;
      ctx.fillStyle = '#060c18';
      ctx.fillRect(0, 0, 1280, 640);

      // Video-wall subtle 3x2 bezel grid
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(426, 62); ctx.lineTo(426, 640); ctx.moveTo(853, 62); ctx.lineTo(853, 640); ctx.moveTo(0, 340); ctx.lineTo(1280, 340); ctx.stroke();

      // Top Header Bar with 4-Page Digital Twin Tabs
      ctx.fillStyle = '#0d1526'; ctx.fillRect(0, 0, 1280, 62);
      ctx.fillStyle = '#76b900'; ctx.fillRect(0, 0, 10, 62);
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 20px monospace';
      ctx.fillText('DGX SUPERPOD · DIGITAL TWIN', 24, 38);

      const tabs = state.lang === 'zh'
        ? ['[1] 总览', '[2] 热力图', '[3] 波形', '[4] 800G', '[5] 液冷PUE', '[6] Slurm']
        : ['[1] OVERV', '[2] THERM', '[3] POWER', '[4] 800G', '[5] DLC/PUE', '[6] SLURM'];
      tabs.forEach((lbl, idx) => {
        const tx = 365 + idx * 126;
        const active = state.screenPage === idx;
        ctx.fillStyle = active ? 'rgba(56, 189, 248, 0.24)' : 'rgba(30, 41, 59, 0.5)';
        ctx.fillRect(tx, 12, 118, 38);
        ctx.strokeStyle = active ? '#38bdf8' : '#334155';
        ctx.lineWidth = active ? 2 : 1;
        ctx.strokeRect(tx, 12, 118, 38);
        ctx.fillStyle = active ? '#f8fafc' : '#94a3b8';
        ctx.font = active ? 'bold 12.5px monospace' : '12px monospace';
        ctx.fillText(lbl, tx + 9, 36);
      });

      const faults = state.racks.filter(r => r.fault);
      ctx.fillStyle = state.epoTriggered ? '#ef4444' : (faults.length ? '#ef4444' : '#22c55e');
      ctx.font = 'bold 15px monospace';
      ctx.fillText(state.epoTriggered ? '🚨 EPO TRIP' : (faults.length ? `ALERT: ${faults.length}` : '18/18 OK'), 1142, 37);

      // Auto-cycle progress bar under header
      if (state.screenAuto) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(0, 60, 1280 * Math.min(1, state.screenTimer / 8.0), 3);
      }

      const mw = state.racks.reduce((s, x) => s + (x.fault ? 22 : (state.stress ? 182 : x.powerKw)), 0) / 1000;

      // ==================== PAGE 0: CLUSTER OVERVIEW ====================
      if (state.screenPage === 0) {
        const cards = [
          ['ACTIVE GPUs', '1,152 Rubin', '#d4b882'],
          ['COMPUTE LOAD', state.stress ? '98.2% NVFP4' : '64.5% NVFP4', state.stress ? '#f59e0b' : '#38bdf8'],
          ['CLUSTER POWER', `${mw.toFixed(2)} MW`, state.stress ? '#f59e0b' : '#4ade80'],
          ['DLC IN / OUT', state.stress ? '38.9°C / 44.8°C' : '35.8°C / 43.2°C', '#38bdf8']
        ];
        cards.forEach(([lbl, val, col], i) => {
          const y = 84 + i * 58;
          ctx.fillStyle = '#111c33'; ctx.fillRect(20, y, 386, 48);
          ctx.fillStyle = '#94a3b8'; ctx.font = '15px monospace'; ctx.fillText(lbl, 34, y + 30);
          ctx.fillStyle = col; ctx.font = 'bold 20px monospace'; ctx.fillText(val, 200, y + 30);
        });

        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 17px monospace';
        ctx.fillText('18-RACK THERMAL & LINK MATRIX (ROW A: R01-R09 | ROW B: R10-R18)', 448, 98);
        for (let i = 0; i < 18; i++) {
          const r = state.racks[i];
          const col = i % 9, row = Math.floor(i / 9);
          const rx = 448 + col * 90, ry = 116 + row * 96;
          ctx.fillStyle = r?.fault ? '#7f1d1d' : (r?.beacon ? '#1e3a8a' : (state.stress ? '#78350f' : '#14532d'));
          ctx.fillRect(rx, ry, 80, 82);
          ctx.strokeStyle = r?.fault ? '#ef4444' : (r?.beacon ? '#3b82f6' : (state.stress ? '#f59e0b' : '#22c55e'));
          ctx.lineWidth = 2; ctx.strokeRect(rx, ry, 80, 82);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px monospace'; ctx.fillText(`R${String(i + 1).padStart(2, '0')}`, rx + 24, ry + 26);
          ctx.fillStyle = '#cbd5e1'; ctx.font = '12px monospace';
          const kw = r ? (r.fault ? 22 : (state.stress ? 182 : Math.round(r.powerKw))) : 118;
          ctx.fillText(`${kw}kW`, rx + 18, ry + 50);
          ctx.fillText(r?.fault ? 'FAULT' : (r?.beacon ? 'UID' : '64GPU'), rx + 18, ry + 68);
        }

        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 16px monospace'; ctx.fillText('QUANTUM-X800 800G IB FABRIC', 24, 372);
        const barPct = state.stress ? 0.94 : 0.58;
        ctx.fillStyle = '#1e293b'; ctx.fillRect(24, 388, 376, 26);
        ctx.fillStyle = state.stress ? '#f59e0b' : '#0ea5e9'; ctx.fillRect(24, 388, 376 * barPct, 26);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px monospace'; ctx.fillText(`${Math.round(barPct * 100)}% East-West (1,152 × 800G OSFP)`, 34, 406);

        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 16px monospace'; ctx.fillText('CDU LIQUID COOLING FLOW', 24, 462);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(24, 478, 376, 26);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(24, 478, 376 * (state.stress ? 0.92 : 0.72), 26);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px monospace'; ctx.fillText(state.stress ? '1,860 L/min · 2.8 BAR' : '1,420 L/min · 2.4 BAR', 34, 496);

        ctx.fillStyle = '#0a111f'; ctx.fillRect(448, 352, 808, 268);
        ctx.strokeStyle = '#334155'; ctx.strokeRect(448, 352, 808, 268);
        ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 15px monospace'; ctx.fillText('LIVE NOC TELEMETRY & COMMAND LOG', 466, 378);
        state.recentLogs.slice(-8).forEach((line, idx) => {
          ctx.fillStyle = line.includes('ALERT') || line.includes('FAULT') ? '#f87171' : (line.includes('⚡') ? '#fbbf24' : '#a7f3d0');
          ctx.font = '14px monospace'; ctx.fillText(line.slice(0, 74), 466, 408 + idx * 25);
        });
      }

      // ==================== PAGE 1: 3D FLOOR-PLAN DIGITAL TWIN THERMAL & LIVE OPERATOR RADAR ====================
      else if (state.screenPage === 1) {
        ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 19px monospace';
        ctx.fillText('POD-01 REAL-TIME THERMAL DIGITAL TWIN & OPERATOR POSITION RADAR', 28, 100);

        // Floor map box (maps world x in [-15, 17], z in [-8, 8] -> canvas x in [40, 1240], y in [125, 585])
        const mapX = (wx) => 40 + ((wx + 15) / 32) * 1200;
        const mapY = (wz) => 125 + ((wz + 8) / 16) * 460;

        ctx.fillStyle = '#0a1324'; ctx.fillRect(40, 125, 1200, 460);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.strokeRect(40, 125, 1200, 460);

        // Cold Aisle blue cooling zone in center
        const coldGrad = ctx.createLinearGradient(0, mapY(-2.3), 0, mapY(2.3));
        coldGrad.addColorStop(0, 'rgba(14, 165, 233, 0.22)');
        coldGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.36)');
        coldGrad.addColorStop(1, 'rgba(14, 165, 233, 0.22)');
        ctx.fillStyle = coldGrad;
        ctx.fillRect(mapX(-10.1), mapY(-2.3), mapX(10.2) - mapX(-10.1), mapY(2.3) - mapY(-2.3));

        // Hot Aisle thermal plumes behind Row A & Row B
        const hotAlpha = state.stress ? 0.38 : 0.20;
        ctx.fillStyle = `rgba(234, 88, 12, ${hotAlpha})`;
        ctx.fillRect(mapX(-9.8), mapY(-6.2), mapX(10.0) - mapX(-9.8), mapY(-4.0) - mapY(-6.2));
        ctx.fillRect(mapX(-9.8), mapY(4.0), mapX(10.0) - mapX(-9.8), mapY(6.2) - mapY(4.0));

        // Animated coolant flow dots along rear manifolds
        for (const zHdr of [-4.4, 4.4]) {
          ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(mapX(-9.2), mapY(zHdr)); ctx.lineTo(mapX(5.5), mapY(zHdr)); ctx.stroke();
          for (let d = 0; d < 12; d++) {
            const prog = ((nowSec * (state.stress ? 0.45 : 0.22) + d / 12) % 1);
            const dx = mapX(-9.2 + prog * 14.7);
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath(); ctx.arc(dx, mapY(zHdr), 5, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Draw 18 Compute Racks with live thermal color & temp readout
        for (const r of state.racks) {
          const rx = mapX(r.x - 0.6), ry = mapY(r.z - 0.85);
          const rw = mapX(r.x + 0.6) - rx, rh = mapY(r.z + 0.85) - ry;
          ctx.fillStyle = r.fault ? '#dc2626' : (r.beacon ? '#2563eb' : (state.stress ? '#d97706' : '#15803d'));
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1; ctx.strokeRect(rx, ry, rw, rh);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace';
          ctx.fillText(`R${String(r.index).padStart(2, '0')}`, rx + 7, ry + 20);
          ctx.font = '11px monospace';
          const tc = r.fault ? '51°C' : (state.stress ? '45°C' : `${r.tempOut.toFixed(0)}°C`);
          ctx.fillText(tc, rx + 7, ry + 38);
        }

        // Draw CDU, Switches, HV PDU, NOC Desk
        const drawBox = (wx, wz, w, d, col, txt) => {
          const rx = mapX(wx - w/2), ry = mapY(wz - d/2);
          ctx.fillStyle = col; ctx.fillRect(rx, ry, mapX(wx + w/2) - rx, mapY(wz + d/2) - ry);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 11px monospace'; ctx.fillText(txt, rx + 4, ry + 22);
        };
        drawBox(-9.2, -3.2, 1.3, 1.7, '#0369a1', 'CDU1');
        drawBox(-9.2,  3.2, 1.3, 1.7, '#0369a1', 'CDU2');
        drawBox(7.6, -3.2, 1.3, 1.7, '#6d28d9', 'Q3400');
        drawBox(7.6,  3.2, 1.3, 1.7, '#6d28d9', 'Q3400');
        drawBox(9.2, -3.2, 1.3, 1.7, '#0f766e', 'SN56');
        drawBox(9.2,  3.2, 1.3, 1.7, '#0f766e', 'SN56');
        drawBox(-14.0, 0, 1.4, 10.5, '#854d0e', '480V PDU');
        drawBox(13.8, 0, 1.1, 2.8, '#334155', 'NOC');
        // Defect #9 Fix: Show CRAH AC units & Security Exit Door on the Thermal Digital Twin Floor Plan!
        drawBox(-8.0, -9.8, 2.6, 1.1, '#0369a1', 'CRAH-01');
        drawBox( 0.0, -9.8, 2.6, 1.1, '#0369a1', 'CRAH-02');
        drawBox( 8.0,  9.9, 1.6, 0.7, '#15803d', 'EXIT');

        // LIVE OPERATOR POSITION RADAR DOT (Shows YOUR real-time (x,z) location inside the data center!)
        const px = mapX(camera.position.x), py = mapY(camera.position.z);
        const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
        const ang = Math.atan2(dir.z, dir.x);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 36, ang - 0.55, ang + 0.55); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px monospace';
        ctx.fillText(`YOU (${camera.position.x.toFixed(1)}m, ${camera.position.z.toFixed(1)}m)`, px + 14, py + 5);

        ctx.fillStyle = '#94a3b8'; ctx.font = '14px monospace';
        ctx.fillText('COLD AISLE: 21.5°C   |   HOT AISLE: ' + (state.stress ? '44.8°C (HIGH)' : '43.2°C') + '   |   BLUE DOTS: LIVE CHILLED COOLANT FLOW', 42, 614);
      }

      // ==================== PAGE 2: REAL-TIME POWER & GPU TELEMETRY WAVEFORMS ====================
      else if (state.screenPage === 2) {
        ctx.fillStyle = '#f59e0b'; ctx.font = 'bold 19px monospace';
        ctx.fillText('REAL-TIME CLUSTER POWER (MW) & NVFP4 COMPUTE WAVEFORMS', 28, 100);

        const drawChart = (x0, y0, w, h, arr, minV, maxV, col, title, unit) => {
          ctx.fillStyle = '#0a1324'; ctx.fillRect(x0, y0, w, h);
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, w, h);
          for (let g = 1; g < 4; g++) {
            ctx.strokeStyle = 'rgba(148,163,184,0.12)';
            ctx.beginPath(); ctx.moveTo(x0, y0 + h * g / 4); ctx.lineTo(x0 + w, y0 + h * g / 4); ctx.stroke();
          }
          ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
          arr.forEach((v, idx) => {
            const px = x0 + (idx / (arr.length - 1)) * w;
            const py = y0 + h - ((v - minV) / (maxV - minV)) * (h - 24) - 12;
            if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.stroke();
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px monospace';
          ctx.fillText(`${title}: ${arr[arr.length - 1].toFixed(2)} ${unit}`, x0 + 14, y0 + 26);
        };

        drawChart(28, 118, 600, 210, state.powerHist, 1.2, 3.8, '#f59e0b', 'TOTAL FACILITY POWER', 'MW');
        drawChart(652, 118, 600, 210, state.utilHist, 20, 105, '#38bdf8', '1,152-GPU NVFP4 UTIL', '%');

        // Bottom: 3-Phase 480V PDU Balance + PUE Efficiency + Per-Rack HBM4 BW Bars
        ctx.fillStyle = '#0a1324'; ctx.fillRect(28, 354, 420, 255);
        ctx.strokeStyle = '#334155'; ctx.strokeRect(28, 354, 420, 255);
        ctx.fillStyle = '#d4b882'; ctx.font = 'bold 16px monospace'; ctx.fillText('480V 3-PHASE BUSWAY & PUE', 46, 384);
        const phases = [
          ['PHASE A (L1)', (mw * 0.334).toFixed(2) + ' MW', 0.334],
          ['PHASE B (L2)', (mw * 0.332).toFixed(2) + ' MW', 0.332],
          ['PHASE C (L3)', (mw * 0.334).toFixed(2) + ' MW', 0.334],
          ['LIQUID PUE',   state.stress ? '1.07 (OPTIMAL)' : '1.09 (NOMINAL)', 0.92]
        ];
        phases.forEach(([l, v, p], i) => {
          const yy = 414 + i * 46;
          ctx.fillStyle = '#94a3b8'; ctx.font = '14px monospace'; ctx.fillText(l, 46, yy);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px monospace'; ctx.fillText(v, 255, yy);
          ctx.fillStyle = '#1e293b'; ctx.fillRect(46, yy + 8, 376, 10);
          ctx.fillStyle = i === 3 ? '#22c55e' : '#eab308'; ctx.fillRect(46, yy + 8, 376 * Math.min(1, p * (state.stress ? 2.6 : 1.7)), 10);
        });

        ctx.fillStyle = '#0a1324'; ctx.fillRect(472, 354, 780, 255);
        ctx.strokeStyle = '#334155'; ctx.strokeRect(472, 354, 780, 255);
        ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 16px monospace'; ctx.fillText('PER-RACK HBM4 BANDWIDTH (PB/s) — R01 TO R18', 490, 384);
        for (let i = 0; i < 18; i++) {
          const r = state.racks[i];
          const bw = r?.fault ? 0.05 : ((state.stress ? 0.92 : 0.62) + Math.sin(nowSec * 2 + i) * 0.06);
          const bx = 492 + i * 41, bh = bw * 175;
          ctx.fillStyle = r?.fault ? '#ef4444' : (state.stress ? '#f59e0b' : '#22d3ee');
          ctx.fillRect(bx, 578 - bh, 28, bh);
          ctx.fillStyle = '#94a3b8'; ctx.font = '11px monospace'; ctx.fillText(`R${String(i+1).padStart(2,'0')}`, bx + 3, 596);
        }
      }

      // ==================== PAGE 3: QUANTUM-X800 800G FAT-TREE OPTICAL TOPOLOGY ====================
      else if (state.screenPage === 3) {
        ctx.fillStyle = '#c084fc'; ctx.font = 'bold 19px monospace';
        ctx.fillText('QUANTUM-X800 800G INFINIBAND FAT-TREE LIVE FABRIC TOPOLOGY', 28, 100);

        // 4 Spine Switches (top)
        const spines = [240, 490, 790, 1040];
        // 8 Leaf Switches (mid)
        const leaves = [120, 268, 416, 564, 712, 860, 1008, 1156];

        // Draw Spine <-> Leaf links with animated optical packets
        for (let si = 0; si < spines.length; si++) {
          for (let li = 0; li < leaves.length; li++) {
            ctx.strokeStyle = 'rgba(192, 132, 252, 0.25)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(spines[si], 185); ctx.lineTo(leaves[li], 315); ctx.stroke();
            if ((si + li) % 2 === 0) {
              const p = (nowSec * (state.stress ? 0.9 : 0.4) + si * 0.23 + li * 0.17) % 1;
              const px = spines[si] + (leaves[li] - spines[si]) * p;
              const py = 185 + (315 - 185) * p;
              ctx.fillStyle = state.stress ? '#fbbf24' : '#38bdf8';
              ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
            }
          }
        }

        // Draw Leaf <-> 18 Racks links
        for (let i = 0; i < 18; i++) {
          const r = state.racks[i];
          const rx = 68 + i * 67;
          const li1 = Math.floor(i / 2.25);
          const li2 = Math.min(7, li1 + 1);
          for (const li of [li1, li2]) {
            ctx.strokeStyle = r?.fault ? 'rgba(239, 68, 68, 0.75)' : 'rgba(34, 211, 238, 0.35)';
            ctx.lineWidth = r?.fault ? 2.5 : 1.5;
            ctx.beginPath(); ctx.moveTo(leaves[li], 355); ctx.lineTo(rx + 22, 470); ctx.stroke();
          }
          ctx.fillStyle = r?.fault ? '#7f1d1d' : '#111c33';
          ctx.fillRect(rx, 470, 48, 64);
          ctx.strokeStyle = r?.fault ? '#ef4444' : '#d4b882'; ctx.lineWidth = 2; ctx.strokeRect(rx, 470, 48, 64);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12px monospace'; ctx.fillText(`R${String(i+1).padStart(2,'0')}`, rx + 11, 496);
          ctx.fillStyle = r?.fault ? '#f87171' : '#4ade80'; ctx.font = '10px monospace'; ctx.fillText(r?.fault ? 'DOWN' : '800G', rx + 10, 518);
        }

        spines.forEach((sx, i) => {
          ctx.fillStyle = '#2e1065'; ctx.fillRect(sx - 82, 130, 164, 54);
          ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2; ctx.strokeRect(sx - 82, 130, 164, 54);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 14px monospace'; ctx.fillText(`Q3400-SPINE-0${i+1}`, sx - 64, 155);
          ctx.fillStyle = '#38bdf8'; ctx.font = '12px monospace'; ctx.fillText('72× 800G OSFP', sx - 52, 174);
        });
        leaves.forEach((lx, i) => {
          ctx.fillStyle = '#0f2744'; ctx.fillRect(lx - 58, 315, 116, 40);
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.strokeRect(lx - 58, 315, 116, 40);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12px monospace'; ctx.fillText(`Q3400-L0${i+1}`, lx - 36, 340);
        });

        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 15px monospace';
        ctx.fillText(`EAST-WEST BANDWIDTH: ${state.stress ? '245.8 TB/s (94%)' : '142.4 TB/s (58%)'}   |   FABRIC LATENCY: 1.18 us   |   PRESS [1-6] TO SWITCH SCREEN`, 28, 604);
      }

      // ==================== PAGE 4: DIRECT LIQUID COOLING (DLC) LOOP & PUE TELEMETRY ====================
      else if (state.screenPage === 4) {
        ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 19px monospace';
        ctx.fillText('DIRECT LIQUID COOLING (DLC) CLOSED-LOOP TELEMETRY & FACILITY PUE', 28, 100);

        // Closed-loop schematic: Dry Cooler -> 2x 1.5MW CDU -> 18 Rubin Racks -> Return
        const boxes = [
          [40, 150, 210, 130, '#082f49', '#38bdf8', 'FACILITY DRY COOLER', 'PRIMARY LOOP: 28.4°C', 'FREE COOLING ACTIVE'],
          [320, 150, 250, 130, '#0f2744', '#22d3ee', '2× 1.5 MW DLC CDUs', state.cduBoost ? 'PUMP: 130% (3,690 LPM)' : 'PUMP: 100% (2,840 LPM)', state.cduBoost ? 'ΔP: 3.1 BAR · BOOST' : 'ΔP: 2.4 BAR · N+1'],
          [660, 150, 310, 130, '#1e293b', '#d4b882', '18× DGX RUBIN NVL8', `SUPPLY: ${state.cduBoost ? '33.4°C' : (state.stress ? '38.9°C' : '35.8°C')}`, `RETURN: ${state.cduBoost ? '40.1°C' : (state.stress ? '44.8°C' : '43.2°C')}`],
          [1030, 150, 215, 130, '#052e16', '#4ade80', 'FACILITY PUE', state.cduBoost ? '1.07 (OPTIMAL)' : '1.09 (NOMINAL)', 'LEAK ROPE: 0 LEAKS · DRY']
        ];
        // Animated flow pipes between boxes
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(250, 195); ctx.lineTo(320, 195); ctx.moveTo(570, 195); ctx.lineTo(660, 195); ctx.stroke();
        ctx.strokeStyle = '#f97316'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(660, 245); ctx.lineTo(570, 245); ctx.moveTo(320, 245); ctx.lineTo(250, 245); ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const p = (nowSec * (state.cduBoost ? 1.1 : 0.6) + k * 0.18) % 1;
          ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.arc(250 + p * 410, 195, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fed7aa'; ctx.beginPath(); ctx.arc(660 - p * 410, 245, 4, 0, Math.PI * 2); ctx.fill();
        }
        boxes.forEach(([bx, by, bw, bh, bg, bd, t1, t2, t3]) => {
          ctx.fillStyle = bg; ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = bd; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px monospace'; ctx.fillText(t1, bx + 14, by + 36);
          ctx.fillStyle = bd; ctx.font = 'bold 14px monospace'; ctx.fillText(t2, bx + 14, by + 74);
          ctx.fillStyle = '#cbd5e1'; ctx.font = '12.5px monospace'; ctx.fillText(t3, bx + 14, by + 106);
        });

        // Bottom: CRAH Units + UPS/PDU Power Status + Environmental Compliance
        ctx.fillStyle = '#0a1324'; ctx.fillRect(40, 325, 580, 270); ctx.strokeStyle = '#334155'; ctx.strokeRect(40, 325, 580, 270);
        ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 16px monospace'; ctx.fillText('AIR COOLING & ENVIRONMENTAL SENSORS', 58, 358);
        const envRows = [
          ['CRAH-01 / CRAH-02', state.crahTurbo ? 'TURBO 100% FAN · 18.5°C' : 'ECO 62% FAN · 21.2°C', state.crahTurbo ? '#38bdf8' : '#4ade80'],
          ['COLD AISLE TEMP / RH', state.crahTurbo ? '19.2°C  |  42% RH (ASHRAE A1)' : '21.4°C  |  44% RH (ASHRAE A1)', '#4ade80'],
          ['LEAK DETECTION ROPE', 'ZONE A & B: DRY (0.0 mA LEAK)', '#4ade80'],
          ['FM-200 CLEAN AGENT', state.extChecked ? '195 PSI · INSPECTED OK' : '195 PSI · ARMED STANDBY', '#4ade80'],
          ['ESD TEST STATION', `${state.esdCount} OPERATOR CHECKS PASSED`, '#cbd5e1']
        ];
        envRows.forEach(([k, v, c], i) => {
          const yy = 398 + i * 38;
          ctx.fillStyle = '#94a3b8'; ctx.font = '14px monospace'; ctx.fillText(k, 58, yy);
          ctx.fillStyle = c; ctx.font = 'bold 14px monospace'; ctx.fillText(v, 285, yy);
        });

        ctx.fillStyle = '#0a1324'; ctx.fillRect(650, 325, 595, 270); ctx.strokeStyle = '#334155'; ctx.strokeRect(650, 325, 595, 270);
        ctx.fillStyle = '#facc15'; ctx.font = 'bold 16px monospace'; ctx.fillText('480V ELECTRICAL & UPS REDUNDANCY (2N)', 668, 358);
        const pwrRows = [
          ['PRIMARY FEED', state.epoTriggered ? 'EPO TRIPPED — 0V' : (state.pduBattery ? 'UPS BATTERY BACKUP (98%)' : 'UTILITY 480V 3-PHASE · LIVE'), state.epoTriggered ? '#ef4444' : (state.pduBattery ? '#fbbf24' : '#4ade80')],
          ['HV-PDU-A1 / B1', state.epoTriggered ? '0 kW / 0 kW' : `${(mw * 500).toFixed(0)} kW / ${(mw * 500).toFixed(0)} kW (BALANCED)`, '#f8fafc'],
          ['UPS RUNTIME AT LOAD', state.pduBattery ? '14 MIN REMAINING (GEN STARTING)' : '15 MIN FULL-LOAD STANDBY', state.pduBattery ? '#fbbf24' : '#cbd5e1'],
          ['POWER FACTOR', '0.994 · THD < 2.1%', '#4ade80'],
          ['COOLING OVERHEAD', `${(mw * (state.cduBoost ? 0.07 : 0.09) * 1000).toFixed(0)} kW (${state.cduBoost ? '7%' : '9%'} OF IT)`, '#38bdf8']
        ];
        pwrRows.forEach(([k, v, c], i) => {
          const yy = 398 + i * 38;
          ctx.fillStyle = '#94a3b8'; ctx.font = '14px monospace'; ctx.fillText(k, 668, yy);
          ctx.fillStyle = c; ctx.font = 'bold 14px monospace'; ctx.fillText(v, 885, yy);
        });
      }

      // ==================== PAGE 5: SLURM AI TRAINING JOBS & NCCL ALLREDUCE TELEMETRY ====================
      else {
        ctx.fillStyle = '#a3e635'; ctx.font = 'bold 19px monospace';
        ctx.fillText('SLURM AI CLUSTER SCHEDULER · ACTIVE TRAINING JOBS & NCCL TELEMETRY', 28, 100);

        // Active Slurm Jobs Table
        ctx.fillStyle = '#0a1324'; ctx.fillRect(28, 118, 1224, 215); ctx.strokeStyle = '#334155'; ctx.strokeRect(28, 118, 1224, 215);
        ctx.fillStyle = '#d4b882'; ctx.font = 'bold 14px monospace';
        ctx.fillText('JOBID      NAME                      PARTITION    GPUs   NODES   STATE     STEP        MFU     LOSS', 46, 148);
        const stepOff = Math.floor(nowSec * 2);
        const jobs = [
          ['9041', 'llama4-405b-pretrain', 'rubin-pod01', '512', 'R01-R08', state.epoTriggered ? 'SUSPENDED' : 'RUNNING', `${84210 + stepOff}`, state.stress ? '58.4%' : '52.1%', (1.428 - (stepOff % 40) * 0.0002).toFixed(4)],
          ['9044', 'deepseek-r1-grpo-rl',  'rubin-pod01', '384', 'R09-R14', state.epoTriggered ? 'SUSPENDED' : 'RUNNING', `${31904 + stepOff}`, state.stress ? '55.9%' : '49.6%', (0.892 - (stepOff % 30) * 0.0001).toFixed(4)],
          ['9049', 'world-video-dit-xl',   'rubin-pod01', '192', 'R15-R17', state.epoTriggered ? 'SUSPENDED' : 'RUNNING', `${12450 + stepOff}`, state.stress ? '61.2%' : '54.0%', (0.314 - (stepOff % 25) * 0.0001).toFixed(4)],
          ['9052', 'nccl-800g-burnin',     'diag-queue',  '64',  'R18',     state.epoTriggered ? 'STOPPED'   : 'RUNNING', `${4420 + stepOff}`,  '98.1%', 'N/A']
        ];
        jobs.forEach((j, idx) => {
          const yy = 186 + idx * 36;
          ctx.fillStyle = idx % 2 === 0 ? 'rgba(30,41,59,0.35)' : 'transparent';
          ctx.fillRect(34, yy - 22, 1212, 32);
          ctx.fillStyle = j[5] === 'RUNNING' ? '#f8fafc' : '#f87171';
          ctx.font = '14px monospace';
          ctx.fillText(`${j[0].padEnd(10)} ${j[1].padEnd(25)} ${j[2].padEnd(12)} ${j[3].padEnd(6)} ${j[4].padEnd(7)} ${j[5].padEnd(9)} ${j[6].padEnd(11)} ${j[7].padEnd(7)} ${j[8]}`, 46, yy);
        });

        // Bottom Left: Live Training Loss Convergence Curve
        ctx.fillStyle = '#0a1324'; ctx.fillRect(28, 354, 600, 255); ctx.strokeStyle = '#334155'; ctx.strokeRect(28, 354, 600, 255);
        ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 15px monospace'; ctx.fillText('JOB-9041 (LLAMA4-405B) TRAINING LOSS CURVE (NVFP4)', 46, 384);
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3; ctx.beginPath();
        for (let i = 0; i < 48; i++) {
          const lx = 50 + i * 11.6;
          const lossVal = 3.2 * Math.exp(-i * 0.045) + 1.15 + Math.sin(i * 0.9 + nowSec * 0.6) * 0.04;
          const ly = 585 - ((lossVal - 1.0) / 3.4) * 185;
          if (i === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
        }
        ctx.stroke();

        // Bottom Right: NCCL AllReduce & DCGM ECC/XID Health
        ctx.fillStyle = '#0a1324'; ctx.fillRect(652, 354, 600, 255); ctx.strokeStyle = '#334155'; ctx.strokeRect(652, 354, 600, 255);
        ctx.fillStyle = '#d4b882'; ctx.font = 'bold 15px monospace'; ctx.fillText('DCGM HEALTH & NCCL ALLREDUCE BENCHMARK', 670, 384);
        const ncclRows = [
          ['NVLINK 6 INTRA-NODE BW', '1,800 GB/s per GPU (NOMINAL)', '#4ade80'],
          ['NCCL ALLREDUCE BUSBW', state.stress ? '1,422.4 GB/s (800G IB)' : '1,184.0 GB/s (800G IB)', '#38bdf8'],
          ['HBM4 ECC UNCORRECTED', '0 ERRORS (331.8 TB CLEAN)', '#4ade80'],
          ['NVIDIA XID EVENTS (24H)', faults.length ? `${faults.length} XID-79 FAULT DETECTED` : '0 CRITICAL XID EVENTS', faults.length ? '#ef4444' : '#4ade80'],
          ['CHECKPOINT STORAGE', 'SN5600 NVMe-oF · 1.2 TB/s WRITE', '#cbd5e1']
        ];
        ncclRows.forEach(([k, v, c], i) => {
          const yy = 424 + i * 36;
          ctx.fillStyle = '#94a3b8'; ctx.font = '13.5px monospace'; ctx.fillText(k, 670, yy);
          ctx.fillStyle = c; ctx.font = 'bold 13.5px monospace'; ctx.fillText(v, 910, yy);
        });
      }

      wallScreenTex.needsUpdate = true;
    }

    function buildNOCMonitoringStation() {
      const nocGroup = new THREE.Group();
      // 1. Giant Wall-Mounted 5.6m x 2.8m NOC Big Screen on East Wall (x = 17.1, y = 2.65, z = 0) facing -X
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.95, 5.75), matCabinet);
      bezel.position.set(17.15, 2.65, 0);
      nocGroup.add(bezel);

      const screenMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(5.55, 2.75),
        new THREE.MeshBasicMaterial({ map: wallScreenTex })
      );
      screenMesh.rotation.y = -Math.PI / 2;
      screenMesh.position.set(17.06, 2.65, 0);
      nocGroup.add(screenMesh);

      // 2. Photorealistic NOC Command Console Desk right in front of the Big Screen (x = 13.8, z = 0)
      const matDeskTop = new THREE.MeshStandardMaterial({ color: 0x1e2532, roughness: 0.48, metalness: 0.14 });
      const matDeskTrim = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.82 });
      const matDeskLeg = new THREE.MeshStandardMaterial({ color: 0x2a313e, roughness: 0.38, metalness: 0.72 });
      const matDeskMat = new THREE.MeshStandardMaterial({ color: 0x0f131b, roughness: 0.88, metalness: 0.04 });
      const matFabric = new THREE.MeshStandardMaterial({ color: 0x1a1f29, roughness: 0.86, metalness: 0.06 });
      const matMeshBack = new THREE.MeshStandardMaterial({ color: 0x262d3b, roughness: 0.78, metalness: 0.12 });
      const matChrome = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.20, metalness: 0.90 });

      // Grounding soft contact shadows under desk & chair
      const deskSh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 2.85), new THREE.MeshBasicMaterial({ color: 0x050810, transparent: true, opacity: 0.28, depthWrite: false }));
      deskSh.rotation.x = -Math.PI / 2; deskSh.position.set(13.8, 0.005, 0); nocGroup.add(deskSh);

      // Matte charcoal tabletop + brushed aluminum front/side edge trim + large stitched desk pad
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.036, 2.56), matDeskTop);
      deskTop.position.set(13.8, 0.755, 0);
      const deskEdge = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.018, 2.58), matDeskTrim);
      deskEdge.position.set(13.8, 0.755, 0);
      const deskPad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.005, 1.12), matDeskMat);
      deskPad.position.set(13.62, 0.776, 0.08);
      // Recessed rear cable management modesty panel & steel under-desk cable tray
      const modesty = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 2.18), matDeskLeg);
      modesty.position.set(14.16, 0.56, 0);
      const cableTray = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 1.85), matDeskLeg);
      cableTray.position.set(14.08, 0.68, 0);
      nocGroup.add(deskTop, deskEdge, deskPad, modesty, cableTray);

      // T-Shaped Sit-Stand Steel Desk Legs (telescoping columns + floor feet + leveling glides)
      for (const lz of [-1.08, 1.08]) {
        const colUpper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.07), matDeskLeg); colUpper.position.set(13.82, 0.56, lz);
        const colLower = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.38, 0.058), matChrome); colLower.position.set(13.82, 0.22, lz);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.075), matDeskLeg); foot.position.set(13.82, 0.028, lz);
        const topBracket = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.08), matDeskLeg); topBracket.position.set(13.82, 0.73, lz);
        nocGroup.add(colUpper, colLower, foot, topBracket);
      }
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 2.16), matDeskLeg);
      crossBeam.position.set(13.82, 0.71, 0); nocGroup.add(crossBeam);

      // Articulated Dual-Monitor VESA Desk-Clamp Arm + Ultra-Thin 27" IPS Monitors
      const vesaPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.48, 12), matChrome);
      vesaPost.position.set(14.20, 0.99, 0);
      const vesaClamp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.09), matDeskLeg);
      vesaClamp.position.set(14.20, 0.76, 0);
      nocGroup.add(vesaPost, vesaClamp);

      // Separate Ubuntu 24.04 Desktop Texture for the two 27" Desk Monitors (completely independent of the 5.6m Video Wall!)
      function makeUbuntuDeskTex(mode) {
        const c = document.createElement('canvas'); c.width = 640; c.height = 360;
        const ctx = c.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, 640, 360);
        grad.addColorStop(0, '#2c001e'); grad.addColorStop(0.55, '#5e2750'); grad.addColorStop(1, '#e95420');
        ctx.fillStyle = grad; ctx.fillRect(0, 0, 640, 360);
        // GNOME top bar + left dock
        ctx.fillStyle = '#141414'; ctx.fillRect(0, 0, 640, 18);
        ctx.fillStyle = '#f2f2f2'; ctx.font = 'bold 10px monospace'; ctx.fillText('Activities   Ubuntu 24.04.2 LTS', 8, 12); ctx.fillText('12:30', 304, 12);
        ctx.fillStyle = 'rgba(20,20,20,0.85)'; ctx.fillRect(0, 18, 30, 342);
        ['#e95420', '#38bdf8', '#76b900'].forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(6, 30 + i * 28, 18, 18); });
        // App window
        ctx.fillStyle = mode === 'monitor' ? '#111217' : '#1c1b22';
        ctx.fillRect(42, 30, 582, 314);
        ctx.fillStyle = '#262626'; ctx.fillRect(42, 30, 582, 22);
        ctx.fillStyle = '#e5e7eb'; ctx.font = 'bold 11px monospace';
        ctx.fillText(mode === 'monitor' ? 'Grafana · DCGM Cluster Monitor (POD-01)' : 'Mozilla Firefox — https://gpurack3d.com/calculator', 54, 45);
        if (mode === 'monitor') {
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = '#181b22'; ctx.fillRect(54 + i * 140, 66, 130, 64);
            ctx.fillStyle = '#4ade80'; ctx.font = 'bold 15px monospace';
            ctx.fillText(['1,152 GPU', '2.16 MW', '35.8°C', 'PUE 1.09'][i], 64 + i * 140, 108);
          }
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.beginPath();
          for (let x = 0; x < 540; x += 18) {
            const y = 250 - Math.sin(x * 0.04) * 28 - (x % 36 === 0 ? 12 : 0);
            if (x === 0) ctx.moveTo(60 + x, y); else ctx.lineTo(60 + x, y);
          }
          ctx.stroke();
        } else {
          ctx.fillStyle = '#2b2a33'; ctx.fillRect(42, 52, 582, 24);
          ctx.fillStyle = '#7dd3fc'; ctx.font = '11px monospace'; ctx.fillText('https://gpurack3d.com/calculator  |  /vram  |  /specs', 56, 68);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(56, 90, 550, 236);
          ctx.fillStyle = '#a3e635'; ctx.font = 'bold 15px monospace'; ctx.fillText('GPURack3D · AI Cluster & LLM VRAM Tools', 74, 126);
          ctx.fillStyle = '#cbd5e1'; ctx.font = '12px monospace';
          ctx.fillText('• DGX Rubin NVL8 vs GB200 NVL72 Power Calc', 74, 162);
          ctx.fillText('• DeepSeek-R1 671B / Llama 405B VRAM Calc', 74, 190);
          ctx.fillText('• Press E at Desk to Use Ubuntu 24.04 Workstation', 74, 230);
        }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
      }
      const deskMonLeftMat  = new THREE.MeshBasicMaterial({ map: makeUbuntuDeskTex('monitor') });
      const deskMonRightMat = new THREE.MeshBasicMaterial({ map: makeUbuntuDeskTex('browser') });
      for (const mz of [-0.43, 0.43]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.44), matDeskLeg);
        arm.position.set(14.13, 1.15, mz * 0.52); arm.rotation.y = mz < 0 ? -0.25 : 0.25;
        const monGroup = new THREE.Group();
        monGroup.position.set(14.02, 1.15, mz);
        monGroup.rotation.y = mz < 0 ? 0.17 : -0.17;
        const backShell = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.42, 0.74), matCabinet);
        const chin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.74), matDeskTrim); chin.position.set(-0.002, -0.205, 0);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.71, 0.39), mz < 0 ? deskMonLeftMat : deskMonRightMat); scr.rotation.y = -Math.PI / 2; scr.position.set(-0.016, 0.005, 0);
        const pwrDot = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.005, 0.012), new THREE.MeshBasicMaterial({ color: 0x22c55e })); pwrDot.position.set(-0.018, -0.205, 0.31);
        monGroup.add(backShell, chin, scr, pwrDot);
        nocGroup.add(arm, monGroup);
      }

      // Realistic Low-Profile Mechanical Keyboard (CanvasTexture keycaps!), Sculpted Mouse, Coffee Mug & Workstation Tower
      const kbC = document.createElement('canvas'); kbC.width = 256; kbC.height = 96;
      const kCtx = kbC.getContext('2d');
      kCtx.fillStyle = '#141820'; kCtx.fillRect(0, 0, 256, 96);
      kCtx.fillStyle = '#252c38';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) kCtx.fillRect(8 + c * 16, 8 + r * 16, 13, 12);
      kCtx.fillStyle = '#334155'; kCtx.fillRect(72, 72, 92, 12); // spacebar
      kCtx.fillStyle = '#76b900'; kCtx.fillRect(8, 8, 13, 12); // subtle green ESC keycap
      const kbTex = new THREE.CanvasTexture(kbC); kbTex.colorSpace = THREE.SRGBColorSpace;
      const kb = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.018, 0.41), [matCabinet, matCabinet, new THREE.MeshStandardMaterial({ map: kbTex, roughness: 0.6 }), matCabinet, matCabinet, matCabinet]);
      kb.position.set(13.58, 0.788, -0.02); kb.rotation.z = -0.07;

      const mouseObj = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), matDeskLeg);
      mouseObj.scale.set(1.35, 0.52, 0.82); mouseObj.position.set(13.59, 0.786, 0.34);

      // Ceramic Mug on desk corner
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.036, 0.095, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.05 }));
      mug.position.set(13.64, 0.822, -0.78);
      const mugCoffee = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.005, 14), new THREE.MeshStandardMaterial({ color: 0x2c1a0e, roughness: 0.2 }));
      mugCoffee.position.set(13.64, 0.862, -0.78);

      // Sleek Workstation Tower on floor under left side of desk
      const pcTower = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.22), matCabinet); pcTower.position.set(13.82, 0.24, -0.82);
      const pcTrim = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.44, 0.20), matDeskTrim); pcTrim.position.set(13.588, 0.24, -0.82);
      const pcLed = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.024), new THREE.MeshBasicMaterial({ color: 0x22c55e })); pcLed.position.set(13.582, 0.42, -0.82);
      nocGroup.add(kb, mouseObj, mug, mugCoffee, pcTower, pcTrim, pcLed);

      // 3. Realistic Herman-Miller-Style Ergonomic Mesh Chair (5-Star Swivel Base + Casters + Contoured Seat + Curved Mesh Back + 4D Armrests + Headrest!)
      const chair = new THREE.Group();
      chair.position.set(12.82, 0, 0.68);
      chair.rotation.y = -0.35; // naturally angled slightly aside so player walks right up to desk

      // Circular contact shadow under chair
      const chairSh = new THREE.Mesh(new THREE.CircleGeometry(0.40, 20), new THREE.MeshBasicMaterial({ color: 0x050810, transparent: true, opacity: 0.30, depthWrite: false }));
      chairSh.rotation.x = -Math.PI / 2; chairSh.position.y = 0.006; chair.add(chairSh);

      // 5-Star Polished Aluminum Base + 5 Dual-Wheel Casters
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.07, 14), matChrome);
      hub.position.y = 0.11; chair.add(hub);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const armGrp = new THREE.Group(); armGrp.rotation.y = ang;
        const legArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.026, 0.032), matChrome);
        legArm.position.set(0.16, 0.095, 0); legArm.rotation.z = -0.10;
        const casterStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.045, 8), matCabinet);
        casterStem.position.set(0.30, 0.055, 0);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.042, 12), matCabinet);
        wheel.rotation.x = Math.PI / 2; wheel.position.set(0.30, 0.028, 0);
        armGrp.add(legArm, casterStem, wheel);
        chair.add(armGrp);
      }

      // Pneumatic Gas Cylinder + Under-Seat Tilt Mechanism Box
      const gasLift = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.33, 14), matCabinet);
      gasLift.position.y = 0.27;
      const tiltMech = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.18), matDeskLeg);
      tiltMech.position.set(0, 0.435, 0);
      chair.add(gasLift, tiltMech);

      // Contoured Seat Cushion with Waterfall Front Edge
      const seatMain = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.058, 0.48), matFabric);
      seatMain.position.set(0.01, 0.485, 0);
      const seatFront = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.48, 12), matFabric);
      seatFront.rotation.x = Math.PI / 2; seatFront.position.set(0.24, 0.485, 0);
      const seatPan = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.022, 0.49), matDeskLeg);
      seatPan.position.set(0.0, 0.452, 0);
      chair.add(seatMain, seatFront, seatPan);

      // Curved Ergonomic Spine + Mesh Backrest Frame + Breathable Mesh Panel + Lumbar Bar + Headrest
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.56, 0.065), matChrome);
      spine.position.set(-0.26, 0.72, 0); spine.rotation.z = 0.16;
      const backFrame = new THREE.Group();
      backFrame.position.set(-0.24, 0.80, 0); backFrame.rotation.z = 0.14;
      const bfL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.54, 0.032), matDeskLeg); bfL.position.set(0, 0, -0.22);
      const bfR = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.54, 0.032), matDeskLeg); bfR.position.set(0, 0,  0.22);
      const bfT = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.47), matDeskLeg); bfT.position.set(0,  0.26, 0);
      const bfB = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.47), matDeskLeg); bfB.position.set(0, -0.26, 0);
      const meshPanel = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.50, 0.42), matMeshBack);
      const lumbar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.08, 0.40), matDeskLeg); lumbar.position.set(-0.015, -0.10, 0);
      const headPost = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.12, 0.055), matChrome); headPost.position.set(-0.01, 0.31, 0);
      const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.11, 0.28), matFabric); headRest.position.set(0.015, 0.37, 0); headRest.rotation.z = -0.15;
      backFrame.add(bfL, bfR, bfT, bfB, meshPanel, lumbar, headPost, headRest);
      chair.add(spine, backFrame);

      // Pair of 4D Adjustable T-Armrests (chrome L-supports + matte padded tops)
      for (const az of [-0.27, 0.27]) {
        const aUnder = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.10), matChrome); aUnder.position.set(-0.02, 0.45, az * 0.82);
        const aPost = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 0.028), matChrome); aPost.position.set(-0.02, 0.56, az);
        const aPad = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.028, 0.075), matFabric); aPad.position.set(0.03, 0.675, az);
        chair.add(aUnder, aPost, aPad);
      }
      nocGroup.add(chair);
      state.chairGroup = chair;
      const chairHit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 0.75), new THREE.MeshBasicMaterial({ visible: false }));
      chairHit.position.set(0, 0.65, 0); chairHit.userData = { interactType: 'chair' };
      chair.add(chairHit); interactiveObjects.push(chairHit);

      // Invisible interaction hit-box ONLY on the Ubuntu 24.04 Workstation Desk (separate from the 5.6m Video Wall!)
      const pcHitBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.5, 2.7),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      pcHitBox.position.set(13.8, 1.0, 0);
      pcHitBox.userData = { interactType: 'computer' };
      nocGroup.add(pcHitBox);
      interactiveObjects.push(pcHitBox);

      scene.add(nocGroup);
    }
    buildNOCMonitoringStation();

    // --- Removable 8-GPU NVL8 Tray (High-detail sled with telescoping steel rails, open chassis walls, 8× Rubin GPUs, copper heatpipes, NVLink switches & liquid loops) ---
    function buildDetailedNVL8Tray(rackIndex) {
      const g = new THREE.Group();
      const matRailSteel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 });
      const matChassisWall = new THREE.MeshStandardMaterial({ color: 0x222732, metalness: 0.72, roughness: 0.36 });
      const matPcbLed = new THREE.MeshBasicMaterial({ color: 0x22c55e });

      // Base sheet-metal sled + dark-green server motherboard PCB
      const sled = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.022, 1.54), matRailSteel); sled.position.y = -0.096; g.add(sled);
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.014, 1.44), matPcb); pcb.position.y = -0.078; g.add(pcb);

      // Left & right open-top chassis sidewalls + telescoping steel ball-bearing slide rails anchoring back into rack bay!
      for (const sx of [-0.52, 0.52]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.165, 1.52), matChassisWall);
        wall.position.set(sx, -0.012, 0.0); g.add(wall);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.042, 1.72), matRailSteel);
        rail.position.set(sx + (sx < 0 ? -0.016 : 0.016), -0.015, -0.08); g.add(rail);
        // Champagne-gold tool-less pull handle ears on front bezel
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.15, 0.065), matGoldTrim);
        handle.position.set(sx * 0.98, 0.0, 0.805); g.add(handle);
      }

      // Authentic NVL8 Front Faceplate + interactive hitbox so aiming at pulled-out tray lets you press E to push back in
      const front = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.215, 0.042), matNvl8Face); front.position.set(0, 0, 0.77); g.add(front);
      const trayHitBox = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 1.62), new THREE.MeshBasicMaterial({ visible: false }));
      trayHitBox.position.set(0, 0, 0.02);
      trayHitBox.userData = { interactType: 'rack', rackIndex, isTray: true };
      g.add(trayHitBox);
      interactiveObjects.push(trayHitBox);

      // 8× High-Detail NVIDIA Rubin GPU Cold-Plate Modules (2 rows × 4 cols) + Copper Heatpipes + HBM4 Banks
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 4; col++) {
          const gx = -0.345 + col * 0.23, gz = -0.36 + row * 0.48;
          // Elevated brushed-aluminum liquid cold plate + NVIDIA Rubin top plate
          const coldBase = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.032, 0.30), matRailSteel);
          coldBase.position.set(gx, -0.052, gz); g.add(coldBase);
          const gpu = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.046, 0.265), matGpuTop);
          gpu.position.set(gx, -0.022, gz); g.add(gpu);
          for (let h = 0; h < 4; h++) {
            const hz = gz - 0.095 + h * 0.063;
            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.030, 0.034), matCopper); hl.position.set(gx - 0.102, -0.042, hz);
            const hr = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.030, 0.034), matCopper); hr.position.set(gx + 0.102, -0.042, hz);
            g.add(hl, hr);
          }
          // Glowing green PCB power-good LED beside each GPU
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.012), matPcbLed);
          led.position.set(gx, -0.065, gz + 0.165); g.add(led);
        }
      }

      // 4× Central NVLink 6 Switch ASICs (champagne-gold heatspreaders along center spine)
      for (let s = 0; s < 4; s++) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.11), matGoldTrim);
        sw.position.set(-0.33 + s * 0.22, -0.052, -0.12); g.add(sw);
      }

      // Blue (Cold Supply) & Orange (Hot Return) DLC Liquid Cooling Manifolds + Cross-Distribution Tubes
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 10), matPipeBlue); pL.rotation.x = Math.PI / 2; pL.position.set(-0.465, -0.006, -0.06);
      const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 10), matPipeOrange); pR.rotation.x = Math.PI / 2; pR.position.set(0.465, -0.006, -0.06);
      g.add(pL, pR);
      for (const rz of [-0.36, 0.12]) {
        const crossBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.90, 8), matPipeBlue);
        crossBlue.rotation.z = Math.PI / 2; crossBlue.position.set(0, 0.008, rz - 0.08); g.add(crossBlue);
        const crossRed = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.90, 8), matPipeOrange);
        crossRed.rotation.z = Math.PI / 2; crossRed.position.set(0, 0.008, rz + 0.08); g.add(crossRed);
      }
      return g;
    }

    // --- Recessed Dark Empty Server Bay (revealed inside rack when a node tray is pulled out!) ---
    function buildEmptyRackBay() {
      const b = new THREE.Group();
      const matVoid = new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.92, metalness: 0.15 });
      const matTrack = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
      // Dark interior box (open front) + left/right silver guide tracks + rear blind-mate liquid QD couplers
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.205, 0.04), matVoid); back.position.set(0, 0, -0.74); b.add(back);
      const topP = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.012, 1.54), matVoid); topP.position.set(0, 0.102, 0.02); b.add(topP);
      const botP = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.012, 1.54), matVoid); botP.position.set(0, -0.102, 0.02); b.add(botP);
      for (const sx of [-0.52, 0.52]) {
        const sideP = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.205, 1.54), matVoid); sideP.position.set(sx, 0, 0.02); b.add(sideP);
        const trk = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.032, 1.48), matTrack); trk.position.set(sx * 0.96, -0.015, 0.04); b.add(trk);
      }
      const qdB = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 10), matPipeBlue); qdB.rotation.x = Math.PI / 2; qdB.position.set(-0.42, 0, -0.70);
      const qdR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 10), matPipeOrange); qdR.rotation.x = Math.PI / 2; qdR.position.set(0.42, 0, -0.70);
      b.add(qdB, qdR);
      return b;
    }

    // --- Helper: Precision-Fitted Silver OSFP 800G Transceiver (Sized to exact optical cage!) ---
    function pushOSFPTransceiver(toW, lx, ly, lzFace, finned = false, pullColor = 'cyan', width = 0.044, height = 0.022) {
      const wShell = toW(lx, ly, lzFace + 0.011);
      pushBox(silverShellGeos, wShell[0], wShell[1], wShell[2], width, height, 0.030);
      if (finned) {
        for (let f = -1; f <= 1; f++) {
          const wFin = toW(lx + f * 0.011, ly + height * 0.55, lzFace + 0.012);
          pushBox(silverShellGeos, wFin[0], wFin[1], wFin[2], 0.004, 0.007, 0.028);
        }
      }
      const wPull = toW(lx, ly - height * 0.52, lzFace + 0.029);
      pushBox(pullColor === 'cyan' ? pullCyanGeos : pullOrangeGeos, wPull[0], wPull[1], wPull[2], width * 0.82, 0.004, 0.016);
      const wBoot = toW(lx, ly, lzFace + 0.038);
      pushBox(bootGeos, wBoot[0], wBoot[1], wBoot[2], width * 0.48, height * 0.62, 0.022);
      return lzFace + 0.048;
    }

    // --- Helper: Precision-Fitted RJ45 Crystal Plug + Strain-Relief Boot (Inserted dead-center into RJ45 jack!) ---
    function pushRJ45Plug(toW, lx, ly, lzFace, w = 0.022, h = 0.019) {
      const wHead = toW(lx, ly, lzFace + 0.005);
      pushBox(rj45CrystalGeos, wHead[0], wHead[1], wHead[2], w, h, 0.018);
      const wBoot = toW(lx, ly, lzFace + 0.021);
      pushBox(bootGeos, wBoot[0], wBoot[1], wBoot[2], w * 0.68, h * 0.68, 0.018);
      return lzFace + 0.030;
    }

    const gpuInstMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.032, 0.22), matGpuTop, 18 * 8 * 8);
    const dummy = new THREE.Object3D(); let gpuIdx = 0;
    const NVL8_W = 1.08, NVL8_H = 0.215;
    function nvl8XY(u, v, centerY) { return [u * NVL8_W, centerY + v * NVL8_H]; }
    const pinLedGeo = new THREE.BoxGeometry(0.0055, 0.0048, 0.004);
    const nodeChassisGeo = new THREE.BoxGeometry(1.06, 0.206, 1.54);
    const rearPanelGeo = new THREE.PlaneGeometry(1.04, 0.196);
    const busClipGeo = new THREE.BoxGeometry(0.09, 0.065, 0.07);
    const pwrBodyGeo = new THREE.BoxGeometry(1.06, 0.50, 1.52);
    const matRearVent = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1b2029'; ctx.fillRect(0, 0, 512, 128);
      // Brushed steel frame + 4x dark honeycomb exhaust fan modules
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 504, 120);
      for (let i = 0; i < 4; i++) {
        const fx = 68 + i * 96;
        ctx.fillStyle = '#090c12'; ctx.fillRect(fx, 18, 76, 92);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 2; ctx.strokeRect(fx, 18, 76, 92);
        ctx.fillStyle = '#1e293b';
        for (let gy = 26; gy < 104; gy += 10) for (let gx = fx + 8; gx < fx + 70; gx += 10) ctx.fillRect(gx, gy, 6, 6);
      }
      // Left blue (cold) & right orange (hot) QD port surrounds + center gold busbar blind-mate slot
      ctx.fillStyle = '#0284c7'; ctx.fillRect(18, 44, 32, 40);
      ctx.fillStyle = '#d9480f'; ctx.fillRect(462, 44, 32, 40);
      ctx.fillStyle = '#d99b08'; ctx.fillRect(242, 42, 28, 44);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: t, metalness: 0.55, roughness: 0.42 });
    })();
    const matPduRed = new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.45, roughness: 0.38 });
    const matPduBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.45, roughness: 0.38 });
    const matManiSteel = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, metalness: 0.86, roughness: 0.24 });
    const matBusHousing = new THREE.MeshStandardMaterial({ color: 0x1a1f28, metalness: 0.55, roughness: 0.45 });

    // --- Build 18 Official DGX RUBIN NVL8 Racks ---
    function createRubinNVL8Rack(index, x, z, facingSign) {
      const id = `DGX-R${String(index).padStart(2, '0')}`;
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      if (facingSign < 0) group.rotation.y = Math.PI;
      const toW = (lx, ly, lz) => [x + facingSign * lx, ly, z + facingSign * lz];

      const postGeo = new THREE.BoxGeometry(0.055, 4.45, 0.055);
      for (const px of [-0.57, 0.57]) for (const pz of [-0.80, 0.80]) {
        const post = new THREE.Mesh(postGeo, matCabinet); post.position.set(px, 2.225, pz); group.add(post);
      }
      for (const cmx of [-0.585, 0.585]) {
        const cm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 4.18, 0.14), matCabinet); cm.position.set(cmx, 2.22, 0.86); group.add(cm);
        for (let vy = 1.6; vy <= 4.1; vy += 0.48) { const wv = toW(cmx * 0.96, vy, 0.90); pushBox(velcroGeos, wv[0], wv[1], wv[2], 0.045, 0.025, 0.055); }
      }
      const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 1.66), matCabinet); capTop.position.y = 4.44;
      const capBot = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.10, 1.66), matCabinet); capBot.position.y = 0.05;
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 4.35, 1.60), matShell); sideL.position.set(-0.59, 2.22, 0);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 4.35, 1.60), matShell); sideR.position.set(0.59, 2.22, 0);
      group.add(capTop, capBot, sideL, sideR);

      const hitBox = new THREE.Mesh(new THREE.BoxGeometry(1.22, 4.48, 1.72), new THREE.MeshBasicMaterial({ visible: false }));
      hitBox.position.y = 2.24; hitBox.userData = { interactType: 'rack', rackIndex: index };
      group.add(hitBox); interactiveObjects.push(hitBox);

      const goldHeader = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.36, 0.08), matGoldTrim); goldHeader.position.set(0, 4.18, 0.81); group.add(goldHeader);
      const idPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.22), new THREE.MeshBasicMaterial({ map: makeLabelTex(id, '#1a1610', '#f5deb3', '8× DGX RUBIN NVL8') }));
      idPlate.position.set(0, 4.18, 0.855); group.add(idPlate);

      const beaconMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.10, 16), beaconMat); beacon.position.set(0, 4.52, 0.55); group.add(beacon);

      const pwrLeds = [];
      for (const py of [3.68, 1.06]) {
        const pMesh = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.52, 0.05), matPower110); pMesh.position.set(0, py, 0.81); group.add(pMesh);
        const pBody = new THREE.Mesh(pwrBodyGeo, matShell); pBody.position.set(0, py, 0.02); group.add(pBody);
        const pm = new THREE.MeshBasicMaterial({ color: 0x16a34a });
        const pl = new THREE.Mesh(pinLedGeo, pm); pl.position.set(-0.425, py - 0.145, 0.837); group.add(pl); pwrLeds.push(pm);
      }
      const blankBot = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.66, 1.54), matCabinet); blankBot.position.set(0, 0.44, 0.02); group.add(blankBot);
      // Dual A/B Vertical Smart PDU Strips: matte black anodized aluminum body with thin subtle Red (A) / Blue (B) accent stripe!
      for (const [px, stripeMat] of [[-0.52, matPduRed], [0.52, matPduBlue]]) {
        const pduBody = new THREE.Mesh(new THREE.BoxGeometry(0.055, 3.85, 0.055), matBusHousing); pduBody.position.set(px, 2.25, -0.78);
        const pduStripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 3.80, 0.008), stripeMat); pduStripe.position.set(px, 2.25, -0.81);
        group.add(pduBody, pduStripe);
      }

      const nodeLeds = [], nodeGroups = [], nodeGpuRanges = [];
      const startY = 1.56, stepY = 0.228;
      // PIXEL-VERIFIED exact centers from real_nvl8_front.jpg (1600x284):
      const osfpUs = [-0.3516, -0.2978, -0.2438, -0.1897, 0.1847, 0.2388, 0.2928, 0.3466];
      const nvmeUs = [-0.142, -0.111, -0.080, -0.050, -0.019, 0.012, 0.043, 0.074];

      for (let n = 0; n < 8; n++) {
        const y = startY + n * stepY;
        const nodeGroup = new THREE.Group();
        group.add(nodeGroup);
        nodeGroups.push(nodeGroup);
        const face = new THREE.Mesh(new THREE.BoxGeometry(NVL8_W, NVL8_H, 0.045), matNvl8Face); face.position.set(0, y, 0.81); nodeGroup.add(face);
        // Full-depth 1.54m metal server chassis enclosure + rear perforated exhaust & blind-mate panel (eliminates floating GPUs from rear; still supports X-Ray!)
        const chassisBody = new THREE.Mesh(nodeChassisGeo, matShell); chassisBody.position.set(0, y, 0.02); nodeGroup.add(chassisBody);
        const rearPanel = new THREE.Mesh(rearPanelGeo, matRearVent); rearPanel.rotation.y = Math.PI; rearPanel.position.set(0, y, -0.755); nodeGroup.add(rearPanel);
        const busClip = new THREE.Mesh(busClipGeo, matBusHousing); busClip.position.set(0, y, -0.79); nodeGroup.add(busClip);

        const gpuMatsBackup = [];
        const gpuStart = gpuIdx;
        for (let gr = 0; gr < 2; gr++) for (let gc = 0; gc < 4; gc++) {
          const gx = -0.345 + gc * 0.23, gz = -0.36 + gr * 0.42;
          dummy.position.set(x + facingSign * gx, y, z + facingSign * gz);
          dummy.rotation.set(0, facingSign < 0 ? Math.PI : 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          gpuMatsBackup.push(dummy.matrix.clone());
          gpuInstMesh.setMatrixAt(gpuIdx++, dummy.matrix);
        }
        nodeGpuRanges.push({ start: gpuStart, mats: gpuMatsBackup });

        const bmcGreenMat = new THREE.MeshBasicMaterial({ color: 0x16a34a });
        const bmcAmbMat = new THREE.MeshBasicMaterial({ color: 0xd97706 });
        const [bx1, by1] = nvl8XY(-0.365, 0.435, y), [bx2, by2] = nvl8XY(-0.349, 0.435, y);
        const bl1 = new THREE.Mesh(pinLedGeo, bmcGreenMat); bl1.position.set(bx1, by1, 0.834);
        const bl2 = new THREE.Mesh(pinLedGeo, bmcAmbMat);   bl2.position.set(bx2, by2, 0.834);
        nodeGroup.add(bl1, bl2);

        const nvmeMats = [];
        for (const nu of nvmeUs) {
          const [nx, ny] = nvl8XY(nu, 0.16, y);
          const nm = new THREE.MeshBasicMaterial({ color: 0x15803d });
          const nl = new THREE.Mesh(pinLedGeo, nm); nl.position.set(nx, ny, 0.834); nodeGroup.add(nl); nvmeMats.push(nm);
        }

        const uidMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
        const [ux, uy] = nvl8XY(0.210, 0.14, y);
        const uidLed = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.005), uidMat); uidLed.position.set(ux, uy, 0.835); nodeGroup.add(uidLed);

        // Pixel-verified top-corner green LEDs on right BMC (+0.2731) & LAN Mgmt (+0.3697) RJ45 jacks
        for (const ru of [0.2731, 0.3697]) {
          const [rx, ry] = nvl8XY(ru + 0.008, 0.185, y);
          const rl = new THREE.Mesh(pinLedGeo, bmcGreenMat); rl.position.set(rx, ry, 0.834); nodeGroup.add(rl);
        }

        const osfpMats = [];
        for (let k = 0; k < 8; k++) {
          const ou = osfpUs[k];
          const [oxL, oy] = nvl8XY(ou - 0.006, -0.150, y), [oxR] = nvl8XY(ou + 0.006, -0.150, y);
          const mLink = new THREE.MeshBasicMaterial({ color: 0x16a34a }), mAct = new THREE.MeshBasicMaterial({ color: 0x0ea5e9 });
          const l1 = new THREE.Mesh(pinLedGeo, mLink); l1.position.set(oxL, oy, 0.835);
          const l2 = new THREE.Mesh(pinLedGeo, mAct);  l2.position.set(oxR, oy, 0.835);
          nodeGroup.add(l1, l2); osfpMats.push({ mLink, mAct });

          // PIXEL-EXACT v = -0.2940 dead-center inside each OSFP1-OSFP8 cage (1600x284)
          const [px, py] = nvl8XY(ou, -0.2940, y);
          const zExit = pushOSFPTransceiver(toW, px, py, 0.832, false, 'cyan', 0.046, 0.027);
          const side = k < 4 ? -1 : 1, rank = k < 4 ? k : (7 - k);
          const mgrX = side * (0.562 + (rank % 2) * 0.009);
          pushSmoothFiber(aquaCableGeos, toW, px, py, zExit, side, rank * 0.007, mgrX, 0.0036, 18);
        }

        // PIXEL-EXACT BF-3 Storage Optical Ports 1 & 2 (u = -0.2928, -0.2506, v = +0.3372 -> 0.036 x 0.018m)
        for (let si = 0; si < 2; si++) {
          const [sx, sy] = nvl8XY(si === 0 ? -0.2928 : -0.2506, 0.3372, y);
          const zExit = pushOSFPTransceiver(toW, sx, sy, 0.832, false, 'orange', 0.036, 0.018);
          pushSmoothFiber(yellowCableGeos, toW, sx, sy, zExit, -1, 0.010 + si * 0.012, -0.576, 0.0032, 16, 0.018);
        }

        // PIXEL-EXACT 3× RJ45 Ethernet Jacks (BlueField BMC, Right BMC, Right LAN Mgmt) -> Crystal RJ45 Plugs!
        const rj45Ports = [
          [-0.3569, 0.3539, -1],
          [ 0.2731, 0.1440,  1],
          [ 0.3697, 0.1420,  1]
        ];
        for (let ri = 0; ri < rj45Ports.length; ri++) {
          const [mu, mv, side] = rj45Ports[ri];
          const [mx, my] = nvl8XY(mu, mv, y);
          const zExit = pushRJ45Plug(toW, mx, my, 0.832);
          pushSmoothFiber(blueCableGeos, toW, mx, my, zExit, side, ri === 1 ? 0.022 : 0.008, side * 0.588, 0.0028, 14, 0.014);
        }

        // Brushed-steel blind-mate Quick-Disconnect (QD) valves with tiny subtle anodized blue/red collar rings
        const hL = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), matManiSteel); hL.rotation.x = Math.PI / 2; hL.position.set(-0.42, y, -0.79);
        const ringL = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.022, 8), matPipeBlue); ringL.rotation.x = Math.PI / 2; ringL.position.set(-0.42, y, -0.81);
        const hR = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), matManiSteel); hR.rotation.x = Math.PI / 2; hR.position.set(0.42, y, -0.79);
        const ringR = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.022, 8), matPipeOrange); ringR.rotation.x = Math.PI / 2; ringR.position.set(0.42, y, -0.81);
        group.add(hL, ringL, hR, ringR);
        nodeLeds.push({ bmcGreenMat, bmcAmbMat, nvmeMats, uidMat, osfpMats, phase: Math.random() * 6.28, speed: 1.6 + Math.random() * 2.5 });
      }

      // Authentic Square 316L Stainless Steel Vertical Liquid Manifolds + Dark Insulated ORv3 48V Busbar with Recessed Copper Rail!
      const maniBlue = new THREE.Mesh(new THREE.BoxGeometry(0.062, 4.15, 0.062), matManiSteel); maniBlue.position.set(-0.42, 2.15, -0.86);
      const maniRed = new THREE.Mesh(new THREE.BoxGeometry(0.062, 4.15, 0.062), matManiSteel); maniRed.position.set(0.42, 2.15, -0.86);
      // Subtle top/bottom supply/return ID collars on the stainless manifolds
      for (const cy of [0.45, 3.85]) {
        const cB = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.06, 0.068), matPipeBlue); cB.position.set(-0.42, cy, -0.86);
        const cR = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.06, 0.068), matPipeOrange); cR.position.set(0.42, cy, -0.86);
        group.add(cB, cR);
      }
      const busRear = new THREE.Mesh(new THREE.BoxGeometry(0.085, 4.12, 0.055), matBusHousing); busRear.position.set(0, 2.15, -0.835);
      const busCopper = new THREE.Mesh(new THREE.BoxGeometry(0.024, 4.08, 0.012), matCopper); busCopper.position.set(0, 2.15, -0.862);
      group.add(maniBlue, maniRed, busRear, busCopper);

      // Pullable high-detail 8-GPU tray + recessed dark empty server bay!
      const pullY = startY + 1 * stepY;
      const emptyBay = buildEmptyRackBay();
      emptyBay.position.set(0, pullY, 0.02); emptyBay.visible = false;
      const detailedTray = buildDetailedNVL8Tray(index);
      detailedTray.position.set(0, pullY, 0.04); detailedTray.visible = false;
      group.add(emptyBay, detailedTray);
      scene.add(group);

      // Defect #2 Fix: Symmetric local overhead fiber trunks routing vertically into FiberRunner drop-outs and onto overhead ladder tray (fixes Row B diagonal clipping!)
      createCurvedPipe([toW(0.57, 4.44, 0.87), toW(0.57, 4.74, 0.87), toW(0.57, 4.95, 0.35), toW(0.57, 4.97, -0.16)], 0.022, matFiberAqua);
      createCurvedPipe([toW(-0.57, 4.44, 0.87), toW(-0.57, 4.74, 0.87), toW(-0.57, 4.95, 0.35), toW(-0.57, 4.97, 0.02)], 0.018, matFiberYellow);
      // Defect #4 Fix: Busway tap-off box snapped cleanly onto 480V busway (y=5.32) with green breaker LED & straight armored power conduit into rack top!
      const tapBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.20, 0.22), matBusYellow); tapBox.position.set(x, 5.32, z);
      const tapLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.01), new THREE.MeshBasicMaterial({ color: 0x22c55e })); tapLed.position.set(x, 5.32, z + facingSign * 0.115);
      const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.88, 10), matCabinet); conduit.position.set(x, 4.86, z);
      scene.add(tapBox, tapLed, conduit);
      const zHdr = z < 0 ? -4.35 : 4.35;
      const zBlue = zHdr + (z < 0 ? -0.14 : 0.14);
      const zRed  = zHdr + (z < 0 ? 0.14 : -0.14);
      createCurvedPipe([toW(-0.42, 0.18, -0.86), [x - 0.42 * facingSign, 0.14, zBlue]], 0.028, matManiSteel);
      createCurvedPipe([toW(0.42, 0.18, -0.86), [x + 0.42 * facingSign, 0.14, zRed]], 0.028, matManiSteel);
      for (const [vx, vz, vMat] of [[x - 0.42 * facingSign, zBlue, matPipeBlue], [x + 0.42 * facingSign, zRed, matPipeOrange]]) {
        const tee = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.06, 10), matManiSteel);
        tee.rotation.x = Math.PI / 2; tee.position.set(vx, 0.14, vz);
        const lever = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.014, 0.024), vMat);
        lever.position.set(vx + 0.03, 0.22, vz);
        scene.add(tee, lever);
      }

      state.racks.push({
        index, id, group, x, z, facingSign, beaconMat, pwrLeds, nodeLeds, nodeGroups, nodeGpuRanges, emptyBay, detailedTray, pullY,
        fault: false, beacon: false, util: 62 + Math.floor(Math.random() * 14),
        tempIn: 35.6 + Math.random() * 0.6, tempOut: 42.6 + Math.random() * 1.1, powerKw: 115 + Math.random() * 10
      });
    }

    // Build Row A (R01-R09) first, then Row B (R10-R18) so state.racks[rackIndex - 1] ALWAYS matches rackIndex!
    for (let i = 0; i < 9; i++) {
      createRubinNVL8Rack(i + 1, -7.2 + i * 1.48, -3.2, 1);
    }
    for (let i = 0; i < 9; i++) {
      createRubinNVL8Rack(i + 10, -7.2 + i * 1.48, 3.2, -1);
    }
    gpuInstMesh.instanceMatrix.needsUpdate = true;
    scene.add(gpuInstMesh);

    // --- Official Network Racks: Q3400-RD (Finned OSFP) + SN5600 + SN2201 ---
    function createOfficialNetworkRack(label, x, z, facingSign, isComputeFabric) {
      const g = new THREE.Group(); g.position.set(x, 0, z); if (facingSign < 0) g.rotation.y = Math.PI;
      const toW = (lx, ly, lz) => [x + facingSign * lx, ly, z + facingSign * lz];
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.26, 4.45, 1.66), matCabinet); body.position.y = 2.225; g.add(body);
      for (const cmx of [-0.60, 0.60]) {
        const cm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.18, 0.16), matCabinet); cm.position.set(cmx, 2.22, 0.87); g.add(cm);
        for (let vy = 1.4; vy <= 4.1; vy += 0.48) { const wv = toW(cmx * 0.96, vy, 0.91); pushBox(velcroGeos, wv[0], wv[1], wv[2], 0.05, 0.025, 0.06); }
      }
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.24), new THREE.MeshBasicMaterial({ map: makeLabelTex(label, '#151922', '#d4b882', isComputeFabric ? 'Q3400-RD · FINNED OSFP' : 'SN5600 + SN2201') }));
      plate.position.set(0, 4.24, 0.84); g.add(plate);

      if (isComputeFabric) {
        // Dense 6× Quantum-X800 Q3400-RD switches per compute fabric rack (12× 72-port 800G switches across Pod = 864× 800G ports!)
        for (const qy of [3.82, 3.30, 2.78, 2.26, 1.74, 1.22]) {
          const sw = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 0.045), matQ3400); sw.position.set(0, qy, 0.835); g.add(sw);
          for (const sideX of [-0.395, 0.395]) for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
            const m = new THREE.MeshBasicMaterial({ color: 0x16a34a });
            const l = new THREE.Mesh(pinLedGeo, m); l.position.set(sideX + (c - 1) * 0.015, qy + 0.165 - r * 0.022, 0.86); g.add(l);
            state.switchLeds.push({ mat: m, phase: Math.random() * 6.28, speed: 1.8 + Math.random() * 2.5, color: 0x16a34a, hi: 0x0ea5e9 });
          }
          // PIXEL-EXACT 6 rows × 12 columns = ALL 72× 800G OSFP ports measured directly from real_q3400.jpg (1200x476)!
          const qCageUs = [-0.285, -0.242, -0.199, -0.156, -0.065, -0.022, 0.021, 0.064, 0.155, 0.198, 0.241, 0.284];
          for (const rowOff of [0.1433, 0.1054, 0.0213, -0.0166, -0.1012, -0.1382]) {
            const py = qy + rowOff;
            for (let ci = 0; ci < qCageUs.length; ci++) {
              const cx = qCageUs[ci] * 1.12, side = cx < 0 ? -1 : 1;
              const zExit = pushOSFPTransceiver(toW, cx, py, 0.858, true, 'cyan', 0.036, 0.020);
              pushSmoothFiber(aquaCableGeos, toW, cx, py, zExit, side, (ci % 4) * 0.005, side * 0.59, 0.0032, 10, 0.020);
            }
          }
        }
        // 2× SN2201 Out-of-Band Management Switches — ALL 24 cols × 2 rows = 48 RJ45 ports populated!
        const sn2201Us = [-0.4635, -0.4309, -0.4005, -0.3685, -0.3366, -0.3047, -0.2728, -0.2409, -0.1953, -0.1634, -0.1315, -0.0995, -0.0676, -0.0357, -0.0030, 0.0289, 0.0745, 0.1064, 0.1391, 0.1710, 0.2029, 0.2340, 0.2667, 0.2986];
        for (const sy of [0.82, 0.64]) {
          const oob = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 0.045), matSn2201); oob.position.set(0, sy, 0.835); g.add(oob);
          for (const rv of [0.1014, -0.2319]) {
            const py = sy + rv * 0.12;
            for (let p = 0; p < sn2201Us.length; p++) {
              const px = sn2201Us[p] * 1.12, side = px < 0 ? -1 : 1;
              const zExit = pushRJ45Plug(toW, px, py, 0.858, 0.016, 0.014);
              pushSmoothFiber(blueCableGeos, toW, px, py, zExit, side, (p % 3) * 0.004, side * 0.60, 0.0025, 10, 0.018);
            }
          }
        }
      } else {
        // Dense 6× Spectrum-4 SN5600 800G Storage Switches — ALL 16 cols × 2 main banks populated (zero skipped ports)!
        const sn5600Us = [-0.3754, -0.3283, -0.2812, -0.2346, -0.1796, -0.1267, -0.0812, -0.0358, 0.0154, 0.0617, 0.1079, 0.1571, 0.2079, 0.2542, 0.3008, 0.3521];
        for (const sy of [3.86, 3.56, 3.26, 2.96, 2.66, 2.36]) {
          const sw = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.045), matSn5600); sw.position.set(0, sy, 0.835); g.add(sw);
          for (let ci = 0; ci < sn5600Us.length; ci++) {
            const px = sn5600Us[ci] * 1.12, side = px < 0 ? -1 : 1;
            for (const ly of [sy + 0.082, sy - 0.106]) {
              const m = new THREE.MeshBasicMaterial({ color: 0x16a34a });
              const l = new THREE.Mesh(pinLedGeo, m); l.position.set(px, ly, 0.86); g.add(l);
              state.switchLeds.push({ mat: m, phase: Math.random() * 6.28, speed: 1.5 + Math.random() * 2.5, color: 0x16a34a, hi: 0x22c55e });
            }
            for (const rv of [0.0766, -0.1464]) {
              const py = sy + rv * 0.24;
              const zExit = pushOSFPTransceiver(toW, px, py, 0.858, true, 'orange', 0.038, 0.022);
              pushSmoothFiber(yellowCableGeos, toW, px, py, zExit, side, (ci % 4) * 0.005, side * 0.59, 0.0030, 10, 0.020);
            }
          }
        }
        // 4× SN2201 OOB Management Switches — ALL 24 cols × 2 rows = 48 RJ45 ports populated!
        const sn2201Us = [-0.4635, -0.4309, -0.4005, -0.3685, -0.3366, -0.3047, -0.2728, -0.2409, -0.1953, -0.1634, -0.1315, -0.0995, -0.0676, -0.0357, -0.0030, 0.0289, 0.0745, 0.1064, 0.1391, 0.1710, 0.2029, 0.2340, 0.2667, 0.2986];
        for (const sy of [2.04, 1.86, 1.68, 1.50]) {
          const oob = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 0.045), matSn2201); oob.position.set(0, sy, 0.835); g.add(oob);
          for (const rv of [0.1014, -0.2319]) {
            const py = sy + rv * 0.12;
            for (let p = 0; p < sn2201Us.length; p++) {
              const px = sn2201Us[p] * 1.12, side = px < 0 ? -1 : 1;
              const zExit = pushRJ45Plug(toW, px, py, 0.858, 0.016, 0.014);
              pushSmoothFiber(blueCableGeos, toW, px, py, zExit, side, (p % 3) * 0.004, side * 0.60, 0.0025, 10, 0.018);
            }
          }
        }
        for (let m = 0; m < 3; m++) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.34, 0.045), matPower110); st.position.set(0, 0.45 + m * 0.37, 0.835); g.add(st);
        }
      }
      // Defect #3 Fix: Rear perforated exhaust grilles + A/B vertical Smart PDU strips on back of all 4 network racks!
      for (let ry = 1.0; ry <= 3.6; ry += 0.52) {
        const rearGrille = new THREE.Mesh(rearPanelGeo, matRearVent); rearGrille.rotation.y = Math.PI; rearGrille.position.set(0, ry, -0.835); g.add(rearGrille);
      }
      for (const [px, sm] of [[-0.54, matPduRed], [0.54, matPduBlue]]) {
        const pb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.8, 0.05), matBusHousing); pb.position.set(px, 2.2, -0.85);
        const ps = new THREE.Mesh(new THREE.BoxGeometry(0.012, 3.75, 0.008), sm); ps.position.set(px, 2.2, -0.878);
        g.add(pb, ps);
      }
      // Symmetric overhead fiber trunk drops routing vertically into FiberRunner drop-outs & onto overhead ladder tray (fixes Row B mirror alignment!)
      createCurvedPipe([toW(0.57, 4.44, 0.87), toW(0.57, 4.74, 0.87), toW(0.57, 4.95, 0.35), toW(0.57, 4.97, -0.16)], 0.026, isComputeFabric ? matFiberAqua : matFiberYellow);
      createCurvedPipe([toW(-0.57, 4.44, 0.87), toW(-0.57, 4.74, 0.87), toW(-0.57, 4.95, 0.35), toW(-0.57, 4.97, 0.02)], 0.022, isComputeFabric ? matFiberAqua : matCat6Blue);
      // 480V Busway tap-off box + green breaker LED + straight armored power conduit into switch rack top
      const swTapBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.20, 0.22), matBusYellow); swTapBox.position.set(x, 5.32, z);
      const swTapLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.01), new THREE.MeshBasicMaterial({ color: 0x22c55e })); swTapLed.position.set(x, 5.32, z + facingSign * 0.115);
      const swConduit = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.88, 10), matCabinet); swConduit.position.set(x, 4.86, z);
      scene.add(g, swTapBox, swTapLed, swConduit);
    }

    createOfficialNetworkRack('NET-Q3400-01', 7.6, -3.2, 1, true);
    createOfficialNetworkRack('NET-Q3400-02', 7.6, 3.2, -1, true);
    createOfficialNetworkRack('MGMT-SN5600-01', 9.2, -3.2, 1, false);
    createOfficialNetworkRack('MGMT-SN5600-02', 9.2, 3.2, -1, false);

    // Merge OSFP Transceivers, RJ45 Crystal Plugs & Combed Cables
    const frontHardwareGroup = new THREE.Group();
    if (silverShellGeos.length) frontHardwareGroup.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(silverShellGeos), matSilverOsfp));
    if (rj45CrystalGeos.length) frontHardwareGroup.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(rj45CrystalGeos), matRj45Crystal));
    if (bootGeos.length)        frontHardwareGroup.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(bootGeos), matOsfpBoot));
    if (pullCyanGeos.length)    frontHardwareGroup.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(pullCyanGeos), matPullCyan));
    if (pullOrangeGeos.length)  frontHardwareGroup.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(pullOrangeGeos), matPullOrange));
    if (aquaCableGeos.length)   frontHardwareGroup.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(aquaCableGeos), matFiberAqua));
    if (yellowCableGeos.length) frontHardwareGroup.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(yellowCableGeos), matFiberYellow));
    if (blueCableGeos.length)   frontHardwareGroup.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(blueCableGeos), matCat6Blue));
    if (velcroGeos.length)      frontHardwareGroup.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(velcroGeos), matVelcro));
    scene.add(frontHardwareGroup);

    // Left End: 2x CDU + 4x 480V PDU / UPS Wall
    function createCDURack(label, x, z, facingSign) {
      const g = new THREE.Group(); g.position.set(x, 0, z); if (facingSign < 0) g.rotation.y = Math.PI;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.32, 4.45, 1.66), matCabinet); body.position.y = 2.225; g.add(body);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 3.92), matCdu); front.position.set(0, 2.02, 0.84); g.add(front);
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.25), new THREE.MeshBasicMaterial({ map: makeLabelTex(label, '#082032', '#38bdf8', '1.5 MW DLC CDU') }));
      plate.position.set(0, 4.24, 0.845); g.add(plate);
      // 480V Busway tap-off box + green breaker LED + straight armored power conduit into CDU top
      const cduTapBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.20, 0.22), matBusYellow); cduTapBox.position.set(x, 5.32, z);
      const cduTapLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.01), new THREE.MeshBasicMaterial({ color: 0x22c55e })); cduTapLed.position.set(x, 5.32, z + facingSign * 0.115);
      const cduConduit = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.88, 10), matCabinet); cduConduit.position.set(x, 4.86, z);
      scene.add(g, cduTapBox, cduTapLed, cduConduit);
      // Defect #5 Fix: Brushed stainless supply/return elbows connecting CDU cleanly to the floor primary headers!
      const zHdr = z < 0 ? -4.35 : 4.35;
      createCurvedPipe([[x - 0.28, 0.45, z - facingSign * 0.82], [x - 0.28, 0.22, zHdr + (z < 0 ? -0.14 : 0.14)], [x - 0.28, 0.14, zHdr + (z < 0 ? -0.14 : 0.14)]], 0.055, matManiSteel);
      createCurvedPipe([[x + 0.28, 0.45, z - facingSign * 0.82], [x + 0.28, 0.22, zHdr + (z < 0 ? 0.14 : -0.14)], [x + 0.28, 0.14, zHdr + (z < 0 ? 0.14 : -0.14)]], 0.055, matManiSteel);
    }
    createCDURack('CDU-COOL-01', -9.2, -3.2, 1);
    createCDURack('CDU-COOL-02', -9.2, 3.2, -1);

    const pduLabels = ['HV-PDU-A1 (480V)', 'UPS-BATT-A2', 'HV-PDU-B1 (480V)', 'UPS-BATT-B2'];
    const pduZ = [-4.6, -1.7, 1.7, 4.6];
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group(); g.position.set(-14.2, 0, pduZ[i]); g.rotation.y = Math.PI / 2;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4.5, 1.4), matCabinet); cab.position.y = 2.25; g.add(cab);
      for (let t = 0; t < 4; t++) {
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.85), i % 2 === 0 ? matPower110 : matCdu);
        panel.position.set(0, 0.65 + t * 0.94, 0.708); g.add(panel);
      }
      // Defect #7 Fix: Digital 3-Phase 480V kW/Amps meter panel + rectangular busway riser box into overhead 480V busway!
      const meter = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.22), new THREE.MeshBasicMaterial({ map: makeLabelTex(i % 2 === 0 ? '480V · 542 kW' : 'UPS 100% · ONLINE', '#04120c', '#4ade80', '3-PHASE BALANCED') }));
      meter.position.set(0.48, 2.05, 0.715); g.add(meter);
      state.pduMeters.push({ mesh: meter, isUps: i % 2 !== 0 });
      const pduHit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 4.4, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
      pduHit.position.set(0, 2.2, 0); pduHit.userData = { interactType: 'pdu' };
      g.add(pduHit); interactiveObjects.push(pduHit);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.28), new THREE.MeshBasicMaterial({ map: makeLabelTex(pduLabels[i], '#1f1605', '#facc15', '3-PHASE · 2.5 MW') }));
      sign.position.set(0, 4.28, 0.71); g.add(sign); scene.add(g);
      const riserV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), matBusYellow); riserV.position.set(-13.8, 4.90, pduZ[i]);
      const targetZ = pduZ[i] < 0 ? -3.2 : 3.2;
      const riserH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, Math.abs(targetZ - pduZ[i]) + 0.14), matBusYellow);
      riserH.position.set(-13.8, 5.32, (pduZ[i] + targetZ) / 2);
      scene.add(riserV, riserH);
    }

    // =========================================================================
    // FIRST-PERSON RAYCAST INTERACTION + IN-WORLD COMPUTER OS
    // =========================================================================
    const centerRay = new THREE.Raycaster();
    centerRay.far = 5.5;
    let currentTarget = null;

    function addLog(msg) {
      state.recentLogs.push(msg);
      if (state.recentLogs.length > 30) state.recentLogs.shift();
      renderBigScreenCanvas();
    }

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    function setNodeStaticGpusVisible(r, slot, visible) {
      const rng = r.nodeGpuRanges && r.nodeGpuRanges[slot];
      if (!rng) return;
      for (let i = 0; i < rng.mats.length; i++) {
        gpuInstMesh.setMatrixAt(rng.start + i, visible ? rng.mats[i] : zeroMat);
      }
      gpuInstMesh.instanceMatrix.needsUpdate = true;
    }

    function toggleTray(rackIdx, nodeIdx = null) {
      const r = state.racks[rackIdx - 1]; if (!r) return;
      const cur = state.pulledTrays.get(rackIdx);
      if (cur && cur.isOpen) {
        cur.targetZ = 0.04; cur.isOpen = false;
        addLog(`[OPS] ${r.id} Node #${(cur.nodeIdx ?? 1) + 1} 8xGPU tray pushed back in`);
      } else {
        // Restore any previous node group if swapping mid-close
        if (cur) {
          if (r.nodeGroups[cur.nodeIdx]) r.nodeGroups[cur.nodeIdx].visible = true;
          setNodeStaticGpusVisible(r, cur.nodeIdx, true);
        }
        const slot = (nodeIdx !== null && nodeIdx >= 0 && nodeIdx <= 7) ? nodeIdx : 1;
        const slotY = 1.56 + slot * 0.228;
        // Hide the original static rack node faceplate & internal static GPUs, open the dark recessed server bay!
        if (r.nodeGroups[slot]) r.nodeGroups[slot].visible = false;
        setNodeStaticGpusVisible(r, slot, false);
        r.emptyBay.position.y = slotY;
        r.emptyBay.visible = true;
        r.detailedTray.position.y = slotY;
        r.detailedTray.position.z = 0.04;
        r.detailedTray.visible = true;
        state.pulledTrays.set(rackIdx, { rack: r, meshGroup: r.detailedTray, targetZ: 0.90, isOpen: true, nodeIdx: slot });
        // If standing right against the rack face, smoothly step back into the aisle so the 8xGPU tray slides cleanly into view!
        const rackFrontZ = r.z + r.facingSign * 0.83;
        const distFromFront = (camera.position.z - rackFrontZ) * r.facingSign;
        if (distFromFront > -0.2 && distFromFront < 1.38 && Math.abs(camera.position.x - r.x) < 1.5) {
          state.stepBackTargetZ = rackFrontZ + r.facingSign * 1.48;
        }
        addLog(`[OPS] ${r.id} Node #${slot + 1} 8xGPU tray pulled out for inspection`);
      }
    }

    function openComputerOS() {
      state.inComputer = true;
      fpControls.unlock();
      startOverlay.style.display = 'none';
      nocModal.style.display = 'flex';
      syncOSUI();
      setTimeout(() => document.getElementById('term-input').focus(), 50);
    }

    function closeComputerOS() {
      state.inComputer = false;
      nocModal.style.display = 'none';
      fpControls.lock();
    }

    document.getElementById('btn-leave-pc').addEventListener('click', closeComputerOS);

    function triggerInteract(key) {
      if (!currentTarget) return;
      const { interactType, rackIndex } = currentTarget;
      if (interactType === 'computer' && key === 'e') {
        openComputerOS();
      } else if (interactType === 'door' && key === 'e') {
        state.exitDoorOpen = !state.exitDoorOpen;
        playBeep(state.exitDoorOpen ? 1040 : 620, 0.14);
        addLog(`[ACCESS] Security Exit Door ${state.exitDoorOpen ? 'OPENED' : 'CLOSED'}`);
      } else if (interactType === 'aisleDoor' && key === 'e') {
        const pair = state.aisleDoors[currentTarget.doorIdx];
        if (pair) {
          pair.open = !pair.open;
          playBeep(pair.open ? 740 : 520, 0.16, 'triangle');
          addLog(`[CONTAINMENT] Cold Aisle Glass Door ${pair.open ? 'OPENED' : 'CLOSED'}`);
        }
      } else if (interactType === 'serverLift' && key === 'e') {
        state.liftRaised = !state.liftRaised;
        playBeep(state.liftRaised ? 320 : 240, 0.28, 'sawtooth', 0.08);
        addLog(`[LIFT] ServerLIFT SL-500X platform ${state.liftRaised ? 'RAISED (2.15m)' : 'LOWERED (1.12m)'}`);
      } else if (interactType === 'epo' && key === 'e') {
        state.epoTriggered = !state.epoTriggered;
        playBeep(state.epoTriggered ? 180 : 880, 0.35, state.epoTriggered ? 'sawtooth' : 'sine', 0.18);
        if (state.ledTubeMat) state.ledTubeMat.color.setHex(state.epoTriggered ? 0xdc2626 : 0xf8fbff);
        scene.background.setHex(state.epoTriggered ? 0x1a0b0e : 0xcbd3de);
        scene.fog.color.setHex(state.epoTriggered ? 0x1a0b0e : 0xcbd3de);
        dirMain.intensity = state.epoTriggered ? 0.25 : 1.05;
        addLog(state.epoTriggered ? '[CRITICAL] EPO TRIGGERED — 480V SHUTDOWN DRILL ACTIVE!' : '[OK] EPO RESET — 480V FACILITY POWER RESTORED');
        syncOSUI();
      } else if (interactType === 'esd' && key === 'e') {
        state.esdCount++;
        const mohm = (1.10 + Math.random() * 0.45).toFixed(2);
        playBeep(1320, 0.12);
        if (state.esdScreen) {
          state.esdScreen.material.map = makeLabelTex(`ESD PASS #${state.esdCount}`, '#052e16', '#4ade80', `${mohm} MΩ · OK`);
          state.esdScreen.material.needsUpdate = true;
        }
        addLog(`[SAFETY] ESD Wrist-Strap Test #${state.esdCount} PASSED (${mohm} MΩ)`);
      } else if (interactType === 'cduValve' && key === 'e') {
        state.cduBoost = !state.cduBoost;
        playBeep(state.cduBoost ? 580 : 420, 0.18, 'triangle');
        addLog(`[DLC] 1.5MW CDU Isolation Valve -> ${state.cduBoost ? 'BOOST 130% PUMP FLOW' : 'NOMINAL 100% FLOW'}`);
        syncOSUI();
      } else if (interactType === 'crah' && key === 'e') {
        state.crahTurbo = !state.crahTurbo;
        playBeep(state.crahTurbo ? 680 : 460, 0.15);
        state.crahScreens.forEach(cs => {
          cs.mesh.material.map = makeLabelTex(
            state.crahTurbo ? `${cs.id} · 18.5°C` : `${cs.id} · 21.2°C`,
            state.crahTurbo ? '#082f49' : '#052e16',
            state.crahTurbo ? '#38bdf8' : '#4ade80',
            state.crahTurbo ? 'TURBO 100% FAN' : 'ECO 62% · OK'
          );
          cs.mesh.material.needsUpdate = true;
        });
        addLog(`[HVAC] CRAH Units switched to ${state.crahTurbo ? 'TURBO 100% (18.5°C)' : 'ECO 62% (21.2°C)'}`);
      } else if (interactType === 'kvmCart' && key === 'e') {
        playBeep(960, 0.10);
        openComputerOS();
        switchUbuntuApp('terminal');
        runCommand('nvidia-smi 05');
        runCommand('ibstat');
      } else if (interactType === 'pdu' && key === 'e') {
        state.pduBattery = !state.pduBattery;
        playBeep(state.pduBattery ? 440 : 880, 0.22, 'square', 0.10);
        state.pduMeters.forEach(pm => {
          pm.mesh.material.map = makeLabelTex(
            state.pduBattery ? (pm.isUps ? 'UPS ON BATTERY 98%' : '480V · TRANSFER') : (pm.isUps ? 'UPS 100% · ONLINE' : '480V · 542 kW'),
            state.pduBattery ? '#451a03' : '#04120c',
            state.pduBattery ? '#fbbf24' : '#4ade80',
            state.pduBattery ? 'BACKUP DRILL ACTIVE' : '3-PHASE BALANCED'
          );
          pm.mesh.material.needsUpdate = true;
        });
        addLog(`[POWER] HV-PDU -> ${state.pduBattery ? 'UPS BATTERY BACKUP DRILL (98%)' : 'UTILITY 480V GRID RESTORED'}`);
      } else if (interactType === 'extinguisher' && key === 'e') {
        state.extChecked = true;
        playBeep(1180, 0.12);
        addLog('[FIRE] FM-200 Extinguisher inspected: 195 PSI · Seal Intact · OK');
      } else if (interactType === 'chair' && key === 'e') {
        state.chairSpinVel = 9.5;
        playBeep(520, 0.08, 'sine', 0.06);
      } else if (interactType === 'rack') {
        const r = state.racks[rackIndex - 1];
        if (key === 'e') toggleTray(rackIndex, currentTarget.nodeIdx);
        else if (key === 'f') {
          r.beacon = !r.beacon;
          addLog(`[UID] ${r.id} locator beacon ${r.beacon ? 'ON' : 'OFF'}`);
          syncOSUI();
        } else if (key === 'r') {
          r.fault = !r.fault;
          addLog(r.fault ? `[ALERT] ${r.id} OSFP/DLC FAULT injected` : `[OK] ${r.id} fault cleared`);
          syncOSUI();
        }
      }
    }

    // --- In-World NOC Computer OS UI & Terminal ---
    const termBody = document.getElementById('term-body');
    const termInput = document.getElementById('term-input');
    const rackMapEl = document.getElementById('os-rack-map');

    function printLine(html) {
      const div = document.createElement('div'); div.innerHTML = html;
      termBody.appendChild(div); termBody.scrollTop = termBody.scrollHeight;
    }

    function syncOSUI() {
      const faults = state.racks.filter(r => r.fault).length;
      const mw = state.racks.reduce((s, x) => s + (x.fault ? 22 : (state.stress ? 182 : x.powerKw)), 0) / 1000;
      const elPwr = document.getElementById('os-power'); if (elPwr) elPwr.textContent = `${mw.toFixed(2)} MW`;
      const elCool = document.getElementById('os-cool'); if (elCool) elCool.textContent = state.cduBoost ? '33.4°C / 40.1°C' : (state.stress ? '38.9°C / 44.8°C' : '35.8°C / 43.2°C');
      const elH = document.getElementById('os-health');
      if (elH) {
        elH.textContent = faults ? `${18 - faults}/18 (${faults} FAULT)` : '18 / 18 ONLINE';
        elH.style.color = faults ? '#f87171' : '#4ade80';
      }
      const logBox = document.getElementById('mon-log-box');
      if (logBox) logBox.textContent = state.recentLogs.slice(-10).join('\n');

      rackMapEl.innerHTML = '';
      state.selectedRack = state.selectedRack || 5;
      for (const r of state.racks) {
        const d = document.createElement('div');
        d.className = 'rack-cell' + (r.fault ? ' fault' : (r.beacon ? ' beacon' : ''));
        if (r.index === state.selectedRack) d.style.outline = '2px solid #e95420';
        d.textContent = `R${String(r.index).padStart(2, '0')}`;
        d.title = `Click to inspect ${r.id} / toggle UID`;
        d.addEventListener('click', () => {
          state.selectedRack = r.index;
          r.beacon = !r.beacon;
          addLog(`[DCGM] ${r.id} UID beacon ${r.beacon ? 'ON' : 'OFF'}`);
          syncOSUI();
        });
        rackMapEl.appendChild(d);
      }
      const sr = state.racks[state.selectedRack - 1];
      const rdTitle = document.getElementById('os-rd-title');
      if (sr && rdTitle) {
        const kw = sr.fault ? 22 : (state.stress ? 182 : Math.round(sr.powerKw));
        rdTitle.textContent = `${sr.id} · 64× Rubin · ${kw} kW · ${sr.tempIn.toFixed(1)}°C/${sr.tempOut.toFixed(1)}°C · ${sr.fault ? 'FAULT' : (sr.beacon ? 'UID ON' : 'ONLINE')}`;
      }
      const clk = document.getElementById('ub-clock');
      if (clk) clk.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      renderBigScreenCanvas();
    }

    function parseRackNum(arg) { const n = parseInt(arg, 10); return (!isNaN(n) && n >= 1 && n <= 18) ? n : null; }

    function runCommand(raw) {
      const cmd = raw.trim(); if (!cmd) return;
      state.cmdHistory.push(cmd); state.histIdx = state.cmdHistory.length;
      printLine(`<span style="color:#8ae234;font-weight:700;">ubuntu@dgx-noc-pod01</span>:<span style="color:#729fcf;">~</span>$ <span class="t-cmd">${cmd}</span>`);
      const parts = cmd.toLowerCase().split(/\s+/), base = parts[0];

      if (base === 'neofetch') {
        printLine(`<span style="color:#e95420;font-weight:700;">            .-/+oossssoo+/-.</span>        <span class="t-ok">ubuntu@dgx-noc-pod01</span>
<span style="color:#e95420;font-weight:700;">        \`:+ssssssssssssssssss+:\`</span>    ----------------------
<span style="color:#e95420;font-weight:700;">      -+ssssssssssssssssssyyssss+-</span>  <b>OS</b>: Ubuntu 24.04.2 LTS (Noble Numbat) x86_64
<span style="color:#e95420;font-weight:700;">    .ossssssssssssssssssdMMMNysssso.</span> <b>Host</b>: NVIDIA DGX SuperPOD POD-01 NOC
<span style="color:#e95420;font-weight:700;">   /ssssssssssshdmmNNmmyNMMMMhssssss/</span> <b>Kernel</b>: 6.8.0-51-generic (NVIDIA DGX OS 7.2)
<span style="color:#e95420;font-weight:700;">  +ssssssssshmydMMMMMMMNddddyssssssss+</span> <b>Cluster</b>: 18× DGX Rubin NVL8 (1,152 GPUs)
<span style="color:#e95420;font-weight:700;"> /sssssssshNMMMyhhyyyyhmNMMMNhssssssss/</span> <b>Fabric</b>: 12× Quantum-X800 800G IB + SN5600
<span style="color:#e95420;font-weight:700;"> .ssssssssdMMMNhsssssssssshNMMMdssssss.</span> <b>Memory</b>: 331.8 TB HBM4 · 57.6 ExaFLOPS NVFP4`);
      } else if (base === 'lsb_release' || base === 'uname') {
        printLine(`Distributor ID: Ubuntu
Description:    Ubuntu 24.04.2 LTS (Noble Numbat) · NVIDIA DGX OS 7.2
Release:        24.04
Codename:       noble
Kernel:         Linux dgx-noc-pod01 6.8.0-51-generic #52-Ubuntu SMP x86_64 GNU/Linux`);
      } else if (base === 'help') {
        printLine(`<span class="t-ok">NOC 运维终端命令 (所有操作同步更新 3D 监控大屏与机房实体机柜):</span>
  cluster status         查看 1,152-GPU POD-01 集群总览
  nvidia-smi [01-18]     查看指定机柜 Rubin GPU 显存/功耗/温度
  ibstat                 查看 8×800G OSFP 与 Q3400-RD 互联状态
  tray pull &lt;01-18&gt;      远程弹出/推回指定机柜 8×GPU 托盘
  led blink &lt;01-18&gt;      点亮机柜顶灯与 UID 蓝灯 (led stop 全部关闭)
  stress start | stop    开启/停止 1,152 卡 98% NVFP4 满载压测
  fault inject &lt;01-18&gt;   注入机柜故障告警 (fault clear 全部恢复)
  xray toggle            切换机柜透视模式
  cables toggle          隐藏/显示前端光模块与跳线
  clear                  清屏`);
      } else if (base === 'clear') { termBody.innerHTML = ''; }
      else if (cmd.toLowerCase() === 'cluster status') {
        const faults = state.racks.filter(r => r.fault).map(r => r.id);
        printLine(`POD-01: 18× DGX RUBIN NVL8 Racks (1,152 GPUs · 331.8 TB HBM4 · 57.6 EFLOPS)
Status: ${faults.length ? `<span class="t-err">FAULT on ${faults.join(', ')}</span>` : '<span class="t-ok">18/18 Racks Healthy</span>'}`);
      } else if (base === 'nvidia-smi') {
        const idx = parseRackNum(parts[1]) || 5, r = state.racks[idx - 1];
        const u = r.fault ? 0 : (state.stress ? 98 : r.util);
        const temp = r.fault ? 80 : (state.stress ? 66 : 51), w = r.fault ? 110 : (state.stress ? 1790 : 1150);
        printLine(`+-----------------------------------------------------------------------------+
| NVIDIA-SMI 590.42.01   CUDA: 13.2   Rack: ${r.id} (8× DGX RUBIN NVL8)     |
+-------------------------------+----------------------+----------------------+
| 0-7  NVIDIA Rubin 288GB HBM4  |  ${temp}C  ${w}W / 1800W |  ${r.fault ? '  0MiB' : (state.stress ? '280400MiB' : '185100MiB')} / 294912MiB |
| (64 Rubin GPUs in ${r.id}, avg NVFP4: ${u}%, 64× 800G OSFP Linked)        |
+-----------------------------------------------------------------------------+`);
      } else if (base === 'ibstat') {
        printLine(`DGX RUBIN NVL8 OSFP1–OSFP8 (Flat-Top 800G) → <span class="t-ok">Q3400-RD (Finned-Top 800G) LinkUp</span>`);
      } else if (base === 'tray') {
        const idx = parseRackNum(parts[2]) || 5; toggleTray(idx);
        printLine(`<span class="t-ok">🧩 已切换 ${state.racks[idx - 1].id} 的 8×GPU 托盘抽拉状态，离开电脑走过去即可零距离查看！</span>`);
      } else if (base === 'led') {
        if (parts[1] === 'stop') { state.racks.forEach(r => r.beacon = false); addLog('[UID] All beacons OFF'); }
        else { const idx = parseRackNum(parts[2]) || 5; state.racks[idx - 1].beacon = true; addLog(`[UID] ${state.racks[idx - 1].id} beacon ON`); }
        syncOSUI(); printLine('<span class="t-ok">💡 已更新机柜 UID 蓝灯与 3D 监控大屏。</span>');
      } else if (base === 'stress') {
        state.stress = parts[1] !== 'stop';
        addLog(state.stress ? '⚡ STRESS 98% NVFP4 TRAINING STARTED (3.28 MW)' : '[OK] Stress test stopped');
        syncOSUI(); printLine(state.stress ? '<span class="t-warn">⚡ 满载压测已启动，3D 监控大屏与机房功耗已同步飙升！</span>' : '<span class="t-ok">✔ 压测已停止。</span>');
      } else if (base === 'fault') {
        if (parts[1] === 'clear') { state.racks.forEach(r => r.fault = false); addLog('[OK] All rack faults cleared'); }
        else { const idx = parseRackNum(parts[2]) || 5; state.racks[idx - 1].fault = true; addLog(`[ALERT] ${state.racks[idx - 1].id} OSFP/DLC FAULT`); }
        syncOSUI(); printLine('<span class="t-err">🚨 告警状态已同步推送至 3D 大屏和对应机柜红灯。</span>');
      } else if (base === 'xray') {
        state.xray = !state.xray; matShell.opacity = state.xray ? 0.14 : 0.98; matShell.depthWrite = !state.xray;
        syncOSUI(); printLine(`<span class="t-ok">👁️ 机柜透视已${state.xray ? '开启' : '关闭'}。</span>`);
      } else if (base === 'cables') {
        state.showCables = !state.showCables; frontHardwareGroup.visible = state.showCables;
        printLine(`<span class="t-ok">🧵 前端光模块与跳线已${state.showCables ? '显示' : '隐藏'}。</span>`);
      } else if (base === 'squeue') {
        printLine(`<span class="t-ok">JOBID  NAME                  PARTITION    GPUs  NODES    STATE    MFU    LOSS</span>
9041   llama4-405b-pretrain  rubin-pod01  512   R01-R08  ${state.epoTriggered ? 'SUSP' : 'RUN'}      58.4%  1.428
9044   deepseek-r1-grpo-rl   rubin-pod01  384   R09-R14  ${state.epoTriggered ? 'SUSP' : 'RUN'}      55.9%  0.892
9049   world-video-dit-xl    rubin-pod01  192   R15-R17  ${state.epoTriggered ? 'SUSP' : 'RUN'}      61.2%  0.314
9052   nccl-800g-burnin      diag-queue   64    R18      ${state.epoTriggered ? 'STOP' : 'RUN'}      98.1%  N/A`);
      } else if (base === 'dcgmi') {
        const pwr = state.stress ? '1785W' : '1160W', tmp = state.stress ? '65C' : '50C', sm = state.stress ? '98%' : '64%';
        printLine(`<span class="t-ok">NVIDIA DCGM dmon (DGX-R${String(state.selectedRack || 5).padStart(2,'0')} · 8× Rubin 288GB HBM4):</span>
#GPU  POWER   TEMP  SM_ACT  HBM4_BW   NVLINK6_TX  XID
GPU0  ${pwr}   ${tmp}   ${sm}     13.4TB/s  1,780 GB/s  0
GPU1  ${pwr}   ${tmp}   ${sm}     13.2TB/s  1,790 GB/s  0
GPU2  ${pwr}   ${tmp}   ${sm}     13.5TB/s  1,765 GB/s  0
GPU3  ${pwr}   ${tmp}   ${sm}     13.3TB/s  1,788 GB/s  0 (all 8 GPUs healthy)`);
      } else if (base === 'nccl-test') {
        printLine(`<span class="t-ok">NCCL all_reduce_perf (1,152× Rubin GPUs · Quantum-X800 800G IB):</span>
#  size(MB)   time(ms)   algbw(GB/s)   busbw(GB/s)   #wrong
   256.0      0.342      748.54        1,422.23      0
   1024.0     1.351      757.96        1,440.12      0
<span class="t-ok">Avg bus bandwidth: 1,431.18 GB/s (96.4% of line rate)</span>`);
      } else if (base === 'cdu') {
        printLine(`<span class="t-ok">2× 1.5MW DLC CDU Status:</span>
Pump Speed: ${state.cduBoost ? '130% BOOST (3,690 L/min · 3.1 bar)' : '100% NOMINAL (2,840 L/min · 2.4 bar)'}
Supply/Return: ${state.cduBoost ? '33.4°C / 40.1°C' : '35.8°C / 43.2°C'} | Leak Rope: DRY (0 leaks) | PUE: ${state.cduBoost ? '1.07' : '1.09'}`);
      } else if (base === 'pdu') {
        printLine(`<span class="t-ok">480V 3-Phase HV-PDU & 2N UPS Status:</span>
Source: ${state.epoTriggered ? '🚨 EPO TRIPPED (0V)' : (state.pduBattery ? '⚡ UPS BATTERY BACKUP (98% · 14m)' : '🟢 UTILITY 480V GRID')}
CRAH Cooling: ${state.crahTurbo ? 'TURBO 100% (18.5°C)' : 'ECO 62% (21.2°C)'}`);
      } else if (base === 'screen') {
        const pg = parseInt(parts[1], 10);
        if (pg >= 1 && pg <= 6) { state.screenPage = pg - 1; state.screenAuto = false; syncOSUI(); printLine(`<span class="t-ok">🖥️ 5.6m 监控大屏已切换至第 ${pg} 页。</span>`); }
        else { state.screenAuto = true; printLine('<span class="t-ok">🔄 监控大屏已恢复自动轮播。</span>'); }
      } else { printLine(`<span class="t-err">bash: ${base}: command not found</span> <span class="t-dim">(支持: help / squeue / dcgmi dmon / nccl-test / nvidia-smi / ibstat / cdu status / pdu status / screen 1-6)</span>`); }
    }

    // Ubuntu 24.04 Left Dock App Switcher (Monitor / Firefox Browser / Terminal)
    function switchUbuntuApp(appName) {
      document.querySelectorAll('.ub-app-btn').forEach(b => b.classList.toggle('active', b.dataset.app === appName));
      document.querySelectorAll('.ub-window').forEach(w => w.classList.toggle('active', w.id === `ub-win-${appName}`));
      if (appName === 'terminal') setTimeout(() => termInput.focus(), 40);
    }
    document.querySelectorAll('.ub-app-btn').forEach(b => b.addEventListener('click', () => switchUbuntuApp(b.dataset.app)));
    // Ubuntu Firefox Bookmarks -> live load your site pages inside the embedded browser!
    document.querySelectorAll('button.ff-bm[data-ff]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('button.ff-bm').forEach(x => x.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('ff-frame').src = btn.dataset.ff;
        document.getElementById('ff-url-bar').value = btn.dataset.label;
        document.getElementById('ff-open-ext').href = btn.dataset.ff;
      });
    });
    document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => { switchUbuntuApp('terminal'); runCommand(c.dataset.cmd); }));
    termInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { runCommand(termInput.value); termInput.value = ''; }
      else if (e.key === 'ArrowUp' && state.cmdHistory.length) { state.histIdx = Math.max(0, state.histIdx - 1); termInput.value = state.cmdHistory[state.histIdx]; e.preventDefault(); }
      else if (e.key === 'ArrowDown' && state.cmdHistory.length) { state.histIdx = Math.min(state.cmdHistory.length, state.histIdx + 1); termInput.value = state.cmdHistory[state.histIdx] || ''; e.preventDefault(); }
    });

    printLine('<span style="color:#e95420;font-weight:700;">Welcome to Ubuntu 24.04.2 LTS (GNU/Linux 6.8.0-51-generic x86_64) · NVIDIA DGX OS 7.2</span>');
    printLine('<span class="t-dim">System load: 0.42 | Processes: 418 | IPv4: 10.240.0.10 | 在这里操作会实时联动 5.6m 3D 大屏与整个机房，顶栏可直接跳转算力/显存计算器。按 ESC 站起来。</span>');
    window.addEventListener('ui-language',e=>applyLang(e.detail));
    applyLang(document.documentElement.lang.startsWith('zh')?'zh':'en');

    // --- Animation & First-Person Movement Loop ---
    const clock = new THREE.Clock();
    const moveDir = new THREE.Vector3();

    function clampPlayerPos() {
      const p = camera.position;
      // Defect #2 Fix: Solid AABB collision bounds for HV-PDU wall, rack rows, NOC desk & Server Lift cart!
      p.x = Math.max(-12.7, Math.min(16.2, p.x));
      p.z = Math.max(-9.4, Math.min(9.6, p.z));
      // Prevent walking inside the two solid rack rows (z in [-4.3, -2.1] and [2.1, 4.3] for x in [-10.0, 10.0])
      if (p.x > -10.0 && p.x < 10.0) {
        if (p.z > -4.35 && p.z < -2.1) p.z = (p.z > -3.2) ? -2.1 : -4.35;
        if (p.z > 2.1 && p.z < 4.35)   p.z = (p.z < 3.2) ? 2.1 : 4.35;
      }
      // Prevent walking through NOC Workstation Desk (x in [13.0, 14.6], z in [-1.5, 1.5])
      if (p.x > 13.0 && p.x < 14.6 && p.z > -1.55 && p.z < 1.55) {
        const dxL = Math.abs(p.x - 13.0), dxR = Math.abs(14.6 - p.x);
        const dzN = Math.abs(p.z + 1.55), dzS = Math.abs(1.55 - p.z);
        const m = Math.min(dxL, dxR, dzN, dzS);
        if (m === dxL) p.x = 13.0; else if (m === dxR) p.x = 14.6; else if (m === dzN) p.z = -1.55; else p.z = 1.55;
      }
      // Prevent walking through Hydraulic Server Lift Cart (x in [-6.25, -4.95], z in [-0.30, 1.20])
      if (p.x > -6.25 && p.x < -4.95 && p.z > -0.30 && p.z < 1.20) {
        const dxL = Math.abs(p.x + 6.25), dxR = Math.abs(-4.95 - p.x);
        const dzN = Math.abs(p.z + 0.30), dzS = Math.abs(1.20 - p.z);
        const m = Math.min(dxL, dxR, dzN, dzS);
        if (m === dxL) p.x = -6.25; else if (m === dxR) p.x = -4.95; else if (m === dzN) p.z = -0.30; else p.z = 1.20;
      }
      // Smooth raised eye height (standing 2.12m, crouch 1.25m)
      const targetY = state.crouch ? 1.25 : 2.12;
      p.y += (targetY - p.y) * 0.14;
    }

    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      // 0. Smooth mobile one-tap guided tour glide
      if (mobileLerpTarget) {
        const tp = mobileLerpTarget.pos;
        camera.position.x += (tp[0] - camera.position.x) * 0.08;
        camera.position.y += (tp[1] - camera.position.y) * 0.08;
        camera.position.z += (tp[2] - camera.position.z) * 0.08;
        camera.lookAt(mobileLerpTarget.look[0], mobileLerpTarget.look[1], mobileLerpTarget.look[2]);
        fpControls._euler.setFromQuaternion(camera.quaternion);
        fpControls.yaw = fpControls._euler.y;
        fpControls.pitch = fpControls._euler.x;
        if (Math.hypot(tp[0] - camera.position.x, tp[2] - camera.position.z) < 0.06) mobileLerpTarget = null;
      }

      // 1. FPS WASD Movement
      if (fpControls.isLocked && !state.inComputer) {
        const speed = (keys.shift ? 6.2 : 3.2) * dt;
        if (keys.w || keys.s || keys.a || keys.d) state.stepBackTargetZ = null;
        if (keys.w) fpControls.moveForward(speed);
        if (keys.s) fpControls.moveForward(-speed);
        if (keys.a) fpControls.moveRight(-speed);
        if (keys.d) fpControls.moveRight(speed);
        if (state.stepBackTargetZ != null) {
          camera.position.z += (state.stepBackTargetZ - camera.position.z) * 0.12;
          if (Math.abs(camera.position.z - state.stepBackTargetZ) < 0.02) state.stepBackTargetZ = null;
        }
        clampPlayerPos();

        // Center-screen Raycast for Interactive Prompts (ignore hidden closed trays)
        centerRay.setFromCamera(new THREE.Vector2(0, 0), camera);
        const hits = centerRay.intersectObjects(interactiveObjects.filter(o => !o.userData.isTray || (o.parent && o.parent.visible)));
        if (hits.length > 0) {
          const hit = hits[0];
          const ud = hit.object.userData;
          const curOpen = ud.interactType === 'rack' ? state.pulledTrays.get(ud.rackIndex) : null;
          const isOpen = !!(curOpen && curOpen.isOpen);
          const nodeIdx = ud.isTray && curOpen ? curOpen.nodeIdx : Math.max(0, Math.min(7, Math.round((hit.point.y - 1.56) / 0.228)));
          currentTarget = { ...ud, nodeIdx };
          crosshair.classList.add('active');
          interactPrompt.style.display = 'block';
          const tL = I18N[state.lang];
          if (currentTarget.interactType === 'computer') {
            interactPrompt.innerHTML = tL.promptPc;
          } else if (currentTarget.interactType === 'door') {
            interactPrompt.innerHTML = tL.promptDoor(state.exitDoorOpen);
          } else if (currentTarget.interactType === 'aisleDoor') {
            interactPrompt.innerHTML = tL.promptAisleDoor(state.aisleDoors[currentTarget.doorIdx]?.open);
          } else if (currentTarget.interactType === 'serverLift') {
            interactPrompt.innerHTML = tL.promptLift(state.liftRaised);
          } else if (currentTarget.interactType === 'epo') {
            interactPrompt.innerHTML = tL.promptEpo(state.epoTriggered);
          } else if (currentTarget.interactType === 'esd') {
            interactPrompt.innerHTML = tL.promptEsd(state.esdCount);
          } else if (currentTarget.interactType === 'cduValve') {
            interactPrompt.innerHTML = tL.promptValve(state.cduBoost);
          } else if (currentTarget.interactType === 'crah') {
            interactPrompt.innerHTML = tL.promptCrah(state.crahTurbo, currentTarget.crahId);
          } else if (currentTarget.interactType === 'kvmCart') {
            interactPrompt.innerHTML = tL.promptKvm;
          } else if (currentTarget.interactType === 'pdu') {
            interactPrompt.innerHTML = tL.promptPdu(state.pduBattery);
          } else if (currentTarget.interactType === 'extinguisher') {
            interactPrompt.innerHTML = tL.promptExt(state.extChecked);
          } else if (currentTarget.interactType === 'chair') {
            interactPrompt.innerHTML = tL.promptChair;
          } else {
            const r = state.racks[currentTarget.rackIndex - 1];
            interactPrompt.innerHTML = tL.promptRack(r, nodeIdx, isOpen);
          }
        } else {
          currentTarget = null;
          crosshair.classList.remove('active');
          interactPrompt.style.display = 'none';
        }
      }

      // 2. Smooth exit door swing + live 4-page Digital Twin Big Screen refresh + dynamic spatial fan audio
      if (state.screenAuto) {
        state.screenTimer += dt;
        if (state.screenTimer >= 8.0) {
          state.screenTimer = 0;
          state.screenPage = (state.screenPage + 1) % 6;
        }
      }
      // Refresh live digital twin big screen ~8 FPS & append waveform sample every ~0.5s
      if (!state._lastScr || t - state._lastScr > 0.12) {
        state._lastScr = t;
        if (!state._lastWave || t - state._lastWave > 0.45) {
          state._lastWave = t;
          const baseMw = state.racks.reduce((s, x) => s + (x.fault ? 22 : (state.stress ? 182 : x.powerKw)), 0) / 1000;
          state.powerHist.push(baseMw + (Math.random() - 0.5) * 0.06);
          if (state.powerHist.length > 48) state.powerHist.shift();
          const baseU = state.stress ? 97.5 : 64.0;
          state.utilHist.push(baseU + (Math.random() - 0.5) * 3.5);
          if (state.utilHist.length > 48) state.utilHist.shift();
        }
        renderBigScreenCanvas(t);
      }

      if (state.exitDoorPivot) {
        const targetRot = state.exitDoorOpen ? -1.45 : 0;
        state.exitDoorPivot.rotation.y += (targetRot - state.exitDoorPivot.rotation.y) * 0.10;
      }
      // Smooth animations for Cold Aisle Sliding Glass Doors, Hydraulic Server Lift, CDU Valves, Chair Spin & Fire Strobe!
      for (const pair of state.aisleDoors) {
        const targetOff = pair.open ? 2.15 : 1.65;
        pair.left.position.z  += (-targetOff - pair.left.position.z) * 0.10;
        pair.right.position.z += ( targetOff - pair.right.position.z) * 0.10;
      }
      if (state.liftDeck) {
        const targetY = state.liftRaised ? 0.95 : 0.0;
        state.liftDeck.position.y += (targetY - state.liftDeck.position.y) * 0.08;
      }
      for (const v of state.cduValves) {
        const targetVz = state.cduBoost ? Math.PI * 2.5 : 0;
        v.rotation.z += (targetVz - v.rotation.z) * 0.10;
      }
      if (state.chairGroup && Math.abs(state.chairSpinVel) > 0.02) {
        state.chairGroup.rotation.y += state.chairSpinVel * dt;
        state.chairSpinVel *= 0.94;
      }
      if (state.strobeLens) {
        const alarm = state.epoTriggered || state.racks.some(r => r.fault);
        state.strobeLens.material.color.setHex(alarm && Math.sin(t * 14) > 0 ? 0xff1e1e : 0x7f1d1d);
      }
      if (audioCtx && fanMasterGain && !state.muted) {
        // Louder & higher-pitched inside Cold Aisle, under 98% Stress Test, CDU Boost, or CRAH Turbo; spins down on EPO!
        const inAisle = (camera.position.x > -9.5 && camera.position.x < 9.5 && Math.abs(camera.position.z) < 4.5);
        const boostMult = (state.stress ? 1.4 : 1.0) * (state.cduBoost ? 1.15 : 1.0) * (state.crahTurbo ? 1.2 : 1.0);
        const targetVol = state.epoTriggered ? 0.01 : (inAisle ? 0.36 : 0.22) * boostMult;
        const targetFreq = state.epoTriggered ? 180 : (inAisle ? 920 : 680) * boostMult;
        fanMasterGain.gain.setTargetAtTime(targetVol, audioCtx.currentTime, 0.25);
        fanHighFilter.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.25);
      }
      for (const [idx, pt] of state.pulledTrays.entries()) {
        pt.meshGroup.position.z += (pt.targetZ - pt.meshGroup.position.z) * 0.12;
        if (!pt.isOpen && Math.abs(pt.meshGroup.position.z - pt.targetZ) < 0.015) {
          pt.meshGroup.visible = false;
          if (pt.rack) {
            if (pt.rack.nodeGroups[pt.nodeIdx]) pt.rack.nodeGroups[pt.nodeIdx].visible = true;
            setNodeStaticGpusVisible(pt.rack, pt.nodeIdx, true);
            pt.rack.emptyBay.visible = false;
          }
          state.pulledTrays.delete(idx);
        }
      }

      // 3. Subtle Realistic LED Animation
      const mult = state.stress ? 2.4 : 1.0;
      for (const s of state.switchLeds) {
        const act = Math.sin(t * s.speed * mult + s.phase) > 0.35;
        s.mat.color.setHex(act ? s.hi : s.color);
      }
      for (const r of state.racks) {
        const bp = Math.sin(t * 7) > 0;
        if (r.fault) r.beaconMat.color.setHex(bp ? 0xdc2626 : 0x450a0a);
        else if (r.beacon) r.beaconMat.color.setHex(bp ? 0x2563eb : 0x1e3a8a);
        else r.beaconMat.color.setHex(0x334155);

        for (const pm of r.pwrLeds) pm.color.setHex(r.fault ? (bp ? 0xd97706 : 0x451a03) : 0x16a34a);
        for (const nl of r.nodeLeds) {
          if (r.fault) {
            const fp = Math.sin(t * 7 + nl.phase) > 0;
            nl.bmcGreenMat.color.setHex(fp ? 0xdc2626 : 0x450a0a);
            nl.bmcAmbMat.color.setHex(fp ? 0xd97706 : 0x451a03);
            nl.uidMat.color.setHex(fp ? 0xdc2626 : 0x450a0a);
            for (const om of nl.osfpMats) { om.mLink.color.setHex(0x1f2937); om.mAct.color.setHex(fp ? 0xdc2626 : 0x3f0d0d); }
          } else {
            nl.bmcGreenMat.color.setHex(0x16a34a);
            nl.bmcAmbMat.color.setHex(Math.sin(t * 3.5 + nl.phase) > 0.55 ? 0xd97706 : 0x422006);
            nl.uidMat.color.setHex(r.beacon ? (bp ? 0x2563eb : 0x1e3a8a) : 0x1e293b);
            for (let k = 0; k < nl.osfpMats.length; k++) {
              nl.osfpMats[k].mLink.color.setHex(0x16a34a);
              const act = Math.sin(t * nl.speed * mult + nl.phase + k * 1.1) > (state.stress ? -0.1 : 0.45);
              nl.osfpMats[k].mAct.color.setHex(act ? (state.stress ? 0xd97706 : 0x0ea5e9) : 0x134e4a);
            }
            for (let d = 0; d < nl.nvmeMats.length; d++) {
              const act = Math.sin(t * 2.5 * mult + nl.phase + d * 0.7) > 0.65;
              nl.nvmeMats[d].color.setHex(act ? 0x22c55e : 0x14532d);
            }
          }
        }
      }

      renderer.render(scene, camera);
    }
    animate();
    const el=id=>document.getElementById(id);
    const stops=[
      ['aisle','冷通道','两排机柜各有 9 柜。观察机柜正面与上方的线缆路径。','Cold aisle','Inspect two rows of nine racks and the overhead cables.'],
      ['tray','R05 计算托盘','观察抽出的八卡托盘。每柜 8 个托盘，18 柜合计 1,152 张 GPU。','R05 compute tray','Inspect the open tray. Eight GPUs per tray × eight trays × 18 racks = 1,152 GPUs.'],
      ['wall','监控大屏','比较温度、利用率和功耗曲线。大屏显示的是模拟数据。','Monitoring wall','Compare temperature, utilization and power. Telemetry is simulated.']
    ];
    let currentStop=0,openedByGuide=false;
    function stopTour(){
      if(openedByGuide && state.pulledTrays.get(5)?.isOpen)toggleTray(5,2);
      openedByGuide=false;el('routeBox').hidden=true;document.body.classList.remove('guiding');
    }
    function goStop(n){
      if(n<0||n>=stops.length)return;
      stopTour();currentStop=n;
      document.body.classList.add('guiding');
      fpControls.beginLook(true);
      const entry=stops[n],spot=TOUR_SPOTS[entry[0]],zh=state.lang==='zh';
      mobileLerpTarget=null;
      if(spot.pullR5&&!state.pulledTrays.get(5)?.isOpen){toggleTray(5,2);openedByGuide=true}
      state.stepBackTargetZ=null;
      camera.position.set(...spot.pos);camera.lookAt(...spot.look);
      fpControls._euler.setFromQuaternion(camera.quaternion);
      fpControls.yaw=fpControls._euler.y;fpControls.pitch=fpControls._euler.x;
      el('routeTitle').textContent='0'+(n+1)+' / 03　'+entry[zh?1:3];
      el('routeText').textContent=entry[zh?2:4];
      el('backStop').disabled=n===0;el('backStop').textContent=zh?'上一站':'Back';
      el('nextStop').textContent=n===2?(zh?'完成':'Finish'):(zh?'下一站 →':'Next →');
      el('freeStop').textContent=zh?'自由漫游':'Explore';
      el('routeBox').hidden=false;
    }
    fpControls.addEventListener('unlock',stopTour);
    el('guided').onclick=()=>goStop(0);
    el('backStop').onclick=()=>goStop(currentStop-1);
    el('nextStop').onclick=()=>currentStop===2?fpControls.unlock():goStop(currentStop+1);
    el('freeStop').onclick=()=>{stopTour();enterRoom()};
    el('loading3d').hidden=true;el('guided').disabled=false;
    const initial=stops.findIndex(e=>e[0]===new URLSearchParams(location.search).get('tour'));
    if(initial>=0)goStop(initial);

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
