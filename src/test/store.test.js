import { describe, it, expect } from 'vitest';
import { useStore } from '../store/index.js';
import { settingsFrom } from '../store/selectors/core.js';

const wait = (ms = 50) => new Promise((r) => setTimeout(r, ms));

describe('central store (device only, no cloud)', () => {
  it('saves on the device and loads it back after a restart', async () => {
    await useStore.getState().init('user-a');
    const t = useStore.getState().add('task', { title: 'Open one course', list: 'today' });
    useStore.getState().setSingleton('settings', { name: 'Love' });
    await wait();
    useStore.getState().teardown();
    expect(useStore.getState().collections.task).toEqual({});

    await useStore.getState().init('user-a');
    expect(useStore.getState().collections.task[t.id].title).toBe('Open one course');
    expect(settingsFrom(useStore.getState().collections.settings).name).toBe('Love');
  });

  it('keeps each account separate on one device', async () => {
    useStore.getState().teardown();
    await useStore.getState().init('user-b');
    expect(Object.keys(useStore.getState().collections.task)).toHaveLength(0);
  });

  it('remove is soft and can be undone', async () => {
    useStore.getState().teardown();
    await useStore.getState().init('user-c');
    const t = useStore.getState().add('task', { title: 'x' });
    useStore.getState().remove('task', t.id, { silent: true });
    expect(useStore.getState().collections.task[t.id].deletedAt).toBeTruthy();
    useStore.getState().restore('task', t.id);
    expect(useStore.getState().collections.task[t.id].deletedAt).toBeNull();
  });

  it('one settings record per account, however many times it is saved', async () => {
    useStore.getState().setSingleton('settings', { clockOutTime: '21:00' });
    useStore.getState().setSingleton('settings', { clockOutTime: '22:00' });
    const all = Object.values(useStore.getState().collections.settings);
    expect(all).toHaveLength(1);
    expect(all[0].clockOutTime).toBe('22:00');
  });
});
