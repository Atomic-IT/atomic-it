<script setup lang="ts">
import { animate } from 'animejs'

const localePath = useLocalePath()
const { locale, locales } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const { open: dialogOpen, openContactDialog } = useContactDialog()
const { open: menuOpen, toggleMobileNav, closeMobileNav } = useMobileNav()
const { whatsappUrl } = useWhatsApp()
const { scrollProgress, activeStage } = useAtomState()

const capsuleRef = ref<HTMLElement | null>(null)
let enterAnim: ReturnType<typeof animate> | null = null

const localeOptions = computed(() =>
  (locales.value as Array<{ code: 'pl' | 'en'; name: string }>).map((item) => ({
    code: item.code,
    name: item.name,
    to: switchLocalePath(item.code),
  }))
)

const links = computed(() => [
  { href: `${localePath('/')}#orbits`, label: 'nav.showcase', stage: 1 },
  { href: `${localePath('/')}#nucleus`, label: 'nav.process', stage: 2 },
  { href: `${localePath('/')}#quarks`, label: 'nav.pricing', stage: 3 },
  { href: `${localePath('/')}#synthesis`, label: 'nav.contact', stage: 4 },
])

const showMobileDock = computed(
  () =>
    scrollProgress.value > 0.08 &&
    scrollProgress.value < 0.88 &&
    !menuOpen.value &&
    !dialogOpen.value
)

function onDrawerQuoteClick() {
  closeMobileNav()
  openContactDialog()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeMobileNav()
}

watch(menuOpen, (isOpen) => {
  if (!import.meta.client) return
  document.body.style.overflow = isOpen ? 'hidden' : ''
})

onMounted(() => {
  document.addEventListener('keydown', onKeydown)

  if (
    capsuleRef.value &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    enterAnim = animate(capsuleRef.value, {
      opacity: [0, 1],
      translateY: [-12, 0],
      duration: 900,
      delay: 220,
      ease: 'outExpo',
    })
  }

  onBeforeUnmount(() => {
    document.removeEventListener('keydown', onKeydown)
    document.body.style.overflow = ''
    enterAnim?.revert()
  })
})
</script>

<template>
  <header class="hud">
    <div class="container hud-wrap">
      <div ref="capsuleRef" class="hud-capsule glass-pill">
        <!-- Brand -->
        <a class="hud-brand" :href="localePath('/')">
          <span class="hud-brand-orb" aria-hidden="true" />
          <span class="hud-brand-name">Atomic IT</span>
        </a>

        <!-- Desktop Links -->
        <nav class="hud-nav" aria-label="Main">
          <a
            v-for="link in links"
            :key="link.label"
            class="hud-nav-link"
            :class="{ 'hud-nav-link-active': activeStage === link.stage }"
            :href="link.href"
          >
            {{ $t(link.label) }}
          </a>
        </nav>

        <!-- Right Controls -->
        <div class="hud-actions">
          <nav class="hud-locale" :aria-label="$t('nav.language')">
            <NuxtLink
              v-for="item in localeOptions"
              :key="item.code"
              :to="item.to"
              class="hud-locale-btn"
              :class="{ 'hud-locale-btn-active': locale === item.code }"
              :aria-current="locale === item.code ? 'page' : undefined"
            >
              {{ item.code.toUpperCase() }}
            </NuxtLink>
          </nav>

          <MagneticButton
            compact
            variant="primary"
            class="hud-quote"
            @click="openContactDialog"
          >
            {{ $t('nav.quote') }}
          </MagneticButton>

          <button
            type="button"
            class="hud-burger"
            :aria-expanded="menuOpen"
            aria-controls="mobile-nav"
            :aria-label="menuOpen ? $t('nav.menuClose') : $t('nav.menu')"
            @click="toggleMobileNav"
          >
            <span :class="{ 'hud-burger-open': menuOpen }" aria-hidden="true" />
          </button>
        </div>

        <!-- Progress via CSS var — avoids Vue re-render every scroll frame -->
        <span class="hud-progress" aria-hidden="true" />
      </div>
    </div>

    <!-- Mobile Fullscreen Glass Drawer -->
    <Teleport to="body">
      <div v-if="menuOpen" class="hud-drawer">
        <button
          type="button"
          class="hud-drawer-backdrop"
          :aria-label="$t('nav.menuClose')"
          @click="closeMobileNav"
        />
        <nav
          id="mobile-nav"
          class="hud-drawer-panel glass-surface"
          :aria-label="$t('nav.menu')"
        >
          <div class="hud-drawer-links">
            <a
              v-for="link in links"
              :key="link.label"
              class="hud-drawer-link"
              :href="link.href"
              @click="closeMobileNav"
            >
              {{ $t(link.label) }}
            </a>
          </div>

          <div class="hud-drawer-footer">
            <div class="hud-drawer-locale">
              <NuxtLink
                v-for="item in localeOptions"
                :key="item.code"
                :to="item.to"
                class="hud-locale-btn"
                :class="{ 'hud-locale-btn-active': locale === item.code }"
                @click="closeMobileNav"
              >
                {{ item.name }}
              </NuxtLink>
            </div>

            <MagneticButton block variant="primary" @click="onDrawerQuoteClick">
              {{ $t('nav.quote') }}
            </MagneticButton>
          </div>
        </nav>
      </div>
    </Teleport>

    <!-- Mobile Floating Bottom Glass Dock -->
    <Teleport to="body">
      <div
        v-if="showMobileDock"
        class="hud-mobile-dock glass-pill"
        role="navigation"
        :aria-label="$t('sticky.aria')"
      >
        <MagneticButton compact :href="whatsappUrl" variant="ghost" external>
          <WhatsAppIcon />
          {{ $t('sticky.whatsapp') }}
        </MagneticButton>
        <MagneticButton compact variant="primary" @click="openContactDialog">
          {{ $t('nav.quote') }}
        </MagneticButton>
      </div>
    </Teleport>
  </header>
