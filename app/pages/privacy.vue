<script setup lang="ts">
const localePath = useLocalePath()
const { t, tm, rt } = useI18n()

const sections = [
  'controller',
  'data',
  'purposes',
  'cookies',
  'rights',
  'contact',
] as const

function paragraphs(key: (typeof sections)[number]) {
  const value = (tm as (path: string) => unknown)(
    `privacy.sections.${key}.paragraphs`
  )
  return Array.isArray(value) ? value : []
}

useSeoMeta({
  title: () => t('privacy.metaTitle'),
  description: () => t('privacy.metaDescription'),
})
</script>

<template>
  <div class="legal">
    <MinimalHud />
    <main class="container legal-main">
      <h1 class="legal-title">{{ $t('privacy.title') }}</h1>
      <p class="legal-updated">{{ $t('privacy.updated') }}</p>
      <Spacing size="sm" />
      <p class="legal-lead">{{ $t('privacy.lead') }}</p>
      <Spacing size="lg" />

      <template v-for="key in sections" :key="key">
        <section :id="key" class="legal-section">
          <h2>{{ $t(`privacy.sections.${key}.title`) }}</h2>
          <p v-for="(paragraph, index) in paragraphs(key)" :key="index">
            {{ rt(paragraph) }}
          </p>
        </section>
        <Spacing size="lg" />
      </template>

      <div class="legal-related">
        <Spacing size="sm" />
        <p>
          {{ $t('privacy.related') }}
          <NuxtLink :to="localePath('/cookies')">
            {{ $t('nav.cookies') }}
          </NuxtLink>
        </p>
      </div>
      <Spacing size="xl" />
    </main>
  </div>
</template>

<style lang="scss">
@use '~/assets/styles/legal-page' as *;
</style>
