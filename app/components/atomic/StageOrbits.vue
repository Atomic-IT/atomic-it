<script setup lang="ts">
import { animate, createAnimatable, onScroll } from 'animejs'

type CaseKey = 'clinic' | 'selekt' | 'move3d' | 'cvportfolio' | 'nucleify'

type OrbitCase = {
  key: CaseKey
  image: string
  url?: string
}

const cases: readonly OrbitCase[] = [
  {
    key: 'clinic',
    image: '/images/work/wontwait.webp',
    url: 'https://staging.wontwait.app/',
  },
  {
    key: 'selekt',
    image: '/images/work/sklepselekt.png',
    url: 'https://sklepselekt.pl/',
  },
  {
    key: 'move3d',
    image: '/images/work/3dmove.png',
    url: 'https://sklep.3dmove.pl/',
  },
  {
    key: 'cvportfolio',
    image: '/images/work/cv-portfolio.png',
    url: 'https://cv-portfolio.com/',
  },
  {
    key: 'nucleify',
    image: '/images/work/nucleify.png',
    url: 'https://nucleify.io/en/home',
  },
] as const

const tagKeys = ['a', 'b', 'c'] as const
const caseCount = cases.length

const { openContactDialog } = useContactDialog()
const { activeOrbitCase, orbitProgress } = useAtomState()

const trackRef = ref<HTMLElement | null>(null)
const stageRef = ref<HTMLElement | null>(null)
const copyRef = ref<HTMLElement | null>(null)
const switcherRef = ref<HTMLElement | null>(null)
const { root: revealRoot } = useAnimeReveal({ y: 22 })

const activeIndex = ref(0)
const mobileShowInfo = ref(false)
let lastOrbitProgress = 0

/** Desktop hysteresis for case index while scrolling */
const DESKTOP_ENTER = [0.3, 0.54, 0.73, 0.93] as const
const DESKTOP_LEAVE = [0.18, 0.4, 0.6, 0.8] as const
/** Scroll land targets when picking a case (opacity crossfade — no clip timeline) */
const DESKTOP_LAND = [0.08, 0.42, 0.635, 0.83, 0.965] as const

/** Mobile uses 2 slots/case (screen then info) — land mid screen-slot */
function mobileLandRatio(index: number) {
  const slots = caseCount * 2
  return Math.min(0.98, (index * 2 + 0.45) / slots)
}

function desktopLandRatio(index: number) {
  return DESKTOP_LAND[index] ?? 0.08
}

function desktopCaseIndex(progress: number, current: number) {
  const delta = progress - lastOrbitProgress
  let next = current

  if (delta >= 0) {
    for (let i = 0; i < DESKTOP_ENTER.length; i++) {
      if (next < i + 1 && progress >= DESKTOP_ENTER[i]!) next = i + 1
    }
  } else {
    for (let i = DESKTOP_LEAVE.length - 1; i >= 0; i--) {
      if (next > i && progress < DESKTOP_LEAVE[i]!) next = i
    }
  }

  return next
}

const activeCase = computed(
  () => cases[activeIndex.value] ?? (cases[0] as OrbitCase)
)

let touchStartX = 0
let programmaticScrollTimer: ReturnType<typeof setTimeout> | null = null
let isProgrammaticScroll = false
/** Progress ratio we jumped to — pins hysteresis until lock releases */
let programmaticTargetRatio: number | null = null
let programmaticTargetIndex: number | null = null

function caseIndexFromProgress(progress: number) {
  let idx = 0
  for (let i = 0; i < DESKTOP_ENTER.length; i++) {
    if (progress >= DESKTOP_ENTER[i]!) idx = i + 1
  }
  return idx
}

watch(
  () => activeCase.value.key,
  () => {
    if (import.meta.client && switcherRef.value && window.innerWidth < 640) {
      nextTick(() => {
        const container = switcherRef.value
        const activeTab =
          container?.querySelector<HTMLElement>('.orbits-tab-active')
        if (container && activeTab) {
          const targetLeft =
            activeTab.offsetLeft -
            (container.clientWidth - activeTab.offsetWidth) / 2
          container.scrollTo({
            left: Math.max(0, targetLeft),
            behavior: 'smooth',
          })
        }
      })
    }

    if (
      copyRef.value &&
      import.meta.client &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      animate(copyRef.value, {
        opacity: [0.2, 1],
        translateY: [12, 0],
        duration: 380,
        ease: 'outCubic',
      })
    }
  }
)

