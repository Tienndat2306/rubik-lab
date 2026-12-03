declare module 'cubejs' {
  export default class Cube {
    static fromString(s: string): Cube
    static initSolver(): void
    asString(): string
    move(alg: string): Cube
    solve(maxDepth?: number): string
    isSolved(): boolean
  }
}
