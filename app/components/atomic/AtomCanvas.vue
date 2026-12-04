<script setup lang="ts">
import { animate, createTimeline, onScroll } from 'animejs'
import type { MatterStageIndex } from '~/composables/useAtomState'

const { scrollProgress, activeStage, orbitProgress } = useAtomState()

const rootRef = ref<HTMLElement | null>(null)
const isPortrait = ref(false)

let scrollObs: ReturnType<typeof onScroll> | null = null
let masterTl: ReturnType<typeof createTimeline> | null = null
let orbitRafId: number | null = null
let enterAnim: ReturnType<typeof animate> | null = null

/** Spin stretched over more scroll — less sensitive per wheel tick */
const SPIN_END_PROGRESS = 0.58
const SPIN_MAX_DEG = 360
/** Shell scale completes around tl pos 100 / ~535 */
const SHELL_SCALE_END_P = 0.19
const SHELL_SCALE_MAX = 1.48
/** Higher = snappier follow; lower = stronger ease-out lag on spin only */
const SPIN_EASE_FOLLOW = 4.2
/** Skip microscopic spin DOM writes (helps prod jank without visible hitch) */
const SPIN_WRITE_EPS = 0.35
/** Instant jump to top only (not normal wheel-up) — snap TL; down stays smooth */
const JUMP_UP_DELTA = -0.2
const TOP_ZONE = 0.06
/** Exact top (p≈0): guarantee at least this much spin ease-out */
const TOP_SPIN_MIN_TRAVEL = 90

let displayedSpinDeg = 0
let spinTargetDeg = 0
let lastScrollP = 0
let savedTlSyncSmooth: number | null = null
let jumpSnapTimer: ReturnType<typeof setTimeout> | null = null
let jumpSnapping = false

/**
 * Orbit section progress anchors (keep in sync with StageOrbits DESKTOP_ENTER / LAND):
 * case 2 (3rd slide) ≈ 0.54, last enter ≈ 0.93 → halfway last ≈ 0.965
 */
const ORBIT_THIRD_SLIDE = 0.54
const ORBIT_FADE_END = 0.965
const SHELL_GROW_MAX = 1.12
/** Nucleon fission starts at tl pos 195; hide shells while nucleons are split */
const NUCLEON_MERGE_TL = 195
const NUCLEON_FADE_TL = 180

function shellOpacityFromOrbit(p: number) {
  if (p <= ORBIT_THIRD_SLIDE) return 0.92
  if (p >= ORBIT_FADE_END) return 0
  const t = (p - ORBIT_THIRD_SLIDE) / (ORBIT_FADE_END - ORBIT_THIRD_SLIDE)
  return 0.92 * (1 - t)
}

/** Extra scale on top of timeline base; grows until 3rd slide, then holds */
function shellGrowFromOrbit(p: number) {
  const t = Math.max(0, Math.min(1, p / ORBIT_THIRD_SLIDE))
  return 1 + (SHELL_GROW_MAX - 1) * t
}

let shellGrowEl: SVGGElement | null = null
let shellBodyEl: SVGGElement | null = null
let shellFieldEl: SVGGElement | null = null
let lastShellOpacity = -1
let lastShellGrow = -1

function cacheShellEls() {
  if (!rootRef.value) return
  shellGrowEl = rootRef.value.querySelector('.atom-shells-grow')
  shellBodyEl = rootRef.value.querySelector('.atom-shells')
  shellFieldEl = rootRef.value.querySelector('.atom-field')
}

