<script setup lang="ts">
const year = new Date().getFullYear()
const config = useRuntimeConfig()
const localePath = useLocalePath()
const { whatsappUrl } = useWhatsApp()
const { root } = useAnimeReveal({ y: 24 })

const noItems = ['a', 'b', 'c'] as const
const yesItems = ['a', 'b', 'c'] as const

const company = {
  legalName: 'Atomic IT Sp. z o.o.',
  street: 'ul. Gospodarcza 24 lok. 25',
  city: '20-213 Lublin',
  nip: '9462749033',
  regon: '540612452',
  krs: '0001147827',
} as const

const legalLinks = computed(() => [
  { to: localePath('/privacy'), label: 'nav.privacy' },
  { to: localePath('/cookies'), label: 'nav.cookies' },
])
</script>

<template>
  <section
    id="synthesis"
    ref="root"
    class="synthesis"
    aria-labelledby="synthesis-title"
  >
    <div class="container synthesis-inner">
      <!-- Single Divided Glass Slab for Fit Check -->
      <div class="synthesis-fit">
        <div class="synthesis-fit-head reveal">
          <h2>
            {{ $t('fit.titleLead') }}<br />
            {{ $t('fit.titleRest') }}
            <span class="text-accent">{{ $t('fit.titleAccent') }}</span>
          </h2>
          <Spacing size="sm" />
          <p>{{ $t('fit.lead') }}</p>
        </div>

        <Spacing size="md" />

        <div class="synthesis-fit-slab glass-surface reveal">
          <div class="synthesis-fit-pane synthesis-fit-no">
            <h3>{{ $t('fit.noTitle') }}</h3>
            <ul>
              <li v-for="k in noItems" :key="k">
                <span aria-hidden="true">−</span>
                {{ $t(`fit.no.${k}`) }}
              </li>
            </ul>
          </div>

          <div class="synthesis-fit-pane synthesis-fit-yes">
            <h3>{{ $t('fit.yesTitle') }}</h3>
            <ul>
              <li v-for="k in yesItems" :key="k">
                <span aria-hidden="true">+</span>
                {{ $t(`fit.yes.${k}`) }}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <Spacing size="xl" />

      <!-- Final Contact / Recombination Point -->
      <div id="contact" class="synthesis-contact">
        <div class="synthesis-copy">
          <h2 id="synthesis-title" class="section-title reveal">
            {{ $t('cta.titleLead') }}<br />
            <span class="text-accent">{{ $t('cta.titleAccent') }}</span>
          </h2>
          <Spacing size="sm" />
          <p class="section-lead reveal">{{ $t('cta.lead') }}</p>
          <Spacing size="md" />

          <div class="synthesis-actions reveal">
            <MagneticButton :href="whatsappUrl" variant="primary" external>
              <WhatsAppIcon />
              {{ $t('cta.whatsapp') }}
            </MagneticButton>
            <p>{{ $t('cta.whatsappHint') }}</p>
          </div>
        </div>

        <div class="synthesis-form reveal">
          <ContactForm :title="$t('cta.or')" title-id="synthesis-form-title" />
        </div>
      </div>

      <Spacing size="xl" />

      <!-- Minimalist Optical Footer -->
      <footer class="synthesis-footer">
        <Spacing size="lg" />
        <div class="synthesis-footer-top">
          <div>
            <p class="synthesis-brand">Atomic IT</p>
            <p class="synthesis-tagline">{{ $t('footer.tagline') }}</p>
          </div>

          <div class="synthesis-meta">
            <p>
              {{ company.legalName }}
              · {{ company.street }}, {{ company.city }}
            </p>
            <p>
              NIP {{ company.nip }} · REGON {{ company.regon }} · KRS
              {{ company.krs }}
            </p>
            <p>
              <a :href="`mailto:${config.public.contactEmail}`">
                {{ config.public.contactEmail }}
              </a>
            </p>
          </div>
        </div>

        <Spacing size="md" />

        <div class="synthesis-footer-bar">
          <Spacing size="sm" />
          <div class="synthesis-footer-row">
            <p>© {{ year }} {{ company.legalName }}</p>
            <nav :aria-label="$t('footer.legalHeading')">
              <NuxtLink
                v-for="link in legalLinks"
                :key="link.label"
                :to="link.to"
              >
                {{ $t(link.label) }}
              </NuxtLink>
            </nav>
          </div>
        </div>

        <Spacing size="lg" />
      </footer>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.synthesis {
  position: relative;
  z-index: 1;

  &-inner {
    display: block;
  }

  &-fit {
    display: block;

    &-head {
      max-width: 40rem;

      h2 {
        margin: 0;
        font-size: clamp(1.75rem, 3.4vw, 2.65rem);
        font-weight: 700;
        letter-spacing: -0.04em;
        line-height: 1.08;
        color: $photon;
      }

      p {
        margin: 0;
        color: $dust;
        font-size: clamp(1.12rem, 1.7vw, 1.28rem);
        line-height: 1.35;
      }
    }

    &-slab {
      display: grid;
      overflow: hidden;
      border-radius: 1.65rem;

      @include breakpoint(md) {
        grid-template-columns: 1fr 1fr;
      }
    }

    &-pane {
      padding: 1.65rem 1.45rem;

      @include breakpoint(md) {
        padding: 2.25rem;
      }

      h3 {
        margin: 0 0 1.05rem;
        font-size: 1.25rem;
        font-weight: 700;
        letter-spacing: -0.025em;
        color: $photon;
      }

      ul {
        display: grid;
        gap: 0.75rem;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      li {
        display: flex;
        gap: 0.65rem;
        font-size: 0.95rem;
        line-height: 1.5;

        span {
          font-family: $font-mono;
        }
      }
    }

    &-no {
      color: $dust;
      border-bottom: 1px solid rgb(255 255 255 / 8%);

      @include breakpoint(md) {
        border-right: 1px solid rgb(255 255 255 / 8%);
        border-bottom: 0;
      }

      h3 {
        color: $platinum;
      }
    }

    &-yes {
      background: linear-gradient(
        135deg,
        rgb(91 140 255 / 10%) 0%,
        transparent 75%
      );
      color: $photon;

      li span {
        color: $cerenkov-soft;
      }
    }
  }

  &-contact {
    display: grid;
    gap: 2.5rem;
    align-items: center;

    @include breakpoint(md) {
      grid-template-columns: 1.05fr 0.95fr;
      gap: $space-2xl;
    }
  }

  &-copy {
    display: block;
  }

  &-actions {
    display: grid;
    justify-items: start;
    gap: 0.5rem;

    p {
      margin: 0;
      color: $dust;
      font-size: 0.84rem;
    }
  }

  &-footer {
    display: block;
    padding-bottom: 4.5rem;
    border-top: 1px solid rgb(255 255 255 / 8%);
    color: $dust;
    font-size: 0.88rem;

    @include breakpoint(md) {
      padding-bottom: 0;
    }

    &-top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 1.5rem;
    }

    &-bar {
      border-top: 1px solid rgb(255 255 255 / 6%);
      font-size: 0.8rem;
    }

    &-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;

      p {
        margin: 0;
      }

      nav {
        display: flex;
        gap: 1.25rem;

        a:hover {
          color: $photon;
        }
      }
    }
  }

  &-brand {
    margin: 0 0 0.3rem;
    color: $photon;
    font-size: 1.15rem;
    font-weight: 700;
    letter-spacing: -0.025em;
  }

  &-tagline {
    margin: 0;
    max-width: 22rem;
  }

  &-meta {
    display: grid;
    gap: 0.25rem;
    font-size: 0.8rem;

    p {
      margin: 0;
    }

    a {
      color: $platinum;
    }
  }
}
</style>