function selectOrbit(index: number) {
  const clamped = Math.max(0, Math.min(cases.length - 1, index))
  if (!import.meta.client || !trackRef.value) return

  const rect = trackRef.value.getBoundingClientRect()
  const top = window.scrollY + rect.top
  const scrollable = Math.max(
    1,
    trackRef.value.offsetHeight - window.innerHeight
  )

  const jumpGap = Math.abs(clamped - activeIndex.value)
  const skipIntermediates = jumpGap > 1
  const isMobile = window.innerWidth < 1024
  const scrollBehavior: ScrollBehavior =
    !isMobile && skipIntermediates ? 'auto' : 'smooth'

  const ratio = isMobile ? mobileLandRatio(clamped) : desktopLandRatio(clamped)

  activeIndex.value = clamped
  activeOrbitCase.value = clamped
  if (isMobile) mobileShowInfo.value = false

  let unlockAttempts = 0
  const unlockProgrammatic = () => {
    const p = orbitProgress.value

    if (Math.abs(p - ratio) > 0.045 && unlockAttempts < 3) {
      unlockAttempts += 1
      lastOrbitProgress = ratio
      activeIndex.value = clamped
      activeOrbitCase.value = clamped
      if (isMobile) mobileShowInfo.value = false
      window.scrollTo({
        top: top + scrollable * ratio,
        behavior: 'smooth',
      })
      programmaticScrollTimer = setTimeout(unlockProgrammatic, 320)
      return
    }

    isProgrammaticScroll = false
    programmaticTargetRatio = null
    programmaticTargetIndex = null
    lastOrbitProgress = p
    activeIndex.value = clamped
    activeOrbitCase.value = clamped
    if (isMobile) mobileShowInfo.value = false
  }

  isProgrammaticScroll = true
  programmaticTargetRatio = ratio
  programmaticTargetIndex = clamped
  lastOrbitProgress = ratio
  orbitProgress.value = ratio
  if (programmaticScrollTimer) clearTimeout(programmaticScrollTimer)
  programmaticScrollTimer = setTimeout(
    unlockProgrammatic,
    isMobile ? 900 : skipIntermediates ? 280 : 700
  )

  window.scrollTo({
    top: top + scrollable * ratio,
    behavior: scrollBehavior,
  })
}

function onTouchStart(event: TouchEvent) {
  touchStartX = event.changedTouches[0]?.clientX ?? 0
}

function onTouchEnd(event: TouchEvent) {
  const endX = event.changedTouches[0]?.clientX ?? 0
  const dx = endX - touchStartX
  if (Math.abs(dx) < 42) return
  if (dx < 0) selectOrbit(activeIndex.value + 1)
  else selectOrbit(activeIndex.value - 1)
}

let scrollObs: ReturnType<typeof onScroll> | null = null
let tiltAnim: ReturnType<typeof createAnimatable> | null = null

function onPointerMove(event: PointerEvent) {
  if (!stageRef.value || !tiltAnim || event.pointerType === 'touch') return
  const rect = stageRef.value.getBoundingClientRect()
  const nx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)
  const ny = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)

  tiltAnim.rotateY?.(nx * 5)
  tiltAnim.rotateX?.(-ny * 4)
}

function onPointerLeave() {
  if (!tiltAnim) return
  tiltAnim.rotateY?.(0)
  tiltAnim.rotateX?.(0)
}

