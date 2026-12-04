<script setup lang="ts">
const { openContactDialog } = useContactDialog()
const { root } = useAnimeReveal({ y: 24 })

const quarks = [
  { key: 'up', index: '01' },
  { key: 'down', index: '02' },
  { key: 'strange', index: '03' },
] as const

const packages = ['landing', 'company'] as const
const faqs = ['a', 'b', 'c'] as const
const openFaq = ref<string | null>('a')

function toggleFaq(key: string) {
  openFaq.value = openFaq.value === key ? null : key
}
</script>

<template>
  <section
    id="quarks"
    ref="root"
    class="section quarks"
    aria-labelledby="quarks-title"
  >
    <div class="container quarks-inner">
      <!-- Part 1: 3 Elementary Foundations in One Clean Glass Table -->
      <div class="quarks-foundations">
        <div class="quarks-head">
          <h2 id="quarks-title" class="section-title reveal">
            {{ $t('atomic.quarks.titleLead') }}<br />
            {{ $t('atomic.quarks.titleRest') }}
            <span class="text-accent"
              >{{ $t('atomic.quarks.titleAccent') }}</span
            >
          </h2>
          <Spacing size="sm" />
          <p class="section-lead reveal">
            {{ $t('atomic.quarks.lead') }}
          </p>
        </div>

        <Spacing size="md" />

        <div class="quarks-strip glass-surface">
          <article v-for="q in quarks" :key="q.key" class="quarks-item reveal">
            <span class="quarks-num">{{ q.index }}</span>
            <h3>{{ $t(`atomic.quarks.items.${q.key}.title`) }}</h3>
            <p>{{ $t(`atomic.quarks.items.${q.key}.text`) }}</p>
          </article>
        </div>
      </div>

      <Spacing size="xl" />

      <!-- Part 2: Transparent Pricing -->
      <div id="pricing" class="quarks-pricing">
        <div class="quarks-head">
          <h2 class="section-title reveal">{{ $t('pricing.title') }}</h2>
          <Spacing size="sm" />
          <p class="section-lead reveal">{{ $t('pricing.lead') }}</p>
        </div>

        <Spacing size="md" />

        <div class="quarks-packages">
          <article
            v-for="pack in packages"
            :key="pack"
            class="quarks-pack glass-surface reveal"
            :class="{ 'quarks-pack-featured': pack === 'company' }"
          >
            <div class="quarks-pack-header">
              <div>
                <span class="quarks-pack-label">
                  {{ $t(`pricing.packages.${pack}.label`) }}
                </span>
                <h3>{{ $t(`pricing.packages.${pack}.name`) }}</h3>
              </div>

              <p class="quarks-pack-price">
                <strong>{{ $t(`pricing.packages.${pack}.price`) }}</strong>
                <small>{{ $t('pricing.net') }}</small>
              </p>
            </div>

            <p class="quarks-pack-for">
              {{ $t(`pricing.packages.${pack}.for`) }}
            </p>

            <ul>
              <li v-for="item in (['a', 'b', 'c', 'd'] as const)" :key="item">
                <span aria-hidden="true">+</span>
                {{ $t(`pricing.packages.${pack}.items.${item}`) }}
              </li>
            </ul>

            <MagneticButton
              block
              :variant="pack === 'company' ? 'primary' : 'ghost'"
              @click="openContactDialog"
            >
              {{ $t(`pricing.packages.${pack}.cta`) }}
            </MagneticButton>
          </article>
        </div>

        <Spacing size="md" />

        <!-- Compact Glass FAQ -->
        <div class="quarks-faq glass-surface reveal">
          <div v-for="key in faqs" :key="key" class="quarks-faq-item">
            <button
              type="button"
              class="quarks-faq-q"
              :aria-expanded="openFaq === key"
              @click="toggleFaq(key)"
            >
              <span>{{ $t(`pricing.faq.${key}.q`) }}</span>
              <i aria-hidden="true">{{ openFaq === key ? '−' : '+' }}</i>
            </button>
            <p v-show="openFaq === key" class="quarks-faq-a">
              {{ $t(`pricing.faq.${key}.a`) }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.quarks {
  position: relative;
  z-index: 1;

  &-inner {
    display: block;
  }

  &-foundations,
  &-pricing {
    display: block;
    scroll-margin-top: 6rem;
  }

  &-head {
    max-width: 38rem;
  }

  &-strip {
    display: grid;
    overflow: hidden;
    border-radius: 1.5rem;

    @include breakpoint(md) {
      grid-template-columns: repeat(3, 1fr);
    }
  }

  &-item {
    display: grid;
    gap: 0.65rem;
    align-content: start;
    padding: 1.6rem 1.45rem;

    @include breakpoint(md) {
      padding: 2.15rem 2rem;
    }

    &:not(:last-child) {
      border-bottom: 1px solid rgb(255 255 255 / 8%);

      @include breakpoint(md) {
        border-right: 1px solid rgb(255 255 255 / 8%);
        border-bottom: 0;
      }
    }

    h3 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      line-height: 1.25;
      color: $photon;
    }

    p {
      margin: 0;
      color: $dust;
      font-size: 0.94rem;
      line-height: 1.55;
    }
  }

  &-num {
    color: $cerenkov-soft;
    font-family: $font-mono;
    font-size: 0.75rem;
    font-weight: 600;
  }

  &-packages {
    display: grid;
    gap: 1.25rem;

    @include breakpoint(md) {
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }
  }

  &-pack {
    display: grid;
    gap: 1.15rem;
    align-content: space-between;
    padding: 1.65rem 1.45rem;
    border-radius: 1.5rem;

    @include breakpoint(md) {
      padding: 2.15rem;
    }

    &-featured {
      border-color: rgb(165 192 255 / 26%);
      background:
        linear-gradient(
          135deg,
          rgb(91 140 255 / 13%) 0%,
          rgb(255 255 255 / 2.5%) 60%,
          rgb(255 255 255 / 0.8%) 100%
        ),
        rgb(10 13 22 / 56%);
    }

    &-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 0.75rem 1.25rem;
    }

    &-label {
      display: block;
      margin-bottom: 0.25rem;
      color: $cerenkov-soft;
      font-family: $font-mono;
      font-size: 0.72rem;
      font-weight: 600;
    }

    h3 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: $photon;
    }

    &-price {
      display: flex;
      align-items: baseline;
      gap: 0.35rem;
      margin: 0;

      strong {
        color: $photon;
        font-size: clamp(1.65rem, 3vw, 2.1rem);
        font-weight: 700;
        letter-spacing: -0.04em;
      }

      small {
        color: $dust;
        font-size: 0.82rem;
      }
    }

    &-for {
      margin: 0;
      color: $dust;
      font-size: 0.94rem;
      line-height: 1.55;
    }

    ul {
      display: grid;
      gap: 0.55rem;
      margin: 0;
      padding: 1rem 0 0.25rem;
      border-top: 1px solid rgb(255 255 255 / 8%);
      list-style: none;
    }

    li {
      display: flex;
      gap: 0.6rem;
      align-items: start;
      color: $platinum;
      font-size: 0.92rem;
      line-height: 1.45;

      span {
        color: $cerenkov-soft;
        font-family: $font-mono;
      }
    }
  }

  &-faq {
    padding: 0.4rem 1.45rem;
    border-radius: 1.4rem;

    @include breakpoint(md) {
      padding: 0.5rem 2rem;
    }

    &-item {
      &:not(:first-child) {
        border-top: 1px solid rgb(255 255 255 / 8%);
      }
    }

    &-q {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      width: 100%;
      padding: 1.05rem 0;
      border: 0;
      background: transparent;
      color: $photon;
      font-size: 0.96rem;
      font-weight: 600;
      text-align: left;
      cursor: pointer;

      i {
        color: $cerenkov-soft;
        font-style: normal;
        font-family: $font-mono;
        font-size: 1.1rem;
      }
    }

    &-a {
      margin: 0 0 1.05rem;
      color: $dust;
      font-size: 0.92rem;
      line-height: 1.55;
    }
  }
}
</style>
