import type { BuildingDef, Registry } from '../content/types';

export interface Tool {
  /** `road:<id>`, `zone:<id>`, `building:<id>` or `bulldoze`. */
  id: string;
  label: string;
  cost: number;
}

export interface ToolGroup {
  group: string;
  tools: Tool[];
}

/** Every tool the loaded content offers. Zoned buildings grow by themselves, so are not listed. */
export function buildToolbar(reg: Registry): ToolGroup[] {
  const buildings = (category: BuildingDef['category']): Tool[] =>
    [...reg.buildings.values()]
      .filter((def) => def.category === category)
      .map((def) => ({ id: `building:${def.id}`, label: def.name, cost: def.cost }));

  return [
    { group: 'Roads', tools: [...reg.roads.values()].map((r) => ({ id: `road:${r.id}`, label: r.name, cost: r.cost })) },
    { group: 'Zones', tools: [...reg.zones.values()].map((z) => ({ id: `zone:${z.id}`, label: z.name, cost: 0 })) },
    { group: 'Utilities', tools: buildings('utility') },
    { group: 'Services', tools: buildings('service') },
    { group: 'Bulldoze', tools: [{ id: 'bulldoze', label: 'Bulldoze', cost: 0 }] },
  ];
}

/**
 * Draws the tool box: a tab per group, and the tools of the open group below. A group with a
 * single tool that is named after it has no list. The first tool starts out picked.
 */
export function mountToolbar(parent: HTMLElement, reg: Registry, pick: (toolId: string) => void): void {
  const groups = buildToolbar(reg).filter((g) => g.tools.length > 0);
  const box = document.createElement('nav');
  box.className = 'panel toolbox';
  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  const list = document.createElement('div');
  list.className = 'tools';
  box.append(tabs, list);
  parent.append(box);

  let picked = '';
  const select = (id: string) => {
    picked = id;
    pick(id);
    for (const b of box.querySelectorAll<HTMLButtonElement>('button[data-tool]')) {
      b.setAttribute('aria-pressed', String(b.dataset.tool === picked));
    }
  };

  const open = (group: ToolGroup) => {
    list.replaceChildren(...group.tools.map((tool) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.tool = tool.id;
      const name = document.createElement('span');
      name.textContent = tool.label;
      const price = document.createElement('small');
      price.textContent = tool.cost > 0 ? `$${tool.cost.toLocaleString('en-US')}` : 'free';
      button.append(name, price);
      button.addEventListener('click', () => select(tool.id));
      return button;
    }));
    for (const tab of tabs.children) tab.classList.toggle('open', tab.textContent === group.group);
    select(group.tools.some((t) => t.id === picked) ? picked : group.tools[0].id);
  };

  for (const group of groups) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.textContent = group.group;
    tab.addEventListener('click', () => open(group));
    tabs.append(tab);
  }
  open(groups[0]);
}