function applyShellVisuals() {
  if (!import.meta.client || !rootRef.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (!shellBodyEl) cacheShellEls()
  if (!shellBodyEl) return

  // Hero: always show resting atom (orbitProgress can be stale after jump-scroll)
  const baseOpacity =
    activeStage.value >= 2
      ? 0
      : activeStage.value === 0
        ? 0.92
        : shellOpacityFromOrbit(orbitProgress.value)
  // Keep electron shells hidden until nucleons have merged back (tl <= 195),
  // including while masterTl catches up on scroll-up due to sync smoothing
  const tlTime = masterTl?.currentTime ?? 0
  const mergeFactor =
    tlTime >= NUCLEON_MERGE_TL
      ? 0
      : tlTime <= NUCLEON_FADE_TL
        ? 1
        : (NUCLEON_MERGE_TL - tlTime) / (NUCLEON_MERGE_TL - NUCLEON_FADE_TL)
  const opacity = baseOpacity * mergeFactor
  const scale =
    activeStage.value === 0 ? 1 : shellGrowFromOrbit(orbitProgress.value)

  if (opacity !== lastShellOpacity) {
    lastShellOpacity = opacity
    shellBodyEl.style.opacity = String(opacity)
    if (shellFieldEl) shellFieldEl.style.opacity = String(opacity)
  }
  if (scale !== lastShellGrow) {
    lastShellGrow = scale
    shellGrowEl?.setAttribute('transform', `scale(${scale.toFixed(4)})`)
  }
}

watch([orbitProgress, activeStage], applyShellVisuals)

const svgViewBox = computed(() =>
  isPortrait.value ? '-235 -360 470 720' : '-520 -400 1040 800'
)

function updateViewportRatio() {
  if (!import.meta.client) return
  isPortrait.value = window.innerWidth < 768
}

onMounted(() => {
  updateViewportRatio()
  window.addEventListener('resize', updateViewportRatio, { passive: true })

  if (!rootRef.value) return

  const svg = rootRef.value.querySelector<SVGElement>('.atom-svg')
  if (svg && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    enterAnim = animate(svg, {
      opacity: [0, 1],
      duration: 1100,
      delay: 120,
      ease: 'outExpo',
    })
  }

  cacheShellEls()
  applyShellVisuals()

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const pageTarget = document.querySelector<HTMLElement>('.atomic-page')
  if (!pageTarget) return

  const spinEl = rootRef.value.querySelector<SVGGElement>('.atom-shells-spin')
  const shellsEl = rootRef.value.querySelector<SVGGElement>('.atom-shells')
  let lastShellScale = -1
  let lastVueScrollBucket = -1
  let lastWrittenSpinDeg = 0

  function spinTargetFromProgress(p: number) {
    const t = Math.max(0, Math.min(1, p / SPIN_END_PROGRESS))
    return SPIN_MAX_DEG * t
  }

  function applySpinDeg(deg: number) {
    // SVG rotate around 0,0 (CSS transform-box was orbiting fill-box → shells drift)
    displayedSpinDeg = deg
    const settling = Math.abs(deg - spinTargetDeg) <= SPIN_WRITE_EPS
    if (!settling && Math.abs(deg - lastWrittenSpinDeg) < SPIN_WRITE_EPS) return
    lastWrittenSpinDeg = deg
    spinEl?.setAttribute('transform', `rotate(${deg.toFixed(2)})`)
  }

  /** Scale stays 1:1 with scroll — not lagged by timeline sync */
  function applyShellScaleInstant(p: number) {
    if (!shellsEl) return
    const t = Math.max(0, Math.min(1, p / SHELL_SCALE_END_P))
    const scale = 1 + (SHELL_SCALE_MAX - 1) * t
    if (scale === lastShellScale) return
    lastShellScale = scale
    shellsEl.setAttribute('transform', `scale(${scale.toFixed(4)})`)
  }

  function atomSpinVisible() {
    if (activeStage.value >= 2) return false
    if (activeStage.value === 0) return true
    return shellOpacityFromOrbit(orbitProgress.value) > 0.001
  }

  function setTimelineSyncInstant(on: boolean) {
    if (!scrollObs || typeof scrollObs.syncSmooth !== 'number') return
    if (on) {
      if (savedTlSyncSmooth === null) savedTlSyncSmooth = scrollObs.syncSmooth
      scrollObs.syncSmooth = 1
    } else if (savedTlSyncSmooth !== null) {
      scrollObs.syncSmooth = savedTlSyncSmooth
      savedTlSyncSmooth = null
    }
  }

  function hardSeekMaster(p: number) {
    if (!masterTl) return
    const duration = Number(masterTl.duration) || 1
    masterTl.seek(duration * Math.max(0, Math.min(1, p)), true)
  }

  scrollObs = onScroll({
    target: pageTarget,
    enter: 'top top',
    leave: 'bottom bottom',
    // Ease-out scrub for fission / quarks / explosion (normal scroll)
    sync: 0.2,
    onUpdate: (self) => {
      const p = Math.max(0, Math.min(1, self.progress))
      const deltaP = p - lastScrollP
      lastScrollP = p

      // Progress bar via CSS var — no Vue re-render of HUD each frame
      document.documentElement.style.setProperty(
        '--atom-scroll-p',
        p.toFixed(4)
      )
      const bucket = (p * 50) | 0
      if (bucket !== lastVueScrollBucket) {
        lastVueScrollBucket = bucket
        scrollProgress.value = p
      }

      // Instant jump landing in top zone only — never on normal wheel-up mid-page
      if (deltaP <= JUMP_UP_DELTA && p < TOP_ZONE) {
        if (!jumpSnapping) {
          jumpSnapping = true
          setTimelineSyncInstant(true)
          hardSeekMaster(p)
          if (p < 0.02) {
            const to = spinTargetFromProgress(p)
            if (Math.abs(displayedSpinDeg - to) < TOP_SPIN_MIN_TRAVEL) {
              applySpinDeg(to + TOP_SPIN_MIN_TRAVEL)
            }
          }
        }
        if (jumpSnapTimer) clearTimeout(jumpSnapTimer)
        jumpSnapTimer = setTimeout(() => {
          setTimelineSyncInstant(false)
          jumpSnapTimer = null
          jumpSnapping = false
        }, 100)
      }

      applyShellScaleInstant(p)
      spinTargetDeg = spinTargetFromProgress(p)

      // Stage 4 starts with the supernova (~tl 470 / total ~530 ≈ 0.89).
      // The hold after the blast keeps the finished star through contact + footer.
      let nextStage: MatterStageIndex = 0
      if (p < 0.14) nextStage = 0
      else if (p < 0.48) nextStage = 1
      else if (p < 0.68) nextStage = 2
      else if (p < 0.89) nextStage = 3
      else nextStage = 4

      if (nextStage !== activeStage.value) {
        activeStage.value = nextStage
      }
      if (nextStage === 0 && orbitProgress.value !== 0) {
        orbitProgress.value = 0
      }
    },
  })

  const eAngles = { a1: 0.35, a2: 2.45, a3: 4.35 }
  const RX = 225
  const RY = 78

  const e1 = rootRef.value.querySelector<SVGGElement>('.atom-electron-1')
  const e2 = rootRef.value.querySelector<SVGGElement>('.atom-electron-2')
  const e3 = rootRef.value.querySelector<SVGGElement>('.atom-electron-3')

  let lastFrameTime = performance.now()
  let electronFrame = 0

  const tickElectrons = (now: number) => {
    // Past fission — stop DOM writes (resume when stage drops below 2)
    if (activeStage.value >= 2) {
      orbitRafId = null
      return
    }

    // Re-check shell visibility as masterTl eases back past NUCLEON_MERGE_TL
    applyShellVisuals()

    const dt = Math.min(0.06, (now - lastFrameTime) / 1000)
    lastFrameTime = now

    eAngles.a1 += dt * 1.15
    eAngles.a2 -= dt * 0.88
    eAngles.a3 += dt * 1.42

    // Electrons at ~30fps (SVG user units); spin stays full rate on CSS layer
    electronFrame++
    if (electronFrame % 2 === 0) {
      e1?.setAttribute(
        'transform',
        `translate(${(RX * Math.cos(eAngles.a1)).toFixed(1)}, ${(RY * Math.sin(eAngles.a1)).toFixed(1)})`
      )
      e2?.setAttribute(
        'transform',
        `translate(${(RX * Math.cos(eAngles.a2)).toFixed(1)}, ${(RY * Math.sin(eAngles.a2)).toFixed(1)})`
      )
      e3?.setAttribute(
        'transform',
        `translate(${(RX * Math.cos(eAngles.a3)).toFixed(1)}, ${(RY * Math.sin(eAngles.a3)).toFixed(1)})`
      )
    }

    if (atomSpinVisible()) {
      const err = spinTargetDeg - displayedSpinDeg
      if (Math.abs(err) > 0.08) {
        const step = 1 - Math.exp(-SPIN_EASE_FOLLOW * dt)
        applySpinDeg(displayedSpinDeg + err * step)
      } else if (err !== 0) {
        applySpinDeg(spinTargetDeg)
      }
    }

    orbitRafId = window.requestAnimationFrame(tickElectrons)
  }

  function ensureOrbitRaf() {
    if (orbitRafId !== null) return
    lastFrameTime = performance.now()
    orbitRafId = window.requestAnimationFrame(tickElectrons)
  }

  watch(activeStage, (stage) => {
    if (stage < 2) ensureOrbitRaf()
  })

  ensureOrbitRaf()

  // Tighter/smaller fission on mobile so nucleons stay in frame
  const split = isPortrait.value
    ? {
        n1: { x: -145, y: -45, scale: 1.55 },
        n2: { x: 0, y: 58, scale: 1.7 },
        n3: { x: 145, y: -45, scale: 1.55 },
      }
    : {
        n1: { x: -245, y: -78, scale: 1.55 },
        n2: { x: 0, y: 100, scale: 1.7 },
        n3: { x: 245, y: -78, scale: 1.55 },
      }

  masterTl = createTimeline({
    autoplay: scrollObs,
    defaults: {
      ease: 'inOutSine',
      duration: 100,
    },
  })

  masterTl
    // =========================================================================
    // PHASE 1 (0 -> 140): WHOLE ATOM -> ORBITAL LENSES EXPAND
    // =========================================================================
    .add(
      '.atom-core-scene',
      {
        opacity: [0.3, 1],
        duration: 42,
        ease: 'outQuad',
      },
      0
    )
    // Shell scale is applied instantly in applyShellScaleInstant (not lagged by sync)

    // =========================================================================
    // PHASE 2 (185 -> 305): NUCLEUS FISSION (3 Optical Nucleons separate)
    // =========================================================================
    .add(
      '.nucleus-halo',
      {
        scale: [1, 2.2],
        opacity: [0.75, 0.35],
      },
      180
    )
    .add(
      '.nucleon-1',
      {
        translateX: [-7, split.n1.x],
        translateY: [-5, split.n1.y],
        scale: [0.85, split.n1.scale],
      },
      195
    )
    .add(
      '.nucleon-2',
      {
        translateX: [9, split.n2.x],
        translateY: [-4, split.n2.y],
        scale: [0.88, split.n2.scale],
      },
      195
    )
    .add(
      '.nucleon-3',
      {
        translateX: [-4, split.n3.x],
        translateY: [8, split.n3.y],
        scale: [0.85, split.n3.scale],
      },
      195
    )

    // =========================================================================
    // PHASE 3 (305 -> 425): QUARK DECONFINEMENT (Quarks emerge FROM inside Protons & Neutrons)
    // =========================================================================
    .add(
      '.nucleon-shell',
      {
        scale: [1, 1.45],
        opacity: [0.92, 0.14],
      },
      305
    )
    .add(
      '.nucleon-quarks',
      {
        opacity: [0, 1],
      },
      302
    )
    .add(
      '.sub-q-1',
      {
        translateX: [0, -17],
        translateY: [0, -13],
        scale: [0.25, 0.72],
      },
      308
    )
    .add(
      '.sub-q-2',
      {
        translateX: [0, 17],
        translateY: [0, -11],
        scale: [0.25, 0.72],
      },
      311
    )
    .add(
      '.sub-q-3',
      {
        translateX: [0, 0],
        translateY: [0, 18],
        scale: [0.25, 0.75],
      },
      314
    )

    // =========================================================================
    // PHASE 4 (415 -> 530): SYNTHESIS / EXPLOSION, then hold finished star
    // =========================================================================
    // Step 1 (415 -> 455): Quarks retreat back inside their Protons & Neutrons
    .add(
      '.sub-q-1, .sub-q-2, .sub-q-3',
      {
        translateX: 0,
        translateY: 0,
        scale: 0.2,
        opacity: [1, 0],
        duration: 40,
      },
      415
    )
    .add(
      '.nucleon-shell',
      {
        scale: [1.45, 0.9],
        opacity: [0.14, 0.85],
        duration: 40,
      },
      418
    )
    // Step 2 (430 -> 470): The 3 Nucleons collide into the center (0, 0) and merge
    .add(
      '.nucleon-1',
      {
        translateX: [split.n1.x, 0],
        translateY: [split.n1.y, 0],
        scale: [split.n1.scale, 0.35],
        duration: 40,
        ease: 'inCubic',
      },
      430
    )
    .add(
      '.nucleon-2',
      {
        translateX: [split.n2.x, 0],
        translateY: [split.n2.y, 0],
        scale: [split.n2.scale, 0.35],
        duration: 40,
        ease: 'inCubic',
      },
      430
    )
    .add(
      '.nucleon-3',
      {
        translateX: [split.n3.x, 0],
        translateY: [split.n3.y, 0],
        scale: [split.n3.scale, 0.35],
        duration: 40,
        ease: 'inCubic',
      },
      430
    )
    // Nucleons stay fully opaque while they merge, and only vanish once merged
    .add(
      '.nucleon-1, .nucleon-2, .nucleon-3',
      {
        opacity: [1, 0],
        duration: 8,
        ease: 'inQuad',
      },
      466
    )
    // Halo fades out so nothing but the singularity is left at the end
    .add(
      '.nucleus-halo',
      {
        opacity: [0.35, 0],
        duration: 40,
      },
      458
    )
    // Step 3 (458 -> 494): Nucleon shells vanish; the supernova bursts out
    // only once the nucleons have finished colliding (tl 470)
    .add(
      '.nucleon-shell',
      {
        opacity: [0.85, 0],
        duration: 16,
      },
      458
    )
    .add(
      '.synthesis-core',
      {
        scaleX: [0.05, 2.85],
        scaleY: [0.05, 2.85],
        opacity: [0, 1],
        duration: 24,
        ease: 'outExpo',
      },
      470
    )
    .add(
      '.fusion-shockwave-1',
      {
        scale: [0.1, 4.2],
        opacity: [0, 0.9, 0],
        duration: 24,
        ease: 'outCubic',
      },
      470
    )
    .add(
      '.fusion-shockwave-2',
      {
        scale: [0.1, 3.1],
        opacity: [0, 0.75, 0],
        duration: 22,
        ease: 'outQuad',
      },
      472
    )
    // Hold the finished star through the rest of the page scroll so the
    // explosion is done around mid-contact (contact + footer map to this pad)
    .add(
      '.synthesis-core',
      {
        opacity: 1,
        duration: 36,
      },
      494
    )
})

onBeforeUnmount(() => {
  if (orbitRafId !== null) window.cancelAnimationFrame(orbitRafId)
  window.removeEventListener('resize', updateViewportRatio)
  if (jumpSnapTimer) clearTimeout(jumpSnapTimer)
  jumpSnapping = false
  if (
    scrollObs &&
    savedTlSyncSmooth !== null &&
    typeof scrollObs.syncSmooth === 'number'
  ) {
    scrollObs.syncSmooth = savedTlSyncSmooth
    savedTlSyncSmooth = null
  }
  enterAnim?.revert()
  masterTl?.revert()
  scrollObs?.revert()
})
</script>

<template>
  <div ref="rootRef" class="atom-canvas" aria-hidden="true">
    <svg
      class="atom-svg"
      :viewBox="svgViewBox"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <!-- Deep optical ambient halo -->
        <radialGradient id="halo-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#5b8cff" stop-opacity="0.22" />
          <stop offset="42%" stop-color="#a5c0ff" stop-opacity="0.06" />
          <stop offset="100%" stop-color="#000000" stop-opacity="0" />
        </radialGradient>

        <!-- Uniformly Visible Electron Shell Gradients -->
        <linearGradient id="orbit-3d-a" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.48" />
          <stop offset="50%" stop-color="#8bb0ff" stop-opacity="0.38" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0.44" />
        </linearGradient>

        <linearGradient id="orbit-3d-b" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#a5c0ff" stop-opacity="0.46" />
          <stop offset="50%" stop-color="#ffffff" stop-opacity="0.38" />
          <stop offset="100%" stop-color="#7da4ff" stop-opacity="0.44" />
        </linearGradient>

        <!-- Platinum / Cerenkov Nucleon Sphere -->
        <radialGradient id="nucleon-platinum" cx="35%" cy="32%" r="72%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98" />
          <stop offset="32%" stop-color="#b6cdff" stop-opacity="0.84" />
          <stop offset="68%" stop-color="#3c68d8" stop-opacity="0.4" />
          <stop offset="100%" stop-color="#0d1838" stop-opacity="0.16" />
        </radialGradient>

        <!-- Warm Photon Core Sphere -->
        <radialGradient id="nucleon-amber" cx="35%" cy="32%" r="72%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98" />
          <stop offset="30%" stop-color="#ffc2a8" stop-opacity="0.86" />
          <stop offset="65%" stop-color="#ff6b35" stop-opacity="0.38" />
          <stop offset="100%" stop-color="#361207" stop-opacity="0.15" />
        </radialGradient>

        <!-- Gluon Optical Flux Gradient -->
        <linearGradient id="gluon-flux" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85" />
          <stop offset="50%" stop-color="#7da4ff" stop-opacity="0.65" />
          <stop offset="100%" stop-color="#ff8c61" stop-opacity="0.85" />
        </linearGradient>

        <!-- Recombination Singularity Light -->
        <radialGradient id="synthesis-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="24%" stop-color="#c4d7ff" stop-opacity="0.48" />
          <stop offset="58%" stop-color="#5b8cff" stop-opacity="0.12" />
          <stop offset="100%" stop-color="#000000" stop-opacity="0" />
        </radialGradient>

        <!-- Black hole accretion disk: hot amber -> white -> cold blue -->
        <!-- Single blur + tight region — dual blur / 500% box chops scroll on prod -->
        <filter id="optical-bloom" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="soft-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      <!-- Ultra-subtle optical focal rings -->
      <g class="atom-field" stroke="rgba(255,255,255,0.03)" stroke-width="0.75">
        <circle cx="0" cy="0" r="140" fill="none" />
        <circle cx="0" cy="0" r="280" fill="none" />
      </g>

      <g class="atom-core-scene" opacity="0.3">
        <!-- Core Ambient Halo -->
        <circle
          class="nucleus-halo"
          cx="0"
          cy="0"
          r="230"
          fill="url(#halo-grad)"
        />

        <!-- STAGE 0 & 1: 3D Optical Electron Shells (Each electron bound inside its rotated orbit) -->
        <g class="atom-shells-grow">
          <g class="atom-shells-spin">
            <g class="atom-shells">
              <g transform="rotate(-26)">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="225"
                  ry="78"
                  fill="none"
                  stroke="url(#orbit-3d-a)"
                  stroke-width="1.25"
                />
                <g class="atom-electron-1">
                  <circle
                    cx="0"
                    cy="0"
                    r="14"
                    fill="rgba(91, 140, 255, 0.14)"
                  />
                  <circle cx="0" cy="0" r="6" fill="rgba(91, 140, 255, 0.32)" />
                  <circle cx="0" cy="0" r="3" fill="#ffffff" />
                </g>
              </g>

              <g transform="rotate(34)">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="225"
                  ry="78"
                  fill="none"
                  stroke="url(#orbit-3d-b)"
                  stroke-width="1.25"
                />
                <g class="atom-electron-2">
                  <circle
                    cx="0"
                    cy="0"
                    r="14"
                    fill="rgba(255, 255, 255, 0.12)"
                  />
                  <circle cx="0" cy="0" r="6" fill="rgba(165, 192, 255, 0.3)" />
                  <circle cx="0" cy="0" r="3" fill="#ffffff" />
                </g>
              </g>

              <g transform="rotate(88)">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="225"
                  ry="78"
                  fill="none"
                  stroke="url(#orbit-3d-a)"
                  stroke-width="1.15"
                />
                <g class="atom-electron-3">
                  <circle
                    cx="0"
                    cy="0"
                    r="14"
                    fill="rgba(255, 107, 53, 0.15)"
                  />
                  <circle cx="0" cy="0" r="6" fill="rgba(255, 140, 97, 0.34)" />
                  <circle cx="0" cy="0" r="3" fill="#ffffff" />
                </g>
              </g>
            </g>
          </g>
        </g>

        <!-- STAGE 2 & 3: 3 Nucleons (Protons & Neutrons) with their internal Quarks -->
        <g class="nucleus-group">
          <!-- Nucleon 1 (Proton: 2 Up + 1 Down Quarks inside) -->
          <g class="nucleon-1">
            <circle
              class="nucleon-shell"
              cx="0"
              cy="0"
              r="24"
              fill="url(#nucleon-amber)"
            />
            <circle
              class="nucleon-shell"
              cx="0"
              cy="0"
              r="32"
              fill="none"
              stroke="rgba(255, 255, 255, 0.14)"
              stroke-width="0.6"
            />
            <g class="nucleon-quarks" opacity="0">
              <g class="sub-q-1">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-amber)"
                  opacity="0.7"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.3)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#ff8c61"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-2">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-amber)"
                  opacity="0.7"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.3)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#ff8c61"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-3">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(165, 192, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#7da4ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
            </g>
            <g class="nucleon-quarks" opacity="0">
              <g class="sub-q-1">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-amber)"
                  opacity="0.7"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.3)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#ff8c61"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-2">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-amber)"
                  opacity="0.7"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.3)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#ff8c61"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-3">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(165, 192, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#7da4ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
            </g>
          </g>

          <!-- Nucleon 2 (Neutron: 1 Up + 2 Down Quarks inside) -->
          <g class="nucleon-2">
            <circle
              class="nucleon-shell"
              cx="0"
              cy="0"
              r="26"
              fill="url(#nucleon-platinum)"
            />
            <circle
              class="nucleon-shell"
              cx="0"
              cy="0"
              r="35"
              fill="none"
              stroke="rgba(165, 192, 255, 0.18)"
              stroke-width="0.6"
            />
            <g class="nucleon-quarks" opacity="0">
              <g class="sub-q-1">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(165, 192, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#7da4ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-2">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-amber)"
                  opacity="0.7"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.3)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#ff8c61"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-3">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#a5c0ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
            </g>
            <g class="nucleon-quarks" opacity="0">
              <g class="sub-q-1">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(165, 192, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#7da4ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-2">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-amber)"
                  opacity="0.7"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.3)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#ff8c61"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-3">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#a5c0ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
            </g>
          </g>

          <!-- Nucleon 3 (Proton: 2 Up + 1 Down Quarks inside) -->
          <g class="nucleon-3">
            <circle
              class="nucleon-shell"
              cx="0"
              cy="0"
              r="24"
              fill="url(#nucleon-platinum)"
            />
            <circle
              class="nucleon-shell"
              cx="0"
              cy="0"
              r="32"
              fill="none"
              stroke="rgba(255, 255, 255, 0.14)"
              stroke-width="0.6"
            />
            <g class="nucleon-quarks" opacity="0">
              <g class="sub-q-1">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(165, 192, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#7da4ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-2">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#a5c0ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-3">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-amber)"
                  opacity="0.7"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.3)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#ff8c61"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
            </g>
            <g class="nucleon-quarks" opacity="0">
              <g class="sub-q-1">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(165, 192, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#7da4ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-2">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-platinum)"
                  opacity="0.75"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.35)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#a5c0ff"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
              <g class="sub-q-3">
                <circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="url(#nucleon-amber)"
                  opacity="0.7"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="7"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.3)"
                  stroke-width="0.5"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="1.7"
                  fill="#ff8c61"
                  filter="url(#optical-bloom)"
                />
                <circle cx="0" cy="0" r="0.7" fill="#ffffff" />
              </g>
            </g>
          </g>
        </g>

        <!-- STAGE 4: Post-Fusion Supernova Explosion & Singularity Glow -->
        <g class="fusion-explosion-group">
          <circle
            class="synthesis-core"
            cx="0"
            cy="0"
            r="125"
            fill="url(#synthesis-grad)"
            opacity="0"
          />
          <circle
            class="fusion-shockwave-1"
            cx="0"
            cy="0"
            r="78"
            fill="none"
            stroke="#ffffff"
            stroke-width="1.8"
            filter="url(#optical-bloom)"
            opacity="0"
          />
          <circle
            class="fusion-shockwave-2"
            cx="0"
            cy="0"
            r="64"
            fill="none"
            stroke="#a5c0ff"
            stroke-width="1.2"
            opacity="0"
          />
        </g>
      </g>
    </svg>
  </div>
</template>

<style lang="scss" scoped>
.atom-canvas {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  background: $void;
  pointer-events: none;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(
      circle at 50% 50%,
      transparent 40%,
      rgb(0 0 0 / 82%) 100%
    );
    pointer-events: none;
  }
}

.atom-svg {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;

  @media (prefers-reduced-motion: reduce) {
    opacity: 1;
  }
}

.nucleon-1 {
  transform: translate(-7px, -5px) scale(0.85);
}

.nucleon-2 {
  transform: translate(9px, -4px) scale(0.88);
}

.nucleon-3 {
  transform: translate(-4px, 8px) scale(0.85);
}

</style>
