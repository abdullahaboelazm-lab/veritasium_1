/* ==========================================================================
   Veritasium — An Element of Truth | Interactive Engine
   ========================================================================== */

(function () {
  "use strict";

  // --------------------------------------------------------------------------
  // 1. GLOBAL STATE & ADAPTIVE DEPTH COPY
  // --------------------------------------------------------------------------
  const state = {
    depth: localStorage.getItem("ve_depth") || "fan",
    theme: localStorage.getItem("ve_theme") || "dark",
    watchlist: JSON.parse(localStorage.getItem("ve_watchlist") || "[]"),
    activeLab: "magnus",
    quizIndex: 0,
    quizScore: 0,
    quizAnswered: false,
    quizLastCorrect: false
  };

  const DEPTH_META = {
    kid: {
      badge: "Curious Kid Mode",
      desc: "Fun, crystal-clear stories and everyday analogies designed for young explorers."
    },
    fan: {
      badge: "Science Fan Mode",
      desc: "Balanced curiosity: clear mental models, real experiments, and zero fluff."
    },
    physics: {
      badge: "Deep Physics Mode",
      desc: "Vector mechanics, fluid dynamics, wave propagation, and quantitative equations."
    }
  };

  const ADAPTIVE_COPY = {
    "hero-lead": {
      kid: "Welcome to the ultimate science playground inspired by <strong>Veritasium</strong>! Spin basketballs off giant dams, race wind-powered cars, and see why everyday objects do magical things.",
      fan: "Inspired by Derek Muller’s <strong>Veritasium</strong>, this playground turns counterintuitive physics into hands-on experiments. Don’t just watch science—test your predictions, break your assumptions, and watch the universe surprise you.",
      physics: "An interactive tribute to <strong>Veritasium</strong>: explore Magnus lift (F_M = S(&omega; &times; v)), boundary-layer momentum transfer in downwind-faster-than-the-wind craft, and longitudinal wave propagation in helical springs."
    },
    "magnus-explain": {
      kid: "When you spin a basketball backward while dropping it, the spinning ball drags air around one side and pushes air backward. By Newton's rule of pushing back, the air shoves the ball far forward—like a flying superhero!",
      fan: "A spinning basketball drags a thin boundary layer of air with it. On one side, the spin moves with the airflow, deflecting air backward. By conservation of momentum (and Bernoulli pressure differences), the air pushes the ball sharply forward.",
      physics: "Backspin generates circulation &Gamma; around the sphere, producing a perpendicular Magnus lift force F_M &prop; &rho;(&omega; &times; v). Combined with quadratic drag F_d = &frac12;&rho;C_d A v&sup2;, the trajectory curves dramatically outward from the 126.5 m Gordon Dam."
    },
    "blackbird-explain": {
      kid: "How can a wind car beat the wind? Think of it like squeezing a slippery watermelon seed between your fingers—it shoots out faster than your fingers move! The wheels grab the road to spin a giant fan that pushes air backward.",
      fan: "The Blackbird cart doesn't act like a sailboat pushed from behind. Its wheels harvest energy from the moving ground beneath it and drive the propeller like a fan, pushing air backward to generate thrust even when traveling faster than the tailwind.",
      physics: "The craft exploits the velocity difference between two media (ground and air). Power extracted at the wheels P_w = F_w v_ground drives the propeller at P_p = F_t (v_ground - v_wind). Because v_rel = v_ground - v_wind < v_ground, thrust F_t can exceed wheel drag F_w even at v_ground > v_wind."
    },
    "slinky-explain": {
      kid: "Wait—did the bottom of the Slinky just float in mid-air?! The bottom doesn't know you let go yet! It takes a tiny split-second for the 'we are falling!' message to travel down the coils.",
      fan: "Before release, upward spring tension on the bottom coil exactly cancels gravity. When you let go of the top, the bottom stays completely stationary until the collapsing coils physically reach it—even though the Slinky's center of mass falls immediately at 9.8 m/s².",
      physics: "At equilibrium, T(bottom) = mg. Release sends a longitudinal compression wave downward at finite speed c_wave &prop; &radic;(k/m). Until the wavefront arrives at t = &tau;, the local tension gradient at the bottom end remains unchanged, keeping a_bottom = 0 while a_COM = g."
    },
    "method-sub": {
      kid: "Guessing wrong isn't bad in science—it's actually the fastest way to make your brain level up!",
      fan: "Before launching Veritasium, Derek Muller completed a PhD studying why traditional science videos often fail to teach—and built a better blueprint.",
      physics: "Grounded in physics education research (PER) on conceptual change: addressing pre-existing alternative frameworks outperforms purely expository multimedia instruction."
    }
  };

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("ve_theme", theme);
  }

  function applyDepth(depth) {
    state.depth = depth;
    document.documentElement.setAttribute("data-depth", depth);
    localStorage.setItem("ve_depth", depth);

    document.querySelectorAll(".depth-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.depth === depth);
    });

    document.getElementById("modeBadge").textContent = DEPTH_META[depth].badge;
    document.getElementById("modeDescription").textContent = DEPTH_META[depth].desc;

    document.querySelectorAll("[data-adaptive]").forEach((el) => {
      const key = el.getAttribute("data-adaptive");
      if (ADAPTIVE_COPY[key] && ADAPTIVE_COPY[key][depth]) {
        el.innerHTML = ADAPTIVE_COPY[key][depth];
      }
    });

    // Also live-update quiz explanation if currently revealed
    if (state.quizAnswered && state.quizIndex < QUIZ_QUESTIONS.length) {
      const q = QUIZ_QUESTIONS[state.quizIndex];
      document.getElementById("revealExplanation").innerHTML = q.explain[depth];
    }
  }

  // --------------------------------------------------------------------------
  // 2. HERO PARTICLE CANVAS & 3D VE TILE
  // --------------------------------------------------------------------------
  function initHeroCanvas() {
    const canvas = document.getElementById("heroCanvas");
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    const mouse = { x: -999, y: -999 };
    const particles = [];

    function resize() {
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    }

    window.addEventListener("resize", resize);
    resize();

    const count = 64;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.55,
        vy: (Math.random() - 0.5) * 0.55,
        r: Math.random() * 2 + 1.2
      });
    }

    document.getElementById("hero").addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    });

    document.getElementById("hero").addEventListener("mouseleave", () => {
      mouse.x = -999;
      mouse.y = -999;
    });

    function animate() {
      ctx.clearRect(0, 0, width, height);
      const isLight = state.theme === "light";
      const dotColor = isLight ? "rgba(2, 132, 199, 0.55)" : "rgba(56, 189, 248, 0.65)";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dxm = p.x - mouse.x;
        const dym = p.y - mouse.y;
        const distM = Math.hypot(dxm, dym);
        if (distM < 120 && distM > 1) {
          p.vx += (dxm / distM) * 0.08;
          p.vy += (dym / distM) * 0.08;
        }

        p.vx *= 0.992;
        p.vy *= 0.992;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = dotColor;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 125) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = isLight
              ? `rgba(2, 132, 199, ${(1 - d / 125) * 0.22})`
              : `rgba(56, 189, 248, ${(1 - d / 125) * 0.25})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(animate);
    }

    animate();
  }

  function initVeTile() {
    const stage = document.getElementById("tileStage");
    const card = document.getElementById("veCard");
    let flipped = false;

    function toggleFlip() {
      flipped = !flipped;
      card.classList.toggle("is-flipped", flipped);
      card.style.transform = flipped ? "rotateY(180deg)" : "";
    }

    card.addEventListener("click", toggleFlip);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFlip();
      }
    });

    stage.addEventListener("mousemove", (e) => {
      if (flipped) return;
      const rect = stage.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `rotateY(${x * 22}deg) rotateX(${-y * 22}deg)`;
    });

    stage.addEventListener("mouseleave", () => {
      if (!flipped) card.style.transform = "";
    });
  }

  // --------------------------------------------------------------------------
  // 3. PHYSICS LAB 1: MAGNUS EFFECT (GORDON DAM DROP)
  // --------------------------------------------------------------------------
  function drawArrow(ctx, x1, y1, x2, y2, color) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 3) return;
    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 9 * Math.cos(angle - 0.4), y2 - 9 * Math.sin(angle - 0.4));
    ctx.lineTo(x2 - 9 * Math.cos(angle + 0.4), y2 - 9 * Math.sin(angle + 0.4));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function initMagnusLab() {
    const canvas = document.getElementById("magnusCanvas");
    const ctx = canvas.getContext("2d");
    const spinSlider = document.getElementById("spinSlider");
    const windSlider = document.getElementById("damWindSlider");
    const spinVal = document.getElementById("spinVal");
    const windVal = document.getElementById("damWindVal");
    const vectorsChk = document.getElementById("magnusVectors");
    const slowMoChk = document.getElementById("magnusSlowMo");

    const DAM_HEIGHT = 126.5; // meters
    const SCALE = 2.85; // px per meter
    const ORIGIN_X = 115;
    const ORIGIN_Y = 55;
    const WATER_Y = ORIGIN_Y + DAM_HEIGHT * SCALE;

    let ball = resetBall();
    let trail = [];
    let running = false;
    let lastTime = 0;

    function resetBall() {
      return {
        x: 0,
        y: 0,
        vx: 1.5,
        vy: 0,
        angle: 0,
        splash: false,
        fxM: 0,
        fyM: 0,
        fxD: 0,
        fyD: 0
      };
    }

    function updateReadouts() {
      const h = Math.max(0, DAM_HEIGHT - ball.y);
      document.getElementById("magnusHeight").textContent = `${h.toFixed(1)} m`;
      document.getElementById("magnusDrift").textContent = `${ball.x.toFixed(1)} m`;
      document.getElementById("magnusSpeed").textContent = `${Math.hypot(ball.vx, ball.vy).toFixed(1)} m/s`;
    }

    spinSlider.addEventListener("input", () => {
      spinVal.textContent = `${spinSlider.value} RPM`;
    });

    windSlider.addEventListener("input", () => {
      windVal.textContent = `${windSlider.value} m/s`;
    });

    document.getElementById("magnusDropBtn").addEventListener("click", () => {
      ball = resetBall();
      trail = [];
      running = true;
      lastTime = performance.now();
    });

    document.getElementById("magnusResetBtn").addEventListener("click", () => {
      running = false;
      ball = resetBall();
      trail = [];
      updateReadouts();
    });

    function step(dt) {
      const rpm = Number(spinSlider.value);
      const omega = (rpm * 2 * Math.PI) / 60; // rad/s backspin
      const wind = Number(windSlider.value);

      const g = 9.81;
      const mass = 0.62;
      const dragCoeff = 0.016;
      const magnusCoeff = 0.0046;

      const vRelX = ball.vx - wind;
      const vRelY = ball.vy;
      const vRel = Math.hypot(vRelX, vRelY);

      const fDragX = -dragCoeff * vRel * vRelX;
      const fDragY = -dragCoeff * vRel * vRelY;

      // Backspin creates forward (+x) and upward (-y) Magnus lift as ball falls (+y)
      const fMagX = magnusCoeff * omega * vRelY;
      const fMagY = -magnusCoeff * omega * vRelX;

      const ax = (fDragX + fMagX) / mass;
      const ay = g + (fDragY + fMagY) / mass;

      ball.vx += ax * dt;
      ball.vy += ay * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.angle -= omega * dt * 0.25;

      ball.fxM = fMagX;
      ball.fyM = fMagY;
      ball.fxD = fDragX;
      ball.fyD = fDragY;

      trail.push({ x: ball.x, y: ball.y });
      if (trail.length > 400) trail.shift();

      if (ball.y >= DAM_HEIGHT) {
        ball.y = DAM_HEIGHT;
        ball.splash = true;
        running = false;
      }
      updateReadouts();
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
      sky.addColorStop(0, "#09142b");
      sky.addColorStop(1, "#12264a");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, canvas.width, WATER_Y);

      // Distance grid lines
      ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
      ctx.lineWidth = 1;
      ctx.font = "11px monospace";
      ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
      for (let m = 20; m <= 200; m += 40) {
        const gx = ORIGIN_X + m * SCALE;
        if (gx < canvas.width - 15) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, WATER_Y);
          ctx.stroke();
          ctx.fillText(`${m}m`, gx + 4, 18);
        }
      }

      // Gordon Dam Wall
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.moveTo(0, ORIGIN_Y);
      ctx.lineTo(ORIGIN_X - 8, ORIGIN_Y);
      ctx.quadraticCurveTo(ORIGIN_X - 24, ORIGIN_Y + 180, ORIGIN_X - 42, WATER_Y);
      ctx.lineTo(0, WATER_Y);
      ctx.closePath();
      ctx.fill();

      // Dam rim highlight
      ctx.fillStyle = "#64748b";
      ctx.fillRect(0, ORIGIN_Y - 5, ORIGIN_X - 6, 6);

      // Water surface
      const waterGrad = ctx.createLinearGradient(0, WATER_Y, 0, canvas.height);
      waterGrad.addColorStop(0, "#0284c7");
      waterGrad.addColorStop(1, "#082f49");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, WATER_Y, canvas.width, canvas.height - WATER_Y);

      // Trajectory trail
      if (trail.length > 1) {
        ctx.beginPath();
        trail.forEach((pt, idx) => {
          const px = ORIGIN_X + pt.x * SCALE;
          const py = ORIGIN_Y + pt.y * SCALE;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = "rgba(56, 189, 248, 0.8)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Basketball
      const bx = Math.min(canvas.width - 18, ORIGIN_X + ball.x * SCALE);
      const by = ORIGIN_Y + ball.y * SCALE;

      // Force Vectors
      if (vectorsChk.checked) {
        drawArrow(ctx, bx, by, bx, by + 34, "#f87171"); // Gravity
        if (running || ball.splash) {
          drawArrow(ctx, bx, by, bx + ball.fxM * 3.8, by + ball.fyM * 3.8, "#38bdf8"); // Magnus
          drawArrow(ctx, bx, by, bx + ball.fxD * 3.8, by + ball.fyD * 3.8, "#fbbf24"); // Drag
        }
      }

      // Draw ball
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ball.angle);
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fillStyle = "#f97316";
      ctx.fill();
      ctx.strokeStyle = "#431407";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.restore();

      // Splash rings
      if (ball.splash) {
        ctx.strokeStyle = "rgba(224, 242, 254, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(bx, WATER_Y + 2, 24, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function loop(now) {
      if (running) {
        const rawDt = Math.min(0.04, (now - lastTime) / 1000);
        lastTime = now;
        const speedMult = slowMoChk.checked ? 0.35 : 1.0;
        step(rawDt * speedMult);
      }
      draw();
      requestAnimationFrame(loop);
    }

    updateReadouts();
    requestAnimationFrame(loop);
  }

  // --------------------------------------------------------------------------
  // 4. PHYSICS LAB 2: DOWNWIND FASTER THAN THE WIND (BLACKBIRD)
  // --------------------------------------------------------------------------
  function initBlackbirdLab() {
    const canvas = document.getElementById("blackbirdCanvas");
    const ctx = canvas.getContext("2d");
    const windSlider = document.getElementById("bbWindSlider");
    const pitchSlider = document.getElementById("bbPitchSlider");
    const vectorsChk = document.getElementById("bbVectors");
    const betBanner = document.getElementById("betBanner");

    let running = false;
    let cartSpeed = 0;
    let roadOffset = 0;
    let propAngle = 0;
    let wheelAngle = 0;
    let lastTime = 0;

    const streamlines = Array.from({ length: 18 }, () => ({
      x: Math.random() * canvas.width,
      y: 45 + Math.random() * 255,
      len: 35 + Math.random() * 55
    }));

    function syncLabels() {
      const wind = Number(windSlider.value);
      document.getElementById("bbWindVal").textContent = `${wind} m/s`;
      document.getElementById("bbPitchVal").textContent = `${pitchSlider.value}%`;
      document.getElementById("bbWindRead").textContent = `${wind.toFixed(1)} m/s`;
      document.getElementById("bbCartRead").textContent = `${cartSpeed.toFixed(1)} m/s`;
      const ratio = cartSpeed / wind;
      document.getElementById("bbRatioRead").textContent = `${ratio.toFixed(2)}× wind`;
      betBanner.classList.toggle("visible", ratio >= 1.05);
    }

    windSlider.addEventListener("input", syncLabels);
    pitchSlider.addEventListener("input", syncLabels);

    document.getElementById("bbStartBtn").addEventListener("click", () => {
      running = true;
      lastTime = performance.now();
    });

    document.getElementById("bbResetBtn").addEventListener("click", () => {
      running = false;
      cartSpeed = 0;
      syncLabels();
    });

    function step(dt) {
      const wind = Number(windSlider.value);
      const eff = Number(pitchSlider.value) / 100; // 0.30 to 0.95

      // Target equilibrium speed scales with efficiency & wind:
      // At eff = 0.85, reaches ~2.1x wind speed (real Blackbird reached 2.8x!)
      const maxRatio = 0.65 + eff * 1.95;
      const targetSpeed = wind * maxRatio;

      // Smooth physically motivated acceleration curve
      const accel = (targetSpeed - cartSpeed) * 0.42;
      cartSpeed = Math.max(0, cartSpeed + accel * dt);

      roadOffset = (roadOffset - cartSpeed * 28 * dt) % 60;
      wheelAngle += cartSpeed * 0.32 * dt * 10;
      propAngle += (0.8 + cartSpeed * 0.55) * dt * 10;

      // Wind streamlines move relative to camera (camera tracks cart)
      const relAirSpeed = wind - cartSpeed;
      streamlines.forEach((s) => {
        s.x += relAirSpeed * 18 * dt;
        if (s.x > canvas.width + 60) s.x = -60;
        if (s.x < -80) s.x = canvas.width + 40;
      });

      syncLabels();
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Desert sky
      const sky = ctx.createLinearGradient(0, 0, 0, 340);
      sky.addColorStop(0, "#0b1429");
      sky.addColorStop(1, "#1e293b");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, canvas.width, 340);

      // Dry lakebed ground
      ctx.fillStyle = "#473b2d";
      ctx.fillRect(0, 340, canvas.width, canvas.height - 340);
      ctx.fillStyle = "#64533e";
      for (let x = roadOffset; x < canvas.width + 60; x += 60) {
        ctx.fillRect(x, 355, 28, 5);
        ctx.fillRect(x + 20, 390, 22, 4);
      }

      // Wind streamlines
      const wind = Number(windSlider.value);
      const relWind = wind - cartSpeed;
      ctx.strokeStyle = relWind >= 0 ? "rgba(52, 211, 153, 0.45)" : "rgba(56, 189, 248, 0.5)";
      ctx.lineWidth = 2;
      streamlines.forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + s.len, s.y);
        ctx.stroke();
      });

      // Blackbird Cart Body
      const cx = 370;
      const groundY = 340;

      // Chassis
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.moveTo(cx - 85, groundY - 22);
      ctx.lineTo(cx + 95, groundY - 18);
      ctx.lineTo(cx + 75, groundY - 40);
      ctx.lineTo(cx - 55, groundY - 46);
      ctx.closePath();
      ctx.fill();

      // Accent stripe
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(cx - 50, groundY - 34, 115, 6);

      // Mast
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - 35, groundY - 44);
      ctx.lineTo(cx - 55, groundY - 175);
      ctx.stroke();

      // Spinning Propeller (3D foreshortened blade projection)
      const hubX = cx - 58;
      const hubY = groundY - 175;
      const bladeLen = 78;
      const bladeSpan = Math.sin(propAngle) * bladeLen;

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hubX, hubY - bladeSpan);
      ctx.lineTo(hubX, hubY + bladeSpan);
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(hubX, hubY, 9, 0, Math.PI * 2);
      ctx.fill();

      // Wheels
      [cx - 55, cx + 65].forEach((wx) => {
        const wy = groundY - 18;
        ctx.beginPath();
        ctx.arc(wx, wy, 18, 0, Math.PI * 2);
        ctx.fillStyle = "#0f172a";
        ctx.fill();
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Spoke
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.cos(wheelAngle) * 14, wy + Math.sin(wheelAngle) * 14);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      });

      // Force Vectors
      if (vectorsChk.checked) {
        const thrustLen = Math.min(115, 22 + cartSpeed * 5.2);
        drawArrow(ctx, hubX, hubY, hubX + thrustLen, hubY, "#38bdf8");
        drawArrow(ctx, cx - 55, groundY - 10, cx - 55 - thrustLen * 0.55, groundY - 10, "#fbbf24");

        // Relative wind indicator at top-left
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "12px monospace";
        const dirText = relWind >= 0 ? "TAILWIND AT CART (+)" : "HEADWIND AT CART (-)";
        ctx.fillText(`Relative Wind: ${relWind.toFixed(1)} m/s | ${dirText}`, 18, 28);
      }
    }

    function loop(now) {
      if (running) {
        const dt = Math.min(0.04, (now - lastTime) / 1000);
        lastTime = now;
        step(dt);
      }
      draw();
      requestAnimationFrame(loop);
    }

    syncLabels();
    requestAnimationFrame(loop);
  }

  // --------------------------------------------------------------------------
  // 5. PHYSICS LAB 3: FALLING SLINKY PARADOX
  // --------------------------------------------------------------------------
  function initSlinkyLab() {
    const canvas = document.getElementById("slinkyCanvas");
    const ctx = canvas.getContext("2d");
    const stiffSlider = document.getElementById("stiffnessSlider");
    const stiffVal = document.getElementById("stiffnessVal");
    const slowMoChk = document.getElementById("slinkySlowMo");
    const vectorsChk = document.getElementById("slinkyVectors");

    const COILS = 22;
    const TOP_REST_Y = 58;
    const BOT_REST_Y = 300;
    const FLOOR_Y = 425;
    const COMPRESSED_GAP = 3.2;

    let running = false;
    let simTime = 0;
    let topY = TOP_REST_Y;
    let botY = BOT_REST_Y;
    let collapsed = false;
    let fallVel = 0;
    let lastTime = 0;

    const STIFF_LABELS = { 1: "Soft (Longer Hover)", 2: "Medium", 3: "Stiff (Faster Wave)" };

    function resetSlinky() {
      running = false;
      simTime = 0;
      topY = TOP_REST_Y;
      botY = BOT_REST_Y;
      collapsed = false;
      fallVel = 0;
      updateHUD();
    }

    function updateHUD() {
      document.getElementById("slinkyTime").textContent = `${simTime.toFixed(2)} s`;
      let status = "Suspended";
      if (running && !collapsed) status = "HOVERING (0 m/s)";
      else if (running && collapsed) status = "Falling Together";
      else if (botY >= FLOOR_Y - 2) status = "Landed";
      document.getElementById("slinkyState").textContent = status;

      const comDropMeters = (0.5 * 9.81 * simTime * simTime);
      document.getElementById("slinkyCom").textContent = `${Math.min(2.1, comDropMeters).toFixed(2)} m`;
    }

    stiffSlider.addEventListener("input", () => {
      stiffVal.textContent = STIFF_LABELS[stiffSlider.value];
    });

    document.getElementById("slinkyDropBtn").addEventListener("click", () => {
      resetSlinky();
      running = true;
      lastTime = performance.now();
    });

    document.getElementById("slinkyResetBtn").addEventListener("click", resetSlinky);

    function step(dt) {
      simTime += dt;
      const kFactor = Number(stiffSlider.value); // 1, 2, 3
      const collapseAccel = 190 + kFactor * 115; // px/s^2 for top wavefront

      if (!collapsed) {
        topY = TOP_REST_Y + 0.5 * collapseAccel * simTime * simTime;
        const collapsedHeight = COILS * COMPRESSED_GAP;
        if (topY >= botY - collapsedHeight) {
          topY = botY - collapsedHeight;
          collapsed = true;
          // Center of mass has velocity g * t
          fallVel = 185 * simTime;
        }
      } else {
        fallVel += 240 * dt;
        topY += fallVel * dt;
        botY += fallVel * dt;
        if (botY >= FLOOR_Y) {
          const overshoot = botY - FLOOR_Y;
          botY = FLOOR_Y;
          topY -= overshoot;
          running = false;
        }
      }

      updateHUD();
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Studio backdrop
      ctx.fillStyle = "#081020";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Height ruler on left
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
      ctx.font = "11px monospace";
      for (let y = 60; y <= FLOOR_Y; y += 60) {
        ctx.beginPath();
        ctx.moveTo(60, y);
        ctx.lineTo(canvas.width - 40, y);
        ctx.stroke();
        ctx.fillText(`${((FLOOR_Y - y) / 180).toFixed(1)}m`, 14, y + 4);
      }

      // Floor
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, FLOOR_Y, canvas.width, canvas.height - FLOOR_Y);

      // Initial bottom coil dashed reference line
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(52, 211, 153, 0.5)";
      ctx.beginPath();
      ctx.moveTo(220, BOT_REST_Y);
      ctx.lineTo(540, BOT_REST_Y);
      ctx.stroke();
      ctx.fillStyle = "#34d399";
      ctx.fillText("Initial Bottom Coil Level", 548, BOT_REST_Y + 4);
      ctx.restore();

      // Holding hand indicator when not released
      const centerX = 380;
      if (!running && simTime === 0) {
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(centerX - 38, TOP_REST_Y - 18, 76, 14);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "11px sans-serif";
        ctx.fillText("RELEASE CLAMP", centerX - 42, TOP_REST_Y - 24);
      }

      // Draw Slinky Coils
      const span = Math.max(COILS * COMPRESSED_GAP, botY - topY);
      for (let i = 0; i < COILS; i++) {
        const frac = i / (COILS - 1);
        // Slightly denser coils near top when collapsing
        const y = topY + Math.pow(frac, collapsed ? 1 : 0.85) * span;
        ctx.beginPath();
        ctx.ellipse(centerX, y, 42, 7.5, 0, 0, Math.PI * 2);
        ctx.strokeStyle = i === COILS - 1 ? "#34d399" : "#38bdf8";
        ctx.lineWidth = i === COILS - 1 ? 3 : 2.2;
        ctx.stroke();
      }

      // Center of Mass marker (always accelerates downward at g immediately!)
      const comRestY = (TOP_REST_Y + BOT_REST_Y) * 0.52;
      const comY = Math.min(FLOOR_Y - 20, comRestY + 0.5 * 220 * simTime * simTime);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(centerX + 82, comY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "11px monospace";
      ctx.fillText("COM (falls at g)", centerX + 94, comY + 4);

      // Force arrows on bottom coil
      if (vectorsChk.checked) {
        drawArrow(ctx, centerX, botY, centerX, botY + 48, "#f87171"); // Gravity down
        if (!collapsed) {
          drawArrow(ctx, centerX, botY, centerX, botY - 48, "#38bdf8"); // Equal upward tension!
        }
      }
    }

    function loop(now) {
      if (running) {
        const rawDt = Math.min(0.04, (now - lastTime) / 1000);
        lastTime = now;
        const speedMult = slowMoChk.checked ? 0.18 : 0.85;
        step(rawDt * speedMult);
      }
      draw();
      requestAnimationFrame(loop);
    }

    resetSlinky();
    requestAnimationFrame(loop);
  }

  // --------------------------------------------------------------------------
  // 6. MISCONCEPTION QUIZ
  // --------------------------------------------------------------------------
  const QUIZ_QUESTIONS = [
    {
      q: "A metal hard drive and a wooden book sit in the same room all day. You touch both—metal feels much colder. Which one actually has a lower temperature?",
      options: [
        "The metal hard drive is several degrees colder.",
        "The wooden book is slightly colder because it traps cool air.",
        "They are at the exact same room temperature.",
        "It depends on the humidity in the room."
      ],
      correct: 2,
      wrongPct: 79,
      explain: {
        kid: "Trick question! Both are the exact same temperature! Metal is just a super-fast heat thief—it sucks warmth out of your hand way faster than wood, so your skin gets tricked into thinking it's colder.",
        fan: "Both objects are in thermal equilibrium with the room—the exact same temperature. Your skin doesn't measure temperature; it measures the rate of heat flow. Metal has high thermal conductivity, pulling heat from your fingers rapidly.",
        physics: "By the Zeroth Law of Thermodynamics, both reach T_room. Perceived coldness scales with thermal effusivity e = &radic;(k&rho;c_p). Metals possess orders-of-magnitude higher conductivity k than wood, creating a steep heat flux q = -k&nabla;T out of the skin."
      }
    },
    {
      q: "You hold a stretched Slinky by its top coil and let go. What happens to the bottom coil in the first fraction of a second?",
      options: [
        "It immediately drops downward with the rest of the Slinky.",
        "It jumps slightly upward before falling.",
        "It hovers motionless in mid-air until the top coils crash into it.",
        "It falls faster than the top coil."
      ],
      correct: 2,
      wrongPct: 84,
      explain: {
        kid: "It literally floats like a cartoon character! Until the falling top coils bump all the way down to it, the bottom coil still feels the spring pulling it up just as hard as gravity pulls it down.",
        fan: "The bottom coil stays completely suspended until the compression wave from the top reaches it. Until that mechanical signal arrives, upward spring tension still perfectly balances downward gravity.",
        physics: "Information propagates down the spring at finite wave velocity. For t < &tau;_wave, the tension T at the bottom boundary remains mg, yielding net force F_net = mg - T = 0 while the center of mass accelerates at g."
      }
    },
    {
      q: "Can a purely wind-powered vehicle with no engine or battery travel directly downwind faster than the wind itself?",
      options: [
        "No—that violates conservation of energy.",
        "Yes—by using the wheels to spin a propeller that pushes air backward.",
        "Only briefly while coasting downhill.",
        "Only if the wind suddenly gusts and then stops."
      ],
      correct: 1,
      wrongPct: 88,
      explain: {
        kid: "Yes! It actually won Derek a $10,000 physics bet! The car uses the moving road under its wheels to spin a giant fan that blows air backward, pushing itself even faster than the breeze.",
        fan: "Yes! Instead of being pushed like a sail, the Blackbird uses rolling wheels to drive its propeller as a fan. Because the craft bridges two moving frames (ground and air), it harvests energy from the speed difference between them.",
        physics: "Energy conservation holds because the cart slows a large mass of air relative to the ground. Power extracted at wheels P_w = F_w v exceeds power needed for thrust P_t = F_t (v - v_w) whenever drivetrain efficiency &eta; > (v - v_w) / v."
      }
    },
    {
      q: "Imagine a battery, a switch, and a lightbulb 1 meter away—connected by wires looping 300,000 km out and back (1 light-second each way). How soon after flipping the switch does the bulb start to light?",
      options: [
        "After 2 full seconds (round trip of light).",
        "After 1 full second (distance to the far end).",
        "Almost instantly—in about 1/c seconds (~3.3 nanoseconds).",
        "After several minutes, because electrons drift slowly."
      ],
      correct: 2,
      wrongPct: 91,
      explain: {
        kid: "Almost instantly! Electricity's energy doesn't actually squeeze through the inside of wires like water in a hose—it travels through the invisible electric and magnetic field right across the 1-meter gap!",
        fan: "Almost instantly (~3.3 nanoseconds for the initial current)! Electrical energy flows through the electromagnetic fields surrounding the wires (described by the Poynting vector), jumping straight across the 1-meter gap to the bulb.",
        physics: "Energy transport in circuits is governed by the Poynting vector S = (1/&mu;_0)(E &times; B). Upon switch closure, an EM wave radiates outward at c, inducing surface currents across the 1 m transverse gap in t &approx; 1 m / c &approx; 3.3 ns."
      }
    },
    {
      q: "Why do astronauts float weightlessly aboard the International Space Station (400 km above Earth)?",
      options: [
        "There is practically zero gravity in space at that altitude.",
        "Earth's magnetic field pushes the station upward.",
        "They are in continuous free-fall around Earth, curving at the same rate Earth curves away.",
        "The station spins rapidly to cancel out gravity."
      ],
      correct: 2,
      wrongPct: 72,
      explain: {
        kid: "Earth's gravity is still super strong up there—almost 90% as strong as on your bedroom floor! Astronauts float because the space station is constantly falling sideways so fast that it keeps missing the Earth.",
        fan: "At 400 km altitude, Earth's gravity is still about 89% as strong as on the surface. Astronauts feel weightless because they and the ISS are falling together in perpetual free-fall while moving sideways at 7.66 km/s.",
        physics: "By g(h) = GM / (R_E + h)&sup2;, gravitational acceleration at h = 400 km is ~8.7 m/s&sup2;. Orbital motion provides centripetal acceleration v&sup2;/r = g(h), leaving zero normal force N = 0 between astronaut and hull."
      }
    }
  ];

  function initQuiz() {
    const qEl = document.getElementById("quizQuestion");
    const optsEl = document.getElementById("quizOptions");
    const revealEl = document.getElementById("quizReveal");
    const nextBtn = document.getElementById("nextQuestionBtn");
    const bodyEl = document.getElementById("quizBody");
    const summaryEl = document.getElementById("quizSummary");

    function renderQuestion() {
      const q = QUIZ_QUESTIONS[state.quizIndex];
      state.quizAnswered = false;
      revealEl.classList.add("hidden");
      document.getElementById("quizCounter").textContent = `Question ${state.quizIndex + 1} of ${QUIZ_QUESTIONS.length}`;
      document.getElementById("quizScoreLive").textContent = `Truth Score: ${state.quizScore}`;
      document.getElementById("quizProgressFill").style.width = `${((state.quizIndex + 1) / QUIZ_QUESTIONS.length) * 100}%`;

      qEl.textContent = q.q;
      optsEl.innerHTML = "";

      q.options.forEach((optText, idx) => {
        const btn = document.createElement("button");
        btn.className = "quiz-opt";
        btn.textContent = optText;
        btn.addEventListener("click", () => handleAnswer(idx));
        optsEl.appendChild(btn);
      });
    }

    function handleAnswer(selectedIdx) {
      if (state.quizAnswered) return;
      state.quizAnswered = true;
      const q = QUIZ_QUESTIONS[state.quizIndex];
      const isRight = selectedIdx === q.correct;
      state.quizLastCorrect = isRight;
      if (isRight) state.quizScore++;

      document.getElementById("quizScoreLive").textContent = `Truth Score: ${state.quizScore}`;

      Array.from(optsEl.children).forEach((btn, idx) => {
        btn.disabled = true;
        if (idx === q.correct) btn.classList.add("correct");
        else if (idx === selectedIdx && !isRight) btn.classList.add("wrong");
      });

      const header = document.getElementById("revealHeader");
      header.className = `reveal-header ${isRight ? "is-right" : "is-wrong"}`;
      header.textContent = isRight
        ? "Spot on! Your intuition beat the trap."
        : "Caught by the misconception! (That's where real learning begins.)";

      document.getElementById("streetStatText").textContent = `${q.wrongPct}% of street interviewees missed this`;
      document.getElementById("streetFill").style.width = `${q.wrongPct}%`;
      document.getElementById("revealExplanation").innerHTML = q.explain[state.depth];

      nextBtn.textContent =
        state.quizIndex === QUIZ_QUESTIONS.length - 1 ? "See My Truth Rank →" : "Next Puzzle →";
      revealEl.classList.remove("hidden");
    }

    nextBtn.addEventListener("click", () => {
      if (state.quizIndex < QUIZ_QUESTIONS.length - 1) {
        state.quizIndex++;
        renderQuestion();
      } else {
        showSummary();
      }
    });

    function showSummary() {
      bodyEl.classList.add("hidden");
      summaryEl.classList.remove("hidden");
      const score = state.quizScore;
      let rank = "Curious Skeptic";
      let copy = "You ran straight into some of physics' greatest intuition traps—and now you'll remember the truth forever.";
      if (score === 5) {
        rank = "Periodic Element Master (Ve-42)";
        copy = "5 out of 5! Derek Muller might actually owe you $10,000. Your physical intuition is remarkably sharp.";
      } else if (score >= 3) {
        rank = "Experimental Physicist";
        copy = `You scored ${score} out of 5—beating the vast majority of street interviewees on these tricky puzzles!`;
      }
      document.getElementById("rankBadge").textContent = rank;
      document.getElementById("summaryHeadline").textContent = `Final Truth Score: ${score} / ${QUIZ_QUESTIONS.length}`;
      document.getElementById("summaryCopy").textContent = copy;
    }

    document.getElementById("restartQuizBtn").addEventListener("click", () => {
      state.quizIndex = 0;
      state.quizScore = 0;
      summaryEl.classList.add("hidden");
      bodyEl.classList.remove("hidden");
      renderQuestion();
    });

    renderQuestion();
  }

  // --------------------------------------------------------------------------
  // 7. CURATED EPISODE EXPLORER & WATCHLIST
  // --------------------------------------------------------------------------
  const EPISODES = [
    {
      id: "magnus",
      title: "Backspin Basketball Flies Off Dam",
      cat: "Physics",
      hook: "Drop a basketball 126.5 m off Gordon Dam with backspin and watch the Magnus effect send it soaring across the valley.",
      svg: `<svg viewBox="0 0 320 160"><rect width="320" height="160" fill="#09162e"/><path d="M0 30 L75 30 Q60 95 45 140 L0 140 Z" fill="#334155"/><rect y="135" width="320" height="25" fill="#0284c7"/><path d="M78 32 Q185 52 245 135" stroke="#38bdf8" stroke-width="3" stroke-dasharray="6 5" fill="none"/><circle cx="192" cy="76" r="14" fill="#f97316" stroke="#fff" stroke-width="2"/></svg>`
    },
    {
      id: "blackbird",
      title: "Risking My Life To Settle A Physics Debate",
      cat: "Physics",
      hook: "Can a wind-powered land yacht really travel directly downwind faster than the wind—and win a $10,000 bet?",
      svg: `<svg viewBox="0 0 320 160"><rect width="320" height="160" fill="#0f172a"/><rect y="122" width="320" height="38" fill="#473b2d"/><line x1="25" y1="45" x2="110" y2="45" stroke="#34d399" stroke-width="2.5"/><line x1="180" y1="70" x2="290" y2="70" stroke="#34d399" stroke-width="2.5"/><polygon points="115,112 225,112 210,95 130,92" fill="#e2e8f0"/><line x1="145" y1="94" x2="135" y2="34" stroke="#cbd5e1" stroke-width="5"/><line x1="135" y1="12" x2="135" y2="62" stroke="#38bdf8" stroke-width="6" stroke-linecap="round"/><circle cx="135" cy="116" r="10" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/><circle cx="205" cy="116" r="10" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/></svg>`
    },
    {
      id: "blue-led",
      title: "Why It Was Almost Impossible to Make the Blue LED",
      cat: "Engineering",
      hook: "The astonishing story of Shuji Nakamura defying corporate orders to unlock white LEDs and modern screens.",
      svg: `<svg viewBox="0 0 320 160"><defs><radialGradient id="gLed"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#071022" stop-opacity="0"/></radialGradient></defs><rect width="320" height="160" fill="#071022"/><circle cx="160" cy="68" r="68" fill="url(#gLed)"/><path d="M136 95 L136 58 A24 24 0 0 1 184 58 L184 95 Z" fill="#60a5fa" stroke="#e0f2fe" stroke-width="2"/><line x1="150" y1="95" x2="150" y2="142" stroke="#94a3b8" stroke-width="4"/><line x1="170" y1="95" x2="170" y2="132" stroke="#94a3b8" stroke-width="4"/></svg>`
    },
    {
      id: "enigma",
      title: "The Flaw That Cracked the Enigma Machine",
      cat: "Engineering",
      hook: "Inside the mechanical rotors, plugboard combinations, and tiny mathematical oversight that changed WWII.",
      svg: `<svg viewBox="0 0 320 160"><rect width="320" height="160" fill="#111827"/><circle cx="95" cy="80" r="36" fill="none" stroke="#fbbf24" stroke-width="5" stroke-dasharray="10 6"/><circle cx="165" cy="80" r="36" fill="none" stroke="#38bdf8" stroke-width="5" stroke-dasharray="10 6"/><circle cx="235" cy="80" r="36" fill="none" stroke="#a78bfa" stroke-width="5" stroke-dasharray="10 6"/><text x="160" y="144" text-anchor="middle" fill="#94a3b8" font-family="monospace" font-size="12">158,962,555,217,826,360,000</text></svg>`
    },
    {
      id: "collatz",
      title: "The Simplest Math Problem No One Can Solve",
      cat: "Math & Logic",
      hook: "Pick any number: if even divide by 2, if odd multiply by 3 and add 1. Why does every tested number fall into 4-2-1?",
      svg: `<svg viewBox="0 0 320 160"><rect width="320" height="160" fill="#0b1120"/><path d="M40 135 Q110 120 140 85 T220 45 T280 28" stroke="#818cf8" stroke-width="3" fill="none"/><path d="M140 85 Q175 110 245 100" stroke="#38bdf8" stroke-width="2.5" fill="none"/><circle cx="40" cy="135" r="7" fill="#34d399"/><circle cx="140" cy="85" r="6" fill="#38bdf8"/><circle cx="220" cy="45" r="6" fill="#818cf8"/><text x="20" y="34" fill="#cbd5e1" font-family="monospace" font-size="18" font-weight="bold">3n + 1</text></svg>`
    },
    {
      id: "pfas",
      title: "How One Company Secretly Poisoned The Planet",
      cat: "Investigative",
      hook: "Award-winning investigative science tracing forever chemicals (PFAS) from non-stick pans into global water supplies.",
      svg: `<svg viewBox="0 0 320 160"><rect width="320" height="160" fill="#0d1526"/><g stroke="#38bdf8" stroke-width="2.5"><line x1="75" y1="80" x2="120" y2="80"/><line x1="120" y1="80" x2="165" y2="80"/><line x1="165" y1="80" x2="210" y2="80"/><line x1="120" y1="80" x2="120" y2="42"/><line x1="120" y1="80" x2="120" y2="118"/><line x1="165" y1="80" x2="165" y2="42"/><line x1="165" y1="80" x2="165" y2="118"/></g><circle cx="120" cy="80" r="11" fill="#334155"/><circle cx="165" cy="80" r="11" fill="#334155"/><circle cx="120" cy="42" r="9" fill="#34d399"/><circle cx="165" cy="42" r="9" fill="#34d399"/><circle cx="120" cy="118" r="9" fill="#34d399"/><circle cx="165" cy="118" r="9" fill="#34d399"/><text x="230" y="85" fill="#f87171" font-family="monospace" font-size="15" font-weight="bold">C-F BOND</text></svg>`
    },
    {
      id: "circuit",
      title: "The Big Misconception About Electricity",
      cat: "Physics",
      hook: "Energy doesn't travel inside the copper wire—it flows through invisible electromagnetic fields around it.",
      svg: `<svg viewBox="0 0 320 160"><rect width="320" height="160" fill="#091224"/><rect x="40" y="34" width="240" height="92" rx="14" fill="none" stroke="#fbbf24" stroke-width="3"/><circle cx="160" cy="34" r="16" fill="#fef08a"/><ellipse cx="160" cy="80" rx="55" ry="26" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 4"/><text x="160" y="84" text-anchor="middle" fill="#38bdf8" font-family="monospace" font-size="11">POYNTING FIELD</text></svg>`
    },
    {
      id: "blackhole",
      title: "How to Understand the Image of a Black Hole",
      cat: "Space",
      hook: "Why gravitational lensing bends light from behind a black hole so you can see both sides of its glowing disk at once.",
      svg: `<svg viewBox="0 0 320 160"><defs><radialGradient id="bh"><stop offset="35%" stop-color="#000"/><stop offset="56%" stop-color="#f97316"/><stop offset="78%" stop-color="#fbbf24" stop-opacity="0.45"/><stop offset="100%" stop-color="#050814" stop-opacity="0"/></radialGradient></defs><rect width="320" height="160" fill="#050814"/><circle cx="160" cy="80" r="66" fill="url(#bh)"/><ellipse cx="160" cy="80" rx="95" ry="18" fill="none" stroke="#fbbf24" stroke-width="4" opacity="0.8"/><circle cx="160" cy="80" r="28" fill="#000"/></svg>`
    },
    {
      id: "slinky",
      title: "Does a Falling Slinky Defy Gravity?",
      cat: "Physics",
      hook: "High-speed cameras capture the bottom of a dropped Slinky floating completely still until the top coils arrive.",
      svg: `<svg viewBox="0 0 320 160"><rect width="320" height="160" fill="#081122"/><g fill="none" stroke="#38bdf8" stroke-width="2.5"><ellipse cx="160" cy="32" rx="34" ry="7"/><ellipse cx="160" cy="48" rx="34" ry="7"/><ellipse cx="160" cy="68" rx="34" ry="7"/><ellipse cx="160" cy="92" rx="34" ry="7"/><ellipse cx="160" cy="120" rx="34" ry="7" stroke="#34d399"/></g><line x1="85" y1="120" x2="235" y2="120" stroke="#34d399" stroke-dasharray="4 4"/></svg>`
    },
    {
      id: "gametheory",
      title: "What Game Theory Reveals About Life & Trust",
      cat: "Math & Logic",
      hook: "Why 'Tit-for-Tat'—being nice, forgiving, yet retaliatory—dominates Axelrod's Prisoner's Dilemma tournaments.",
      svg: `<svg viewBox="0 0 320 160"><rect width="320" height="160" fill="#0c1324"/><rect x="85" y="25" width="70" height="50" fill="#1e3a5f" stroke="#38bdf8"/><rect x="165" y="25" width="70" height="50" fill="#1e293b" stroke="#475569"/><rect x="85" y="85" width="70" height="50" fill="#1e293b" stroke="#475569"/><rect x="165" y="85" width="70" height="50" fill="#3b1d2a" stroke="#f87171"/><text x="120" y="55" text-anchor="middle" fill="#34d399" font-family="monospace" font-size="14" font-weight="bold">3, 3</text><text x="200" y="115" text-anchor="middle" fill="#f87171" font-family="monospace" font-size="14" font-weight="bold">1, 1</text></svg>`
    }
  ];

  function initEpisodes() {
    const grid = document.getElementById("episodesGrid");
    const searchInput = document.getElementById("episodeSearch");
    const filterBtns = document.querySelectorAll("#categoryFilters .pill");
    let activeCat = "All";

    function saveWatchlist() {
      localStorage.setItem("ve_watchlist", JSON.stringify(state.watchlist));
      renderWatchlist();
      renderEpisodes();
    }

    function toggleWatchlist(id) {
      if (state.watchlist.includes(id)) {
        state.watchlist = state.watchlist.filter((x) => x !== id);
      } else {
        state.watchlist.push(id);
      }
      saveWatchlist();
    }
    const shareBtn = document.getElementById("shareScoreBtn");
shareBtn.addEventListener("click", () => {
  const rank = document.getElementById("rankBadge").textContent;
  const text = `I scored ${state.quizScore}/${QUIZ_QUESTIONS.length} (${rank}) on the Veritasium Misconception Challenge!`;
  navigator.clipboard.writeText(text).then(() => {
    shareBtn.textContent = "Copied!";
    setTimeout(() => { shareBtn.textContent = "Copy My Score"; }, 2000);
  });
});

    function renderWatchlist() {
      const countEl = document.getElementById("watchlistCount");
      const listEl = document.getElementById("watchlistItems");
      countEl.textContent = state.watchlist.length;

      if (state.watchlist.length === 0) {
        listEl.innerHTML = `<p style="color:var(--text-muted);font-size:0.9rem;">Your Watchlist is empty. Click <strong>+ Watchlist</strong> on any episode card to save it here!</p>`;
        return;
      }

      listEl.innerHTML = "";
      state.watchlist.forEach((id) => {
        const ep = EPISODES.find((e) => e.id === id);
        if (!ep) return;
        const item = document.createElement("div");
        item.className = "drawer-item";
        const ytQuery = encodeURIComponent(`Veritasium ${ep.title}`);
        item.innerHTML = `
          <div>
            <strong>${ep.title}</strong>
            <small>${ep.cat} &bull; <a href="https://www.youtube.com/results?search_query=${ytQuery}" target="_blank" rel="noopener noreferrer" style="color:var(--accent)">Watch on YouTube &nearr;</a></small>
          </div>
          <button class="remove-btn" aria-label="Remove from watchlist">&times;</button>
        `;
        item.querySelector(".remove-btn").addEventListener("click", () => toggleWatchlist(id));
        listEl.appendChild(item);
      });
    }

    function renderEpisodes() {
      const q = searchInput.value.trim().toLowerCase();
      const filtered = EPISODES.filter((ep) => {
        const matchCat = activeCat === "All" || ep.cat === activeCat;
        const matchText =
          !q ||
          ep.title.toLowerCase().includes(q) ||
          ep.hook.toLowerCase().includes(q) ||
          ep.cat.toLowerCase().includes(q);
        return matchCat && matchText;
      });

      grid.innerHTML = "";
      if (filtered.length === 0) {
        grid.innerHTML = `<p style="color:var(--text-muted);grid-column:1/-1;text-align:center;">No episodes matched "${searchInput.value}". Try another science keyword!</p>`;
        return;
      }

      filtered.forEach((ep) => {
        const saved = state.watchlist.includes(ep.id);
        const ytQuery = encodeURIComponent(`Veritasium ${ep.title}`);
        const card = document.createElement("article");
        card.className = "ep-card";
        card.innerHTML = `
          <div class="ep-thumb">
            ${ep.svg}
            <span class="ep-cat-badge">${ep.cat}</span>
          </div>
          <div class="ep-body">
            <h3 class="ep-title">${ep.title}</h3>
            <p class="ep-hook">${ep.hook}</p>
            <div class="ep-footer">
              <a class="ep-link" href="https://www.youtube.com/results?search_query=${ytQuery}" target="_blank" rel="noopener noreferrer">Find on YouTube &nearr;</a>
              <button class="watchlist-btn ${saved ? "saved" : ""}">${saved ? "✓ Saved" : "+ Watchlist"}</button>
            </div>
          </div>
        `;
        card.querySelector(".watchlist-btn").addEventListener("click", () => toggleWatchlist(ep.id));
        grid.appendChild(card);
      });
    }

    searchInput.addEventListener("input", renderEpisodes);
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCat = btn.dataset.cat;
        filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
        renderEpisodes();
      });
    });
  document.getElementById("randomEpBtn").addEventListener("click", () => {
  const pick = EPISODES[Math.floor(Math.random() * EPISODES.length)];
  activeCat = "All";
  filterBtns.forEach((b) => b.classList.toggle("active", b.dataset.cat === "All"));
  searchInput.value = pick.title;
  renderEpisodes();
});
    // Drawer controls
    const drawer = document.getElementById("watchlistDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    function setDrawer(open) {
      drawer.classList.toggle("open", open);
      backdrop.classList.toggle("hidden", !open);
    }

    document.getElementById("watchlistToggle").addEventListener("click", () => setDrawer(true));
    document.getElementById("closeDrawerBtn").addEventListener("click", () => setDrawer(false));
    backdrop.addEventListener("click", () => setDrawer(false));
    document.getElementById("clearWatchlistBtn").addEventListener("click", () => {
      state.watchlist = [];
      saveWatchlist();
    });

    renderWatchlist();
    renderEpisodes();
  }

  // --------------------------------------------------------------------------
  // 8. LAB TAB SWITCHING & INITIALIZATION
  // --------------------------------------------------------------------------
  function initLabTabs() {
    const tabs = document.querySelectorAll(".lab-tab");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.lab;
        state.activeLab = target;
        tabs.forEach((t) => {
          const isMatch = t === tab;
          t.classList.toggle("active", isMatch);
          t.setAttribute("aria-selected", String(isMatch));
        });
        document.querySelectorAll(".lab-panel").forEach((panel) => {
          panel.classList.toggle("active", panel.id === `lab-${target}`);
        });
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(state.theme);
    applyDepth(state.depth);

    document.getElementById("themeToggle").addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    document.querySelectorAll(".depth-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyDepth(btn.dataset.depth));
    });

    initHeroCanvas();
    initVeTile();
    initLabTabs();
    initMagnusLab();
    initBlackbirdLab();
    initSlinkyLab();
    initQuiz();
    initEpisodes();
    const FACTS = [
  "A single teaspoon of neutron star matter would weigh roughly 6 billion tons on Earth.",
  "You can never measure the one-way speed of light—only the round-trip average.",
  "Trees get almost all of their solid mass from carbon dioxide in the air, not from the soil.",
  "Bananas are slightly radioactive because they naturally contain potassium-40."
];
let factIdx = 0;
document.getElementById("nextFactBtn").addEventListener("click", () => {
  factIdx = (factIdx + 1) % FACTS.length;
  document.getElementById("factText").textContent = FACTS[factIdx];
});
  });
})();
