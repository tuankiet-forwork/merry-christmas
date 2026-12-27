/* ==========================================================================
   CẤU HÌNH NHANH (Dễ dàng thay đổi ảnh, chữ, lời chúc, nhạc nền tại đây)
   ========================================================================== */
const CONFIG = {
  // Tiêu đề phát sáng bên phải cây thông & đầu thiệp
  title: 'Merry Christmas',

  // Các câu ngắn chạy gõ máy luân phiên dưới tiêu đề
  subtitles: [
    'Merry Christmas 🎄',
    'Giáng sinh an lành ✨',
    'Chúc em luôn hạnh phúc 💕',
    'Mãi bên nhau em nhé ❄️',
  ],

  // Nội dung bức thư khi chạm vào ngôi sao (giống hệt video)
  letterParagraphs: [
    { text: 'Gửi Em,', isSignature: false },
    {
      text: 'Giáng sinh năm nay anh không ước gì nhiều, chỉ ước được ở cạnh em, ăn gà luộc cùng em và nằm ôm em trong cái chăn dày bịch.',
      isSignature: false,
    },
    {
      text: 'Cảm ơn em vì đã là món quà tuyệt vời nhất của anh. Merry Christmas!',
      isSignature: false,
    },
    { text: 'Anh yêu em ♥', isSignature: true },
  ],

  // 6 ảnh Polaroid bay quanh cây thông (đã được crop vuông chuẩn bố cục)
  orbitPhotos: [
    'assets/photos/photo5.jpg',
    'assets/photos/photo2.jpg',
    'assets/photos/photo3.jpg',
    'assets/photos/photo6.jpg',
    'assets/photos/photo1.jpg',
    'assets/photos/photo4.jpg',
  ],

  // 2 ảnh Polaroid dán băng keo ở 2 góc trên của tấm thiệp
  cardLeftPhoto: 'assets/photos/photo5.jpg',
  cardRightPhoto: 'assets/photos/photo3.jpg',
};

/* ==========================================================================
   DOM References
   ========================================================================== */
const canvas = document.getElementById('scene-canvas');
const ctx = canvas.getContext('2d');
const starHotspot = document.getElementById('star-hotspot');
const starPrompt = document.getElementById('star-prompt');
const polaroidsLayer = document.getElementById('polaroids-layer');
const heroTitleGroup = document.getElementById('hero-title-group');
const heroTitleEl = document.getElementById('hero-title');
const heroSubtitleEl = document.getElementById('hero-subtitle');

const fullscreenBtn = document.getElementById('fullscreen-btn');
const fsIconExpand = document.getElementById('fs-icon-expand');
const fsIconCompress = document.getElementById('fs-icon-compress');

const musicBtn = document.getElementById('music-btn');
const musicLabel = document.getElementById('music-label');
const bgMusic = document.getElementById('bg-music');

const letterModal = document.getElementById('letter-modal');
const letterBackdrop = document.getElementById('letter-backdrop');
const letterCloseBtn = document.getElementById('letter-close-btn');
const letterHeadingEl = document.getElementById('letter-heading');
const letterBodyEl = document.getElementById('letter-body');
const cardPhotoLeft = document.getElementById('card-photo-left');
const cardPhotoRight = document.getElementById('card-photo-right');

const photoLightbox = document.getElementById('photo-lightbox');
const lightboxImg = document.getElementById('lightbox-img');

// Helper to resolve assets cleanly whether running raw files OR bundled single-file / app.bundle.js!
const EMBEDDED = window.__EMBEDDED_ASSETS__ || null;

function resolvePhotoSrc(path) {
  if (EMBEDDED && EMBEDDED.photos && EMBEDDED.photos[path]) {
    return EMBEDDED.photos[path];
  }
  return path;
}

function hydrateEmbeddedAudio() {
  if (EMBEDDED && EMBEDDED.musicBase64) {
    try {
      const bin = atob(EMBEDDED.musicBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'audio/mpeg' });
      bgMusic.src = URL.createObjectURL(blob);
    } catch (_) {
      bgMusic.src = 'data:audio/mpeg;base64,' + EMBEDDED.musicBase64;
    }
  }
}

// Apply configured headings, corner photos & embedded audio if present
heroTitleEl.textContent = CONFIG.title;
letterHeadingEl.textContent = CONFIG.title;
cardPhotoLeft.src = resolvePhotoSrc(CONFIG.cardLeftPhoto);
cardPhotoRight.src = resolvePhotoSrc(CONFIG.cardRightPhoto);
hydrateEmbeddedAudio();

/* ==========================================================================
   Offscreen Pre-Rendered Glow & Snowflake Sprites (60 FPS silky performance)
   ========================================================================== */
function createGlowSprite(size, innerRGBA, midRGBA, outerRGBA) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerRGBA);
  grad.addColorStop(0.28, midRGBA);
  grad.addColorStop(0.62, outerRGBA);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

function createSnowflakeSprite(size, variant = 0) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.42;

  g.save();
  g.translate(cx, cy);
  g.strokeStyle = 'rgba(246, 253, 255, 0.95)';
  g.shadowColor = 'rgba(180, 245, 225, 0.72)';
  g.shadowBlur = size * 0.08;
  g.lineCap = 'round';
  g.lineWidth = Math.max(1, size * 0.028);

  const arms = 6;
  for (let i = 0; i < arms; i++) {
    g.save();
    g.rotate((i * Math.PI * 2) / arms);

    // Main crystal spoke
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    g.stroke();

    // Inner V-branch
    const b1 = r * 0.44;
    const len1 = r * (variant === 1 ? 0.28 : 0.22);
    g.beginPath();
    g.moveTo(0, -b1);
    g.lineTo(-len1 * 0.72, -b1 - len1 * 0.65);
    g.moveTo(0, -b1);
    g.lineTo(len1 * 0.72, -b1 - len1 * 0.65);
    g.stroke();

    // Outer V-branch
    const b2 = r * 0.72;
    const len2 = r * (variant === 2 ? 0.24 : 0.18);
    g.beginPath();
    g.moveTo(0, -b2);
    g.lineTo(-len2 * 0.72, -b2 - len2 * 0.65);
    g.moveTo(0, -b2);
    g.lineTo(len2 * 0.72, -b2 - len2 * 0.65);
    g.stroke();

    g.restore();
  }
  g.restore();
  return c;
}

