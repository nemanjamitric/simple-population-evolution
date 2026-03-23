export interface Bounds {
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export type FoodScenario = 'constant' | 'decreasing';

export type CreatureIntent = 'wandering' | 'seeking_food' | 'hunting' | 'fleeing' | 'returning_home' | 'waiting';

export interface CreatureTraits {
  energy: number;
  speed: number;
  size: number;
  perception: number;
}

export interface SimulationConfig {
  bounds: Bounds;
  initialPopulation: number;
  initialFoodCount: number;
  foodScenario: FoodScenario;
  minimumFoodCount: number;
  generationTicks: number;
  borderThickness: number;
  mutationChance: number;
  mutationAmount: number;
  initialTraits: CreatureTraits;
}

export interface Food {
  id: string;
  x: number;
  y: number;
  radius: number;
  consumed: boolean;
}

export interface PopulationSnapshot {
  generation: number;
  population: number;
  foodCount: number;
  survivors: number;
  births: number;
  deaths: number;
  averageEnergy: number;
  averageSpeed: number;
  averageSize: number;
  averagePerception: number;
}

export interface GenerationSummary {
  generation: number;
  tick: number;
  generationTicks: number;
  foodCount: number;
  population: number;
  alive: number;
  returned: number;
  dead: number;
  survivorsLastGeneration: number;
  birthsLastGeneration: number;
  deathsLastGeneration: number;
  averageEnergy: number;
  averageSpeed: number;
  averageSize: number;
  averagePerception: number;
  scenarioLabel: string;
}
