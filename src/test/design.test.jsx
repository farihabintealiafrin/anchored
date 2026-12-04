import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import { ROOMS } from '../config/rooms.js';
import { Sidebar, BottomBar } from '../components/shell/Nav.jsx';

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

  it('no anchor emoji anywhere in the app or the public files', () => {
    const all = [...files('src'), ...files('public'), 'index.html', 'README.md'];
    for (const f of all) {
      if (/\.(png|ico|jpg)$/.test(f)) continue;
      expect(readFileSync(f, 'utf8').includes(String.fromCodePoint(0x2693)), f).toBe(false);
    }
  });
});
