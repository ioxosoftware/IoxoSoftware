import type { Registry } from '../content/types';
import type { Speed } from '../loop';
import type { Result } from '../sim/actions';
import type { City } from '../sim/city';
import type { Stats } from '../sim/tick';

const MAX_TAX = 0.29;
const MESSAGE_MS = 3500;

export const REFUSALS: Record<Extract<Result, { ok: false }>['reason'], string> = {
  water: "You can't build on water.",
  occupied: 'Something is already there.',
  money: 'Not enough money.',
  bounds: 'That reaches off the map.',
};

export interface HudActions {
  speed(speed: Speed): void;
  tax(rate: number): void;
  save(): void;
  load(): void;
  newCity(): void;
}

export interface Hud {
  update(city: City, stats: Stats): void;
  setSpeed(speed: Speed): void;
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

  const gauges = el(parent, 'section', 'panel gauges');
  el(gauges, 'h2', '', 'Demand');
  const bars = [...reg.zones.values()].map((zone) => {
    const row = el(gauges, 'div', 'gauge');
    el(row, 'span', '', zone.name);
    const track = el(row, 'div', 'track');
    const fill = el(track, 'i');
    fill.style.background = `#${zone.color.toString(16).padStart(6, '0')}`;
    return { id: zone.id, fill };
  });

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
    say(text) {
      notice.textContent = text;
      notice.classList.add('shown');
      window.clearTimeout(fade);
      fade = window.setTimeout(() => notice.classList.remove('shown'), MESSAGE_MS + text.length * 30);
    },
  };
}