const SPRITES = {
  snowWhite: createGlowSprite(
    64,
    'rgba(255, 255, 255, 1)',
    'rgba(226, 255, 242, 0.76)',
    'rgba(128, 242, 186, 0.16)'
  ),
  pineBright: createGlowSprite(
    64,
    'rgba(196, 255, 222, 0.96)',
    'rgba(48, 224, 126, 0.66)',
    'rgba(14, 134, 68, 0.14)'
  ),
  pineDeep: createGlowSprite(
    64,
    'rgba(124, 240, 174, 0.9)',
    'rgba(24, 168, 86, 0.56)',
    'rgba(8, 90, 44, 0.11)'
  ),
  xmasRed: createGlowSprite(
    64,
    'rgba(255, 224, 230, 1)',
    'rgba(255, 46, 72, 0.76)',
    'rgba(188, 12, 36, 0.18)'
  ),
  warmWhite: createGlowSprite(
    64,
    'rgba(255, 255, 252, 1)',
    'rgba(255, 238, 232, 0.76)',
    'rgba(255, 108, 124, 0.18)'
  ),
  snowflakes: [
    createSnowflakeSprite(96, 0),
    createSnowflakeSprite(96, 1),
    createSnowflakeSprite(96, 2),
  ],
};

/* ==========================================================================
   Viewport Layout & 3D Camera Metrics
   ========================================================================== */
let W = window.innerWidth;
let H = window.innerHeight;
let DPR = Math.min(window.devicePixelRatio || 1, 2);

const LAYOUT = {
  treeX: 0,
  treeBaseY: 0,
  treeTopY: 0,
  treeHeight: 0,
  treeBaseRadius: 0,
  orbX: 0,
  orbY: 0,
  polaroidSize: 74,
};

function computeLayout() {
  W = window.innerWidth;
  H = window.innerHeight;
  DPR = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.floor(W * DPR);
  canvas.height = Math.floor(H * DPR);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  const isPortrait = H > W * 1.08;

  if (isPortrait) {
    // Matches the TikTok vertical composition (00:08–00:14) with zero edge clipping
    LAYOUT.treeHeight = Math.min(H * 0.51, W * 1.04);
    LAYOUT.treeBaseRadius = LAYOUT.treeHeight * 0.305;
    LAYOUT.treeX = Math.max(LAYOUT.treeBaseRadius + 16, W * 0.28);
    LAYOUT.treeBaseY = H * 0.80;
    LAYOUT.treeTopY = LAYOUT.treeBaseY - LAYOUT.treeHeight;
    LAYOUT.orbX = Math.min(W * 0.56, LAYOUT.treeX + LAYOUT.treeBaseRadius * 1.24);
    LAYOUT.orbY = LAYOUT.treeBaseY - LAYOUT.treeHeight * 0.05;
    LAYOUT.polaroidSize = Math.max(50, Math.min(66, W * 0.145));

    // Title cleanly on the right side (single crisp glowing line)
    heroTitleGroup.style.left = `${Math.round(W * 0.73)}px`;
    heroTitleGroup.style.top = `${Math.round(LAYOUT.treeTopY + LAYOUT.treeHeight * 0.30)}px`;

    // Prompt pill cleanly to the right of the glowing star with breathing gap
    starPrompt.style.left = `${Math.round(Math.min(W - 114, LAYOUT.treeX + 154))}px`;
    starPrompt.style.top = `${Math.round(LAYOUT.treeTopY + 2)}px`;
  } else {
    // Balanced cinematic widescreen desktop layout
    LAYOUT.treeHeight = Math.min(H * 0.67, W * 0.48);
    LAYOUT.treeBaseRadius = LAYOUT.treeHeight * 0.325;
    LAYOUT.treeX = W * 0.31;
    LAYOUT.treeBaseY = H * 0.84;
    LAYOUT.treeTopY = LAYOUT.treeBaseY - LAYOUT.treeHeight;
    LAYOUT.orbX = LAYOUT.treeX + LAYOUT.treeBaseRadius * 1.32;
    LAYOUT.orbY = LAYOUT.treeBaseY - LAYOUT.treeHeight * 0.04;
    LAYOUT.polaroidSize = Math.max(68, Math.min(90, LAYOUT.treeHeight * 0.155));

    heroTitleGroup.style.left = `${Math.round(W * 0.70)}px`;
    heroTitleGroup.style.top = `${Math.round(LAYOUT.treeTopY + LAYOUT.treeHeight * 0.42)}px`;

    starPrompt.style.left = `${Math.round(LAYOUT.treeX + Math.max(170, Math.min(235, W * 0.21)))}px`;
    starPrompt.style.top = `${Math.round(LAYOUT.treeTopY + 4)}px`;
  }

  starHotspot.style.left = `${LAYOUT.treeX}px`;
  starHotspot.style.top = `${LAYOUT.treeTopY}px`;
  document.documentElement.style.setProperty('--polaroid-size', `${LAYOUT.polaroidSize}px`);
}

/* ==========================================================================
   Procedural Scene Entities
   ========================================================================== */
const treeParticles = [];
const floorParticles = [];
const bgStars = [];
const snowflakes = [];
const fireworks = [];
const cometSparks = [];

