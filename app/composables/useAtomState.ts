export type MatterStageIndex = 0 | 1 | 2 | 3 | 4

export function useAtomState() {
  const scrollProgress = useState<number>('atom-scroll-progress', () => 0)
  const activeStage = useState<MatterStageIndex>('atom-active-stage', () => 0)
  const activeOrbitCase = useState<number>('atom-orbit-case', () => 0)
  /** 0→1 progress through the StageOrbits sticky section */
  const orbitProgress = useState<number>('atom-orbit-progress', () => 0)

  return {
    scrollProgress,
    activeStage,
    activeOrbitCase,
    orbitProgress,
  }
}
