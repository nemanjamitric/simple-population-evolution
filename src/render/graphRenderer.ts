import type { PopulationSnapshot } from '../types';

interface GraphArea {
  left: number;
  top: number;
  width: number;
  height: number;
}

export class GraphRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly width: number;
  private readonly height: number;

  constructor(canvas: HTMLCanvasElement, width: number, height: number) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('2D context for graph canvas was not created.');
    }

    this.ctx = context;
    this.width = width;
    this.height = height;
    canvas.width = width;
    canvas.height = height;
  }

  public render = (history: PopulationSnapshot[]): void => {
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.ctx.fillStyle = '#fcfbf7';
    this.ctx.fillRect(0, 0, this.width, this.height);

    if (history.length === 0) {
      return;
    }

    const topArea: GraphArea = { left: 56, top: 58, width: this.width - 78, height: 118 };
    const bottomArea: GraphArea = { left: 56, top: 232, width: this.width - 78, height: 102 };

    this.drawTitle();
    this.drawPopulationGraph(history, topArea);
    this.drawTraitsGraph(history, bottomArea);
    this.drawLegend();
  };

  private drawTitle = (): void => {
    this.ctx.fillStyle = '#2b241e';
    this.ctx.font = '600 14px monospace';
    this.ctx.fillText('Razvoj populacije in povprecnih lastnosti', 18, 24);
  };

  private drawPopulationGraph = (history: PopulationSnapshot[], area: GraphArea): void => {
    const maxGeneration = Math.max(1, history[history.length - 1]?.generation ?? 1);
    const maxPopulation = Math.max(2, ...history.map((item) => item.population));

    this.drawAxes(area, maxGeneration, maxPopulation, 'Populacija', 'Stevilo bitij');
    this.drawLine(
      history,
      area,
      maxGeneration,
      maxPopulation,
      (item) => item.population,
      '#345f96',
    );
    this.drawLine(
      history,
      area,
      maxGeneration,
      maxPopulation,
      (item) => item.foodCount,
      '#c4912f',
      [5, 5],
    );
  };

  private drawTraitsGraph = (history: PopulationSnapshot[], area: GraphArea): void => {
    const maxGeneration = Math.max(1, history[history.length - 1]?.generation ?? 1);
    const traitValues = history.flatMap((item) => [
      item.averageEnergy / 100,
      item.averageSpeed,
      item.averageSize,
      item.averagePerception,
    ]);
    const maxValue = Math.max(2, ...traitValues);

    this.drawAxes(area, maxGeneration, maxValue, 'Povprecne lastnosti', 'Povprecje');
    this.drawLine(history, area, maxGeneration, maxValue, (item) => item.averageEnergy / 100, '#2f7d4d');
    this.drawLine(history, area, maxGeneration, maxValue, (item) => item.averageSpeed, '#c25a3b');
    this.drawLine(history, area, maxGeneration, maxValue, (item) => item.averageSize, '#7b56c0');
    this.drawLine(history, area, maxGeneration, maxValue, (item) => item.averagePerception, '#c1a32e');
  };

  private drawAxes = (area: GraphArea, maxX: number, maxY: number, title: string, yLabel: string): void => {
    const bottom = area.top + area.height;

    this.ctx.fillStyle = '#2f2721';
    this.ctx.font = '12px monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText(title, area.left, area.top - 12);

    this.ctx.strokeStyle = '#cabca9';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(area.left, area.top, area.width, area.height);

    const yTicks = 5;
    for (let index = 0; index <= yTicks; index += 1) {
      const ratio = index / yTicks;
      const y = bottom - ratio * area.height;
      const label = (ratio * maxY).toFixed(maxY > 12 ? 0 : 1);

      this.ctx.strokeStyle = 'rgba(120, 97, 73, 0.14)';
      this.ctx.beginPath();
      this.ctx.moveTo(area.left, y);
      this.ctx.lineTo(area.left + area.width, y);
      this.ctx.stroke();

      this.ctx.fillStyle = '#59493b';
      this.ctx.textAlign = 'right';
      this.ctx.fillText(label, area.left - 8, y + 4);
    }

    const xTicks = Math.min(8, maxX);
    for (let index = 0; index <= xTicks; index += 1) {
      const ratio = xTicks === 0 ? 0 : index / xTicks;
      const x = area.left + ratio * area.width;
      const label = Math.round(ratio * maxX);

      this.ctx.strokeStyle = 'rgba(120, 97, 73, 0.14)';
      this.ctx.beginPath();
      this.ctx.moveTo(x, area.top);
      this.ctx.lineTo(x, bottom);
      this.ctx.stroke();

      this.ctx.fillStyle = '#59493b';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(String(label), x, bottom + 16);
    }

    this.ctx.fillStyle = '#59493b';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Generacije', area.left + area.width / 2, bottom + 34);

    this.ctx.save();
    this.ctx.translate(18, area.top + area.height / 2);
    this.ctx.rotate(-Math.PI / 2);
    this.ctx.fillText(yLabel, 0, 0);
    this.ctx.restore();
    this.ctx.textAlign = 'left';
  };

  private drawLine = (
    history: PopulationSnapshot[],
    area: GraphArea,
    maxGeneration: number,
    maxValue: number,
    valueGetter: (snapshot: PopulationSnapshot) => number,
    color: string,
    dash: number[] = [],
  ): void => {
    if (history.length === 0) {
      return;
    }

    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 2.3;
    this.ctx.setLineDash(dash);
    this.ctx.beginPath();

    history.forEach((item, index) => {
      const x = area.left + (maxGeneration === 0 ? 0 : (item.generation / maxGeneration) * area.width);
      const y = area.top + area.height - (valueGetter(item) / maxValue) * area.height;

      if (index === 0) {
        this.ctx.moveTo(x, y);
      } else {
        this.ctx.lineTo(x, y);
      }
    });

    this.ctx.stroke();
    this.ctx.restore();
  };

  private drawLegend = (): void => {
    const items = [
      ['Populacija', '#345f96'],
      ['Hrana', '#c4912f'],
      ['Energija / 100', '#2f7d4d'],
      ['Hitrost', '#c25a3b'],
      ['Velikost', '#7b56c0'],
      ['Zaznava', '#c1a32e'],
    ] as const;

    this.ctx.font = '12px monospace';
    let x = 18;
    let y = this.height - 40;

    for (const [label, color] of items) {
      const width = this.ctx.measureText(label).width + 28;
      if (x + width > this.width - 18) {
        x = 18;
        y += 18;
      }

      this.ctx.fillStyle = color;
      this.ctx.fillRect(x, y - 9, 14, 6);
      this.ctx.fillStyle = '#2f2721';
      this.ctx.fillText(label, x + 20, y - 4);
      x += width;
    }

    this.ctx.fillStyle = 'rgba(47, 39, 33, 0.72)';
    this.ctx.fillText('Graf prikazuje tudi povprecja lastnosti skozi cas.', 18, this.height - 8);
  };
}
