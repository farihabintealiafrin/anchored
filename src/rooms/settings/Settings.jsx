import { useEffect, useState } from 'react';
import Fold from '../../components/ui/Fold.jsx';
import Button from '../../components/ui/Button.jsx';
import { Field, inputClass } from '../../components/ui/Field.jsx';
import { useSettings, useRecentlyRemoved } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { THEMES } from '../../themes/themes.js';
import { ROOMS } from '../../config/rooms.js';
import { METHODS } from '../../lib/prayerTimes.js';
import { hijriLabel, HIJRI_OFFSETS } from '../../lib/hijri.js';
import { labelFor } from '../../store/schema.js';
import { supabase } from '../../auth/supabaseClient.js';
import { wipeThisDevice } from '../../store/persistence.js';
import { disablePush } from '../../lib/push.js';
import { useUi } from '../../components/shell/uiStore.js';
import TwoStepDevices from './TwoStepDevices.jsx';
import { RoomHeading, Icon } from '../../components/ui/RoomIcon.jsx';
import ThemePicker from '../../components/ui/ThemePicker.jsx';
import DayModeTemplates from './DayModeTemplates.jsx';
import Reminders from './Reminders.jsx';
import InstallApp from './InstallApp.jsx';
import CalmLibrary from '../../components/calm/CalmLibrary.jsx';
import { useVoices, NO_VOICE } from '../../components/calm/SlowVoice.jsx';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { GuidePage } from '../../components/guide/Guide.jsx';
import Card from '../../components/ui/Card.jsx';
import { loadSampleData, clearSampleData, hasSampleData } from '../../data/demo.js';
import { toast } from '../../components/ui/toastStore.js';
import { useToday } from '../../store/useDerived.js';

/** Load or clear made-up sample data, to see the charts before her own logs fill them. */
function SampleData() {
  const loaded = useStore((st) => hasSampleData(st.collections));
  const today = useToday();
  const [confirm, setConfirm] = useState(false);
  return (
    <Section
      title="Sample data"
      id="sample-data"
      note="Six weeks of made-up logs, so you can see how charts, streaks and the home insights look. Days you have already logged are never touched, and clearing removes only the sample."
    >
      {loaded ? (
        <div className="flex flex-wrap items-center gap-2">
          {confirm ? (
            <>
              <Button
                onClick={() => {
                  const n = clearSampleData();
                  setConfirm(false);
                  toast({ message: `Sample data cleared (${n} items). Everything of yours is just as it was.` });
                }}
              >
                Yes, clear sample data
              </Button>
              <Button variant="ghost" onClick={() => setConfirm(false)}>
                Keep it for now
              </Button>
            </>
          ) : (
            <Button variant="soft" onClick={() => setConfirm(true)}>
              Clear sample data
            </Button>
          )}
          <p className="w-full text-sm text-muted">Anything sample you edited has become yours and stays.</p>
        </div>
      ) : (
        <Button
          variant="soft"
          className="self-start"
          onClick={() => {
            const n = loadSampleData(today);
            toast({ message: `Sample data loaded (${n} items). Have a wander, then clear it here whenever you like.` });
          }}
        >
          Load sample data
        </Button>
      )}
    </Section>
  );
}

// Sections open by default; the rest start folded so Settings reads like a short index.
const OPEN_BY_DEFAULT = ['You', 'Look and feel', 'Rhythm'];
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function Section({ title, children, note, id, forceOpen = false }) {
  return (
    <Fold id={id} name={`settings-${id || slug(title)}`} title={title} sub={note} defaultOpen={OPEN_BY_DEFAULT.includes(title)} forceOpen={forceOpen}>
      <div className="flex flex-col gap-4">{children}</div>
    </Fold>
  );
}

function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="flex min-h-11 items-start gap-3">
      <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--accent)]" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

