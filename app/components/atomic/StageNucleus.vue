<script setup lang="ts">
const steps = ['talk', 'build', 'live'] as const
const badKeys = ['a', 'b', 'c'] as const
const goodKeys = ['a', 'b', 'c'] as const

const { root } = useAnimeReveal({ y: 24 })
</script>

<template>
  <section
    id="nucleus"
    ref="root"
    class="section nucleus"
    aria-labelledby="nucleus-title"
  >
    <div class="container nucleus-inner">
      <!-- Editorial Header -->
      <div class="nucleus-head">
        <h2 id="nucleus-title" class="section-title reveal">
          <span class="nucleus-title-lead">{{ $t('steps.titleLead') }}</span>
          <br />
          {{ $t('steps.titleRest') }}
          <span class="text-accent">{{ $t('steps.titleAccent') }}</span>
        </h2>
        <Spacing size="sm" />
        <p class="section-lead reveal">{{ $t('steps.lead') }}</p>
      </div>

      <Spacing size="md" />

      <!-- 3 Steps in One Divided Glass Bar -->
      <ol class="nucleus-strip glass-surface">
        <li v-for="key in steps" :key="key" class="nucleus-step reveal">
          <div class="nucleus-step-meta">
            <span class="nucleus-step-num">
              {{ $t(`steps.items.${key}.step`) }}
            </span>
            <span class="nucleus-step-time">
              {{ $t(`steps.items.${key}.time`) }}
            </span>
          </div>

          <h3>{{ $t(`steps.items.${key}.title`) }}</h3>
          <p>{{ $t(`steps.items.${key}.text`) }}</p>
        </li>
      </ol>

      <Spacing size="md" />

      <!-- Single Split Glass Slab for Contrast -->
      <div class="nucleus-mirror glass-surface">
        <div class="nucleus-pane nucleus-pane-before reveal">
          <header>
            <span>{{ $t('problem.beforeLabel') }}</span>
            <h3>{{ $t('problem.badTitle') }}</h3>
          </header>
          <ul>
            <li v-for="k in badKeys" :key="k">
              <i aria-hidden="true">−</i>
              <span>{{ $t(`problem.bad.${k}`) }}</span>
            </li>
          </ul>
        </div>

        <div class="nucleus-pane nucleus-pane-after reveal">
          <header>
            <span>{{ $t('problem.afterLabel') }}</span>
            <h3>{{ $t('problem.goodTitle') }}</h3>
          </header>
          <ul>
            <li v-for="k in goodKeys" :key="k">
              <i aria-hidden="true">+</i>
              <span>{{ $t(`problem.good.${k}`) }}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.nucleus {
  position: relative;
  z-index: 1;

  &-inner {
    display: block;
  }

  &-head {
    max-width: 48rem;
  }

  &-title-lead {
    white-space: nowrap;
  }

  &-strip {
    display: grid;
    margin: 0;
    padding: 0;
    overflow: hidden;
    border-radius: 1.5rem;
    list-style: none;

    @include breakpoint(md) {
      grid-template-columns: repeat(3, 1fr);
    }
  }

  &-step {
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

    &-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      font-family: $font-mono;
      font-size: 0.75rem;
    }

    &-num {
      color: $cerenkov-soft;
      font-weight: 600;
    }

    &-time {
      color: $dust;
    }

    h3 {
      margin: 0;
      font-size: 1.35rem;
      font-weight: 700;
      letter-spacing: -0.03em;
      color: $photon;
    }

    p {
      margin: 0;
      color: $dust;
      font-size: 0.94rem;
      line-height: 1.55;
    }
  }

  &-mirror {
    display: grid;
    overflow: hidden;
    border-radius: 1.5rem;

    @include breakpoint(md) {
      grid-template-columns: 1fr 1fr;
    }
  }

  &-pane {
    display: grid;
    gap: 1.1rem;
    align-content: start;
    padding: 1.6rem 1.45rem;

    @include breakpoint(md) {
      padding: 2rem;
    }

    header {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.75rem;

      span {
        font-family: $font-mono;
        font-size: 0.74rem;
        color: $dust;
      }

      h3 {
        margin: 0;
        font-size: 1.2rem;
        font-weight: 700;
        letter-spacing: -0.025em;
        color: $photon;
      }
    }

    ul {
      display: grid;
      gap: 0.6rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      grid-template-columns: 1.1rem 1fr;
      gap: 0.55rem;
      align-items: start;
      font-size: 0.92rem;
      line-height: 1.45;

      i {
        font-style: normal;
        font-family: $font-mono;
      }
    }

    &-before {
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

    &-after {
      background: linear-gradient(
        135deg,
        rgb(91 140 255 / 10%) 0%,
        transparent 75%
      );
      color: $photon;

      header span,
      li i {
        color: $cerenkov-soft;
      }
    }
  }
}
</style>
