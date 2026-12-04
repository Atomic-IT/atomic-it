<script setup lang="ts">
import type { JSAnimation } from 'animejs'
import { animate, stagger } from 'animejs'

const { t, locale } = useI18n()
const { whatsappUrl } = useWhatsApp()
const { openContactDialog } = useContactDialog()

const heroRef = ref<HTMLElement | null>(null)
let activeAnimations: JSAnimation[] = []

const splitWords = (text: string) => text.trim().split(/\s+/).filter(Boolean)

const line1Words = computed(() => splitWords(t('hero.titleLine1')))
const line2Words = computed(() => splitWords(t('hero.titleLine2')))

const cancelAnimations = () => {
  for (const anim of activeAnimations) {
    anim.cancel()
  }
  activeAnimations = []
}

const animateWords = () => {
  if (!heroRef.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const words = heroRef.value.querySelectorAll<HTMLElement>('.hero-word')
  if (!words.length) return

  activeAnimations.push(
    animate(words, {
      opacity: [0, 1],
      translateY: [28, 0],
      delay: stagger(55),
      duration: 820,
      ease: 'outExpo',
    })
  )
}

const animateEnters = () => {
  if (!heroRef.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const enters = heroRef.value.querySelectorAll<HTMLElement>('.hero-enter')
  if (!enters.length) return

  activeAnimations.push(
    animate(enters, {
      opacity: [0, 1],
      translateY: [18, 0],
      delay: stagger(85, { start: 180 }),
      duration: 780,
      ease: 'outExpo',
    })
  )
}

onMounted(() => {
  cancelAnimations()
  animateWords()
  animateEnters()
})

watch(locale, async () => {
  await nextTick()
  cancelAnimations()
  animateWords()
})

onBeforeUnmount(() => {
  cancelAnimations()
})
</script>

<template>
  <section ref="heroRef" class="stage-hero">
    <div class="container stage-hero-layout">
      <!-- Top Title + Buttons directly underneath, leaving the entire atom uncovered -->
      <div class="stage-hero-top">
        <h1 class="stage-hero-title">
          <span class="stage-hero-line">
            <template
              v-for="(word, index) in line1Words"
              :key="`${locale}-1-${index}-${word}`"
            >
              <span class="hero-word">
                <span class="hero-word-ink">{{ word }}</span>
              </span>
              <template v-if="index < line1Words.length - 1"
                >{{ ' ' }}</template
              >
            </template>
          </span>

          <span class="stage-hero-line stage-hero-line-subtle">
            <template
              v-for="(word, index) in line2Words"
              :key="`${locale}-2-${index}-${word}`"
            >
              <span class="hero-word">
                <span class="hero-word-ink text-accent">{{ word }}</span>
              </span>
              <template v-if="index < line2Words.length - 1"
                >{{ ' ' }}</template
              >
            </template>
          </span>
        </h1>

        <Spacing size="md" />

        <div class="stage-hero-actions hero-enter">
          <MagneticButton variant="primary" @click="openContactDialog">
            {{ $t('nav.quote') }}
          </MagneticButton>

          <MagneticButton :href="whatsappUrl" variant="ghost" external>
            <WhatsAppIcon />
            {{ $t('hero.ctaSecondary') }}
          </MagneticButton>
        </div>
      </div>

      <!-- Minimal Bottom Scroll Prompt -->
      <a href="#orbits" class="stage-hero-scroll hero-enter">
        <span>{{ $t('atomic.scrollPrompt') }}</span>
        <span class="stage-hero-scroll-line" aria-hidden="true" />
      </a>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.stage-hero {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 100svh;
  padding-block: 5.25rem 5rem;

  @include breakpoint(md) {
    padding-block: 6rem 2.5rem;
  }

  &-layout {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
  }

  &-top {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 100%;
    margin-block: auto;
    text-align: center;
  }

  &-title {
    margin: 0;
    font-size: clamp(3rem, 10.2vw, 6.4rem);
    font-weight: 700;
    letter-spacing: -0.048em;
    line-height: 1.06;
    color: $photon;

    @include breakpoint(md) {
      letter-spacing: -0.055em;
      line-height: 0.98;
    }
  }

  &-line {
    display: block;
  }

  &-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.75rem;

    @include breakpoint(md) {
      gap: 0.85rem;
    }

    @media (width < 480px) {
      width: 100%;
      max-width: 15rem;
      flex-direction: column;

      :deep(.m-btn) {
        width: 100%;
      }
    }
  }

  &-scroll {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: 0.55rem;
    color: $dust;
    font-size: 0.76rem;
    font-weight: 500;
    letter-spacing: 0.03em;
    transition: color 0.2s ease;

    &:hover {
      color: $photon;
    }

    &-line {
      width: 1px;
      height: 2rem;
      background: linear-gradient(180deg, rgb(255 255 255 / 55%), transparent);
    }
  }
}

.hero-word {
  display: inline-block;
  opacity: 0;
  transform: translateY(28px);
  will-change: transform, opacity;

  &-ink {
    display: inline-block;
  }
}

.hero-enter {
  opacity: 0;
  transform: translateY(18px);
  will-change: transform, opacity;
}

@media (prefers-reduced-motion: reduce) {
  .hero-word,
  .hero-enter {
    opacity: 1;
    transform: none;
  }
}
</style>
