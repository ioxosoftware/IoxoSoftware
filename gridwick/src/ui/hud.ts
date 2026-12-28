import type { Registry } from '../content/types';
import type { Speed } from '../loop';
import type { Result } from '../sim/actions';
import type { City } from '../sim/city';
import type { Stats } from '../sim/tick';
import type { PlacementProblem, ResourceUse } from '../sim/utilities';

const MAX_TAX = 0.29;
const MESSAGE_MS = 3500;

export const REFUSALS: Record<Extract<Result, { ok: false }>['reason'], string> = {
  water: "You can't build on water.",
  occupied: 'Something is already there.',
  money: 'Not enough money.',
  bounds: 'That reaches off the map.',
};

/** Why a building just placed does not work, in the content's own names. */
export function problemText(reg: Registry, defId: string, problem: PlacementProblem): string {
  const { name } = reg.buildings.get(defId)!;
  if (!problem.road) return `${name} has no road beside it, so it does nothing yet.`;
  const lacks = problem.lacks.map((id) => reg.resources.get(id)!.name).join(' and ');
  return `${name} is not getting enough ${lacks}. Add more supply on the same road.`;
}

const SUPPLY_MARKS: Record<ResourceUse['state'], string> = { ok: '', 'none-spare': 'none spare', short: 'short' };

const STEPS = [
  'Draw a street.',
  'Place a wind turbine and a water pump beside it. Power and water travel along roads.',
  'Zone homes and industry beside the street, and shops as people arrive. Zones only grow next to a road.',
  'Press 3× and watch. The supply panel shows when you need more.',
];
const CAMERA = 'Camera: W A S D to move, drag with the right button to turn and tilt, wheel to zoom.';

export interface HudActions {
  speed(speed: Speed): void;
  tax(rate: number): void;
  save(): void;
  load(): void;
  newCity(): void;
  /** The getting-started card was opened or closed. */
  guide(open: boolean): void;
}

export interface Hud {
  update(city: City, stats: Stats): void;
  setSpeed(speed: Speed): void;
  /** Shows or hides the getting-started card. */
  showGuide(open: boolean): void;
  /** A short notice that fades by itself. */
  say(text: string): void;
}

function el<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement, tag: K, className = '', text = '',
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  parent.append(node);
  return node;
}

function button(parent: HTMLElement, text: string, click: () => void): HTMLButtonElement {
  const node = el(parent, 'button', '', text);
  node.type = 'button';
  node.addEventListener('click', click);
  return node;
}

/** Builds the ledger of figures, the demand gauges, the controls along the bottom and the notice. */
export function mountHud(parent: HTMLElement, reg: Registry, actions: HudActions): Hud {
  const ledger = el(parent, 'header', 'panel ledger');
  el(ledger, 'h1', '', 'Gridwick');
  const figure = (name: string) => {
    const cell = el(ledger, 'div', 'figure');
    el(cell, 'small', '', name);
    const value = el(cell, 'b', '', '-');
    value.dataset.figure = name.toLowerCase();
    return value;
  };
  const funds = figure('Funds');
  const net = figure('Per day');
  const residents = figure('Residents');
  const day = figure('Day');
  const mood = figure('Happiness');

  // The right-hand cards share one column, so that none can push another off the screen.
  const column = el(parent, 'aside', 'column');
  const gauges = el(column, 'section', 'panel gauges');
  el(gauges, 'h2', '', 'Demand');
  const bars = [...reg.zones.values()].map((zone) => {
    const row = el(gauges, 'div', 'gauge');
    el(row, 'span', '', zone.name);
    const track = el(row, 'div', 'track');
    const fill = el(track, 'i');
    fill.style.background = `#${zone.color.toString(16).padStart(6, '0')}`;
    return { id: zone.id, fill };
  });

  const supply = el(column, 'section', 'panel supply');
  el(supply, 'h2', '', 'Supply (used / made)');
  const meters = [...reg.resources.values()].map((resource) => {
    const row = el(supply, 'div', 'meter');
    row.dataset.resource = resource.id;
    el(row, 'span', '', resource.name);
    return { id: resource.id, row, amount: el(row, 'b', '', '-'), mark: el(row, 'small') };
  });

  const guide = el(column, 'section', 'panel guide');
  el(guide, 'h2', '', 'Getting started');
  const steps = el(guide, 'ol');
  for (const step of STEPS) el(steps, 'li', '', step);
  el(guide, 'p', '', CAMERA);
  const showGuide = (open: boolean) => { guide.hidden = !open; };
  const setGuide = (open: boolean) => {
    showGuide(open);
    actions.guide(open);
  };
  button(guide, 'Got it', () => setGuide(false));

  const desk = el(parent, 'footer', 'panel desk');
  const time = el(desk, 'div', 'cluster');
  const speeds = ([[0, 'Pause'], [1, '1×'], [3, '3×']] as [Speed, string][])
    .map(([speed, label]) => ({ speed, node: button(time, label, () => actions.speed(speed)) }));

  const taxes = el(desk, 'label', 'cluster tax');
  el(taxes, 'span', '', 'Tax');
  const slider = el(taxes, 'input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(MAX_TAX);
  slider.step = '0.01';
  const rate = el(taxes, 'b');
  const showRate = (value: number) => { rate.textContent = `${Math.round(value * 100)}%`; };
  slider.addEventListener('input', () => {
    showRate(slider.valueAsNumber);
    actions.tax(slider.valueAsNumber);
  });

  const files = el(desk, 'div', 'cluster');
  button(files, 'Save', actions.save);
  button(files, 'Load', actions.load);
  button(files, 'New city', actions.newCity);
  button(files, 'Help', () => setGuide(guide.hidden !== false));

  const notice = el(parent, 'div', 'notice');
  notice.setAttribute('role', 'status');
  let fade = 0;

  const money = (value: number) => `${value < 0 ? '−' : ''}$${Math.floor(Math.abs(value)).toLocaleString('en-US')}`;

  return {
    update(city, stats) {
      funds.textContent = money(city.money);
      funds.classList.toggle('debt', city.money < 0);
      const change = Math.round(stats.income - stats.expenses);
      net.textContent = `${change > 0 ? '+' : ''}${money(change)}`;
      net.classList.toggle('debt', change < 0);
      residents.textContent = stats.population.toLocaleString('en-US');
      day.textContent = String(city.day);
      mood.textContent = `${Math.round(stats.happiness * 100)}%`;
      for (const { id, row, amount, mark } of meters) {
        const use = stats.resources.find((r) => r.id === id)!;
        amount.textContent = `${use.used} / ${use.made}`;
        mark.textContent = SUPPLY_MARKS[use.state];
        row.dataset.state = use.state;
      }
      slider.value = String(city.taxRate);
      showRate(city.taxRate);
      for (const { id, fill } of bars) {
        // Demand runs from -1 to 1: right of the middle is wanted, left is surplus.
        const demand = city.demand[id] ?? 0;
        fill.style.left = `${50 + Math.min(demand, 0) * 50}%`;
        fill.style.width = `${Math.abs(demand) * 50}%`;
      }
    },
    setSpeed(current) {
      for (const { speed, node } of speeds) node.setAttribute('aria-pressed', String(speed === current));
    },
    showGuide,
    say(text) {
      notice.textContent = text;
      notice.classList.add('shown');
      window.clearTimeout(fade);
      fade = window.setTimeout(() => notice.classList.remove('shown'), MESSAGE_MS + text.length * 30);
    },
  };
}
