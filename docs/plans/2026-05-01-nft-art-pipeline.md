# NFT Art Pipeline — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace emoji NFT display with a canvas-composited art pipeline using the donkey PNG as base, layering backgrounds, accessories, eye FX, special effects, and rarity frames to produce collectible-quality NFT images.

**Architecture:** Browser-side Canvas 2D compositing. `nftArtGenerator.js` exports `generateNFTArt(traits)→Promise<dataURL>` and `generateNFTArtProgressive(traits, onStep)`. A `useNFTArt` hook wraps this for React. NFTCard and NFTReveal consume the hook.

**Tech Stack:** HTML Canvas 2D API, React hooks, Framer Motion, existing ethers.js stack

---

## Task 1: Copy donkey base asset

**Files:**
- Create: `frontend/public/donkey.png`

**Step 1: Copy the PNG**

```bash
cp "/Users/nirikshapatel/Downloads/ChatGPT Image May 1, 2026, 03_46_58 PM.png" \
   /Users/nirikshapatel/Documents/donkey_pow/frontend/public/donkey.png
```

**Step 2: Verify**

```bash
ls -lh /Users/nirikshapatel/Documents/donkey_pow/frontend/public/donkey.png
```

Expected: file exists, size > 0

**Step 3: Commit**

```bash
git add frontend/public/donkey.png
git commit -m "feat: add donkey base PNG asset"
```

---

## Task 2: Create nftArtGenerator.js — core canvas compositor

**Files:**
- Create: `frontend/src/lib/nftArtGenerator.js`

**Step 1: Create the file**

```bash
mkdir -p /Users/nirikshapatel/Documents/donkey_pow/frontend/src/lib
```

Create `frontend/src/lib/nftArtGenerator.js`:

