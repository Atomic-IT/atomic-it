<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    href?: string
    type?: 'button' | 'submit'
    variant?: 'primary' | 'ghost' | 'soft' | 'dark'
    external?: boolean
    block?: boolean
    compact?: boolean
    disabled?: boolean
  }>(),
  {
    href: undefined,
    type: 'button',
    variant: 'primary',
    external: false,
    block: false,
    compact: false,
    disabled: false,
  }
)

const { el, onEnter, onMove, onLeave } = useMagneticButton()
const classes = computed(() => [
  'm-btn',
  `m-btn-${props.variant}`,
  props.block ? 'm-btn-block' : '',
  props.compact ? 'm-btn-compact' : '',
])
</script>

<template>
  <a
    v-if="href"
    ref="el"
    :class="classes"
    :href="href"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer' : undefined"
    @mouseenter="onEnter"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <span class="m-btn-shine" aria-hidden="true" />
    <span class="m-btn-label"><slot /></span>
  </a>
  <button
    v-else
    ref="el"
    :class="classes"
    :type="type"
    :disabled="disabled"
    @mouseenter="onEnter"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <span class="m-btn-shine" aria-hidden="true" />
    <span class="m-btn-label"><slot /></span>
  </button>
</template>

<style lang="scss" scoped>
.m-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-height: 3.25rem;
  padding: 0.85rem 1.5rem;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: 999px;
  font-family: inherit;
  font-size: 0.96rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1;
  text-decoration: none !important;
  cursor: pointer;
  isolation: isolate;
  will-change: transform;
  transition:
    background-color 0.25s ease,
    color 0.25s ease,
    border-color 0.25s ease,
    box-shadow 0.25s ease;

  &-label {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    line-height: 1;
  }

  &-shine {
    position: absolute;
    inset: 0;
    z-index: 0;
    background: linear-gradient(
      110deg,
      transparent 18%,
      rgb(255 255 255 / 42%) 48%,
      transparent 72%
    );
    transform: translateX(-130%);
    pointer-events: none;
  }

  &-primary,
  &-dark {
    background: $photon;
    border-color: $photon;
    color: $void !important;
    box-shadow:
      0 0 32px rgb(255 255 255 / 18%),
      inset 0 1px 0 #fff;

    &:hover {
      background: #eef3ff;
      border-color: $cerenkov-soft;
      box-shadow: 0 0 40px rgb(91 140 255 / 38%);
    }
  }

  &-ghost,
  &-soft {
    border-color: rgb(255 255 255 / 14%);
    background:
      linear-gradient(
        135deg,
        rgb(255 255 255 / 10%) 0%,
        rgb(255 255 255 / 2.5%) 100%
      ),
      rgb(12 14 22 / 48%);
    color: $photon !important;
    box-shadow:
      inset 0 1px 0 0 rgb(255 255 255 / 20%),
      0 14px 32px rgb(0 0 0 / 50%);
    backdrop-filter: blur(20px) saturate(140%);

    &:hover {
      border-color: rgb(255 255 255 / 32%);
      background:
        linear-gradient(
          135deg,
          rgb(255 255 255 / 16%) 0%,
          rgb(255 255 255 / 5%) 100%
        ),
        rgb(16 20 32 / 64%);
    }
  }

  &-block {
    width: 100%;
  }

  &-compact {
    min-height: 2.6rem;
    padding: 0.55rem 1.1rem;
    font-size: 0.88rem;
  }

  &:disabled {
    opacity: 0.55;
    cursor: wait;
    pointer-events: none;
  }
}
</style>