</template>

<style lang="scss" scoped>
.hud {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: 75;
  padding-top: 0.85rem;
  pointer-events: none;

  @include breakpoint(md) {
    padding-top: 1.15rem;
  }

  &-wrap {
    max-width: 62rem;
  }

  &-capsule {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    min-height: 3.6rem;
    padding: 0.4rem 0.5rem 0.4rem 1.05rem;
    overflow: hidden;
    border-radius: 999px;
    pointer-events: auto;
    opacity: 0;
    will-change: transform, opacity;

    @media (prefers-reduced-motion: reduce) {
      opacity: 1;
    }
  }

  &-progress {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 1.5px;
    background: linear-gradient(
      90deg,
      rgb(255 255 255 / 15%),
      $cerenkov-soft,
      $photon
    );
    transform: scaleX(var(--atom-scroll-p, 0));
    transform-origin: left center;
    pointer-events: none;
  }

  &-brand {
    display: inline-flex;
    align-items: center;
    gap: 0.55rem;

    &-orb {
      width: 0.48rem;
      height: 0.48rem;
      border-radius: 50%;
      background: $photon;
      box-shadow: 0 0 12px $photon;
    }

    &-name {
      font-size: 0.98rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: $photon;
    }
  }

  &-nav {
    display: none;
    align-items: center;
    gap: 0.2rem;

    @include breakpoint(lg) {
      display: flex;
    }

    &-link {
      padding: 0.42rem 0.9rem;
      border-radius: 999px;
      color: $dust;
      font-size: 0.88rem;
      font-weight: 500;
      transition:
        color 0.2s ease,
        background-color 0.2s ease;

      &:hover {
        color: $photon;
      }

      &-active {
        background: rgb(255 255 255 / 10%);
        color: $photon;
      }
    }
  }

  &-actions {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }

  &-locale {
    display: inline-flex;
    padding: 0.16rem;
    border: 1px solid rgb(255 255 255 / 10%);
    border-radius: 999px;
    background: rgb(255 255 255 / 4%);

    &-btn {
      min-width: 1.9rem;
      padding: 0.28rem 0.45rem;
      border-radius: 999px;
      color: $dust;
      font-size: 0.72rem;
      font-weight: 600;
      text-align: center;
      transition:
        color 0.2s ease,
        background-color 0.2s ease;

      &:hover {
        color: $photon;
      }

      &-active {
        background: $photon;
        color: $void;
      }
    }
  }

  &-quote {
    @media (width < 560px) {
      display: none;
    }
  }

  &-burger {
    display: grid;
    place-items: center;
    width: 2.45rem;
    height: 2.45rem;
    padding: 0;
    border: 1px solid rgb(255 255 255 / 14%);
    border-radius: 50%;
    background: rgb(255 255 255 / 6%);
    cursor: pointer;

    @include breakpoint(lg) {
      display: none;
    }

    span,
    span::before,
    span::after {
      display: block;
      width: 0.95rem;
      height: 1.5px;
      border-radius: 99px;
      background: $photon;
      transition: transform 0.2s ease;
    }

    span {
      position: relative;

      &::before,
      &::after {
        content: '';
        position: absolute;
        left: 0;
      }

      &::before {
        top: -4.5px;
      }

      &::after {
        top: 4.5px;
      }
    }

    &-open {
      background: transparent !important;

      &::before {
        top: 0 !important;
        transform: rotate(45deg);
      }

      &::after {
        top: 0 !important;
        transform: rotate(-45deg);
      }
    }
  }
}

.hud-drawer {
  position: fixed;
  inset: 0;
  z-index: 95;

  @include breakpoint(lg) {
    display: none;
  }

  &-backdrop {
    position: absolute;
    inset: 0;
    border: 0;
    background: rgb(0 0 0 / 70%);
    backdrop-filter: blur(12px);
    cursor: pointer;
  }

  &-panel {
    position: absolute;
    top: 4.8rem;
    right: 1rem;
    left: 1rem;
    display: grid;
    gap: 1.5rem;
    padding: 1.5rem;
    border-radius: 1.5rem;
    background: $glass-highlight, $glass-fill;
    backdrop-filter: $glass-blur;
  }

  &-links {
    display: grid;
    gap: 0.25rem;
  }

  &-link {
    padding: 0.85rem 0.25rem;
    border-bottom: 1px solid rgb(255 255 255 / 8%);
    color: $photon;
    font-size: 1.15rem;
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  &-footer {
    display: grid;
    gap: 1rem;
  }

  &-locale {
    display: flex;
    gap: 0.5rem;

    .hud-locale-btn {
      flex: 1;
      padding: 0.55rem;
      border: 1px solid rgb(255 255 255 / 12%);
      font-size: 0.82rem;
    }
  }
}

.hud-mobile-dock {
  position: fixed;
  right: 1rem;
  bottom: calc(var(--cookie-offset, 0px) + 0.9rem);
  left: 1rem;
  z-index: 80;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
  padding: 0.45rem;
  border-radius: 999px;

  @include breakpoint(md) {
    display: none;
  }
}
</style>
