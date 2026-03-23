import type { Bounds, Food } from '../types';
import { Creature } from '../simulation/creature';

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

export class CanvasRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private bounds: Bounds;

  constructor(canvas: HTMLCanvasElement, bounds: Bounds) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D context for simulation canvas was not created.');
    }

    this.ctx = context;
    this.bounds = bounds;
    canvas.width = bounds.width;
    canvas.height = bounds.height;
  }

  public setBounds = (bounds: Bounds): void => {
    this.bounds = bounds;
    this.ctx.canvas.width = bounds.width;
    this.ctx.canvas.height = bounds.height;
  };

  public render = (creatures: Creature[], foods: Food[], borderThickness: number): void => {
    this.ctx.clearRect(0, 0, this.bounds.width, this.bounds.height);
    this.drawBackground(borderThickness);
    this.drawFoods(foods);
    this.drawCreatures(creatures);
    this.drawLegend();
  };

  private drawBackground = (borderThickness: number): void => {
    this.ctx.fillStyle = '#f8f3e8';
    this.ctx.fillRect(0, 0, this.bounds.width, this.bounds.height);

    this.ctx.fillStyle = '#dbe7c4';
    this.ctx.fillRect(0, 0, this.bounds.width, borderThickness);
    this.ctx.fillRect(0, this.bounds.height - borderThickness, this.bounds.width, borderThickness);
    this.ctx.fillRect(0, 0, borderThickness, this.bounds.height);
    this.ctx.fillRect(this.bounds.width - borderThickness, 0, borderThickness, this.bounds.height);

    this.ctx.strokeStyle = '#66513c';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(1, 1, this.bounds.width - 2, this.bounds.height - 2);

    this.ctx.strokeStyle = 'rgba(102, 81, 60, 0.3)';
    this.ctx.strokeRect(borderThickness, borderThickness, this.bounds.width - borderThickness * 2, this.bounds.height - borderThickness * 2);
  };

  private drawFoods = (foods: Food[]): void => {
    for (const food of foods) {
      if (food.consumed) {
        continue;
      }

      this.ctx.save();
      this.ctx.translate(food.x, food.y);
      this.ctx.fillStyle = '#4f8f39';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, food.radius + 2, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = '#79c356';
      this.ctx.beginPath();
      this.ctx.arc(-1, -1, food.radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }
  };

  private drawCreatures = (creatures: Creature[]): void => {
    for (const creature of creatures) {
      const energyRatio = creature.traits.energy === 0 ? 0 : clamp(creature.energy / creature.traits.energy, 0, 1);
      const radius = creature.getRadius();

      if (!creature.alive) {
        this.ctx.fillStyle = 'rgba(78, 51, 40, 0.3)';
        this.ctx.beginPath();
        this.ctx.arc(creature.x, creature.y, radius * 0.7, 0, Math.PI * 2);
        this.ctx.fill();
        continue;
      }

      this.ctx.fillStyle = creature.returnedHome ? '#3d7d57' : this.getIntentColor(creature.intent);
      this.ctx.strokeStyle = `rgba(33, 24, 18, ${0.45 + energyRatio * 0.35})`;
      this.ctx.lineWidth = 1.5;

      this.ctx.beginPath();
      this.ctx.arc(creature.x, creature.y, radius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.stroke();

      this.ctx.fillStyle = 'rgba(255,255,255,0.88)';
      this.ctx.beginPath();
      this.ctx.arc(creature.x, creature.y, Math.max(1.5, radius * 0.25), 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.strokeStyle = 'rgba(26, 44, 38, 0.4)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(creature.x, creature.y);
      this.ctx.lineTo(
        creature.x + Math.cos(creature.wanderAngle) * (radius + 5),
        creature.y + Math.sin(creature.wanderAngle) * (radius + 5),
      );
      this.ctx.stroke();

      if (creature.foodsEaten > 0) {
        this.ctx.fillStyle = '#fff5cc';
        this.ctx.font = '11px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(String(creature.foodsEaten), creature.x, creature.y - radius - 5);
      }
    }
  };

  private drawLegend = (): void => {
    this.ctx.fillStyle = 'rgba(36, 27, 20, 0.78)';
    this.ctx.font = '12px monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('Zelen rob = varno obmocje', 12, 18);
    this.ctx.fillText('Barva bitja = stanje, stevilka = najdena hrana', 12, 34);
  };

  private getIntentColor = (intent: Creature['intent']): string => {
    switch (intent) {
      case 'seeking_food':
        return '#4f87c8';
      case 'hunting':
        return '#c65f3d';
      case 'fleeing':
        return '#9d5fc4';
      case 'returning_home':
        return '#d2a13b';
      case 'waiting':
        return '#62736e';
      case 'wandering':
      default:
        return '#5f9d82';
    }
  };
}
