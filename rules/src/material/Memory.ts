export enum Memory {
  /** The queue of the steps left to play in the turn (see rules/Task.ts). */
  Tasks = 1,
  /** Number of apprentices a player trained during the game: 6 at most (RULES p. 16). Per player. */
  ApprenticesTrained
}