```javascript
const SIZE = 600;
let _donkeyImage = null;

async function loadDonkeyImage() {
  if (_donkeyImage) return _donkeyImage;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { _donkeyImage = img; resolve(img); };
    img.onerror = () => reject(new Error('Cannot load /donkey.png'));
    img.src = '/donkey.png';
  });
}

function sr(seed) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function strSeed(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (Math.imul(33, h) ^ s.charCodeAt(i)) >>> 0;
  return h;
}

function rrect(ctx, x, y, w, h, r = 0) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── BACKGROUND ────────────────────────────────────────────────────────────────

function drawBackground(ctx, bg) {
  ctx.save();
  rrect(ctx, 0, 0, SIZE, SIZE, 24);
  ctx.clip();
  const s = strSeed(bg || 'Desert');

  switch (bg) {
    case 'Galaxy': {
      ctx.fillStyle = '#0F0A1E'; ctx.fillRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.3 + sr(s + i * 3 + 2) * 0.7})`;
        ctx.beginPath(); ctx.arc(sr(s + i * 3) * SIZE, sr(s + i * 3 + 1) * SIZE, sr(s + i * 3 + 2) * 2 + 0.3, 0, Math.PI * 2); ctx.fill();
      }
      const neb = ctx.createRadialGradient(300, 200, 20, 300, 200, 240);
      neb.addColorStop(0, 'rgba(124,58,237,0.25)'); neb.addColorStop(1, 'transparent');
      ctx.fillStyle = neb; ctx.fillRect(0, 0, SIZE, SIZE);
      break;
    }
    case 'Desert': {
      const g = ctx.createLinearGradient(0, 0, 0, SIZE);
      g.addColorStop(0, '#FEF3C7'); g.addColorStop(0.5, '#F59E0B'); g.addColorStop(1, '#92400E');
      ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
      const sun = ctx.createRadialGradient(460, 90, 5, 460, 90, 90);
      sun.addColorStop(0, 'rgba(255,255,180,0.9)'); sun.addColorStop(1, 'transparent');
      ctx.fillStyle = sun; ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = '#B45309';
      ctx.beginPath(); ctx.moveTo(0, SIZE);
      ctx.bezierCurveTo(120, 470, 250, 450, 350, 490);
      ctx.bezierCurveTo(430, 520, 530, 490, SIZE, 510);
      ctx.lineTo(SIZE, SIZE); ctx.closePath(); ctx.fill();
      break;
    }
    case 'Forest': {
      const g = ctx.createLinearGradient(0, 0, 0, SIZE);
      g.addColorStop(0, '#052E16'); g.addColorStop(0.6, '#065F46'); g.addColorStop(1, '#047857');
      ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < 7; i++) {
        const tx = sr(s + i * 7) * SIZE, ty = 360 + sr(s + i * 7 + 1) * 80, th = 100 + sr(s + i * 7 + 2) * 140;
        ctx.fillStyle = `rgba(2,44,34,${0.5 + sr(s + i * 7 + 3) * 0.4})`;
        ctx.beginPath(); ctx.moveTo(tx, ty - th); ctx.lineTo(tx - 45, ty); ctx.lineTo(tx + 45, ty); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#022C22'; ctx.fillRect(0, 490, SIZE, 110);
      break;
    }
    case 'Neon City': {
      ctx.fillStyle = '#080818'; ctx.fillRect(0, 0, SIZE, SIZE);
      const bh = [260,310,190,290,230,340,260,280], bw = [55,48,42,52,46,50,54,44];
      let bx = 5;
      bh.forEach((h, i) => {
        ctx.fillStyle = '#0D0D2B'; ctx.fillRect(bx, SIZE - h, bw[i], h);
        for (let wy = SIZE - h + 12; wy < SIZE - 10; wy += 18)
          for (let wx = bx + 4; wx < bx + bw[i] - 4; wx += 11)
            if (sr(s + i * 200 + wy + wx) > 0.45) {
              ctx.fillStyle = sr(s + i * 100 + wy) > 0.5 ? 'rgba(0,255,255,0.65)' : 'rgba(255,0,220,0.55)';
              ctx.fillRect(wx, wy, 5, 7);
            }
        bx += bw[i] + 6;
      });
      const sky = ctx.createLinearGradient(0, 0, 0, 400);
      sky.addColorStop(0, 'rgba(76,0,130,0.4)'); sky.addColorStop(1, 'transparent');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, SIZE, 400);
      break;
    }
    case 'Ocean': {
      const g = ctx.createLinearGradient(0, 0, 0, SIZE);
      g.addColorStop(0, '#075985'); g.addColorStop(0.5, '#0EA5E9'); g.addColorStop(1, '#0369A1');
      ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = `rgba(186,230,253,${0.1 + i * 0.04})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 310 + i * 50);
        for (let x = 0; x < SIZE; x += 25) ctx.quadraticCurveTo(x + 12, 310 + i * 50 - 8, x + 25, 310 + i * 50);
        ctx.stroke();
      }
      break;
    }
    case 'Lava': {
      const g = ctx.createLinearGradient(0, 0, 0, SIZE);
      g.addColorStop(0, '#1C0A00'); g.addColorStop(0.5, '#7F1D1D'); g.addColorStop(1, '#EF4444');
      ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < 5; i++) {
        const lx = sr(s + i * 11) * SIZE;
        const lg = ctx.createRadialGradient(lx, SIZE, 0, lx, SIZE, 180 + sr(s + i * 11 + 1) * 80);
        lg.addColorStop(0, 'rgba(251,146,60,0.45)'); lg.addColorStop(1, 'transparent');
        ctx.fillStyle = lg; ctx.fillRect(0, 0, SIZE, SIZE);
      }
      break;
    }
    case 'Snow': {
      const g = ctx.createLinearGradient(0, 0, 0, SIZE);
      g.addColorStop(0, '#93C5FD'); g.addColorStop(0.5, '#EFF6FF'); g.addColorStop(1, '#BFDBFE');
      ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < 35; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(sr(s + i * 7) * SIZE, sr(s + i * 7 + 1) * SIZE * 0.7, 1 + sr(s + i * 7 + 2) * 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(219,234,254,0.7)'; ctx.fillRect(0, 470, SIZE, 130);
      break;
    }
    case 'Rainbow': {
      const g = ctx.createLinearGradient(0, 0, SIZE, SIZE);
      ['#FEE2E2','#FED7AA','#FEF08A','#D9F99D','#A7F3D0','#BAE6FD','#DDD6FE','#FBCFE8'].forEach((c, i) => g.addColorStop(i / 7, c));
      ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
      ['#EF4444','#F97316','#EAB308','#22C55E','#3B82F6','#8B5CF6','#EC4899'].forEach((c, i) => {
        ctx.strokeStyle = c; ctx.lineWidth = 16; ctx.globalAlpha = 0.45;
        ctx.beginPath(); ctx.arc(300, 750, 380 + i * 20, Math.PI, 0, true); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      break;
    }
    default: {
      const g = ctx.createLinearGradient(0, 0, 0, SIZE);
      g.addColorStop(0, '#1A1035'); g.addColorStop(1, '#0F0A1E');
      ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
    }
  }
  ctx.restore();
}

// ── CAPE (drawn BEFORE donkey) ────────────────────────────────────────────────

function drawCape(ctx, outfit) {
  const COLORS = {
    Knight: ['#94A3B8','#64748B'], Samurai: ['#DC2626','#991B1B'],
    Wizard: ['#7C3AED','#5B21B6'], Astronaut: ['#F1F5F9','#CBD5E1'],
    Tuxedo: ['#1E293B','#0F172A'], Farmer: ['#92400E','#78350F'],
    Hoodie: ['#374151','#1F2937'],
  };
  const c = COLORS[outfit]; if (!c) return;
  ctx.save();
  const g = ctx.createLinearGradient(300, 470, 300, SIZE + 50);
  g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(150, 500);
  ctx.bezierCurveTo(100, 520, 60, SIZE, 0, SIZE + 20);
  ctx.lineTo(SIZE, SIZE + 20);
  ctx.bezierCurveTo(540, SIZE, 500, 520, 450, 500);
  ctx.bezierCurveTo(400, 485, 330, 475, 300, 475);
  ctx.bezierCurveTo(270, 475, 200, 485, 150, 500);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

// ── DONKEY ────────────────────────────────────────────────────────────────────

function drawDonkey(ctx, img) {
  ctx.drawImage(img, 0, 0, SIZE, SIZE);
}

// ── OUTFIT FRONT ──────────────────────────────────────────────────────────────

function drawOutfitFront(ctx, outfit) {
  ctx.save();
  if (outfit === 'Tuxedo') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath(); ctx.moveTo(240,520); ctx.lineTo(280,490); ctx.lineTo(320,490); ctx.lineTo(360,520); ctx.lineTo(340,SIZE); ctx.lineTo(260,SIZE); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath(); ctx.moveTo(278,496); ctx.lineTo(298,508); ctx.lineTo(278,518); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(322,496); ctx.lineTo(302,508); ctx.lineTo(322,518); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(300,508,6,0,Math.PI*2); ctx.fill();
  } else if (outfit === 'Samurai') {
    ctx.fillStyle = '#DC2626'; ctx.fillRect(168,228,195,22);
    ctx.fillStyle = '#B91C1C'; ctx.fillRect(168,228,195,5);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath(); ctx.moveTo(363,235); ctx.lineTo(390,215); ctx.lineTo(400,260); ctx.lineTo(373,256); ctx.closePath(); ctx.fill();
  } else if (outfit === 'Astronaut') {
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.ellipse(295,490,105,30,0,Math.PI*1.1,Math.PI*1.9); ctx.stroke();
    ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(295,490,105,30,0,Math.PI*1.1,Math.PI*1.9); ctx.stroke();
  } else if (outfit === 'Wizard') {
    ctx.fillStyle = '#FCD34D';
    [[260,470],[310,480],[345,465],[275,500]].forEach(([x,y]) => { drawStar(ctx,x,y,5,8,5); });
    ctx.fillStyle = '#5B21B6'; ctx.beginPath(); ctx.ellipse(295,500,90,28,0,0,Math.PI); ctx.fill();
  } else if (outfit === 'Farmer') {
    ctx.strokeStyle = '#92400E'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(240,500); ctx.lineTo(260,460); ctx.lineTo(300,450); ctx.lineTo(340,460); ctx.lineTo(360,500); ctx.stroke();
    ctx.fillStyle = '#78350F'; ctx.beginPath(); ctx.roundRect(265,453,70,22,4); ctx.fill();
  } else if (outfit === 'Hoodie') {
    ctx.fillStyle = '#374151';
    ctx.beginPath(); ctx.moveTo(160,280); ctx.bezierCurveTo(120,200,140,100,220,80); ctx.bezierCurveTo(250,70,260,60,290,55);
    ctx.bezierCurveTo(320,60,340,70,365,80); ctx.bezierCurveTo(430,100,450,200,430,280); ctx.bezierCurveTo(400,340,200,340,160,280); ctx.fill();
    ctx.fillStyle = '#374151'; ctx.fillRect(160,460,280,140);
    ctx.fillStyle = '#4B5563';
    ctx.beginPath(); ctx.moveTo(270,460); ctx.lineTo(330,460); ctx.lineTo(320,SIZE); ctx.lineTo(280,SIZE); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ── ACCESSORIES ───────────────────────────────────────────────────────────────

function drawTopHat(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(300,120,120,18,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.ellipse(300,112,118,16,0,0,Math.PI*2); ctx.fill();
  const hg = ctx.createLinearGradient(185,0,415,0);
  hg.addColorStop(0,'#1F2937'); hg.addColorStop(0.4,'#374151'); hg.addColorStop(1,'#1F2937');
  ctx.fillStyle = hg; rrect(ctx,192,12,216,102,4); ctx.fill();
  ctx.fillStyle = '#7C3AED'; ctx.fillRect(192,100,216,14);
  ctx.fillStyle = '#1F2937'; ctx.beginPath(); ctx.ellipse(300,14,108,14,0,0,Math.PI*2); ctx.fill();
}

function drawCrown(ctx) {
  const cg = ctx.createLinearGradient(210,60,390,135);
  cg.addColorStop(0,'#FDE68A'); cg.addColorStop(0.5,'#F59E0B'); cg.addColorStop(1,'#D97706');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(210,135); ctx.lineTo(210,90); ctx.lineTo(236,110);
  ctx.lineTo(255,60);  ctx.lineTo(278,100);
  ctx.lineTo(300,50);  ctx.lineTo(322,100);
  ctx.lineTo(345,60);  ctx.lineTo(364,110);
  ctx.lineTo(390,90);  ctx.lineTo(390,135);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#92400E'; ctx.lineWidth = 2; ctx.stroke();
  [{x:255,c:'#EF4444'},{x:300,c:'#8B5CF6'},{x:345,c:'#3B82F6'}].forEach(({x,c}) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x,115,7,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(x-2,112,3,0,Math.PI*2); ctx.fill();
  });
}

function drawHalo(ctx) {
  const hg = ctx.createRadialGradient(300,42,68,300,42,105);
  hg.addColorStop(0,'rgba(253,230,138,0.5)'); hg.addColorStop(1,'transparent');
  ctx.fillStyle = hg; ctx.fillRect(0,0,SIZE,120);
  ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 10;
  ctx.shadowColor = '#F59E0B'; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.ellipse(300,42,95,24,0,0,Math.PI*2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,200,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(300,42,95,24,0,0,Math.PI*2); ctx.stroke();
}

function drawChain(ctx) {
  const pts = [[165,445],[190,462],[220,472],[255,478],[300,480],[345,478],[380,472],[410,462],[435,445]];
  ctx.strokeStyle = '#D97706'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(...pts[0]); pts.slice(1).forEach(p => ctx.lineTo(...p)); ctx.stroke();
  const cg = ctx.createLinearGradient(165,445,435,445);
  cg.addColorStop(0,'#FDE68A'); cg.addColorStop(0.5,'#F59E0B'); cg.addColorStop(1,'#FDE68A');
  ctx.strokeStyle = cg; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(...pts[0]); pts.slice(1).forEach(p => ctx.lineTo(...p)); ctx.stroke();
  for (let i = 0; i < pts.length - 1; i++) {
    const mx = (pts[i][0]+pts[i+1][0])/2, my = (pts[i][1]+pts[i+1][1])/2;
    ctx.strokeStyle = '#92400E'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(mx,my,9,5,0,0,Math.PI*2); ctx.stroke();
  }
  ctx.fillStyle = '#F59E0B'; ctx.beginPath(); ctx.arc(300,490,12,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.arc(296,486,4,0,Math.PI*2); ctx.fill();
}

function drawGlasses(ctx) {
  ctx.fillStyle = 'rgba(15,15,40,0.82)';
  rrect(ctx,213,240,75,42,8); ctx.fill();
  rrect(ctx,303,236,73,42,8); ctx.fill();
  ctx.fillStyle = 'rgba(100,200,255,0.12)';
  rrect(ctx,213,240,75,42,8); ctx.fill();
  rrect(ctx,303,236,73,42,8); ctx.fill();
  ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 3;
  rrect(ctx,213,240,75,42,8); ctx.stroke();
  rrect(ctx,303,236,73,42,8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(288,258); ctx.lineTo(303,256); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(213,258); ctx.lineTo(175,262); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(376,256); ctx.lineTo(415,258); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(222,245); ctx.lineTo(250,243); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(312,241); ctx.lineTo(338,239); ctx.stroke();
}

function drawBandana(ctx) {
  ctx.fillStyle = '#DC2626';
  ctx.beginPath(); ctx.moveTo(190,420); ctx.lineTo(408,412); ctx.lineTo(310,478); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7F1D1D'; ctx.lineWidth = 2; ctx.stroke();
  [[220,430],[255,425],[290,420],[325,418],[360,420],[395,415],[250,445],[285,440],[320,438],[300,458]].forEach(([x,y]) => {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2); ctx.fill();
  });
  ctx.fillStyle = '#B91C1C'; ctx.beginPath(); ctx.ellipse(310,478,14,10,0.2,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.ellipse(310,478,8,6,0.2,0,Math.PI*2); ctx.fill();
}

function drawEarring(ctx) {
  ctx.fillStyle = '#D97706'; ctx.beginPath(); ctx.arc(390,188,11,0,Math.PI*2); ctx.fill();
  const eg = ctx.createRadialGradient(386,183,2,390,188,11);
  eg.addColorStop(0,'#FDE68A'); eg.addColorStop(1,'#D97706');
  ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(390,188,10,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,200,0.6)'; ctx.beginPath(); ctx.arc(386,183,3,0,Math.PI*2); ctx.fill();
}

function drawArmor(ctx) {
  const ag = ctx.createLinearGradient(0,460,0,SIZE);
  ag.addColorStop(0,'#94A3B8'); ag.addColorStop(1,'#64748B');
  ctx.fillStyle = ag;
  ctx.beginPath(); ctx.moveTo(85,545); ctx.lineTo(105,475); ctx.lineTo(195,465); ctx.lineTo(205,545); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(395,465); ctx.lineTo(490,475); ctx.lineTo(510,545); ctx.lineTo(390,545); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#E2E8F0';
  [[120,495],[155,480],[185,495],[410,480],[450,495],[480,510]].forEach(([x,y]) => { ctx.beginPath(); ctx.arc(x,y,5,0,Math.PI*2); ctx.fill(); });
  ctx.fillStyle = '#CBD5E1'; ctx.beginPath(); ctx.ellipse(300,480,40,18,0,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 2; ctx.stroke();
}

function drawAccessory(ctx, accessory) {
  ctx.save();
  switch (accessory) {
    case 'Top Hat': drawTopHat(ctx); break;
    case 'Crown':   drawCrown(ctx);  break;
    case 'Halo':    drawHalo(ctx);   break;
    case 'Chain':   drawChain(ctx);  break;
    case 'Glasses': drawGlasses(ctx); break;
    case 'Bandana': drawBandana(ctx); break;
    case 'Earring': drawEarring(ctx); break;
    case 'Armor':   drawArmor(ctx);  break;
    default: break;
  }
  ctx.restore();
}

// ── EYE FX ────────────────────────────────────────────────────────────────────

function drawEyeFX(ctx, eyes) {
  ctx.save();
  if (eyes === 'Laser') {
    [[248,262,-0.25],[330,258,0.15]].forEach(([x,y,a]) => {
      const lg = ctx.createLinearGradient(x,y,x+Math.cos(a)*250,y+Math.sin(a)*250);
      lg.addColorStop(0,'rgba(255,80,0,0.9)'); lg.addColorStop(0.3,'rgba(255,100,0,0.6)'); lg.addColorStop(1,'transparent');
      ctx.strokeStyle = lg; ctx.lineWidth = 4;
      ctx.shadowColor = '#FF5000'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+Math.cos(a)*280,y+Math.sin(a)*280); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,200,100,0.8)';
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+Math.cos(a)*180,y+Math.sin(a)*180); ctx.stroke();
    });
    ctx.shadowBlur = 0;
    [[248,262],[330,258]].forEach(([x,y]) => {
      const pg = ctx.createRadialGradient(x,y,1,x,y,12);
      pg.addColorStop(0,'rgba(255,80,0,0.95)'); pg.addColorStop(1,'transparent');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(x,y,12,0,Math.PI*2); ctx.fill();
    });
  } else if (eyes === 'Glowing') {
    [[248,262],[330,258]].forEach(([x,y]) => {
      const gg = ctx.createRadialGradient(x,y,2,x,y,22);
      gg.addColorStop(0,'rgba(255,255,150,0.9)'); gg.addColorStop(0.4,'rgba(255,200,50,0.5)'); gg.addColorStop(1,'transparent');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x,y,22,0,Math.PI*2); ctx.fill();
    });
  } else if (eyes === 'Dead') {
    [[248,262],[330,258]].forEach(([x,y]) => {
      ctx.strokeStyle = '#1F2937'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x-9,y-9); ctx.lineTo(x+9,y+9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x+9,y-9); ctx.lineTo(x-9,y+9); ctx.stroke();
    });
  } else if (eyes === 'Heart') {
    [[248,260],[330,256]].forEach(([x,y]) => {
      ctx.fillStyle = '#F43F5E'; ctx.save(); ctx.translate(x,y); ctx.scale(1.2,1.2);
      ctx.beginPath(); ctx.moveTo(0,4); ctx.bezierCurveTo(-8,-4,-14,2,0,10); ctx.bezierCurveTo(14,2,8,-4,0,4); ctx.closePath(); ctx.fill(); ctx.restore();
    });
  } else if (eyes === 'Cyclops') {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx,210,238,175,45,6); ctx.fill();
    const cg = ctx.createRadialGradient(300,260,3,300,260,20);
    cg.addColorStop(0,'#EF4444'); cg.addColorStop(0.5,'#7C3AED'); cg.addColorStop(1,'transparent');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(300,260,20,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#1F2937'; ctx.beginPath(); ctx.arc(300,260,8,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(295,255,4,0,Math.PI*2); ctx.fill();
  } else if (eyes === 'Monocle') {
    ctx.strokeStyle = '#D97706'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(332,256,22,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle = 'rgba(15,15,40,0.4)'; ctx.beginPath(); ctx.arc(332,256,22,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#D97706'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(350,268); ctx.bezierCurveTo(375,280,395,275,412,265); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,200,0.25)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(332,256,22,0,Math.PI*2); ctx.stroke();
  } else if (eyes === 'Sunglasses') {
    drawGlasses(ctx);
  }
  ctx.restore();
}

// ── SPECIAL FX ────────────────────────────────────────────────────────────────

function drawSpecialFX(ctx, fx, rarity) {
  ctx.save();
  const s = strSeed((fx || '') + (rarity || ''));

  if (fx === 'Fire Aura') {
    [[300,0,300],[300,SIZE,300],[0,300,200],[SIZE,300,200]].forEach(([x,y,r]) => {
      const fg = ctx.createRadialGradient(x,y,10,x,y,r);
      fg.addColorStop(0,'rgba(251,146,60,0.45)'); fg.addColorStop(0.4,'rgba(239,68,68,0.25)'); fg.addColorStop(1,'transparent');
      ctx.fillStyle = fg; ctx.fillRect(0,0,SIZE,SIZE);
    });
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(${240+Math.floor(sr(s+i)*15)},${80+Math.floor(sr(s+i+1)*80)},0,${0.5+sr(s+i+2)*0.4})`;
      ctx.beginPath(); ctx.arc(sr(s+i*5)*SIZE, SIZE-20-sr(s+i*5+1)*60, 3+sr(s+i*5+2)*6, 0, Math.PI*2); ctx.fill();
    }
  } else if (fx === 'Lightning') {
    ctx.shadowColor = '#60A5FA'; ctx.shadowBlur = 16;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(147,197,253,${0.5+sr(s+i)*0.4})`; ctx.lineWidth = 2;
      ctx.beginPath(); let x = 20+sr(s+i*17)*(SIZE-40), y = 0; ctx.moveTo(x,y);
      while (y < SIZE) { x = Math.max(10,Math.min(SIZE-10,x+(sr(s+i*17+y)-0.5)*60)); y += 30+sr(s+i*17+y+1)*30; ctx.lineTo(x,y); }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    const eg = ctx.createRadialGradient(300,300,50,300,300,320);
    eg.addColorStop(0,'transparent'); eg.addColorStop(0.7,'transparent'); eg.addColorStop(1,'rgba(147,197,253,0.12)');
    ctx.fillStyle = eg; ctx.fillRect(0,0,SIZE,SIZE);
  } else if (fx === 'Rainbow') {
    ['rgba(239,68,68,0.25)','rgba(249,115,22,0.25)','rgba(234,179,8,0.25)','rgba(34,197,94,0.25)','rgba(59,130,246,0.25)','rgba(139,92,246,0.25)','rgba(236,72,153,0.25)'].forEach((c,i) => {
      ctx.strokeStyle = c; ctx.lineWidth = 22;
      ctx.beginPath(); ctx.arc(300,800,460+i*25,Math.PI*1.05,Math.PI*1.95,false); ctx.stroke();
    });
  } else if (fx === 'Ice') {
    const ig = ctx.createRadialGradient(300,300,150,300,300,340);
    ig.addColorStop(0,'transparent'); ig.addColorStop(0.7,'transparent'); ig.addColorStop(1,'rgba(147,197,253,0.35)');
    ctx.fillStyle = ig; ctx.fillRect(0,0,SIZE,SIZE);
    [[30,30],[SIZE-30,30],[30,SIZE-30],[SIZE-30,SIZE-30]].forEach(([cx,cy]) => {
      for (let j = 0; j < 4; j++) {
        const ang = (j/4)*Math.PI*2+sr(s+cx+j)*0.5, len = 30+sr(s+cy+j)*30;
        ctx.strokeStyle = `rgba(186,230,253,${0.5+sr(s+j)*0.4})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(ang)*len,cy+Math.sin(ang)*len); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx+Math.cos(ang)*len*0.6,cy+Math.sin(ang)*len*0.6);
        ctx.lineTo(cx+Math.cos(ang+0.5)*len*0.3,cy+Math.sin(ang+0.5)*len*0.3); ctx.stroke();
      }
    });
  } else if (fx === 'Shadow') {
    const sg = ctx.createRadialGradient(300,300,120,300,300,340);
    sg.addColorStop(0,'transparent'); sg.addColorStop(0.6,'transparent'); sg.addColorStop(1,'rgba(0,0,0,0.65)');
    ctx.fillStyle = sg; ctx.fillRect(0,0,SIZE,SIZE);
    ctx.fillStyle = 'rgba(30,15,60,0.18)'; ctx.fillRect(0,0,SIZE,SIZE);
  }
  ctx.restore();
}