function VoiceChoice() {
  const { voices, voice, choose, ready, available } = useVoices();
  if (!ready) return null;
  if (!available) return <p className="text-sm text-muted">{NO_VOICE}</p>;
  return (
    <Field label="Slow voice" hint="The voice that reads in the Sanctuary. Remembered on this device only.">
      {(id) => (
        <select id={id} className={inputClass} value={voice?.voiceURI || ''} onChange={(e) => choose(e.target.value)}>
          {voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export default function Settings() {
  const { pathname } = useLocation();
  if (pathname.replace(/\/+$/, '').endsWith('/settings/guide')) return <GuidePage />;
  return <SettingsPage />;
}

function SettingsPage() {
  const s = useSettings();
  const save = (patch) => useStore.getState().setSingleton('settings', patch);
  const removed = useRecentlyRemoved();
  const open = useUi((s) => s.open);
  const [confirmClear, setConfirmClear] = useState(false);
  const [unsynced, setUnsynced] = useState(0);
  const [params] = useSearchParams();
  const editKind = ['quote', 'dua', 'noteFromPastMe'].includes(params.get('edit')) ? params.get('edit') : null;

  // Coming from the Sanctuary's "Add or edit" link: go straight to the right list.
  useEffect(() => {
    if (editKind) document.getElementById('calm-library')?.scrollIntoView?.({ block: 'start' });
  }, [editKind]);

  // Links like /settings?section=reminders open straight at that part.
  const section = ['reminders', 'install'].includes(params.get('section')) ? params.get('section') : null;
  useEffect(() => {
    if (section) document.getElementById(section)?.scrollIntoView?.({ block: 'start' });
  }, [section]);

  async function signOutEverywhere() {
    const { error } = await supabase.auth.signOut({ scope: 'global' });
    if (error) toast({ message: "Couldn't reach your account, so nothing was signed out yet. Please try again when you're online." });
  }

  /** Clearing waits for anything unsaved in the cloud. If that can't happen, she decides. */
  async function askToClear() {
    if (useStore.getState().sync.pending) await useStore.getState().syncNow();
    setUnsynced(useStore.getState().sync.pending);
    setConfirmClear(true);
  }

  async function signOutAndClear() {
    await disablePush().catch(() => {}); // no reminders on a device she has left
    await useStore.getState().clearDevice();
    await supabase.auth.signOut({ scope: 'local' });
    await wipeThisDevice();
    window.location.reload();
  }

  return (
    <div className="flex flex-col gap-6">
      <RoomHeading icon="Settings">Settings</RoomHeading>

      <Card className="flex flex-wrap items-center gap-3">
        <Icon name="Compass" size={24} className="shrink-0 text-accent" />
        <div className="min-w-[12rem] flex-1">
          <h2 className="font-heading text-2xl">Guide</h2>
          <p className="text-sm text-muted">What every room and section is for, what you can do there, and &ldquo;Where does this go?&rdquo;</p>
        </div>
        <Link to="/settings/guide" className="inline-flex min-h-11 items-center gap-1 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
          Open the guide
          <Icon name="ChevronRight" size={16} />
        </Link>
      </Card>

      <Section title="You">
        <Field label="Your name" hint="Used in the greeting.">
          {(id) => <input id={id} className={inputClass} defaultValue={s.name} onBlur={(e) => save({ name: e.target.value.trim() })} />}
        </Field>
      </Section>

      <Section title="Look and feel">
        <div>
          <p className="mb-1 text-sm font-semibold">{s.followDay ? 'Your afternoon theme' : 'Default theme'}</p>
          <ThemePicker value={s.defaultTheme} onChange={(id) => save({ defaultTheme: id })} label="Default theme" />
        </div>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Theme per room</summary>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {ROOMS.filter((r) => !r.fixedTheme).map((r) => (
              <Field key={r.id} label={r.label}>
                {(id) => (
                  <select
                    id={id}
                    className={inputClass}
                    value={s.themePerRoom[r.id] || ''}
                    onChange={(e) => save({ themePerRoom: { ...s.themePerRoom, [r.id]: e.target.value } })}
                  >
                    <option value="">Same as default</option>
                    {Object.entries(THEMES).map(([tid, t]) => (
                      <option key={tid} value={tid}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Courage & Clarity always wears Crimson & Gold.</p>
        </details>
        <Toggle
          label="Show the welcome again"
          hint="Re-run the four first-run steps."
          checked={false}
          onChange={() => save({ onboardingDone: false })}
        />
        <Toggle
          label="Theme follows the day"
          hint={`Fajr Dawn from Fajr until midday, your default theme in the afternoon, ${s.followDayNight === 'lightsout' ? 'Lights Out' : 'Midnight Starlight'} after Maghrib. Choosing a theme in the top bar pauses this until tomorrow.`}
          checked={s.followDay}
          onChange={(v) => save({ followDay: v, followDayPause: null })}
        />
        {s.followDay && (
          <Field label="After Maghrib" hint="Lights Out is true black with soft grey text, for quieter evenings.">
            {(id) => (
              <select id={id} className={inputClass} value={s.followDayNight || 'midnight'} onChange={(e) => save({ followDayNight: e.target.value, followDayPause: null })}>
                <option value="midnight">Midnight Starlight Focus</option>
                <option value="lightsout">Lights Out</option>
              </select>
            )}
          </Field>
        )}
        <Toggle label="Reduce effects" hint="Plain backgrounds and almost no motion." checked={s.reduceEffects} onChange={(v) => save({ reduceEffects: v })} />
        <Button variant="soft" className="self-start" onClick={() => open('shortcuts')}>
          Keyboard shortcuts
        </Button>
      </Section>

      <Section title="Rhythm">
        <Field label="Clock-out time" hint="Thirty minutes before, a gentle banner reminds you. After it, Today turns into its evening view.">
          {(id) => <input id={id} type="time" className={inputClass} value={s.clockOutTime} onChange={(e) => save({ clockOutTime: e.target.value })} />}
        </Field>
      </Section>

      <Section id="calm-library" forceOpen={!!editKind} title="Calm Sanctuary" note="Your quotes, du'as and Notes from past me. Edit the templates, or add your own.">
        <CalmLibrary key={editKind || 'quote'} initialKind={editKind || 'quote'} />
        <VoiceChoice />
      </Section>

      <Section
        id="reminders"
        forceOpen={section === 'reminders'}
        title="Reminders"
        note="Gentle nudges for habits, prayers, courses and tasks. They ring while Anchored is open, in a tab or as the installed app. With push turned on, they also arrive when it's closed."
      >
        <Reminders />
      </Section>

      <Section id="install" forceOpen={section === 'install'} title="Use Anchored as an app" note="Install it on your computer or phone and it opens in its own window, without the browser.">
        <InstallApp />
      </Section>

      <Section title="Habits" note="Add, edit, reorder or rest habits, with their floors, stacks and four laws.">
        <Link to="/goals/habits" className="inline-flex min-h-11 w-fit items-center rounded-full bg-surface-2 px-5 font-semibold">
          Open the habit editor
        </Link>
      </Section>

      <Section title="Day-mode templates" note="Each mode's time blocks. Changing today's schedule on Today never changes these.">
        <DayModeTemplates />
      </Section>

      <Section title="Prayer times" note="Worked out on your device, no internet needed.">
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="City">
            {(id) => <input id={id} className={inputClass} defaultValue={s.prayer.city} onBlur={(e) => save({ prayer: { ...s.prayer, city: e.target.value } })} />}
          </Field>
          <Field label="Latitude">
            {(id) => (
              <input id={id} inputMode="decimal" className={inputClass} defaultValue={s.prayer.latitude} onBlur={(e) => save({ prayer: { ...s.prayer, latitude: Number(e.target.value) } })} />
            )}
          </Field>
          <Field label="Longitude">
            {(id) => (
              <input id={id} inputMode="decimal" className={inputClass} defaultValue={s.prayer.longitude} onBlur={(e) => save({ prayer: { ...s.prayer, longitude: Number(e.target.value) } })} />
            )}
          </Field>
          <Field label="Method">
            {(id) => (
              <select id={id} className={inputClass} value={s.prayer.method} onChange={(e) => save({ prayer: { ...s.prayer, method: e.target.value } })}>
                {METHODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Asr">
            {(id) => (
              <select id={id} className={inputClass} value={s.prayer.madhab} onChange={(e) => save({ prayer: { ...s.prayer, madhab: e.target.value } })}>
                <option value="Hanafi">Hanafi</option>
                <option value="Shafi">Shafi'i / standard</option>
              </select>
            )}
          </Field>
        </div>
      </Section>

      <Section title="Learning" note="How many courses can be active at once. The rest wait on the Someday shelf.">
        <Field label="Active-course cap">
          {(id) => <input id={id} type="number" min={1} max={10} inputMode="numeric" className={`${inputClass} w-24`} defaultValue={s.activeCourseCap} onBlur={(e) => save({ activeCourseCap: Math.max(1, Number(e.target.value) || 3) })} />}
        </Field>
      </Section>

      <Section title="Body & money" note="Units, currency and the gentle targets on the Body page.">
        <Field label="Units">
          {(id) => (
            <select id={id} className={inputClass} value={s.units} onChange={(e) => save({ units: e.target.value })}>
              <option value="metric">Metric (kg, cm)</option>
              <option value="imperial">Imperial (lb, in)</option>
            </select>
          )}
        </Field>
        <div className="flex flex-wrap gap-3">
          <Field label="Currency code">
            {(id) => <input id={id} className={`${inputClass} !w-28`} defaultValue={s.currency} onBlur={(e) => e.target.value.trim() && save({ currency: e.target.value.trim().toUpperCase() })} />}
          </Field>
          <Field label="Symbol">
            {(id) => <input id={id} className={`${inputClass} !w-20`} defaultValue={s.currencySymbol} onBlur={(e) => save({ currencySymbol: e.target.value.trim() })} />}
          </Field>
        </div>
        <div className="flex flex-wrap gap-3">
          <Field label="Protein target from (g)">
            {(id) => <input id={id} type="number" min={0} inputMode="numeric" className={`${inputClass} !w-28`} defaultValue={s.proteinTarget?.min} onBlur={(e) => save({ proteinTarget: { ...s.proteinTarget, min: Math.max(0, Number(e.target.value) || 90) } })} />}
          </Field>
          <Field label="to (g)">
            {(id) => <input id={id} type="number" min={0} inputMode="numeric" className={`${inputClass} !w-28`} defaultValue={s.proteinTarget?.max} onBlur={(e) => save({ proteinTarget: { ...s.proteinTarget, max: Math.max(0, Number(e.target.value) || 110) } })} />}
          </Field>
          <Field label="Step goal">
            {(id) => <input id={id} type="number" min={0} inputMode="numeric" className={`${inputClass} !w-32`} defaultValue={s.stepGoal} onBlur={(e) => save({ stepGoal: Math.max(0, Number(e.target.value) || 7000) })} />}
          </Field>
        </div>
      </Section>

      <Section title="Hijri date" note="If your local moon sighting is a day ahead or behind, adjust it here. It changes the date everywhere: the top bar, the white days and Ramadan.">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Adjustment" hint={`Today: ${hijriLabel(new Date(), s.hijriOffset)}`}>
            {(id) => (
              <select id={id} className={inputClass} value={s.hijriOffset || 0} onChange={(e) => save({ hijriOffset: Number(e.target.value) })}>
                {HIJRI_OFFSETS.map((o) => (
                  <option key={o} value={o}>
                    {o === 0 ? 'No adjustment' : o > 0 ? '+1 day' : '−1 day'}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Ramadan mode" hint="Automatic turns on when the Hijri month is Ramadan.">
            {(id) => (
              <select id={id} className={inputClass} value={s.ramadanMode || 'auto'} onChange={(e) => save({ ramadanMode: e.target.value })}>
                <option value="auto">Automatic</option>
                <option value="on">On</option>
                <option value="off">Off</option>
              </select>
            )}
          </Field>
        </div>
      </Section>

      <Section title="Privacy">
        <Toggle
          label="Blur when idle"
          hint="Covers the screen after a few quiet minutes. The app always hides itself in the phone's app switcher."
          checked={s.privacyBlur}
          onChange={(v) => save({ privacyBlur: v })}
        />
        {s.privacyBlur && (
          <Field label="Minutes before blurring">
            {(id) => (
              <input id={id} type="number" min="1" max="60" className={inputClass} value={s.privacyBlurMinutes} onChange={(e) => save({ privacyBlurMinutes: Number(e.target.value) || 3 })} />
            )}
          </Field>
        )}
      </Section>

      <Section title="Private Journal" note="Passphrase, auto-lock, passkeys and the recovery sheet live inside the Private Journal, so they are only changed while it is open.">
        <Link to="/private" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Open the Private Journal
        </Link>
      </Section>

      <Section title="Two-step verification">
        <TwoStepDevices />
      </Section>

      <Section title="Backup & import">
        <Button variant="soft" onClick={() => open('backup')}>
          Open backup
        </Button>
      </Section>

      <Section title="Recently removed" note="Things you remove wait here for 30 days, in case you change your mind.">
        {removed.length ? (
          <ul className="flex flex-col gap-2">
            {removed.slice(0, 50).map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2">
                <span className="min-w-0 truncate">
                  <span className="text-xs text-muted">{labelFor(r.collection)} · </span>
                  {r.title || r.text || r.name || r.note || 'An item'}
                </span>
                <Button variant="quiet" onClick={() => useStore.getState().restore(r.collection, r.id)}>
                  Bring back
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Nothing here. Everything is where you left it.</p>
        )}
      </Section>

      <Section title="Signing out">
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => supabase.auth.signOut({ scope: 'local' })}>
            Sign out
          </Button>
          <Button variant="soft" onClick={signOutEverywhere}>
            Sign out everywhere
          </Button>
          {confirmClear ? (
            <>
              <Button onClick={signOutAndClear}>{unsynced ? 'Clear anyway' : 'Yes, sign out and clear'}</Button>
              <Button variant="ghost" onClick={() => setConfirmClear(false)}>
                Keep it
              </Button>
            </>
          ) : (
            <Button variant="soft" onClick={askToClear}>
              Sign out & clear this device
            </Button>
          )}
        </div>
        {confirmClear && unsynced > 0 && (
          <p role="alert" className="rounded-xl bg-surface-2 p-3 text-sm">
            {unsynced} {unsynced === 1 ? 'change is' : 'changes are'} only on this device so far. Clearing now would lose {unsynced === 1 ? 'it' : 'them'}. Best to go online and wait for “Saved · synced” first.
          </p>
        )}
        <p className="text-sm text-muted">
          “Clear this device” is for a shared or borrowed computer. Your data stays safe in your account; only this device's copy is removed.
          Anything not yet synced is sent first, and you'll be told if it can't be.
        </p>
      </Section>

      <SampleData />
    </div>
  );
}
