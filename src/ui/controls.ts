import type { FoodScenario, SimulationConfig } from '../types';

interface ControlRefs {
  root: HTMLElement;
  startButton: HTMLButtonElement;
  status: HTMLElement;
  totals: HTMLElement;
  summary: HTMLElement;
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

export class UIController {
  private readonly controls: ControlRefs;

  constructor(container: HTMLElement, defaults: SimulationConfig) {
    container.innerHTML = this.getMarkup(defaults);

    this.controls = {
      root: container,
      startButton: this.mustQuery<HTMLButtonElement>('#start-reset-btn'),
      status: this.mustQuery<HTMLElement>('#status-text'),
      totals: this.mustQuery<HTMLElement>('#totals-text'),
      summary: this.mustQuery<HTMLElement>('#summary-text'),
    };
  }

  public onStartReset = (handler: () => void): void => {
    this.controls.startButton.addEventListener('click', handler);
  };

  public readConfig = (): SimulationConfig => {
    const root = this.controls.root;
    const foodScenario = this.readSelect(root, 'foodScenario') as FoodScenario;

    return {
      bounds: {
        width: this.readNumber(root, 'worldWidth', 240, 1200, true),
        height: this.readNumber(root, 'worldHeight', 240, 900, true),
      },
      initialPopulation: this.readNumber(root, 'initialPopulation', 1, 500, true),
      initialFoodCount: this.readNumber(root, 'initialFoodCount', 1, 500, true),
      foodScenario,
      minimumFoodCount: this.readNumber(root, 'minimumFoodCount', 1, 500, true),
      generationTicks: this.readNumber(root, 'generationTicks', 40, 1200, true),
      borderThickness: this.readNumber(root, 'borderThickness', 12, 80, true),
      mutationChance: this.readNumber(root, 'mutationChance', 0, 1),
      mutationAmount: this.readNumber(root, 'mutationAmount', 0.01, 0.8),
      initialTraits: {
        energy: this.readNumber(root, 'traitEnergy', 20, 400),
        speed: this.readNumber(root, 'traitSpeed', 0.4, 6),
        size: this.readNumber(root, 'traitSize', 0.5, 5),
        perception: this.readNumber(root, 'traitPerception', 0.5, 7),
      },
    };
  };

  public setStatus = (message: string): void => {
    this.controls.status.textContent = message;
  };

  public setTotals = (line: string): void => {
    this.controls.totals.textContent = line;
  };

  public setSummary = (line: string): void => {
    this.controls.summary.textContent = line;
  };

  private readNumber = (root: HTMLElement, name: string, min: number, max: number, round = false): number => {
    const input = root.querySelector<HTMLInputElement>(`input[name="${name}"]`);
    if (!input) {
      throw new Error(`Input ${name} is missing.`);
    }

    const parsed = Number(input.value);
    const safeValue = Number.isFinite(parsed) ? parsed : min;
    const normalized = round ? Math.round(clamp(safeValue, min, max)) : clamp(safeValue, min, max);
    input.value = String(normalized);
    return normalized;
  };

  private readSelect = (root: HTMLElement, name: string): string => {
    const select = root.querySelector<HTMLSelectElement>(`select[name="${name}"]`);
    if (!select) {
      throw new Error(`Select ${name} is missing.`);
    }

    return select.value;
  };

  private mustQuery = <T extends HTMLElement>(selector: string): T => {
    const element = document.querySelector<T>(selector);
    if (!element) {
      throw new Error(`Missing required UI element: ${selector}`);
    }

    return element;
  };

