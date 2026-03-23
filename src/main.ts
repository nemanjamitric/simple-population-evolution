import './styles.css';
import { GraphRenderer } from './render/graphRenderer';
import { CanvasRenderer } from './render/canvasRenderer';
import { SimulationEngine } from './simulation/engine';
import type { SimulationConfig } from './types';
import { UIController } from './ui/controls';

const DEFAULT_CONFIG: SimulationConfig = {
  bounds: { width: 680, height: 420 },
  initialPopulation: 24,
  initialFoodCount: 100,
  foodScenario: 'constant',
  minimumFoodCount: 10,
  generationTicks: 220,
  borderThickness: 26,
  mutationChance: 0.12,
  mutationAmount: 0.12,
  initialTraits: {
    energy: 140,
    speed: 1.6,
    size: 1.4,
    perception: 2.1,
  },
};

const GRAPH_SIZE = { width: 680, height: 420 };

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) {
  throw new Error('Application container #app is missing.');
}

const ui = new UIController(app, DEFAULT_CONFIG);
const worldCanvas = document.querySelector<HTMLCanvasElement>('#world-canvas');
const graphCanvas = document.querySelector<HTMLCanvasElement>('#graph-canvas');

if (!worldCanvas || !graphCanvas) {
  throw new Error('Required canvas elements are missing.');
}

const worldRenderer = new CanvasRenderer(worldCanvas, DEFAULT_CONFIG.bounds);
const graphRenderer = new GraphRenderer(graphCanvas, GRAPH_SIZE.width, GRAPH_SIZE.height);
let currentBorderThickness = DEFAULT_CONFIG.borderThickness;

const engine = new SimulationEngine(DEFAULT_CONFIG.bounds, {
  onTick: () => {
    const summary = engine.getSummary();
    worldRenderer.render(engine.getCreatures(), engine.getFoods(), currentBorderThickness);
    graphRenderer.render(engine.getHistory());

    ui.setStatus(
      `Generacija ${summary.generation} | Korak ${summary.tick}/${summary.generationTicks} | Scenarij: ${summary.scenarioLabel} | Hrana: ${summary.foodCount}`,
    );
    ui.setTotals(
      `Populacija: ${summary.population} | Aktivna: ${summary.alive} | Na robu: ${summary.returned} | Mrtva: ${summary.dead}`,
    );
    ui.setSummary(
      `Povprecja E/H/V/Z: ${summary.averageEnergy.toFixed(1)} / ${summary.averageSpeed.toFixed(2)} / ${summary.averageSize.toFixed(2)} / ${summary.averagePerception.toFixed(2)} | Zadnja generacija: preziveli ${summary.survivorsLastGeneration}, rojeni ${summary.birthsLastGeneration}, umrli ${summary.deathsLastGeneration}`,
    );
  },
});

const resetAndStart = (): void => {
  const config = ui.readConfig();
  currentBorderThickness = config.borderThickness;
  worldRenderer.setBounds(config.bounds);
  engine.reset(config);
  engine.start();
};

ui.onStartReset(resetAndStart);
resetAndStart();
