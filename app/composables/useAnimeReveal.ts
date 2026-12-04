import { animate } from 'animejs'

type RevealOptions = {
  y?: number
  scale?: number
  blur?: number
  duration?: number
  threshold?: number
  rootMargin?: string
}

export function useAnimeReveal(options: RevealOptions = {}) {
  const {
    y = 28,
    scale = 0.96,
    blur = 6,
    duration = 780,
    threshold = 0.12,
    rootMargin = '0px 0px -8% 0px',
  } = options

  const root = ref<HTMLElement | null>(null)
  let observer: IntersectionObserver | null = null

  onMounted(() => {
    if (!root.value) return

    const targets = [...root.value.querySelectorAll<HTMLElement>('.reveal')]

    if (!targets.length) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      targets.forEach((el) => {
        el.style.opacity = '1'
        el.style.transform = 'none'
        el.style.filter = 'none'
      })
      return
    }

    const animated = new WeakSet<Element>()

    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || animated.has(entry.target)) continue

          const el = entry.target as HTMLElement
          animated.add(el)
          observer?.unobserve(el)

          animate(el, {
            opacity: [0, 1],
            translateY: [y, 0],
            scale: [scale, 1],
            filter: [`blur(${blur}px)`, 'blur(0px)'],
            duration,
            ease: 'outExpo',
          })
        }
      },
      {
        threshold,
        rootMargin,
      }
    )

    for (const el of targets) {
      observer.observe(el)
    }
  })

  onBeforeUnmount(() => {
    observer?.disconnect()
  })

  return { root }
}