onMounted(() => {
  if (!trackRef.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  if (stageRef.value) {
    tiltAnim = createAnimatable(stageRef.value, {
      rotateX: 420,
      rotateY: 420,
      ease: 'out(3)',
    })
  }

  scrollObs = onScroll({
    target: trackRef.value,
    enter: 'top top',
    leave: 'bottom bottom',
    sync: 0.65,
    onUpdate: (self) => {
      const p = Math.max(0, Math.min(1, self.progress))
      document.documentElement.style.setProperty(
        '--atom-orbit-p',
        String(Math.max(0.15, p))
      )
      if (Math.abs(p - orbitProgress.value) >= 0.004) {
        orbitProgress.value = p
      }

      if (isProgrammaticScroll) {
        if (programmaticTargetRatio !== null) {
          lastOrbitProgress = programmaticTargetRatio
        }
        if (programmaticTargetIndex !== null) {
          activeIndex.value = programmaticTargetIndex
          activeOrbitCase.value = programmaticTargetIndex
        }
        return
      }

      if (window.innerWidth < 1024) {
        const slots = caseCount * 2
        const step = Math.min(slots - 1, Math.floor(p * slots))
        const idx = Math.min(caseCount - 1, Math.floor(step / 2))
        const showInfo = step % 2 === 1

        if (idx !== activeIndex.value) {
          activeIndex.value = idx
          activeOrbitCase.value = idx
        }
        if (showInfo !== mobileShowInfo.value) {
          mobileShowInfo.value = showInfo
        }
        lastOrbitProgress = p
        return
      }

      const idx = desktopCaseIndex(p, activeIndex.value)
      lastOrbitProgress = p
      if (idx !== activeIndex.value) {
        activeIndex.value = idx
        activeOrbitCase.value = idx
      }
    },
  })
})

onBeforeUnmount(() => {
  if (programmaticScrollTimer) clearTimeout(programmaticScrollTimer)
  scrollObs?.revert()
  tiltAnim?.revert()
})
</script>

<template>
  <section
    id="orbits"
    ref="trackRef"
    class="orbits"
    aria-labelledby="orbits-title"
  >
    <div
      class="orbits-sticky"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <div ref="revealRoot" class="container orbits-shell">
        <!-- Editorial Header + Glass Switcher -->
        <header class="orbits-header reveal">
          <div class="orbits-header-copy">
            <h2 id="orbits-title" class="orbits-title">
              {{ $t('showcase.title') }}
            </h2>
            <p class="orbits-lead">{{ $t('showcase.lead') }}</p>
          </div>

          <div
            ref="switcherRef"
            class="orbits-switcher glass-pill"
            role="tablist"
          >
            <button
              v-for="(item, idx) in cases"
              :key="item.key"
              type="button"
              role="tab"
              class="orbits-tab"
              :class="{ 'orbits-tab-active': activeIndex === idx }"
              :aria-selected="activeIndex === idx"
              :aria-label="$t(`showcase.items.${item.key}.title`)"
              @click="selectOrbit(idx)"
            >
              <span class="orbits-tab-num">
                {{ $t(`showcase.items.${item.key}.index`) }}
              </span>
            </button>
          </div>
        </header>

        <Spacing size="md" />

        <!-- Main Showcase Dock -->
        <div
          class="orbits-dock reveal"
          :class="{ 'orbits-dock-info': mobileShowInfo }"
        >
          <!-- Left Glass Narrative Card -->
          <div class="orbits-panel glass-surface">
            <div class="orbits-panel-progress" aria-hidden="true">
              <span class="orbits-panel-progress-bar" />
            </div>

            <div ref="copyRef" class="orbits-copy">
              <div class="orbits-meta">
                <span class="orbits-index">
                  {{ $t(`showcase.items.${activeCase.key}.index`) }}
                  / 0{{ caseCount }}
                </span>
                <span class="orbits-time">
                  {{ $t(`showcase.items.${activeCase.key}.timeline`) }}
                </span>
              </div>

              <h3 class="orbits-case-title">
                {{ $t(`showcase.items.${activeCase.key}.title`) }}
              </h3>

              <p class="orbits-summary">
                {{ $t(`showcase.items.${activeCase.key}.summary`) }}
              </p>

              <ul class="orbits-tags">
                <li v-for="tKey in tagKeys" :key="tKey">
                  <span class="orbits-tag-dot" aria-hidden="true" />
                  {{ $t(`showcase.items.${activeCase.key}.tags.${tKey}`) }}
                </li>
              </ul>

              <div class="orbits-cta">
                <MagneticButton
                  compact
                  variant="primary"
                  @click="openContactDialog"
                >
                  {{ $t('showcase.cta') }}
                </MagneticButton>
              </div>
            </div>
          </div>

          <!-- Right Glass Stage & Floating Telemetry -->
          <div
            class="orbits-stage-col"
            @pointermove="onPointerMove"
            @pointerleave="onPointerLeave"
          >
            <div ref="stageRef" class="orbits-stage glass-surface">
              <div class="orbits-chrome">
                <div class="orbits-chrome-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <a
                  v-if="activeCase.url"
                  :href="activeCase.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="orbits-chrome-domain orbits-chrome-link"
                >
                  <span class="orbits-chrome-dot" aria-hidden="true" />
                  <span
                    >{{ $t(`showcase.items.${activeCase.key}.domain`) }}</span
                  >
                  <i aria-hidden="true">↗</i>
                </a>
                <div v-else class="orbits-chrome-domain">
                  <span class="orbits-chrome-dot" aria-hidden="true" />
                  <span
                    >{{ $t(`showcase.items.${activeCase.key}.domain`) }}</span
                  >
                </div>
              </div>

              <div class="orbits-viewport">
                <article
                  v-for="(item, idx) in cases"
                  :key="item.key"
                  class="orbits-card"
                  :class="[
                    `orbits-card-${idx}`,
                    { 'orbits-card-active': activeIndex === idx },
                  ]"
                >
                  <img
                    :class="`orbits-img orbits-img-${idx}`"
                    :src="item.image"
                    :alt="$t(`showcase.items.${item.key}.title`)"
                    width="1200"
                    height="900"
                    loading="lazy"
                    decoding="async"
                  />
                  <div class="orbits-vignette" aria-hidden="true" />
                </article>
              </div>
            </div>

            <!-- Glass Metrics Strip (Floating on Desktop, Clean 2-col Grid on Mobile) -->
            <div class="orbits-metrics">
              <aside class="orbits-sat orbits-sat-metric glass-pill">
                <strong class="orbits-sat-val">
                  {{ $t(`showcase.items.${activeCase.key}.metricValue`) }}
                </strong>
                <p>{{ $t(`showcase.items.${activeCase.key}.metricLabel`) }}</p>
              </aside>

              <aside class="orbits-sat orbits-sat-speed glass-pill">
                <strong class="orbits-sat-val">
                  {{ $t(`showcase.items.${activeCase.key}.speedValue`) }}
                </strong>
                <p>{{ $t(`showcase.items.${activeCase.key}.speedLabel`) }}</p>
              </aside>

              <aside class="orbits-sat orbits-sat-ping glass-pill">
                <span class="orbits-ping-dot" aria-hidden="true" />
                <div>
                  <small>
                    {{ $t(`showcase.items.${activeCase.key}.pingApp`) }}
                  </small>
                  <strong>
                    {{ $t(`showcase.items.${activeCase.key}.pingText`) }}
                  </strong>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.orbits {
  position: relative;
  z-index: 1;
  height: 780vh;

  @include breakpoint(lg) {
    height: 440vh;
  }

  &-sticky {
    position: sticky;
    top: 0;
    display: flex;
    align-items: flex-start;
    padding-top: calc($space-xl + 1rem);
    overflow: hidden;

    @include breakpoint(lg) {
      align-items: center;
      height: 100vh;
      overflow: visible;
    }
  }

  &-shell {
    display: block;
  }

  &-header {
    display: flex;
    flex-wrap: wrap;
    gap: 1.25rem 2rem;
    justify-content: space-between;
    align-items: flex-end;
  }

  &-title {
    margin: 0 0 0.35rem;
    font-size: clamp(1.75rem, 3.4vw, 2.75rem);
    font-weight: 700;
    letter-spacing: -0.045em;
    line-height: 1.04;
    color: $photon;
  }

  &-lead {
    margin: 0;
    color: $dust;
    font-size: 0.98rem;
  }

  &-switcher {
    display: flex;
    flex-wrap: nowrap;
    gap: 0.25rem;
    padding: 0.28rem;
    border-radius: 999px;

    @media (width < 640px) {
      width: 100%;
      overflow-x: auto;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;

      &::-webkit-scrollbar {
        display: none;
      }
    }
  }

  &-tab {
    display: inline-flex;
    flex: 1 0 auto;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    padding: 0.48rem 0.95rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: $dust;
    font-size: 0.8rem;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition:
      color 0.25s ease,
      background-color 0.25s ease;

    @media (width < 640px) {
      padding: 0.44rem 0.85rem;
      font-size: 0.76rem;
    }

    &-num {
      color: $cerenkov-soft;
      font-family: $font-mono;
      font-size: 0.72rem;
    }

    &:hover {
      color: $photon;
    }

    &-active {
      background: rgb(255 255 255 / 12%);
      color: $photon;
      box-shadow: inset 0 1px 0 rgb(255 255 255 / 22%);
    }
  }

  &-dock {
    display: grid;
    gap: 1.25rem;
    align-items: center;

    @include breakpoint(lg) {
      grid-template-columns: minmax(19.5rem, 0.82fr) minmax(0, 1.18fr);
      gap: 2.25rem;
    }

    @media (width < 1024px) {
      position: relative;
      align-items: start;

      .orbits-panel,
      .orbits-stage-col {
        grid-area: 1 / 1;
      }

      .orbits-stage-col {
        z-index: 2;
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
        transition:
          opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1) 0.08s,
          transform 0.32s cubic-bezier(0.22, 1, 0.36, 1) 0.08s,
          filter 0.32s cubic-bezier(0.22, 1, 0.36, 1) 0.08s;
      }

      .orbits-panel {
        z-index: 3;
        opacity: 0;
        transform: translateY(18px) scale(0.98);
        pointer-events: none;
        transition:
          opacity 0.14s ease,
          transform 0.14s ease;
      }

      &-info {
        .orbits-stage-col {
          opacity: 0.14;
          filter: blur(3px);
          transform: translateY(-10px) scale(0.96);
          pointer-events: none;
          transition:
            opacity 0.18s ease,
            transform 0.18s ease,
            filter 0.18s ease;
        }

        .orbits-panel {
          opacity: 1;
          transform: translateY(0) scale(1);
          pointer-events: auto;
          transition:
            opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1) 0.06s,
            transform 0.28s cubic-bezier(0.22, 1, 0.36, 1) 0.06s;
        }
      }
    }
  }

  &-panel {
    position: relative;
    overflow: hidden;
    padding: 1.5rem 1.35rem;
    border-radius: 1.5rem;

    @include breakpoint(md) {
      padding: 2rem;
    }

    &-progress {
      position: absolute;
      top: 0;
      right: 0;
      left: 0;
      height: 2px;
      background: rgb(255 255 255 / 6%);

      &-bar,
      span {
        display: block;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, $cerenkov, $photon);
        transform: scaleX(var(--atom-orbit-p, 0.15));
        transform-origin: left center;
      }
    }
  }

  &-copy {
    display: grid;
    gap: 1.1rem;
  }

  &-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    font-family: $font-mono;
    font-size: 0.76rem;
  }

  &-index {
    color: $cerenkov-soft;
    font-weight: 600;
  }

  &-time {
    color: $dust;
  }

  &-case-title {
    margin: 0;
    font-size: clamp(1.35rem, 2.2vw, 1.8rem);
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.15;
    color: $photon;
  }

  &-summary {
    margin: 0;
    color: $platinum;
    font-size: 0.96rem;
    line-height: 1.6;
  }

  &-tags {
    display: grid;
    gap: 0.5rem;
    margin: 0;
    padding: 0.9rem 0 0;
    border-top: 1px solid rgb(255 255 255 / 8%);
    list-style: none;

    li {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      color: $dust;
      font-size: 0.86rem;
    }
  }

  &-tag-dot {
    width: 0.32rem;
    height: 0.32rem;
    border-radius: 50%;
    background: $cerenkov-soft;
    flex-shrink: 0;
  }

  &-cta {
    padding-top: 0.25rem;
  }

  &-stage-col {
    position: relative;
    perspective: 1200px;
  }

  &-stage {
    overflow: hidden;
    padding: 0.35rem;
    border-radius: 1.55rem;
    transform-style: preserve-3d;
  }

  &-chrome {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.55rem 0.9rem 0.65rem;
  }

  &-chrome-dots {
    display: flex;
    gap: 0.35rem;

    span {
      width: 0.45rem;
      height: 0.45rem;
      border-radius: 50%;
      background: rgb(255 255 255 / 20%);
    }
  }

  &-chrome-domain {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.18rem 0.7rem;
    border: 1px solid rgb(255 255 255 / 10%);
    border-radius: 999px;
    background: rgb(255 255 255 / 4%);
    color: $platinum;
    font-family: $font-mono;
    font-size: 0.7rem;
    transition:
      border-color 0.2s ease,
      color 0.2s ease,
      background-color 0.2s ease;

    i {
      font-style: normal;
      color: $cerenkov-soft;
    }
  }

  &-chrome-link:hover {
    border-color: rgb(165 192 255 / 42%);
    background: rgb(91 140 255 / 16%);
    color: $photon;
  }

  &-chrome-dot {
    width: 0.35rem;
    height: 0.35rem;
    border-radius: 50%;
    background: $cerenkov-soft;
  }

  &-viewport {
    position: relative;
    overflow: hidden;
    aspect-ratio: 16 / 8.7;
    border-radius: 1.2rem;
    background: #030406;

    @include breakpoint(lg) {
      aspect-ratio: 16 / 10;
    }
  }

  &-card {
    position: absolute;
    inset: 0;
    overflow: hidden;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.55s ease;

    &-0 {
      z-index: 1;
    }

    &-1 {
      z-index: 2;
    }

    &-2 {
      z-index: 3;
    }

    &-3 {
      z-index: 4;
    }

    &-4 {
      z-index: 5;
    }

    &-active {
      opacity: 1;
      pointer-events: auto;
    }
  }

  &-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top center;
    transform-origin: top center;
  }

  &-card-0 &-vignette {
    background: linear-gradient(
      180deg,
      transparent 72%,
      rgb(0 0 0 / 18%) 100%
    );
  }

  &-vignette {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      180deg,
      transparent 40%,
      rgb(0 0 0 / 68%) 100%
    );
    pointer-events: none;
  }

  &-metrics {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.65rem;
    margin-top: 0.75rem;

    @include breakpoint(lg) {
      margin-top: 0;
    }
  }

  &-sat {
    padding: 0.9rem 1.05rem;
    border-radius: 1.15rem;
    background: $glass-highlight, $glass-fill;
    box-shadow: $glass-shadow;
    backdrop-filter: $glass-blur;

    @include breakpoint(lg) {
      position: absolute;
      z-index: 10;
    }

    &-metric {
      @include breakpoint(lg) {
        top: 2.6rem;
        right: -1rem;
        max-width: 13.5rem;
      }
    }

    &-speed {
      @include breakpoint(lg) {
        bottom: 4.5rem;
        left: -1rem;
        max-width: 13rem;
      }
    }

    &-ping {
      grid-column: span 2;
      display: flex;
      align-items: center;
      gap: 0.7rem;

      @include breakpoint(lg) {
        right: 1rem;
        bottom: -1.1rem;
        max-width: 19rem;
      }

      small {
        display: block;
        color: $cerenkov-soft;
        font-family: $font-mono;
        font-size: 0.68rem;
        font-weight: 600;
      }

      strong {
        display: block;
        color: $photon;
        font-size: 0.84rem;
        font-weight: 600;
        line-height: 1.35;
      }
    }

    &-val {
      display: block;
      color: $photon;
      font-family: $font-mono;
      font-size: clamp(1.35rem, 2.2vw, 1.65rem);
      font-weight: 700;
      letter-spacing: -0.04em;
      line-height: 1.05;
    }

    p {
      margin: 0.25rem 0 0;
      color: $platinum;
      font-size: 0.78rem;
      font-weight: 500;
      line-height: 1.38;
    }
  }

  &-ping-dot {
    width: 0.48rem;
    height: 0.48rem;
    border-radius: 50%;
    background: #34d399;
    box-shadow: 0 0 10px #34d399;
    flex-shrink: 0;
  }
}
</style>
