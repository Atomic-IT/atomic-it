import { animate, createAnimatable } from 'animejs'

export function useMagneticButton() {
  const el = ref<HTMLElement | null>(null)
  let animatable: ReturnType<typeof createAnimatable> | null = null

  onMounted(() => {
    if (!el.value) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    animatable = createAnimatable(el.value, {
      x: 240,
      y: 240,
      ease: 'out(3)',
    })
  })

  function onEnter() {
    if (!el.value) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const shine = el.value.querySelector<HTMLElement>('.m-btn-shine')
    if (!shine) return

    animate(shine, {
      translateX: ['-130%', '130%'],
      duration: 680,
      ease: 'inOutSine',
    })
  }

  function onMove(event: PointerEvent) {
    if (!el.value || !animatable) return
    if (event.pointerType === 'touch') return

    const rect = el.value.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)

    animatable.x?.(dx * 0.22)
    animatable.y?.(dy * 0.26)
  }

  function onLeave() {
    if (!animatable) return
    animatable.x?.(0)
    animatable.y?.(0)
  }

  onBeforeUnmount(() => {
    animatable?.revert()
  })

  return { el, onEnter, onMove, onLeave }
}
