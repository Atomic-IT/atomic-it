<script setup lang="ts">
import { animate } from 'animejs'

const props = withDefaults(
  defineProps<{
    title: string
    titleId?: string
    embedded?: boolean
  }>(),
  {
    titleId: 'contact-form-title',
    embedded: false,
  }
)

const { t } = useI18n()

const email = ref('')
const siteType = ref('')
const context = ref('')
const status = ref<'idle' | 'error' | 'failed' | 'success'>('idle')
const submitting = ref(false)
const formRef = ref<HTMLElement | null>(null)
const selectOpen = ref(false)
const highlighted = ref(-1)
const selectRoot = ref<HTMLElement | null>(null)

const siteTypes = ['company', 'landing', 'refresh', 'help'] as const
const selectId = computed(() => `${props.titleId}-type`)
const listId = computed(() => `${props.titleId}-type-list`)
const { closeContactDialog } = useContactDialog()
const { trackGenerateLead } = useAnalytics()

const selectedLabel = computed(() =>
  siteType.value
    ? t(`cta.form.types.${siteType.value}`)
    : t('cta.form.siteTypePlaceholder')
)

const statusMessage = computed(() => {
  if (status.value === 'error') return t('cta.form.error')
  if (status.value === 'failed') return t('cta.form.failed')
  if (status.value === 'success') return t('cta.form.success')
  return ''
})

function shakeForm() {
  if (
    formRef.value &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    animate(formRef.value, {
      translateX: [0, -6, 6, -3, 3, 0],
      duration: 420,
      ease: 'outQuad',
    })
  }
}

function toggleSelect() {
  selectOpen.value = !selectOpen.value
  if (selectOpen.value) {
    highlighted.value = siteTypes.findIndex((type) => type === siteType.value)
  }
}

function chooseType(type: (typeof siteTypes)[number]) {
  siteType.value = type
  selectOpen.value = false
}

function onSelectKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    selectOpen.value = false
    return
  }

  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!selectOpen.value) {
      selectOpen.value = true
      highlighted.value = 0
      return
    }

    const delta = event.key === 'ArrowDown' ? 1 : -1
    const next = highlighted.value + delta
    highlighted.value = Math.min(siteTypes.length - 1, Math.max(0, next))
    return
  }

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (!selectOpen.value) {
      selectOpen.value = true
      return
    }

    const type = siteTypes[highlighted.value]
    if (type) chooseType(type)
  }
}

function onDocumentPointer(event: PointerEvent) {
  if (!selectRoot.value?.contains(event.target as Node)) {
    selectOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointer)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointer)
})

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

async function submitForm() {
  status.value = 'idle'
  if (!isValidEmail(email.value) || !siteType.value) {
    status.value = 'error'
    shakeForm()
    return
  }

  submitting.value = true

  try {
    await $fetch('/api/contact', {
      method: 'POST',
      body: {
        email: email.value.trim(),
        siteType: siteType.value,
        context: context.value.trim(),
      },
    })
    status.value = 'success'
    trackGenerateLead()
    email.value = ''
    siteType.value = ''
    context.value = ''
    if (props.embedded) {
      window.setTimeout(() => closeContactDialog(), 1600)
    }
  } catch {
    status.value = 'failed'
    shakeForm()
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <form
    ref="formRef"
    class="contact-form"
    :class="props.embedded ? 'contact-form-embedded' : 'glass-surface'"
    :aria-labelledby="props.titleId"
    @submit.prevent="submitForm"
  >
    <p :id="props.titleId" class="contact-form-title">
      {{ props.title }}
    </p>

    <label class="contact-form-field">
      <span class="contact-form-label">
        {{ $t('cta.form.email') }}
      </span>
      <input
        v-model="email"
        type="email"
        name="email"
        autocomplete="email"
        placeholder="name@company.pl"
        required
      />
    </label>

    <div class="contact-form-field">
      <span :id="`${selectId}-label`" class="contact-form-label">
        {{ $t('cta.form.siteType') }}
      </span>
      <div ref="selectRoot" class="contact-form-select">
        <input type="hidden" name="siteType" :value="siteType" />
        <button
          :id="selectId"
          type="button"
          class="contact-form-trigger"
          :class="{
            'contact-form-trigger-open': selectOpen,
            'contact-form-trigger-empty': !siteType,
          }"
          :aria-expanded="selectOpen"
          aria-haspopup="listbox"
          :aria-controls="listId"
          :aria-labelledby="`${selectId}-label ${selectId}`"
          @click="toggleSelect"
          @keydown="onSelectKeydown"
        >
          <span>{{ selectedLabel }}</span>
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M4 6.2 8 10l4-3.8"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <ul
          v-show="selectOpen"
          :id="listId"
          class="contact-form-menu"
          role="listbox"
          :aria-labelledby="`${selectId}-label`"
        >
          <li
            v-for="(type, index) in siteTypes"
            :key="type"
            role="option"
            :aria-selected="siteType === type"
            class="contact-form-option"
            :class="{
              'contact-form-option-active': highlighted === index,
              'contact-form-option-picked': siteType === type,
            }"
            @pointerenter="highlighted = index"
            @click="chooseType(type)"
          >
            {{ $t(`cta.form.types.${type}`) }}
          </li>
        </ul>
      </div>
    </div>

    <label class="contact-form-field">
      <span class="contact-form-label">
        {{ $t('cta.form.context') }}
      </span>
      <input
        v-model="context"
        type="text"
        name="context"
        autocomplete="organization"
        maxlength="120"
        :placeholder="$t('cta.form.contextPlaceholder')"
      />
    </label>

    <MagneticButton
      block
      type="submit"
      variant="primary"
      :disabled="submitting"
    >
      {{ submitting ? $t('cta.form.sending') : $t('cta.form.submit') }}
    </MagneticButton>

    <p
      v-if="status === 'error' || status === 'failed'"
      class="contact-form-status contact-form-status-error"
      role="alert"
    >
      {{ statusMessage }}
    </p>
    <p
      v-if="status === 'success'"
      class="contact-form-status contact-form-status-success"
      role="status"
    >
      {{ statusMessage }}
    </p>
  </form>
