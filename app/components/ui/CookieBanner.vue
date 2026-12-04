<script setup lang="ts">
import { animate } from 'animejs'

const localePath = useLocalePath()
const { consent, hydrate, acceptAll, acceptNecessary } = useCookieConsent()
const bannerRef = ref<HTMLElement | null>(null)
let resizeObserver: ResizeObserver | null = null
let enterAnim: ReturnType<typeof animate> | null = null

onMounted(() => hydrate())

const visible = computed(() => !consent.value.decided)

async function playEnter() {
  await nextTick()
  if (
    !bannerRef.value ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return
  }

  enterAnim?.revert()
  enterAnim = animate(bannerRef.value, {
    opacity: [0, 1],
    translateY: [18, 0],
    duration: 900,
    delay: 280,
    ease: 'outExpo',
  })
}

function clearOffset() {
  if (!import.meta.client) return
  document.documentElement.style.setProperty('--cookie-offset', '0px')
  document.documentElement.classList.remove('has-cookie-banner')
}

function syncOffset() {
  if (!import.meta.client) return
  if (!visible.value || !bannerRef.value) {
    clearOffset()
    return
  }

  const height = Math.ceil(bannerRef.value.getBoundingClientRect().height)
  document.documentElement.style.setProperty('--cookie-offset', `${height}px`)
  document.documentElement.classList.add('has-cookie-banner')
}

watch(visible, async (isVisible) => {
  if (!isVisible) {
    resizeObserver?.disconnect()
    clearOffset()
    enterAnim?.revert()
    enterAnim = null
    return
  }

  await nextTick()
  syncOffset()
  await playEnter()
  if (bannerRef.value && 'ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(() => syncOffset())
    resizeObserver.observe(bannerRef.value)
  }
})

onMounted(async () => {
  if (!visible.value) return
  await nextTick()
  syncOffset()
  await playEnter()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  enterAnim?.revert()
  clearOffset()
})
</script>

<template>
  <div
    v-if="visible"
    ref="bannerRef"
    class="cookie-banner"
    role="dialog"
    aria-live="polite"
    :aria-label="$t('cookies.banner.aria')"
  >
    <div class="container cookie-banner-inner">
      <div class="cookie-banner-copy">
        <p class="cookie-banner-title">{{ $t('cookies.banner.title') }}</p>
        <p class="cookie-banner-text">
          {{ $t('cookies.banner.text') }}
          <NuxtLink :to="localePath('/cookies')">
            {{ $t('cookies.banner.policy') }}
          </NuxtLink>
        </p>
      </div>

      <div class="cookie-banner-actions">
        <MagneticButton compact variant="ghost" @click="acceptNecessary">
          {{ $t('cookies.banner.necessary') }}
        </MagneticButton>
        <MagneticButton compact variant="primary" @click="acceptAll">
          {{ $t('cookies.banner.accept') }}
        </MagneticButton>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.cookie-banner {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 140;
  padding: 0.65rem 0.75rem calc(0.65rem + env(safe-area-inset-bottom));
  pointer-events: none;
  opacity: 0;
  will-change: transform, opacity;

  @media (prefers-reduced-motion: reduce) {
    opacity: 1;
  }

  &-inner {
    display: grid;
    gap: 0.75rem;
    width: 100%;
    margin: 0;
    padding: 0.9rem 1.05rem;
    border: 1px solid rgb(255 255 255 / 10%);
    border-radius: 1.15rem;
    background: $glass-highlight, $glass-fill;
    box-shadow: $glass-shadow;
    backdrop-filter: $glass-blur;
    pointer-events: auto;

    @include breakpoint(md) {
      max-width: 52rem;
      margin-inline: auto;
      grid-template-columns: 1fr auto;
      align-items: center;
      gap: 1.25rem;
      padding: 1.15rem 1.35rem;
    }
  }

  &-title {
    display: none;
    margin: 0 0 0.35rem;
    color: #fff;
    font-size: 1.02rem;
    font-weight: 800;
    letter-spacing: -0.02em;

    @include breakpoint(md) {
      display: block;
    }
  }

  &-text {
    margin: 0;
    color: $color-fg-muted;
    font-size: 0.84rem;
    font-weight: 600;
    line-height: 1.4;

    @include breakpoint(md) {
      font-size: 0.92rem;
      line-height: 1.45;
    }

    a {
      color: $color-accent;
      font-weight: 700;
      text-decoration: underline;
      text-underline-offset: 0.15em;
    }
  }

  &-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }
}
</style>
