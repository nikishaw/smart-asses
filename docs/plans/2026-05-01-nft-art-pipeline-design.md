# NFT Art Pipeline — Design

**Date:** 2026-05-01
**Approach:** Browser-side Canvas compositing (Approach B)

---

## Goal

Replace the current emoji/CSS NFT display with a real canvas-composited art pipeline that uses the donkey PNG as the base image and layers traits on top. Output is a deterministic PNG `dataURL` per NFT.

---

## Architecture

**Core module:** `frontend/src/lib/nftArtGenerator.js`

```
generateNFTArt(traits) → Promise<dataURL>
```

- Input: trait object `{ background, fur, eyes, mouth, accessory, outfit, specialFx, rarity, tokenId }`
- Output: 600×600 PNG as base64 `dataURL`
- Donkey PNG loaded once, cached in module scope
- All drawing via Canvas 2D API — no external accessory asset files

**Layer stack (bottom → top):**
1. Background — gradient/scene fill
2. Donkey base PNG — centered, scaled to fit
3. Outfit layer — cape, armor, collar
4. Accessory layer — hat, crown, chain, glasses, halo, earring
5. Eye FX layer — laser beams, heart pupils
6. Special FX — glow, lightning, ice, particles
7. Rarity frame — border treatment

---

## Visual Definitions

### Backgrounds

| Trait | Colors / Style |
|---|---|
| Desert | `#F59E0B` → `#92400E` warm gradient |
| Galaxy | `#0F0A1E` + white star dots |
| Forest | `#064E3B` → `#10B981` green mist |
| Neon City | `#0F0A1E` + neon pink/cyan streaks |
| Ocean | `#0369A1` → `#06B6D4` |
| Lava | `#7F1D1D` → `#EF4444` + inner radial glow |
| Snow | `#BFDBFE` → `#EFF6FF` |
| Rainbow | 7-stop spectrum arc |

### Accessories (all canvas-drawn)

| Accessory | Visual |
|---|---|
| Top Hat | Black brim + tall body between the ears |
| Crown | Gold jagged crown between ears |
| Halo | Gold ellipse ring above head |
| Chain | Gold curved chain at neck |
| Glasses | Two rounded lenses over eyes |
| Bandana | Red/black triangle at lower neck |
| Earring | Gold circle at right ear |
| Cape | Large colored sweep behind shoulders |
| Armor | Silver shoulder plates |

### Special FX

| FX | Visual |
|---|---|
| Fire Aura | Orange/red radial glow at edges |
| Lightning | 3 electric-blue zigzag bolts |
| Rainbow | Wide spectrum arc over top |
| Ice | Blue crystal shards at corners |
| Shadow | Dark vignette + desaturated edges |

### Rarity Frames

| Tier | Frame |
|---|---|
| Mediocre | 4px solid border, muted palette |
| Rare | 6px gradient border (blue shimmer) + inner glow |
| Legendary | 8px ornate gold border + corner diamonds + outer golden glow |

---

## New Files

| File | Purpose |
|---|---|
| `frontend/public/donkey.png` | Base donkey asset |
| `frontend/src/lib/nftArtGenerator.js` | Core canvas compositor |
| `frontend/src/hooks/useNFTArt.js` | React hook wrapping generator |

## Modified Files

| File | Change |
|---|---|
| `frontend/src/components/NFTCard.jsx` | Replace emoji div with `<img src={artUrl}>` |
| `frontend/src/components/NFTReveal.jsx` | Staged reveal animation using canvas draw steps |
| `frontend/src/index.css` | Art canvas / skeleton styles |

---

## Reveal Experience

1. Chest opens → card flips (Framer Motion `rotateY`)
2. Canvas draws progressively: background (200ms) → donkey (400ms) → accessories (600ms) → effects + frame (800ms)
3. Legendary tier adds 1s particle burst
4. Card settles with spring physics

---

## `useNFTArt` Hook API

```js
const { artUrl, generating } = useNFTArt(traits)
// artUrl: null while generating, then dataURL string
// generating: boolean for skeleton state
```

---

## Constraints

- Canvas size: 600×600px
- Deterministic: same traits → same image always
- No external accessory PNG/SVG files — all drawn via Canvas 2D
- Single external asset: `donkey.png`
- Works offline / no CDN dependency
