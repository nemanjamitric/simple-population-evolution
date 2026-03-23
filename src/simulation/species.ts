import type { CreatureTraits, PopulationSnapshot } from '../types';

const average = (values: number[]): number => {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

export class PopulationHistory {
  public readonly snapshots: PopulationSnapshot[] = [];

  constructor(private readonly maxSnapshots = 300) {}

  public reset = (): void => {
    this.snapshots.length = 0;
  };

  public record = (
    generation: number,
    foodCount: number,
    populationTraits: CreatureTraits[],
    survivors: number,
    births: number,
    deaths: number,
  ): PopulationSnapshot => {
    const snapshot: PopulationSnapshot = {
      generation,
      population: populationTraits.length,
      foodCount,
      survivors,
      births,
      deaths,
      averageEnergy: average(populationTraits.map((traits) => traits.energy)),
      averageSpeed: average(populationTraits.map((traits) => traits.speed)),
      averageSize: average(populationTraits.map((traits) => traits.size)),
      averagePerception: average(populationTraits.map((traits) => traits.perception)),
    };

    this.snapshots.push(snapshot);
    if (this.snapshots.length > this.maxSnapshots) {
      this.snapshots.shift();
    }

    return snapshot;
  };

  public getLatest = (): PopulationSnapshot | undefined => this.snapshots[this.snapshots.length - 1];
}