function initSceneEntities() {
  treeParticles.length = 0;
  floorParticles.length = 0;
  bgStars.length = 0;
  snowflakes.length = 0;

  // 1) Twinkling deep-sky stars
  for (let i = 0; i < 130; i++) {
    const roll = Math.random();
    let tint = '#f4fffb';
    if (roll < 0.18) tint = '#ffd6dc';
    else if (roll < 0.36) tint = '#b8ffe0';
    bgStars.push({
      x: Math.random(),
      y: Math.random(),
      size: 0.7 + Math.random() * 1.8,
      baseAlpha: 0.16 + Math.random() * 0.52,
      twinkleSpeed: 0.8 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
      tint,
    });
  }

  // 2) Glowing 3D Classic Christmas Tree Particles (Xanh lá - Đỏ - Trắng)
  // Layer A: Lush emerald-pine conical foliage volume (~2450 fine particles)
  const volumeCount = 2450;
  for (let i = 0; i < volumeCount; i++) {
    const u = Math.random();
    const h = 1 - Math.sqrt(1 - u * 0.985);
    const tierWave = 1 + 0.08 * Math.sin(h * Math.PI * 24);
    const maxR = (1 - h * 0.96) * tierWave;
    const radialFill = 0.2 + 0.8 * Math.pow(Math.random(), 0.44);
    const radius = maxR * radialFill;
    const angle = Math.random() * Math.PI * 2;

    const paletteRoll = Math.random();
    let sprite = SPRITES.pineBright;
    if (paletteRoll < 0.48) sprite = SPRITES.pineDeep;
    else if (paletteRoll > 0.86) sprite = SPRITES.snowWhite;

    treeParticles.push({
      h,
      radius,
      angle,
      size: 1.65 + Math.random() * 3.45,
      alpha: 0.32 + Math.random() * 0.56,
      twinkleSpeed: 1.5 + Math.random() * 4.0,
      phase: Math.random() * Math.PI * 2,
      sprite,
      jitterY: (Math.random() - 0.5) * 0.011,
      isRibbon: false,
    });
  }

  // Layer B: Intertwined Snow-White & Ruby-Red Spiral Garland Ribbons (~1280 particles)
  const ribbonCount = 1280;
  const totalTurns = 11.5;
  for (let i = 0; i < ribbonCount; i++) {
    const t = i / ribbonCount;
    const h = Math.pow(t, 0.86) * 0.985;
    const isRedStrand = i % 2 === 1;
    const strand = isRedStrand ? Math.PI : 0;
    const baseAngle = t * Math.PI * 2 * totalTurns + strand;
    const spreadAngle = (Math.random() - 0.5) * 0.22;
    const spreadH = (Math.random() - 0.5) * 0.014;
    const maxR = (1 - h * 0.96) * (0.96 + Math.random() * 0.08);

    treeParticles.push({
      h: Math.max(0, Math.min(0.995, h + spreadH)),
      radius: maxR,
      angle: baseAngle + spreadAngle,
      size: isRedStrand ? 2.5 + Math.random() * 3.8 : 2.3 + Math.random() * 3.6,
      alpha: 0.62 + Math.random() * 0.38,
      twinkleSpeed: 2.0 + Math.random() * 4.5,
      phase: Math.random() * Math.PI * 2,
      sprite: isRedStrand ? SPRITES.xmasRed : SPRITES.snowWhite,
      jitterY: 0,
      isRibbon: true,
    });
  }

  // Layer C: Sparkling Red Baubles & Pure Snow-White Fairy Lights (~250 bokeh glints)
  for (let i = 0; i < 250; i++) {
    const h = 0.03 + Math.random() * 0.93;
    const maxR = (1 - h * 0.95) * (0.97 + Math.random() * 0.07);
    const isRedBauble = Math.random() < 0.56;
    treeParticles.push({
      h,
      radius: maxR,
      angle: Math.random() * Math.PI * 2,
      size: isRedBauble ? 4.6 + Math.random() * 5.0 : 3.8 + Math.random() * 4.4,
      alpha: 0.62 + Math.random() * 0.38,
      twinkleSpeed: 2.4 + Math.random() * 4.0,
      phase: Math.random() * Math.PI * 2,
      sprite: isRedBauble ? SPRITES.xmasRed : SPRITES.snowWhite,
      jitterY: 0,
      isRibbon: true,
    });
  }

  // 3) Glowing snowy emerald & crimson floor stardust around the tree base & light orb
  for (let i = 0; i < 380; i++) {
    const dist = Math.pow(Math.random(), 0.68);
    const angle = Math.random() * Math.PI * 2;
    const nearOrb = Math.random() < 0.38;
    const roll = Math.random();
    let sprite = SPRITES.snowWhite;
    if (roll < 0.42) sprite = SPRITES.pineBright;
    else if (roll < 0.58) sprite = SPRITES.xmasRed;
    floorParticles.push({
      nearOrb,
      dist,
      angle,
      orbitSpeed: (0.04 + Math.random() * 0.08) * (Math.random() < 0.5 ? 1 : -1),
      size: 1.6 + Math.random() * 3.6,
      alpha: 0.16 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      sprite,
    });
  }

  // 4) Delicate 6-pointed crystalline snowflakes (varied depth + occasional large foreground flakes)
  for (let i = 0; i < 42; i++) {
    const isForeground = i < 6;
    snowflakes.push({
      x: Math.random(),
      y: Math.random(),
      size: isForeground ? 26 + Math.random() * 36 : 7 + Math.random() * 14,
      speedY: isForeground ? 0.022 + Math.random() * 0.022 : 0.012 + Math.random() * 0.024,
      swayAmp: 0.008 + Math.random() * 0.018,
      swaySpeed: 0.45 + Math.random() * 0.85,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.55,
      alpha: isForeground ? 0.22 + Math.random() * 0.22 : 0.26 + Math.random() * 0.46,
      variant: i % 3,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

/* ==========================================================================
   Wispy Rose-White Chrysanthemum Fireworks (Matching video 00:08.75–00:13.5)
   ========================================================================== */
function spawnFirework(customX, customY, scaleMul = 1) {
  const isPortrait = H > W * 1.08;
  const cx =
    customX !== undefined
      ? customX
      : LAYOUT.treeX + (Math.random() - 0.35) * (isPortrait ? W * 0.55 : LAYOUT.treeBaseRadius * 2.8);
  const cy =
    customY !== undefined
      ? customY
      : LAYOUT.treeTopY + (Math.random() - 0.28) * LAYOUT.treeHeight * 0.52;

  const rayCount = 28 + Math.floor(Math.random() * 16);
  const maxRadius = (46 + Math.random() * 52) * scaleMul;
  const burstRoll = Math.random();
  // Festive Christmas bursts: snow-white, ruby-red, or emerald-white
  const palette = burstRoll < 0.42 ? 'white' : burstRoll < 0.76 ? 'red' : 'green';
  const rays = [];
  for (let i = 0; i < rayCount; i++) {
    const angle = (i / rayCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
    const speed = 0.65 + Math.random() * 0.42;
    rays.push({
      angle,
      speed,
      droop: 0.14 + Math.random() * 0.18,
      tone: Math.random() < 0.25 ? 'white' : palette,
    });
  }

  fireworks.push({
    x: cx,
    y: cy,
    age: 0,
    duration: 1.7 + Math.random() * 0.85,
    maxRadius,
    palette,
    rays,
  });
}

function updateAndDrawFireworks(dt) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = fireworks.length - 1; i >= 0; i--) {
    const fw = fireworks[i];
    fw.age += dt;
    const p = fw.age / fw.duration;
    if (p >= 1) {
      fireworks.splice(i, 1);
      continue;
    }

    // Smooth ease-out expansion + graceful fade
    const ease = 1 - Math.pow(1 - p, 2.7);
    const tailEase = Math.max(0, 1 - Math.pow(1 - Math.max(0, p - 0.18), 2.3));
    const fade = p < 0.16 ? p / 0.16 : Math.pow(1 - (p - 0.16) / 0.84, 1.45);

    // Soft center flash at burst onset
    if (p < 0.28) {
      const flashR = fw.maxRadius * 0.45 * (1 - p / 0.28);
      ctx.globalAlpha = 0.45 * (1 - p / 0.28);
      const flashSprite = fw.palette === 'red' ? SPRITES.xmasRed : SPRITES.snowWhite;
      ctx.drawImage(flashSprite, fw.x - flashR, fw.y - flashR, flashR * 2, flashR * 2);
    }

    for (let j = 0; j < fw.rays.length; j++) {
      const r = fw.rays[j];
      const distHead = fw.maxRadius * r.speed * ease;
      const distTail = fw.maxRadius * r.speed * tailEase * 0.52;
      const gravityHead = p * p * 18 * r.droop;
      const gravityTail = Math.max(0, p - 0.18) * Math.max(0, p - 0.18) * 14 * r.droop;

      const x1 = fw.x + Math.cos(r.angle) * distTail;
      const y1 = fw.y + Math.sin(r.angle) * distTail + gravityTail;
      const x2 = fw.x + Math.cos(r.angle) * distHead;
      const y2 = fw.y + Math.sin(r.angle) * distHead + gravityHead;

      const midColor =
        r.tone === 'red'
          ? `rgba(255, 78, 96, ${0.48 * fade})`
          : r.tone === 'green'
          ? `rgba(88, 240, 154, ${0.44 * fade})`
          : `rgba(232, 255, 244, ${0.46 * fade})`;

      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.7, midColor);
      grad.addColorStop(1, `rgba(255, 255, 255, ${0.9 * fade})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Tiny sparkling tip
      ctx.globalAlpha = 0.72 * fade;
      const tipSize = 3.2;
      const tipSprite = r.tone === 'red' ? SPRITES.xmasRed : SPRITES.snowWhite;
      ctx.drawImage(tipSprite, x2 - tipSize, y2 - tipSize, tipSize * 2, tipSize * 2);
    }
  }

  ctx.restore();
}

/* ==========================================================================
   3D Orbiting Polaroid Photos Setup & Frame Update
   ========================================================================== */
const polaroidItems = [];

function initPolaroids() {
  polaroidsLayer.innerHTML = '';
  polaroidItems.length = 0;

  const count = CONFIG.orbitPhotos.length;
  // Staggered heights along the tree cone (bottom to upper-mid) so they never overlap
  const heights = [0.13, 0.26, 0.40, 0.53, 0.66, 0.78];
  const baseTilts = [-7, 5, -5, 7, -6, 6];

  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'orbit-polaroid';
    const photoSrc = resolvePhotoSrc(CONFIG.orbitPhotos[i]);
    el.innerHTML = `
      <div class="polaroid-photo-box">
        <img src="${photoSrc}" alt="Kỷ niệm ${i + 1}" loading="eager" />
      </div>
    `;
    el.style.opacity = '0';

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      openPhotoLightbox(photoSrc);
      ensureMusicPlaying();
    });

    polaroidsLayer.appendChild(el);

    polaroidItems.push({
      el,
      h: heights[i % heights.length],
      baseAngle: (i / count) * Math.PI * 2 + 0.45,
      tilt: baseTilts[i % baseTilts.length],
      bobPhase: i * 1.15,
      revealDelay: 3.15 + i * 0.28, // Rises sequentially after the tree illuminates!
    });
  }
}

function updatePolaroids(elapsed, treeRotation) {
  const halfCard = LAYOUT.polaroidSize / 2;

  for (let i = 0; i < polaroidItems.length; i++) {
    const item = polaroidItems[i];
    const localT = elapsed - item.revealDelay;
    if (localT <= 0) {
      item.el.style.opacity = '0';
      item.el.style.pointerEvents = 'none';
      continue;
    }

    // Smooth rising & fade-in over 1.35s
    const appear = Math.min(1, localT / 1.35);
    const appearEase = 1 - Math.pow(1 - appear, 3);

    const angle = item.baseAngle + treeRotation * 0.85;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle); // > 0 means IN FRONT of tree, < 0 means BEHIND

    // Orbit radius follows the conical silhouette snugly without clipping screen edges or overlapping right title
    const isPortrait = H > W * 1.08;
    const coneR = LAYOUT.treeBaseRadius * (1 - item.h * 0.74) * (isPortrait ? 0.88 : 1.04) + (isPortrait ? 2 : 10);
    const rawX = LAYOUT.treeX + cosA * coneR;
    const x = Math.max(halfCard + 8, Math.min(W - halfCard - 8, rawX));
    const riseOffset = (1 - appearEase) * 65;
    const bob = Math.sin(elapsed * 1.35 + item.bobPhase) * 5;
    const y = LAYOUT.treeBaseY - item.h * LAYOUT.treeHeight + sinA * 16 + bob + riseOffset;

    // Depth factor (0 = far back behind tree, 1 = front facing viewer)
    const depth = (sinA + 1) * 0.5;
    const scale = (0.76 + depth * 0.30) * (0.85 + 0.15 * appearEase);
    const targetOpacity = 0.24 + Math.pow(depth, 1.35) * 0.74;
    const finalOpacity = targetOpacity * appearEase;
    const sway = item.tilt + Math.sin(elapsed * 1.1 + item.bobPhase) * 2.4;

    item.el.style.opacity = finalOpacity.toFixed(3);
    item.el.style.zIndex = sinA >= 0 ? '14' : '1';
    item.el.style.filter = sinA < -0.15 ? 'brightness(0.72) blur(0.45px)' : 'none';
    item.el.style.pointerEvents = sinA > -0.1 && appear > 0.6 ? 'auto' : 'none';
    item.el.style.transform = `translate3d(${(x - halfCard).toFixed(1)}px, ${(y - halfCard).toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${sway.toFixed(2)}deg)`;
  }
}

/* ==========================================================================
   Drawing Functions (Background, Floor Nebula, Tree, Top Star, Snowflakes)
   ========================================================================== */
function drawNightSky(elapsed) {
  const grad = ctx.createRadialGradient(
    LAYOUT.treeX,
    LAYOUT.treeBaseY * 0.82,
    LAYOUT.treeBaseRadius * 0.2,
    W * 0.5,
    H * 0.5,
    Math.max(W, H) * 0.95
  );
  grad.addColorStop(0, '#072217');
  grad.addColorStop(0.45, '#04120c');
  grad.addColorStop(1, '#020705');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle twinkling distant stars
  for (let i = 0; i < bgStars.length; i++) {
    const s = bgStars[i];
    const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
    ctx.globalAlpha = s.baseAlpha * twinkle;
    ctx.fillStyle = s.tint;
    ctx.beginPath();
    ctx.arc(s.x * W, s.y * H, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloorNebula(elapsed, buildProgress) {
  const floorAlpha = Math.min(1, elapsed / 1.0);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Soft wide emerald-snow aura beneath the tree base
  const treeBaseAura = ctx.createRadialGradient(
    LAYOUT.treeX,
    LAYOUT.treeBaseY,
    0,
    LAYOUT.treeX,
    LAYOUT.treeBaseY,
    LAYOUT.treeBaseRadius * 1.75
  );
  treeBaseAura.addColorStop(0, `rgba(48, 224, 130, ${0.24 * floorAlpha * buildProgress})`);
  treeBaseAura.addColorStop(0.45, `rgba(18, 134, 72, ${0.12 * floorAlpha})`);
  treeBaseAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.translate(LAYOUT.treeX, LAYOUT.treeBaseY);
  ctx.scale(1.4, 0.34);
  ctx.fillStyle = treeBaseAura;
  ctx.beginPath();
  ctx.arc(0, 0, LAYOUT.treeBaseRadius * 1.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Signature glowing snowy-white & festive crimson-mint floor light orb
  const orbPulse = 0.88 + 0.12 * Math.sin(elapsed * 2.1);
  const orbR = Math.max(75, LAYOUT.treeBaseRadius * 0.95);

  ctx.save();
  ctx.translate(LAYOUT.orbX, LAYOUT.orbY);
  ctx.scale(1.85, 0.48);
  const orbGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, orbR);
  orbGrad.addColorStop(0, `rgba(255, 255, 255, ${0.88 * floorAlpha * orbPulse})`);
  orbGrad.addColorStop(0.16, `rgba(196, 255, 224, ${0.52 * floorAlpha * orbPulse})`);
  orbGrad.addColorStop(0.44, `rgba(218, 42, 68, ${0.22 * floorAlpha * orbPulse})`);
  orbGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(0, 0, orbR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Tight brilliant snow-white core of the orb
  const coreSize = 18 * orbPulse;
  ctx.globalAlpha = 0.94 * floorAlpha;
  ctx.drawImage(
    SPRITES.snowWhite,
    LAYOUT.orbX - coreSize,
    LAYOUT.orbY - coreSize * 0.7,
    coreSize * 2,
    coreSize * 1.4
  );

  // Perspective floor stardust particles around tree base & orb
  for (let i = 0; i < floorParticles.length; i++) {
    const p = floorParticles[i];
    const ang = p.angle + elapsed * p.orbitSpeed;
    const cx = p.nearOrb ? LAYOUT.orbX : LAYOUT.treeX;
    const cy = p.nearOrb ? LAYOUT.orbY : LAYOUT.treeBaseY;
    const rx = p.nearOrb ? orbR * 1.85 : LAYOUT.treeBaseRadius * 1.95;
    const ry = p.nearOrb ? orbR * 0.42 : LAYOUT.treeBaseRadius * 0.36;

    const px = cx + Math.cos(ang) * p.dist * rx;
    const py = cy + Math.sin(ang) * p.dist * ry;
    const twinkle = 0.45 + 0.55 * Math.sin(elapsed * 2.3 + p.phase);

    ctx.globalAlpha = p.alpha * twinkle * floorAlpha * (1 - p.dist * 0.45);
    const s = p.size;
    ctx.drawImage(p.sprite, px - s, py - s, s * 2, s * 2);
  }

  ctx.restore();
}

function drawTreeAndComet(elapsed, dt, buildProgress, treeRotation) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Soft lush emerald pine core glow behind the tree body for depth
  if (buildProgress > 0.04) {
    const glowH = LAYOUT.treeHeight * buildProgress;
    const midY = LAYOUT.treeBaseY - glowH * 0.45;
    const glowR = LAYOUT.treeBaseRadius * 1.15;
    const bodyGlow = ctx.createRadialGradient(
      LAYOUT.treeX,
      midY,
      0,
      LAYOUT.treeX,
      midY,
      glowR * 1.55
    );
    bodyGlow.addColorStop(0, `rgba(38, 206, 112, ${0.15 * buildProgress})`);
    bodyGlow.addColorStop(0.55, `rgba(14, 122, 62, ${0.07 * buildProgress})`);
    bodyGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bodyGlow;
    ctx.beginPath();
    ctx.arc(LAYOUT.treeX, midY, glowR * 1.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // Render all 3D tree particles up to buildProgress
  const fov = 760;
  for (let i = 0; i < treeParticles.length; i++) {
    const p = treeParticles[i];
    if (p.h > buildProgress) continue;

    // Gentle pop-in bloom as the ascending comet unveils each particle
    const justRevealed = Math.min(1, (buildProgress - p.h) / 0.09);

    const rotAngle = p.angle + treeRotation;
    const rWorld = p.radius * LAYOUT.treeBaseRadius;
    const x3d = Math.cos(rotAngle) * rWorld;
    const z3d = Math.sin(rotAngle) * rWorld;
    const y3d = LAYOUT.treeBaseY - (p.h + p.jitterY) * LAYOUT.treeHeight;

    const perspective = fov / (fov - z3d * 0.85);
    const sx = LAYOUT.treeX + x3d * perspective;
    const sy = y3d + z3d * 0.11;

    // Front particles gleam slightly brighter & larger than back-side particles
    const depthFactor = 0.52 + 0.48 * ((z3d / (LAYOUT.treeBaseRadius + 1) + 1) * 0.5);
    const twinkle = 0.56 + 0.44 * Math.sin(elapsed * p.twinkleSpeed + p.phase);
    const popBoost = justRevealed < 1 ? 1 + (1 - justRevealed) * 0.7 : 1;

    const finalAlpha = Math.min(1, p.alpha * depthFactor * twinkle * justRevealed);
    const drawSize = p.size * perspective * popBoost;

    ctx.globalAlpha = finalAlpha;
    ctx.drawImage(p.sprite, sx - drawSize, sy - drawSize, drawSize * 2, drawSize * 2);
  }

  // Rising snow-white & festive red spiral comet head during initial 2.8s build animation
  if (buildProgress > 0.01 && buildProgress < 1.0) {
    const cometAngle = buildProgress * Math.PI * 2 * 9.5 + treeRotation;
    const cometR = (1 - buildProgress * 0.96) * LAYOUT.treeBaseRadius * 1.02;
    const cx = LAYOUT.treeX + Math.cos(cometAngle) * cometR;
    const cz = Math.sin(cometAngle) * cometR;
    const cy = LAYOUT.treeBaseY - buildProgress * LAYOUT.treeHeight + cz * 0.11;

    // Emit trailing festive sparkles
    for (let s = 0; s < 3; s++) {
      cometSparks.push({
        x: cx + (Math.random() - 0.5) * 8,
        y: cy + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 34,
        vy: (Math.random() - 0.25) * 28,
        life: 0.45 + Math.random() * 0.35,
        age: 0,
        size: 3 + Math.random() * 4.5,
        red: Math.random() < 0.42,
      });
    }

    // Dazzling comet head flare
    ctx.globalAlpha = 0.96;
    ctx.drawImage(SPRITES.warmWhite, cx - 32, cy - 32, 64, 64);
    ctx.drawImage(SPRITES.snowWhite, cx - 18, cy - 18, 36, 36);
  }

  // Update & draw comet trail sparks
  for (let i = cometSparks.length - 1; i >= 0; i--) {
    const sp = cometSparks[i];
    sp.age += dt;
    if (sp.age >= sp.life) {
      cometSparks.splice(i, 1);
      continue;
    }
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.vy += 22 * dt;
    const fade = 1 - sp.age / sp.life;
    ctx.globalAlpha = fade * 0.85;
    const sz = sp.size * fade;
    ctx.drawImage(sp.red ? SPRITES.xmasRed : SPRITES.snowWhite, sp.x - sz, sp.y - sz, sz * 2, sz * 2);
  }

  ctx.restore();
}

function drawTopStar(elapsed, starAppear) {
  if (starAppear <= 0) return;

  const sx = LAYOUT.treeX;
  const sy = LAYOUT.treeTopY - 4;
  const ease = 1 - Math.pow(1 - starAppear, 3);
  const pulse = 1 + 0.07 * Math.sin(elapsed * 3.1);
  const outerR = Math.max(18, Math.min(27, LAYOUT.treeHeight * 0.052)) * ease * pulse;
  const innerR = outerR * 0.35;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Wide dreamy crimson-white festive halo
  const haloR = outerR * 3.5;
  ctx.globalAlpha = 0.44 * ease;
  ctx.drawImage(SPRITES.xmasRed, sx - haloR, sy - haloR, haloR * 2, haloR * 2);

  // Crisp snow-white inner glow
  const innerGlowR = outerR * 1.9;
  ctx.globalAlpha = 0.68 * ease;
  ctx.drawImage(SPRITES.snowWhite, sx - innerGlowR, sy - innerGlowR, innerGlowR * 2, innerGlowR * 2);

  // Delicate cross lens-flare rays
  ctx.globalAlpha = 0.42 * ease * pulse;
  const flareLen = outerR * 2.3;
  const gradH = ctx.createLinearGradient(sx - flareLen, sy, sx + flareLen, sy);
  gradH.addColorStop(0, 'rgba(255,255,255,0)');
  gradH.addColorStop(0.5, 'rgba(255,255,255,0.96)');
  gradH.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = gradH;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(sx - flareLen, sy);
  ctx.lineTo(sx + flareLen, sy);
  ctx.stroke();

  const gradV = ctx.createLinearGradient(sx, sy - flareLen * 0.85, sx, sy + flareLen * 0.85);
  gradV.addColorStop(0, 'rgba(255,255,255,0)');
  gradV.addColorStop(0.5, 'rgba(255,255,255,0.96)');
  gradV.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = gradV;
  ctx.beginPath();
  ctx.moveTo(sx, sy - flareLen * 0.85);
  ctx.lineTo(sx, sy + flareLen * 0.85);
  ctx.stroke();

  // Crisp glowing pure-white 5-pointed star polygon
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.99 * ease;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(255, 110, 128, 0.9)';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = sx + Math.cos(a) * r;
    const py = sy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function updateAndDrawSnowflakes(dt, elapsed) {
  ctx.save();
  for (let i = 0; i < snowflakes.length; i++) {
    const f = snowflakes[i];
    f.y += f.speedY * dt;
    f.angle += f.spin * dt;
    if (f.y > 1.12) {
      f.y = -0.12;
      f.x = Math.random();
    }

    const px = (f.x + Math.sin(elapsed * f.swaySpeed + f.phase) * f.swayAmp) * W;
    const py = f.y * H;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(f.angle);
    ctx.globalAlpha = f.alpha;
    const sprite = SPRITES.snowflakes[f.variant];
    ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
    ctx.restore();
  }
  ctx.restore();
}

/* ==========================================================================
   Right-Side Subtitle Looping Typewriter
   ========================================================================== */
let subtitleStarted = false;

function startSubtitleTypewriter() {
  if (subtitleStarted) return;
  subtitleStarted = true;

  let phraseIdx = 0;
  let charIdx = 0;
  let deleting = false;

  function step() {
    const current = Array.from(CONFIG.subtitles[phraseIdx]);
    if (!deleting) {
      charIdx++;
      heroSubtitleEl.textContent = current.slice(0, charIdx).join('');
      if (charIdx >= current.length) {
        deleting = true;
        setTimeout(step, 2000);
        return;
      }
      setTimeout(step, 82);
    } else {
      charIdx--;
      heroSubtitleEl.textContent = current.slice(0, charIdx).join('');
      if (charIdx <= 0) {
        deleting = false;
        phraseIdx = (phraseIdx + 1) % CONFIG.subtitles.length;
        setTimeout(step, 380);
        return;
      }
      setTimeout(step, 42);
    }
  }

  step();
}

/* ==========================================================================
   Unfolding Greeting Letter Modal + Smooth Typewriter Effect
   ========================================================================== */
let letterTypingToken = 0;
let isLetterOpen = false;

function openLetterModal() {
  if (isLetterOpen) return;
  isLetterOpen = true;
  ensureMusicPlaying();

  document.body.classList.add('letter-open');
  letterModal.classList.add('open');
  letterModal.setAttribute('aria-hidden', 'false');

  // Celebratory firework pop softly behind the blurred backdrop
  spawnFirework(LAYOUT.treeX, LAYOUT.treeTopY, 1.05);

  startLetterTypewriter();
}

function closeLetterModal() {
  if (!isLetterOpen) return;
  isLetterOpen = false;
  letterTypingToken++;

  document.body.classList.remove('letter-open');
  letterModal.classList.remove('open');
  letterModal.setAttribute('aria-hidden', 'true');
}

function startLetterTypewriter() {
  const myToken = ++letterTypingToken;
  letterBodyEl.innerHTML = '';

  const caret = document.createElement('span');
  caret.className = 'letter-typing-caret';

  let pIndex = 0;
  let cIndex = 0;
  let currentP = null;
  let chars = [];

  function typeNext() {
    if (myToken !== letterTypingToken) return;

    if (pIndex >= CONFIG.letterParagraphs.length) {
      // Remove blinking caret smoothly a moment after finishing the letter
      setTimeout(() => {
        if (myToken === letterTypingToken && caret.parentNode) {
          caret.remove();
        }
      }, 1400);
      return;
    }

    if (!currentP) {
      const cfg = CONFIG.letterParagraphs[pIndex];
      currentP = document.createElement('p');
      if (cfg.isSignature) currentP.className = 'letter-signature';
      letterBodyEl.appendChild(currentP);
      currentP.appendChild(caret);
      chars = Array.from(cfg.text);
      cIndex = 0;
    }

    if (cIndex < chars.length) {
      const ch = chars[cIndex++];
      caret.insertAdjacentText('beforebegin', ch);

      let delay = 44;
      if (ch === ',' || ch === ';') delay = 190;
      else if (ch === '.' || ch === '!' || ch === '?') delay = 320;
      else if (ch === ' ') delay = 28;

      setTimeout(typeNext, delay);
    } else {
      pIndex++;
      currentP = null;
      setTimeout(typeNext, 420);
    }
  }

  // Wait for the paper unfold animation to settle before starting typing
  setTimeout(typeNext, 650);
}

starHotspot.addEventListener('click', openLetterModal);
starPrompt.addEventListener('click', openLetterModal);
letterBackdrop.addEventListener('click', closeLetterModal);
letterCloseBtn.addEventListener('click', closeLetterModal);

// Clicking the corner Polaroids on the letter opens the photo zoom too
document.querySelectorAll('.card-polaroid').forEach((card) => {
  card.addEventListener('click', (e) => {
    e.stopPropagation();
    const img = card.querySelector('img');
    if (img) openPhotoLightbox(img.src);
  });
});

/* ==========================================================================
   Photo Lightbox
   ========================================================================== */
function openPhotoLightbox(src) {
  lightboxImg.src = src;
  photoLightbox.classList.add('open');
  photoLightbox.setAttribute('aria-hidden', 'false');
}

function closePhotoLightbox() {
  photoLightbox.classList.remove('open');
  photoLightbox.setAttribute('aria-hidden', 'true');
}

photoLightbox.addEventListener('click', closePhotoLightbox);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (photoLightbox.classList.contains('open')) closePhotoLightbox();
    else if (isLetterOpen) closeLetterModal();
  }
});

/* ==========================================================================
   Fullscreen Toggle
   ========================================================================== */
fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

document.addEventListener('fullscreenchange', () => {
  const active = Boolean(document.fullscreenElement);
  fsIconExpand.classList.toggle('hidden', active);
  fsIconCompress.classList.toggle('hidden', !active);
});

/* ==========================================================================
   Background Music Control + Graceful Autoplay & Fade-In
   ========================================================================== */
let userMuted = false;
let musicFadeTimer = null;

function setMusicUI(playing) {
  musicBtn.classList.toggle('playing', playing);
  musicLabel.textContent = playing ? 'Đang phát' : 'Bật nhạc';
}

function fadeInAudio(targetVol = 0.72, durationMs = 1100) {
  clearInterval(musicFadeTimer);
  bgMusic.volume = 0.02;
  const steps = 22;
  const inc = (targetVol - bgMusic.volume) / steps;
  musicFadeTimer = setInterval(() => {
    if (bgMusic.paused) {
      clearInterval(musicFadeTimer);
      return;
    }
    const next = Math.min(targetVol, bgMusic.volume + inc);
    bgMusic.volume = next;
    if (next >= targetVol) clearInterval(musicFadeTimer);
  }, durationMs / steps);
}

function ensureMusicPlaying() {
  if (userMuted || !bgMusic.paused) return;
  bgMusic
    .play()
    .then(() => {
      fadeInAudio(0.72, 950);
      setMusicUI(true);
    })
    .catch(() => {
      setMusicUI(false);
    });
}

musicBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (bgMusic.paused) {
    userMuted = false;
    bgMusic
      .play()
      .then(() => {
        fadeInAudio(0.72, 600);
        setMusicUI(true);
      })
      .catch(() => {});
  } else {
    userMuted = true;
    clearInterval(musicFadeTimer);
    bgMusic.pause();
    setMusicUI(false);
  }
});

// Try autoplay on load; if browser blocks unmuted audio, auto-start on first tap/click anywhere
function initAutoplay() {
  bgMusic.volume = 0.72;
  bgMusic
    .play()
    .then(() => setMusicUI(true))
    .catch(() => {
      setMusicUI(false);
      const unlockAudio = () => {
        if (!userMuted) ensureMusicPlaying();
      };
      window.addEventListener('pointerdown', unlockAudio, { once: true });
      window.addEventListener('keydown', unlockAudio, { once: true });
    });
}

if (document.readyState === 'complete') {
  initAutoplay();
} else {
  window.addEventListener('load', initAutoplay, { once: true });
}

/* ==========================================================================
   Main Animation Loop (Timeline Synchronized to Reference Video)
   ========================================================================== */
let startTime = null;
let lastTime = null;
let starBurstTriggered = false;
let titleShown = false;
let promptShown = false;
let nextFireworkAt = 3.0;

function animate(timestamp) {
  if (!startTime) {
    startTime = timestamp;
    lastTime = timestamp;
  }

  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;
  const elapsed = (timestamp - startTime) / 1000;

  // Timeline stages matching 00:06.0 -> 00:14.0 of the video:
  // 0.0s - 2.8s : Comet spirals upward building the glowing pink particle tree
  // 2.7s - 3.3s : Brilliant 5-pointed star ignites on top + first fireworks burst
  // 3.15s+      : 6 Polaroid photos smoothly rise and orbit around the tree
  // 3.4s+       : Glowing "Merry Christmas" title & typewriter subtitle appear on right
  // 4.8s+       : "Chạm vào ngôi sao ✨" glass pill appears & star becomes interactive
  const buildDuration = 2.8;
  const buildProgress = Math.min(1, Math.pow(elapsed / buildDuration, 0.92));
  const treeRotation = elapsed * 0.28;
  const starAppear = elapsed > 2.65 ? Math.min(1, (elapsed - 2.65) / 0.55) : 0;

  if (!starBurstTriggered && elapsed >= 2.85) {
    starBurstTriggered = true;
    starHotspot.classList.add('active');
    spawnFirework(LAYOUT.treeX - LAYOUT.treeBaseRadius * 0.75, LAYOUT.treeTopY + 26, 0.95);
    spawnFirework(LAYOUT.treeX + LAYOUT.treeBaseRadius * 0.65, LAYOUT.treeTopY + 34, 1.05);
  }

  if (!titleShown && elapsed >= 3.35) {
    titleShown = true;
    heroTitleGroup.classList.add('visible');
    setTimeout(startSubtitleTypewriter, 350);
  }

  if (!promptShown && elapsed >= 4.75) {
    promptShown = true;
    starPrompt.classList.add('visible');
  }

  if (elapsed >= nextFireworkAt) {
    spawnFirework();
    if (Math.random() < 0.55) {
      setTimeout(() => spawnFirework(), 280);
    }
    nextFireworkAt = elapsed + 1.15 + Math.random() * 1.15;
  }

  // Render frame
  drawNightSky(elapsed);
  updateAndDrawFireworks(dt);
  drawFloorNebula(elapsed, buildProgress);
  drawTreeAndComet(elapsed, dt, buildProgress, treeRotation);
  drawTopStar(elapsed, starAppear);
  updateAndDrawSnowflakes(dt, elapsed);
  updatePolaroids(elapsed, treeRotation);

  requestAnimationFrame(animate);
}

/* ==========================================================================
   Initialize & Resize Handling
   ========================================================================== */
computeLayout();
initSceneEntities();
initPolaroids();

window.addEventListener('resize', () => {
  computeLayout();
});

requestAnimationFrame(animate);
