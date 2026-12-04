import { useState } from 'react';
import Button from '../ui/Button.jsx';
import { Field, inputClass } from '../ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { useSettings } from '../../store/hooks.js';
import { THEMES } from '../../themes/themes.js';
import { applyTheme } from '../../themes/ThemeProvider.jsx';
import { SEED_HABITS } from '../../data/seed/habits.js';
import { seedChosen } from '../../store/seed.js';
import { useUi } from './uiStore.js';
import { APP_NAME, TAGLINE } from '../../config/app.js';

/** First run: name → theme → pick habits → import old data (optional). */
export default function Welcome() {
  const settings = useSettings();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(settings.name || '');
  const [theme, setTheme] = useState(settings.defaultTheme);
  const [picked, setPicked] = useState(SEED_HABITS.map((h) => h.seedKey));
  if (settings.onboardingDone) return null;

  const save = (patch) => useStore.getState().setSingleton('settings', patch);
  function finish(openImport) {
    seedChosen(picked);
    save({ name: name.trim(), defaultTheme: theme, onboardingDone: true });
    if (openImport) useUi.getState().open('backup');
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Welcome" className="app-bg fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto p-4">
      <div className="anim-rise w-full max-w-lg rounded-soft border border-line bg-surface p-8 text-ink shadow-xl">
        <p className="text-sm text-muted">Step {step + 1} of 4</p>
        {step === 0 && (
          <div className="flex flex-col gap-4">
            <h2 className="font-heading text-4xl">Welcome to {APP_NAME}</h2>
            <p className="text-muted">{TAGLINE} What should I call you?</p>
            <Field label="Your name">{(id) => <input id={id} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />}</Field>
            <Button onClick={() => setStep(1)}>Next</Button>
          </div>
        )}
        {step === 1 && (
          <div className="flex flex-col gap-4">
            <h2 className="font-heading text-3xl">Pick a feeling</h2>
            <p className="text-muted">You can change it anytime, even per room.</p>
            <div className="grid gap-2">
              {Object.entries(THEMES).map(([id, t]) => (
                <button
                  key={id}
                  aria-pressed={theme === id}
                  onClick={() => {
                    setTheme(id);
                    applyTheme(id);
                  }}
                  className={`flex min-h-11 items-center gap-3 rounded-xl border px-3 py-2 text-left ${theme === id ? 'border-accent ring-2 ring-ring' : 'border-line'}`}
                >
                  <span className="h-6 w-6 rounded-full border border-line" style={{ background: t.tokens['--bg'] }} />
                  <span className="h-6 w-6 rounded-full border border-line" style={{ background: t.tokens['--accent'] }} />
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button onClick={() => setStep(2)}>Next</Button>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="flex flex-col gap-4">
            <h2 className="font-heading text-3xl">Which habits would you like to start with?</h2>
            <p className="text-muted">Each has a tiny floor version for gentle days. You can edit or add more later.</p>
            <ul className="grid gap-1 sm:grid-cols-2">
              {SEED_HABITS.map((h) => (
                <li key={h.seedKey}>
                  <label className="flex min-h-11 items-center gap-2 rounded-xl bg-surface-2 px-3">
                    <input
                      type="checkbox"
                      checked={picked.includes(h.seedKey)}
                      onChange={(e) => setPicked(e.target.checked ? [...picked, h.seedKey] : picked.filter((k) => k !== h.seedKey))}
                    />
                    {h.icon} {h.name}
                  </label>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={() => setStep(3)}>Next</Button>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="flex flex-col gap-4">
            <h2 className="font-heading text-3xl">Import your old data?</h2>
            <p className="text-muted">If you have an Anchored backup file, you can bring it in now. This is optional, and you can always do it later from 💾 Backup.</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => finish(false)}>Not now, let's begin</Button>
              <Button variant="soft" onClick={() => finish(true)}>
                Import a backup
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
