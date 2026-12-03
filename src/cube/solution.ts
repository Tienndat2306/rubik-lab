import type { LocalizedText } from '../i18n'

export type SolverMode = 'kociemba' | 'beginner'

export type SolutionStep = {
  move: string
  stageIndex: number
  formula?: string
  reason?: LocalizedText
}

export type SolutionStage = {
  id: string
  index: number
  title: LocalizedText
  goal: LocalizedText
  startStep: number // 0-based index into steps
  endStep: number   // exclusive index into steps
}

export type SolutionResult = {
  mode: SolverMode
  moves: string[]
  steps: SolutionStep[]
  stages: SolutionStage[]
}
