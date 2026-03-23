import type { Bounds, CreatureIntent, CreatureTraits, Point } from '../types';

type Edge = 'top' | 'right' | 'bottom' | 'left';

const randomRange = (min: number, max: number): number => min + Math.random() * (max - min);

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const randomEdgePoint = (bounds: Bounds, borderThickness: number): Point => {
  const edge = ['top', 'right', 'bottom', 'left'][Math.floor(Math.random() * 4)] as Edge;
  const inset = Math.max(borderThickness * 0.5, 6);

  switch (edge) {
    case 'top':
      return { x: randomRange(inset, bounds.width - inset), y: inset };
    case 'right':
      return { x: bounds.width - inset, y: randomRange(inset, bounds.height - inset) };
    case 'bottom':
      return { x: randomRange(inset, bounds.width - inset), y: bounds.height - inset };
    case 'left':
    default:
      return { x: inset, y: randomRange(inset, bounds.height - inset) };
    }
};

export class Creature {
  public readonly id: string;
  public readonly home: Point;
  public x: number;
  public y: number;
  public traits: CreatureTraits;
  public energy: number;
  public foodsEaten = 0;
  public alive = true;
  public returnedHome = false;
  public intent: CreatureIntent = 'wandering';
  public wanderAngle = Math.random() * Math.PI * 2;

  constructor(id: string, home: Point, traits: CreatureTraits) {
    this.id = id;
    this.home = home;
    this.x = home.x;
    this.y = home.y;
    this.traits = traits;
    this.energy = traits.energy;
  }

  public static spawnOnEdge = (id: string, bounds: Bounds, borderThickness: number, traits: CreatureTraits): Creature => {
    return new Creature(id, randomEdgePoint(bounds, borderThickness), traits);
  };

  public getRadius = (): number => clamp(4 + this.traits.size * 2.2, 5, 18);

  public getSpeedPerSecond = (): number => 18 + this.traits.speed * 18;

  public getPerceptionRadius = (): number => 28 + this.traits.perception * 18;

  public resetForGeneration = (): void => {
    this.x = this.home.x;
    this.y = this.home.y;
    this.energy = this.traits.energy;
    this.foodsEaten = 0;
    this.alive = true;
    this.returnedHome = false;
    this.intent = 'wandering';
    this.wanderAngle = Math.random() * Math.PI * 2;
  };

  public moveToward = (target: Point, dt: number): number => {
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const distance = Math.hypot(dx, dy);

    if (distance < 0.001) {
      this.x = target.x;
      this.y = target.y;
      return 0;
    }

    const step = Math.min(distance, this.getSpeedPerSecond() * dt);
    this.x += (dx / distance) * step;
    this.y += (dy / distance) * step;
    return step;
  };

  public moveInDirection = (angle: number, dt: number, bounds: Bounds, inset: number): number => {
    const step = this.getSpeedPerSecond() * dt;
    const candidateX = clamp(this.x + Math.cos(angle) * step, inset, bounds.width - inset);
    const candidateY = clamp(this.y + Math.sin(angle) * step, inset, bounds.height - inset);
    const moved = Math.hypot(candidateX - this.x, candidateY - this.y);
    this.x = candidateX;
    this.y = candidateY;
    return moved;
  };

  public spendEnergy = (dt: number, movedDistance: number): void => {
    const traitCost = this.traits.size ** 3 * this.traits.speed ** 2 + this.traits.perception;
    const distanceCost = movedDistance * (0.018 + this.traits.size * 0.004);
    this.energy -= traitCost * 0.85 * dt + distanceCost;

    if (this.energy <= 0) {
      this.energy = 0;
      this.alive = false;
      this.intent = 'waiting';
    }
  };

  public isNear = (target: Point, threshold: number): boolean => Math.hypot(this.x - target.x, this.y - target.y) <= threshold;

  public isInSafeZone = (bounds: Bounds, borderThickness: number): boolean => {
    return (
      this.x <= borderThickness ||
      this.x >= bounds.width - borderThickness ||
      this.y <= borderThickness ||
      this.y >= bounds.height - borderThickness
    );
  };

  public returnToBorder = (bounds: Bounds, borderThickness: number): Point => {
    const leftDistance = this.x;
    const rightDistance = bounds.width - this.x;
    const topDistance = this.y;
    const bottomDistance = bounds.height - this.y;
    const minDistance = Math.min(leftDistance, rightDistance, topDistance, bottomDistance);

    if (minDistance === leftDistance) {
      return { x: borderThickness * 0.5, y: this.y };
    }

    if (minDistance === rightDistance) {
      return { x: bounds.width - borderThickness * 0.5, y: this.y };
    }

    if (minDistance === topDistance) {
      return { x: this.x, y: borderThickness * 0.5 };
    }

    return { x: this.x, y: bounds.height - borderThickness * 0.5 };
  };
}