// ── FRAME ─────────────────────────────────────────────────────────────────────

function drawFrame(ctx, rarity) {
  ctx.save();
  if (rarity === 'Mediocre') {
    ctx.strokeStyle = '#4C1D95'; ctx.lineWidth = 5;
    rrect(ctx,2.5,2.5,SIZE-5,SIZE-5,22); ctx.stroke();
  } else if (rarity === 'Rare') {
    const rg = ctx.createLinearGradient(0,0,SIZE,SIZE);
    rg.addColorStop(0,'#3B82F6'); rg.addColorStop(0.5,'#818CF8'); rg.addColorStop(1,'#3B82F6');
    ctx.strokeStyle = rg; ctx.lineWidth = 7;
    ctx.shadowColor = '#3B82F6'; ctx.shadowBlur = 18;
    rrect(ctx,3.5,3.5,SIZE-7,SIZE-7,22); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(99,102,241,0.3)'; ctx.lineWidth = 12;
    rrect(ctx,8,8,SIZE-16,SIZE-16,20); ctx.stroke();
  } else if (rarity === 'Legendary') {
    const lg = ctx.createLinearGradient(0,0,SIZE,SIZE);
    lg.addColorStop(0,'#FDE68A'); lg.addColorStop(0.25,'#F59E0B'); lg.addColorStop(0.5,'#FDE68A'); lg.addColorStop(0.75,'#D97706'); lg.addColorStop(1,'#FDE68A');
    ctx.strokeStyle = lg; ctx.lineWidth = 9;
    ctx.shadowColor = '#F59E0B'; ctx.shadowBlur = 35;
    rrect(ctx,4.5,4.5,SIZE-9,SIZE-9,22); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(253,230,138,0.4)'; ctx.lineWidth = 14;
    rrect(ctx,10,10,SIZE-20,SIZE-20,20); ctx.stroke();
    // Corner diamonds
    [[0,0],[SIZE,0],[0,SIZE],[SIZE,SIZE]].forEach(([cx,cy]) => {
      const dm = 22, ox = cx === 0 ? dm+8 : SIZE-dm-8, oy = cy === 0 ? dm+8 : SIZE-dm-8;
      ctx.fillStyle = '#F59E0B'; ctx.shadowColor = '#F59E0B'; ctx.shadowBlur = 10;
      ctx.save(); ctx.translate(ox,oy); ctx.rotate(Math.PI/4); ctx.fillRect(-dm/2,-dm/2,dm,dm); ctx.restore();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#FDE68A'; ctx.save(); ctx.translate(ox,oy); ctx.rotate(Math.PI/4); ctx.fillRect(-dm/4,-dm/4,dm/2,dm/2); ctx.restore();
    });
  }
  ctx.restore();
}

