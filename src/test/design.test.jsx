import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, fireEvent } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { ROOMS } from '../config/rooms.js';
import { Sidebar, BottomBar } from '../components/shell/Nav.jsx';
import TopBar from '../components/shell/TopBar.jsx';
import { placeList } from '../components/ui/ThemePicker.jsx';
import { THEMES } from '../themes/themes.js';

const EMOJI = /\p{Extended_Pictographic}/u;

function files(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe('line icons and the anchor', () => {
  it('every room uses a line icon name, not an emoji', () => {
    for (const r of ROOMS) {
      expect(r.icon).toMatch(/^[A-Z][A-Za-z]+$/);
      expect(EMOJI.test(r.icon)).toBe(false);
    }
  });

  it('the sidebar and bottom bar draw line icons and the SVG anchor, with no emoji', () => {
    const { container } = render(
      <HashRouter>
        <Sidebar />
        <BottomBar />
      </HashRouter>
    );
    const navs = screen.getAllByRole('navigation', { name: 'Rooms' });
    for (const nav of navs) expect(EMOJI.test(nav.textContent)).toBe(false);
    expect(container.querySelectorAll('nav svg.lucide').length).toBeGreaterThanOrEqual(ROOMS.length + 4);
    expect(screen.getByText('Anchored').closest('p').querySelector('svg')).toBeTruthy();
  });

  it('the top bar uses line icons, keeps its controls on one line and gives the theme picker a fixed width', () => {
    render(
      <HashRouter>
        <TopBar />
      </HashRouter>
    );
    const header = screen.getByRole('banner');
    expect(EMOJI.test(header.textContent)).toBe(false);
    const controls = screen.getByTestId('topbar-controls');
    expect(controls.className).toContain('flex-nowrap');
    const picker = screen.getByRole('button', { name: /^Theme:/ });
    expect(picker.className).toMatch(/\bw-11\b/);
    expect(picker.getAttribute('title')).toMatch(/Theme: /);
    expect(picker.textContent.trim()).toBe(''); // only the swatch when closed
  });

  it('the open theme list shows every theme by name, ticks the chosen one, and stays on screen', () => {
    render(
      <HashRouter>
        <TopBar />
      </HashRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: /^Theme:/ }));
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(Object.keys(THEMES).length);
    for (const t of Object.values(THEMES)) expect(screen.getByRole('option', { name: t.label })).toBeTruthy();
    expect(options.filter((o) => o.getAttribute('aria-selected') === 'true')).toHaveLength(1);
    // A button at the far left of a 360 px phone: the list is shifted to stay inside.
    for (const vw of [360, 390, 1366]) {
      const p = placeList({ left: 4, right: 48, top: 10, bottom: 54 }, vw, 700, 320);
      expect(p.left).toBeGreaterThanOrEqual(8);
      expect(p.left + p.width).toBeLessThanOrEqual(vw - 8);
    }
    // Near the bottom of the screen it flips above the button.
    const up = placeList({ left: 900, right: 944, top: 600, bottom: 644 }, 1366, 700, 320);
    expect(up.top + 320).toBeLessThanOrEqual(600);
  });

  it('no anchor emoji anywhere in the app or the public files', () => {
    const all = [...files('src'), ...files('public'), 'index.html', 'README.md'];
    for (const f of all) {
      if (/\.(png|ico|jpg)$/.test(f)) continue;
      expect(readFileSync(f, 'utf8').includes(String.fromCodePoint(0x2693)), f).toBe(false);
    }
  });
});
