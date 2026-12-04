const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ//:#*+'

export function useTextScramble() {
  let frameId: number | null = null

  function scrambleTo(
    targetValue: string,
    onUpdate: (text: string) => void,
    durationMs = 460
  ) {
    if (!import.meta.client) {
      onUpdate(targetValue)
      return
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onUpdate(targetValue)
      return
    }

    if (frameId !== null) {
      window.cancelAnimationFrame(frameId)
    }

    const startTime = performance.now()
    const length = targetValue.length

    const tick = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / durationMs)
      const resolvedCount = Math.floor(progress * length)

      let result = ''
      for (let i = 0; i < length; i++) {
        const ch = targetValue[i] ?? ''
        if (ch === ' ' || i < resolvedCount) {
          result += ch
        } else {
          const randIndex = Math.floor(Math.random() * CHARS.length)
          result += CHARS[randIndex]
        }
      }

      onUpdate(result)

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick)
      } else {
        onUpdate(targetValue)
        frameId = null
      }
    }

    frameId = window.requestAnimationFrame(tick)
  }

  onBeforeUnmount(() => {
    if (import.meta.client && frameId !== null) {
      window.cancelAnimationFrame(frameId)
    }
  })

  return { scrambleTo }
}
