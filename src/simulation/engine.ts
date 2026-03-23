import type { Bounds, CreatureTraits, Food, GenerationSummary, Point, SimulationConfig } from '../types';
import { Creature } from './creature';
import { PopulationHistory } from './species';

interface EngineCallbacks {
  onTick: (tickIndex: number) => void;
}

const FOOD_RADIUS = 4;
const FOOD_INSET = 20;
const MIN_BORDER = 12;
const PREDATION_RATIO = 1.2;

const randomRange = (min: number, max: number): number => min + Math.random() * (max - min);

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const average = (values: number[]): number => {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

const cloneTraits = (traits: CreatureTraits): CreatureTraits => ({
  energy: traits.energy,
  speed: traits.speed,
  size: traits.size,
  perception: traits.perception,
});

export class SimulationEngine {
  private bounds: Bounds;
  private readonly tickSeconds: number;
  private readonly callbacks: EngineCallbacks;
  private readonly history = new PopulationHistory();

  private config: SimulationConfig | null = null;
  private creatures: Creature[] = [];
  private foods: Food[] = [];
  private running = false;
  private lastFrameTime = 0;
  private tickAccumulator = 0;
  private animationFrameId = 0;
  private tickIndex = 0;
  private generationIndex = 0;
  private generationTick = 0;
  private creatureSerial = 0;
  private lastGenerationSurvivors = 0;
  private lastGenerationBirths = 0;
  private lastGenerationDeaths = 0;
  private currentFoodCount = 0;

  constructor(bounds: Bounds, callbacks: EngineCallbacks, tickSeconds = 0.08) {
    this.bounds = bounds;
    this.callbacks = callbacks;
    this.tickSeconds = tickSeconds;
  }

  public reset = (config: SimulationConfig): void => {
    this.stop();

    this.config = {
      ...config,
      bounds: {
        width: Math.max(240, Math.round(config.bounds.width)),
        height: Math.max(240, Math.round(config.bounds.height)),
      },
      initialPopulation: Math.max(1, Math.round(config.initialPopulation)),
      initialFoodCount: Math.max(1, Math.round(config.initialFoodCount)),
      minimumFoodCount: Math.max(1, Math.round(config.minimumFoodCount)),
      generationTicks: Math.max(40, Math.round(config.generationTicks)),
      borderThickness: Math.max(MIN_BORDER, Math.round(config.borderThickness)),
      mutationChance: clamp(config.mutationChance, 0, 1),
      mutationAmount: clamp(config.mutationAmount, 0.01, 0.8),
      initialTraits: this.normalizeTraits(config.initialTraits),
    };

    this.bounds = this.config.bounds;
    this.tickIndex = 0;
    this.generationIndex = 0;
    this.generationTick = 0;
    this.creatureSerial = 0;
    this.lastGenerationSurvivors = 0;
    this.lastGenerationBirths = 0;
    this.lastGenerationDeaths = 0;
    this.history.reset();

    const initialTraits = Array.from({ length: this.config.initialPopulation }, () => cloneTraits(this.config!.initialTraits));
    this.history.record(0, this.config.initialFoodCount, initialTraits, 0, 0, 0);
    this.spawnGeneration(initialTraits);
    this.prepareGeneration();
    this.callbacks.onTick(this.tickIndex);
  };

  public start = (): void => {
    if (this.running) {
      return;
    }

    this.running = true;
    this.lastFrameTime = 0;
    this.tickAccumulator = 0;
    this.animationFrameId = requestAnimationFrame(this.frameLoop);
  };

  public stop = (): void => {
    this.running = false;

    if (this.animationFrameId !== 0) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = 0;
    }
  };

  public getBounds = (): Bounds => this.bounds;

  public getCreatures = (): Creature[] => this.creatures;

  public getFoods = (): Food[] => this.foods;

  public getHistory = () => this.history.snapshots;

  public getGenerationIndex = (): number => this.generationIndex;

  public getGenerationTick = (): number => this.generationTick;

  public getGenerationTicks = (): number => this.config?.generationTicks ?? 0;

  public getSummary = (): GenerationSummary => {
    const living = this.creatures.filter((creature) => creature.alive);
    const returned = living.filter((creature) => creature.returnedHome);
    const averageTraits = this.getAverageTraits(this.creatures.map((creature) => creature.traits));

    return {
      generation: this.generationIndex,
      tick: this.generationTick,
      generationTicks: this.config?.generationTicks ?? 0,
      foodCount: this.currentFoodCount,
      population: this.creatures.length,
      alive: living.length,
      returned: returned.length,
      dead: this.creatures.length - living.length,
      survivorsLastGeneration: this.lastGenerationSurvivors,
      birthsLastGeneration: this.lastGenerationBirths,
      deathsLastGeneration: this.lastGenerationDeaths,
      averageEnergy: averageTraits.energy,
      averageSpeed: averageTraits.speed,
      averageSize: averageTraits.size,
      averagePerception: averageTraits.perception,
      scenarioLabel: this.config?.foodScenario === 'decreasing' ? 'Padajoca hrana' : 'Konstantna hrana',
    };
  };

  private frameLoop = (timestampMs: number): void => {
    if (!this.running) {
      return;
    }

    if (this.lastFrameTime === 0) {
      this.lastFrameTime = timestampMs;
    }

    const deltaSeconds = (timestampMs - this.lastFrameTime) / 1000;
    this.lastFrameTime = timestampMs;
    this.tickAccumulator += deltaSeconds;

    while (this.tickAccumulator >= this.tickSeconds) {
      this.updateTick(this.tickSeconds);
      this.tickAccumulator -= this.tickSeconds;
    }

    this.animationFrameId = requestAnimationFrame(this.frameLoop);
  };

  private updateTick = (dt: number): void => {
    if (!this.config) {
      return;
    }

    if (this.creatures.length === 0) {
      this.stop();
      this.callbacks.onTick(this.tickIndex);
      return;
    }

    const activeCreatures = this.creatures.filter((creature) => creature.alive && !creature.returnedHome);
    for (const creature of activeCreatures) {
      this.updateCreature(creature, dt);
    }

    this.tickIndex += 1;
    this.generationTick += 1;

    const unresolved = this.creatures.some((creature) => creature.alive && !creature.returnedHome);
    if (this.generationTick >= this.config.generationTicks || !unresolved) {
      this.resolveGeneration();
    }

    this.callbacks.onTick(this.tickIndex);
  };

  private updateCreature = (creature: Creature, dt: number): void => {
    if (!this.config || !creature.alive || creature.returnedHome) {
      return;
    }

    const borderThickness = this.config.borderThickness;
    const remainingTicks = this.config.generationTicks - this.generationTick;
    const danger = this.findNearestThreat(creature);
    const visibleFood = this.findNearestFood(creature);
    const prey = this.findNearestPrey(creature);
    const shouldReturn = creature.foodsEaten >= 1 && (
      creature.energy <= creature.traits.energy * 0.35 ||
      remainingTicks <= Math.max(12, Math.round(this.config.generationTicks * 0.18))
    );

    let movedDistance = 0;

    if (danger) {
      creature.intent = 'fleeing';
      const angle = Math.atan2(creature.y - danger.y, creature.x - danger.x);
      creature.wanderAngle = angle;
      movedDistance = creature.moveInDirection(angle, dt, this.bounds, 3);
    } else if (shouldReturn || creature.foodsEaten >= 2) {
      creature.intent = 'returning_home';
      movedDistance = creature.moveToward(creature.returnToBorder(this.bounds, borderThickness), dt);
    } else if (visibleFood) {
      creature.intent = 'seeking_food';
      movedDistance = creature.moveToward(visibleFood, dt);
    } else if (prey) {
      creature.intent = 'hunting';
      movedDistance = creature.moveToward(prey, dt);
    } else {
      creature.intent = 'wandering';
      creature.wanderAngle += randomRange(-0.55, 0.55);
      movedDistance = creature.moveInDirection(creature.wanderAngle, dt, this.bounds, 3);
    }

    creature.spendEnergy(dt, movedDistance);
    if (!creature.alive) {
      return;
    }

    this.resolveFoodContact(creature);
    this.resolvePredation(creature);
    this.resolveReturnHome(creature);
  };

  private resolveFoodContact = (creature: Creature): void => {
    for (const food of this.foods) {
      if (food.consumed) {
        continue;
      }

      const threshold = food.radius + creature.getRadius();
      if (creature.isNear(food, threshold)) {
        food.consumed = true;
        creature.foodsEaten += 1;
        return;
      }
    }
  };

  private resolvePredation = (predator: Creature): void => {
    if (!predator.alive || predator.returnedHome) {
      return;
    }

    for (const prey of this.creatures) {
      if (prey.id === predator.id || !prey.alive || prey.returnedHome) {
        continue;
      }

      if (predator.traits.size < prey.traits.size * PREDATION_RATIO) {
        continue;
      }

      const threshold = predator.getRadius() + prey.getRadius() + 1;
      if (predator.isNear(prey, threshold)) {
        prey.alive = false;
        prey.intent = 'waiting';
        predator.foodsEaten += 1;
        return;
      }
    }
  };

  private resolveReturnHome = (creature: Creature): void => {
    if (creature.foodsEaten < 1) {
      return;
    }

    if (creature.isInSafeZone(this.bounds, this.config?.borderThickness ?? MIN_BORDER)) {
      creature.returnedHome = true;
      creature.intent = 'waiting';
    }
  };

  private resolveGeneration = (): void => {
    if (!this.config) {
      return;
    }

    const survivors = this.creatures.filter((creature) => creature.alive && creature.returnedHome);
    const deaths = this.creatures.length - survivors.length;
    const nextTraits: CreatureTraits[] = survivors.map((creature) => cloneTraits(creature.traits));

    let births = 0;
    for (const survivor of survivors) {
      if (survivor.foodsEaten >= 2) {
        births += 1;
        nextTraits.push(this.mutateTraits(survivor.traits));
      }
    }

    this.lastGenerationSurvivors = survivors.length;
    this.lastGenerationBirths = births;
    this.lastGenerationDeaths = deaths;

    this.generationIndex += 1;
    this.generationTick = 0;

    const nextFoodCount = this.getFoodCountForGeneration(this.generationIndex);
    this.history.record(this.generationIndex, nextFoodCount, nextTraits, survivors.length, births, deaths);
    this.spawnGeneration(nextTraits);
    this.prepareGeneration();
  };

  private spawnGeneration = (traitsList: CreatureTraits[]): void => {
    this.creatures = traitsList.map((traits) =>
      Creature.spawnOnEdge(this.createCreatureId(), this.bounds, this.config?.borderThickness ?? MIN_BORDER, cloneTraits(traits)),
    );
    this.creatures.forEach((creature) => creature.resetForGeneration());
  };

   private prepareGeneration = (): void => {
     if (!this.config) {
       return;
     }

     this.currentFoodCount = this.getFoodCountForGeneration(this.generationIndex);
     const foodInset = Math.max(FOOD_INSET, this.config.borderThickness + FOOD_RADIUS + 2);
     this.foods = Array.from({ length: this.currentFoodCount }, (_, index) => ({
       id: `food-${this.generationIndex}-${index}`,
       x: randomRange(foodInset, this.bounds.width - foodInset),
       y: randomRange(foodInset, this.bounds.height - foodInset),
       radius: FOOD_RADIUS,
       consumed: false,
     }));
   };

  private getFoodCountForGeneration = (generation: number): number => {
    if (!this.config) {
      return 0;
    }

    if (this.config.foodScenario === 'decreasing') {
      return Math.max(this.config.minimumFoodCount, this.config.initialFoodCount - generation);
    }

    return this.config.initialFoodCount;
  };

  private findNearestFood = (creature: Creature): Point | null => {
    const visibleFoods = this.foods.filter((food) => !food.consumed);
    return this.findNearestPoint(creature, visibleFoods, creature.getPerceptionRadius());
  };

  private findNearestThreat = (creature: Creature): Point | null => {
    const threats = this.creatures.filter(
      (candidate) =>
        candidate.id !== creature.id &&
        candidate.alive &&
        !candidate.returnedHome &&
        candidate.traits.size >= creature.traits.size * PREDATION_RATIO,
    );

    return this.findNearestPoint(creature, threats, creature.getPerceptionRadius());
  };

  private findNearestPrey = (creature: Creature): Point | null => {
    const prey = this.creatures.filter(
      (candidate) =>
        candidate.id !== creature.id &&
        candidate.alive &&
        !candidate.returnedHome &&
        creature.traits.size >= candidate.traits.size * PREDATION_RATIO,
    );

    return this.findNearestPoint(creature, prey, creature.getPerceptionRadius());
  };

  private findNearestPoint = <T extends Point>(creature: Creature, items: T[], maxDistance: number): T | null => {
    let nearest: T | null = null;
    let nearestDistance = maxDistance;

    for (const item of items) {
      const distance = Math.hypot(item.x - creature.x, item.y - creature.y);
      if (distance <= nearestDistance) {
        nearest = item;
        nearestDistance = distance;
      }
    }

    return nearest;
  };

  private mutateTraits = (traits: CreatureTraits): CreatureTraits => {
    if (!this.config) {
      return cloneTraits(traits);
    }

    const mutateValue = (value: number, min: number, max: number): number => {
      if (Math.random() > this.config!.mutationChance) {
        return value;
      }

      const delta = value * this.config!.mutationAmount * randomRange(-1, 1);
      return clamp(value + delta, min, max);
    };

    return {
      energy: mutateValue(traits.energy, 20, 400),
      speed: mutateValue(traits.speed, 0.4, 6),
      size: mutateValue(traits.size, 0.5, 5),
      perception: mutateValue(traits.perception, 0.5, 7),
    };
  };

  private normalizeTraits = (traits: CreatureTraits): CreatureTraits => ({
    energy: clamp(traits.energy, 20, 400),
    speed: clamp(traits.speed, 0.4, 6),
    size: clamp(traits.size, 0.5, 5),
    perception: clamp(traits.perception, 0.5, 7),
  });

  private getAverageTraits = (traitsList: CreatureTraits[]): CreatureTraits => ({
    energy: average(traitsList.map((traits) => traits.energy)),
    speed: average(traitsList.map((traits) => traits.speed)),
    size: average(traitsList.map((traits) => traits.size)),
    perception: average(traitsList.map((traits) => traits.perception)),
  });

  private createCreatureId = (): string => {
    this.creatureSerial += 1;
    return `creature-${this.creatureSerial}`;
  };
}