</template>

<style lang="scss" scoped>
.contact-form {
  position: relative;
  display: grid;
  gap: 1.05rem;
  padding: 1.65rem;
  border-radius: 1.5rem;

  &-embedded {
    padding: 1.65rem;
    border: 0;
    box-shadow: none;
    background: transparent;
    backdrop-filter: none;

    .contact-form-title {
      padding-right: 2.5rem;
    }
  }

  &-title {
    margin: 0 0 0.15rem;
    font-size: 1.2rem;
    font-weight: 700;
    letter-spacing: -0.025em;
    color: $photon;
  }

  &-label {
    display: block;
    color: $platinum;
    font-size: 0.84rem;
    font-weight: 500;
  }

  &-field {
    display: grid;
    gap: 0.42rem;

    input {
      width: 100%;
      min-height: 3.1rem;
      padding: 0.85rem 1rem;
      border: 1px solid rgb(255 255 255 / 12%);
      border-radius: 0.85rem;
      background: rgb(255 255 255 / 4%);
      color: $photon;
      font: inherit;
      font-size: 0.96rem;
      transition:
        border-color 0.2s ease,
        background-color 0.2s ease,
        box-shadow 0.2s ease;

      &::placeholder {
        color: rgb(142 149 165 / 58%);
      }

      &:focus {
        outline: none;
        border-color: rgb(255 255 255 / 36%);
        background: rgb(255 255 255 / 7%);
        box-shadow: 0 0 0 3px rgb(91 140 255 / 18%);
      }
    }
  }

  &-select {
    position: relative;
  }

  &-trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
    width: 100%;
    min-height: 3.1rem;
    padding: 0.85rem 1rem;
    border: 1px solid rgb(255 255 255 / 12%);
    border-radius: 0.85rem;
    background: rgb(255 255 255 / 4%);
    color: $photon;
    font: inherit;
    font-size: 0.96rem;
    text-align: left;
    cursor: pointer;
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease;

    svg {
      width: 1rem;
      height: 1rem;
      color: $dust;
      transition: transform 0.2s ease;
      flex-shrink: 0;
    }

    &-empty {
      color: rgb(142 149 165 / 68%);
    }

    &-open,
    &:focus-visible {
      outline: none;
      border-color: rgb(255 255 255 / 36%);
      background: rgb(255 255 255 / 7%);
    }

    &-open svg {
      transform: rotate(180deg);
    }
  }

  &-menu {
    position: absolute;
    top: calc(100% + 0.4rem);
    right: 0;
    left: 0;
    z-index: 25;
    display: grid;
    gap: 0.2rem;
    margin: 0;
    padding: 0.45rem;
    list-style: none;
    border: 1px solid rgb(255 255 255 / 16%);
    border-radius: 0.95rem;
    background: $glass-highlight, $glass-fill;
    box-shadow: $glass-shadow;
    backdrop-filter: $glass-blur;
  }

  &-option {
    padding: 0.7rem 0.85rem;
    border-radius: 0.65rem;
    color: $platinum;
    font-size: 0.94rem;
    font-weight: 500;
    cursor: pointer;

    &-active {
      background: rgb(255 255 255 / 10%);
      color: $photon;
    }

    &-picked {
      color: $cerenkov-soft;
    }
  }

  &-status {
    margin: 0;
    font-size: 0.88rem;
    font-weight: 500;

    &-error {
      color: $color-error;
    }

    &-success {
      color: $color-success;
    }
  }
}
</style>