// ── HELPERS ───────────────────────────────────────────────────────────────────

function drawStar(ctx, cx, cy, outerR, innerR, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    i === 0 ? ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
             : ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  ctx.closePath(); ctx.fill();
}

// ── PUBLIC API ────────────────────────────────────────────────────────────────

export async function generateNFTArt(traits) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE; canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const img = await loadDonkeyImage();

  drawBackground(ctx, traits.background);
  if (traits.outfit && traits.outfit !== 'Naked') drawCape(ctx, traits.outfit);
  drawDonkey(ctx, img);
  if (traits.outfit && traits.outfit !== 'Naked') drawOutfitFront(ctx, traits.outfit);
  drawAccessory(ctx, traits.accessory);
  drawEyeFX(ctx, traits.eyes);
  drawSpecialFX(ctx, traits.specialFx, traits.rarity);
  drawFrame(ctx, traits.rarity);

  return canvas.toDataURL('image/png');
}

export async function generateNFTArtProgressive(traits, onStep) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE; canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const img = await loadDonkeyImage();

  drawBackground(ctx, traits.background);
  onStep(canvas.toDataURL('image/png'), 'background');

  await delay(200);
  if (traits.outfit && traits.outfit !== 'Naked') drawCape(ctx, traits.outfit);
  drawDonkey(ctx, img);
  onStep(canvas.toDataURL('image/png'), 'donkey');

  await delay(180);
  if (traits.outfit && traits.outfit !== 'Naked') drawOutfitFront(ctx, traits.outfit);
  drawAccessory(ctx, traits.accessory);
  onStep(canvas.toDataURL('image/png'), 'accessories');

  await delay(180);
  drawEyeFX(ctx, traits.eyes);
  drawSpecialFX(ctx, traits.specialFx, traits.rarity);
  drawFrame(ctx, traits.rarity);
  onStep(canvas.toDataURL('image/png'), 'complete');

  return canvas.toDataURL('image/png');
}
```

**Step 2: Verify file exists**

```bash
ls -lh /Users/nirikshapatel/Documents/donkey_pow/frontend/src/lib/nftArtGenerator.js
```

Expected: file exists, size ~8–12 KB

**Step 3: Commit**

```bash
git add frontend/src/lib/nftArtGenerator.js
git commit -m "feat: add canvas-based NFT art generator"
```

---

## Task 3: Create useNFTArt hook

**Files:**
- Create: `frontend/src/hooks/useNFTArt.js`

**Step 1: Create the hook**

```javascript
import { useState, useEffect } from 'react';
import { generateNFTArt, generateNFTArtProgressive } from '../lib/nftArtGenerator';

