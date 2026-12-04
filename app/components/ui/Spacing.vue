<script setup lang="ts">
export type SpacingSize = 'sm' | 'md' | 'lg' | 'xl'
export type SpacingAxis = 'y' | 'x'

const props = withDefaults(
  defineProps<{
    size?: SpacingSize
    axis?: SpacingAxis
    as?: 'div' | 'span'
  }>(),
  {
    size: 'md',
    axis: 'y',
    as: undefined,
  }
)

const tag = computed(() => props.as ?? (props.axis === 'x' ? 'span' : 'div'))
const classes = computed(() => [
  'spacing',
  `spacing-${props.axis}`,
  `spacing-${props.size}`,
])
</script>

<template>
  <component :is="tag" :class="classes" aria-hidden="true" />
</template>

<style lang="scss" scoped>
@use "sass:map";

// Fibonacci golden-ratio progression (13, 21, 34, 55, 89, 144, 233 px; step ~ phi 1.618)
$fibonacci-spacing: (
  sm: (
    mobile: 0.8125rem,
    gt768: 1.3125rem,
    gt992: 1.3125rem,
    gte1200: 2.125rem,
  ),
  md: (
    mobile: 1.3125rem,
    gt768: 2.125rem,
    gt992: 2.125rem,
    gte1200: 3.4375rem,
  ),
  lg: (
    mobile: 2.125rem,
    gt768: 3.4375rem,
    gt992: 3.4375rem,
    gte1200: 5.5625rem,
  ),
  xl: (
    mobile: 9rem,
    gt768: 9rem,
    gt992: 9rem,
    gte1200: 14.5625rem,
  ),
);

.spacing {
  --spacing-size: 0.8125rem;
  flex-shrink: 0;
  pointer-events: none;

  &-y {
    display: block;
    width: 100%;
    height: var(--spacing-size);
  }

  &-x {
    display: inline-block;
    flex: 0 0 var(--spacing-size);
    width: var(--spacing-size);
    height: 0;
  }

  @each $size, $scale in $fibonacci-spacing {
    &-#{$size} {
      --spacing-size: #{map.get($scale, mobile)};

      @media (width > 768px) {
        --spacing-size: #{map.get($scale, gt768)};
      }

      @media (width > 992px) {
        --spacing-size: #{map.get($scale, gt992)};
      }

      @media (width >= 1200px) {
        --spacing-size: #{map.get($scale, gte1200)};
      }
    }
  }
}
</style>