  private getMarkup = (defaults: SimulationConfig): string => {
    return `
      <main class="app-grid">
        <section class="canvas-panel">
          <h2>Svet in generacija</h2>
          <canvas id="world-canvas"></canvas>
        </section>
        <section class="canvas-panel">
          <h2>Razvoj lastnosti</h2>
          <canvas id="graph-canvas"></canvas>
        </section>
      </main>

      <section class="controls">
        <section class="settings-card">
          <h3>Okolje</h3>
          <label>Sirina polja
            <input name="worldWidth" type="number" min="240" max="1200" value="${defaults.bounds.width}" />
          </label>
          <label>Visina polja
            <input name="worldHeight" type="number" min="240" max="900" value="${defaults.bounds.height}" />
          </label>
          <label>Zacetno stevilo bitij
            <input name="initialPopulation" type="number" min="1" max="500" value="${defaults.initialPopulation}" />
          </label>
          <label>Dolzina generacije (koraki)
            <input name="generationTicks" type="number" min="40" max="1200" value="${defaults.generationTicks}" />
          </label>
          <label>Debelina varnega roba
            <input name="borderThickness" type="number" min="12" max="80" value="${defaults.borderThickness}" />
          </label>
        </section>

        <section class="settings-card">
          <h3>Hrana in scenarij</h3>
          <label>Hrana na generacijo
            <input name="initialFoodCount" type="number" min="1" max="500" value="${defaults.initialFoodCount}" />
          </label>
          <label>Scenarij
            <select name="foodScenario">
              <option value="constant"${defaults.foodScenario === 'constant' ? ' selected' : ''}>Konstantna hrana</option>
              <option value="decreasing"${defaults.foodScenario === 'decreasing' ? ' selected' : ''}>Vsako generacijo manj hrane</option>
            </select>
          </label>
          <label>Najmanj hrane v padajocem scenariju
            <input name="minimumFoodCount" type="number" min="1" max="500" value="${defaults.minimumFoodCount}" />
          </label>
          <label>Verjetnost mutacije
            <input name="mutationChance" type="number" min="0" max="1" step="0.01" value="${defaults.mutationChance}" />
          </label>
          <label>Jacina mutacije
            <input name="mutationAmount" type="number" min="0.01" max="0.8" step="0.01" value="${defaults.mutationAmount}" />
          </label>
        </section>

        <section class="settings-card">
          <h3>Zacetne lastnosti</h3>
          <label>Energija
            <input name="traitEnergy" type="number" min="20" max="400" step="1" value="${defaults.initialTraits.energy}" />
          </label>
          <label>Hitrost
            <input name="traitSpeed" type="number" min="0.4" max="6" step="0.1" value="${defaults.initialTraits.speed}" />
          </label>
          <label>Velikost
            <input name="traitSize" type="number" min="0.5" max="5" step="0.1" value="${defaults.initialTraits.size}" />
          </label>
          <label>Zaznava
            <input name="traitPerception" type="number" min="0.5" max="7" step="0.1" value="${defaults.initialTraits.perception}" />
          </label>
        </section>

        <section class="formula-card">
          <h3>Pravila evolucije</h3>
          <p>Bitja se gibljejo po polju, pri cemer porabljajo energijo glede na hitrost, velikost in zaznavo.</p>
          <p>Za prezivetje morajo pojesti vsaj en kos hrane in se vrniti na rob polja.</p>
          <p>Ce pojedo vsaj dva kosa hrane in se vrnejo na rob, ustvarijo potomca z mozno mutacijo.</p>
          <p>Vecja bitja lahko pozrejo dovolj manjsa bitja, manjsa pa pred njimi bezijo, ce jih zaznajo.</p>
          <p>Graf prikazuje populacijo in povprecje vseh stirih lastnosti skozi cas.</p>
          <p><strong>Poraba energije:</strong> ${'velikost^3 * hitrost^2 + zaznava'} ter dodaten strosek premika glede na prepotovano razdaljo.</p>
          <p><strong>Padajoca hrana:</strong> ${'hrana = max(minimumFoodCount, initialFoodCount - generacija)'}; to pomeni upad za 1 kos hrane na generacijo do spodnje meje.</p>
          <p><strong>Barve bitij:</strong> modra = isce hrano, oranzna = lovi manjse bitje, vijolicna = bezi pred vecjim, rumena = vraca se na rob, zelena = nakljucno raziskuje ali je ze varno na robu, siva/rjava = mrtvo bitje.</p>
        </section>

        <section class="actions">
          <button id="start-reset-btn">Zazeni / Ponastavi</button>
          <p id="status-text">Pripravljen.</p>
          <p id="totals-text">Populacija: 0</p>
          <p id="summary-text">Zadnja generacija se bo izpisala tukaj.</p>
        </section>
      </section>
    `;
  };
}