export function useNFTArt(traits) {
  const [artUrl, setArtUrl] = useState(null);
  const [generating, setGenerating] = useState(false);

  const key = traits
    ? `${traits.tokenId}-${traits.rarity}-${traits.background}-${traits.accessory}-${traits.specialFx}`
    : null;

  useEffect(() => {
    if (!key || !traits?.rarity) return;
    let cancelled = false;
    setGenerating(true);
    setArtUrl(null);
    generateNFTArt(traits)
      .then(url => { if (!cancelled) { setArtUrl(url); setGenerating(false); } })
      .catch(() => { if (!cancelled) setGenerating(false); });
    return () => { cancelled = true; };
  }, [key]);

  return { artUrl, generating };
}

export function useNFTArtProgressive(traits, enabled) {
  const [artUrl, setArtUrl] = useState(null);
  const [stage, setStage] = useState(null);

  useEffect(() => {
    if (!enabled || !traits?.rarity) return;
    let cancelled = false;
    setArtUrl(null); setStage(null);
    generateNFTArtProgressive(traits, (url, stageName) => {
      if (!cancelled) { setArtUrl(url); setStage(stageName); }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [enabled, traits?.tokenId]);

  return { artUrl, stage };
}
```

**Step 2: Commit**

```bash
git add frontend/src/hooks/useNFTArt.js
git commit -m "feat: add useNFTArt and useNFTArtProgressive hooks"
```

---

## Task 4: Update NFTCard.jsx

**Files:**
- Modify: `frontend/src/components/NFTCard.jsx`

**Step 1: Replace entire file**

```jsx
import { motion } from "framer-motion";
import { useNFTArt } from "../hooks/useNFTArt";

const RARITY_STYLES = {
  Mediocre:  { border: "#4C1D95", badge: "#7C3AED", glow: "#7C3AED33" },
  Rare:      { border: "#1E40AF", badge: "#3B82F6", glow: "#3B82F655" },
  Legendary: { border: "#92400E", badge: "#F59E0B", glow: "#F59E0B66" },
};

export default function NFTCard({ nft, highlighted = false }) {
  const style = RARITY_STYLES[nft.rarity] || RARITY_STYLES.Mediocre;
  const { artUrl, generating } = useNFTArt(nft?.rarity ? nft : null);

  const traits = [
    { label: "Background", value: nft.background },
    { label: "Fur",        value: nft.fur        },
    { label: "Eyes",       value: nft.eyes       },
    { label: "Mouth",      value: nft.mouth      },
    { label: "Accessory",  value: nft.accessory  },
    { label: "Outfit",     value: nft.outfit     },
    { label: "Special FX", value: nft.specialFx  },
  ];

  return (
    <motion.div
      className={`nft-card ${highlighted ? "nft-card--highlighted" : ""}`}
      style={{ borderColor: style.border }}
      whileHover={{ y: -6, boxShadow: `0 16px 48px ${style.glow}` }}
      transition={{ duration: 0.2 }}
    >
      <div className="nft-card__header">
        <span className="nft-id">Donkey #{nft.tokenId}</span>
        <span className="rarity-badge" style={{ background: style.badge }}>
          {nft.rarity === "Legendary" && "⭐ "}
          {nft.rarity}
        </span>
      </div>

      <div className="nft-card__art">
        {artUrl ? (
          <img
            src={artUrl}
            alt={`Donkey POW #${nft.tokenId}`}
            className="nft-art-image"
          />
        ) : (
          <div className={`nft-art-skeleton${generating ? " nft-art-skeleton--active" : ""}`} />
        )}
      </div>

      <div className="nft-card__traits">
        {traits.map(({ label, value }) => (
          <div key={label} className="trait-row">
            <span className="trait-label">{label}</span>
            <span className="trait-value">{value || "—"}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/NFTCard.jsx
git commit -m "feat: replace emoji art with canvas-generated NFT image in NFTCard"
```

---

## Task 5: Update NFTReveal.jsx with progressive reveal

**Files:**
- Modify: `frontend/src/components/NFTReveal.jsx`

**Step 1: Replace entire file**

```jsx
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNFTs } from "../hooks/useNFTs";
import { useNFTArtProgressive } from "../hooks/useNFTArt";
import NFTCard from "./NFTCard";

const RARITY_PARTICLE_COLORS = {
  Legendary: ["#F59E0B", "#FDE68A", "#D97706", "#FBBF24"],
  Rare:      ["#3B82F6", "#818CF8", "#60A5FA", "#A5B4FC"],
  Mediocre:  ["#7C3AED", "#A855F7", "#8B5CF6", "#C084FC"],
};

function ParticleBurst({ rarity }) {
  const colors = RARITY_PARTICLE_COLORS[rarity] || RARITY_PARTICLE_COLORS.Mediocre;
  const particles = Array.from({ length: rarity === "Legendary" ? 24 : 12 }, (_, i) => ({
    id: i,
    angle: (i / (rarity === "Legendary" ? 24 : 12)) * 360,
    color: colors[i % colors.length],
    size: 4 + Math.sin(i * 1.3) * 4,
    dist: 80 + Math.cos(i * 0.9) * 60,
  }));

  return (
    <div className="particle-burst">
      {particles.map(p => (
        <motion.div
          key={p.id}
          className="particle"
          style={{ background: p.color, width: p.size, height: p.size, borderRadius: "50%" }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{
            x: Math.cos((p.angle * Math.PI) / 180) * p.dist,
            y: Math.sin((p.angle * Math.PI) / 180) * p.dist,
            opacity: 0,
            scale: 0,
          }}
          transition={{ duration: 0.9, ease: "easeOut", delay: p.id * 0.02 }}
        />
      ))}
    </div>
  );
}

export default function NFTReveal({ mintedNFT }) {
  const { nfts, refresh } = useNFTs();
  const audioRef = useRef(null);
  const [showParticles, setShowParticles] = useState(false);

  const displayNFT = mintedNFT
    ? (nfts.find(n => n.tokenId === mintedNFT.tokenId) ?? {
        ...mintedNFT,
        background: "Galaxy", fur: "Cosmic", eyes: "Glowing",
        mouth: "Smile", accessory: "None", outfit: "Naked", specialFx: "None",
      })
    : null;

  const { artUrl, stage } = useNFTArtProgressive(displayNFT, !!displayNFT);

  useEffect(() => {
    if (!mintedNFT) return;
    refresh();
  }, [mintedNFT, refresh]);

  useEffect(() => {
    if (stage !== "complete") return;
    setShowParticles(true);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
    const t = setTimeout(() => setShowParticles(false), 1200);
    return () => clearTimeout(t);
  }, [stage]);

  return (
    <>
      <audio ref={audioRef} src="/sounds/mint-success.mp3" preload="auto" />
      <AnimatePresence>
        {displayNFT && (
          <motion.div
            className="nft-reveal"
            initial={{ opacity: 0, scale: 0.75, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: "spring", stiffness: 180, damping: 16 }}
          >
            <h3 className={`reveal-title reveal-title--${(displayNFT.rarity || "Mediocre").toLowerCase()}`}>
              {displayNFT.rarity === "Legendary" ? "⭐ LEGENDARY DROP ⭐" :
               displayNFT.rarity === "Rare" ? "💎 Rare Donkey!" : "🎉 You minted a Donkey!"}
            </h3>

            <div className="reveal-art-wrapper">
              {showParticles && <ParticleBurst rarity={displayNFT.rarity} />}
              {artUrl ? (
                <motion.img
                  key={stage}
                  src={artUrl}
                  alt={`Donkey POW #${displayNFT.tokenId}`}
                  className="reveal-art-image"
                  initial={{ opacity: 0.6 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.15 }}
                />
              ) : (
                <div className="reveal-art-skeleton" />
              )}
              {stage && stage !== "complete" && (
                <div className="reveal-stage-label">{
                  stage === "background" ? "Setting the scene..." :
                  stage === "donkey"     ? "Summoning your donkey..." :
                  stage === "accessories" ? "Adding traits..." : ""
                }</div>
              )}
            </div>

            {stage === "complete" && (
              <motion.div
                className="reveal-traits"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <span className="reveal-trait-pill">🖼 {displayNFT.background}</span>
                {displayNFT.accessory && displayNFT.accessory !== "None" && (
                  <span className="reveal-trait-pill">✨ {displayNFT.accessory}</span>
                )}
                {displayNFT.specialFx && displayNFT.specialFx !== "None" && (
                  <span className="reveal-trait-pill">🔥 {displayNFT.specialFx}</span>
                )}
                <span className="reveal-trait-pill">#{displayNFT.tokenId}</span>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
```

**Step 2: Commit**

```bash
git add frontend/src/components/NFTReveal.jsx
git commit -m "feat: add progressive canvas reveal with particle burst to NFTReveal"
```

---

## Task 6: Update CSS

**Files:**
- Modify: `frontend/src/index.css`

**Step 1: Append to the end of `frontend/src/index.css`**

```css
/* ── NFT ART CANVAS ─────────────────────────────── */
.nft-art-image {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 8px;
}

.nft-art-skeleton {
  width: 100%;
  height: 280px;
  background: var(--card);
  border-radius: 8px;
}

.nft-art-skeleton--active {
  background: linear-gradient(90deg, var(--card) 25%, var(--card-hover) 50%, var(--card) 75%);
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.4s infinite;
}

@keyframes skeleton-shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* ── NFT CARD ART AREA (remove fixed min-height now art fills it) ─── */
.nft-card__art {
  padding: 0;
  min-height: unset;
  background: none;
}

/* ── REVEAL ─────────────────────────────────────── */
.reveal-art-wrapper {
  position: relative;
  width: 320px;
  margin: 0 auto 1.5rem;
}

.reveal-art-image {
  width: 100%;
  border-radius: 16px;
  display: block;
  box-shadow: 0 8px 40px rgba(0,0,0,0.5);
}

.reveal-art-skeleton {
  width: 100%;
  height: 320px;
  border-radius: 16px;
  background: linear-gradient(90deg, var(--card) 25%, var(--card-hover) 50%, var(--card) 75%);
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.4s infinite;
}

.reveal-stage-label {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0,0,0,0.65);
  backdrop-filter: blur(6px);
  color: var(--text-dim);
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
  white-space: nowrap;
}

.reveal-title--legendary {
  font-size: 1.6rem;
  background: linear-gradient(135deg, #FDE68A 0%, #F59E0B 50%, #FDE68A 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 0.04em;
}

.reveal-title--rare {
  background: linear-gradient(135deg, #60A5FA 0%, #818CF8 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.reveal-traits {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.reveal-trait-pill {
  background: rgba(124,58,237,0.2);
  border: 1px solid var(--border);
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  font-size: 0.78rem;
  color: var(--text-dim);
  font-weight: 500;
}

/* ── PARTICLE BURST ─────────────────────────────── */
.particle-burst {
  position: absolute;
  top: 50%;
  left: 50%;
  pointer-events: none;
  z-index: 10;
}

.particle {
  position: absolute;
  transform: translate(-50%, -50%);
}
```

**Step 2: Commit**

```bash
git add frontend/src/index.css
git commit -m "feat: add NFT art canvas, skeleton, reveal, and particle CSS"
```

---

## Task 7: Visual smoke test

**Step 1: Start hardhat node + deploy**

```bash
npx hardhat node &
sleep 3
npm run deploy:local && npm run copy-abis
```

**Step 2: Start frontend**

```bash
cd frontend && npm run dev
```

**Step 3: Open http://localhost:5173 and verify**

- [ ] Home page loads with no console errors
- [ ] Connect MetaMask wallet
- [ ] DONK balance shows in navbar
- [ ] Buy Treasure Chest → Approve → Buy flow completes
- [ ] Open Chest → progressive reveal plays (scene, donkey, accessories, effects)
- [ ] Final NFT image shows the donkey PNG with trait layers
- [ ] Rarity badge matches frame style (purple/blue/gold)
- [ ] Gallery page shows NFT cards with canvas art (not emojis)
- [ ] Legendary tier shows gold frame + particle burst on reveal
- [ ] `npm run build` passes with no errors

**Step 4: Build check**

```bash
cd /Users/nirikshapatel/Documents/donkey_pow/frontend && npm run build 2>&1
```

Expected: `✓ built` with no errors

**Step 5: Final commit**

```bash
cd /Users/nirikshapatel/Documents/donkey_pow
git add -A
git commit -m "feat: NFT art pipeline v1 — canvas compositing complete"
```
