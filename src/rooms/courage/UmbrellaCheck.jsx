import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { inputClass } from '../../components/ui/Field.jsx';
import { useStore } from '../../store/index.js';
import { UMBRELLA_QUESTIONS, umbrellaHint, umbrellaPattern } from '../../store/selectors/courage.js';
import { useMind, SectionTitle, IconButton, chip } from '../mind/shared.jsx';

const BLANK = { what: '', umbrella: '', want: '', peace: '' };

/** For favours, plans and commitments: three questions, a yes or a no, and the pattern over time. */
export default function UmbrellaCheck() {
  const { collections, today } = useMind();
  const [a, setA] = useState(BLANK);
  const p = useMemo(() => umbrellaPattern(collections), [collections]);
  const answered = UMBRELLA_QUESTIONS.every((q) => a[q.key]);
  const save = (verdict) => {
    useStore.getState().add('umbrellaCheck', { date: today, what: a.what.trim(), umbrella: a.umbrella, want: a.want, peace: a.peace, verdict });
    setA(BLANK);
  };
  return (
    <Card>
      <SectionTitle icon="Umbrella" sub="For a favour, a plan or a yes you're unsure of. Your peace counts too.">
        Umbrella Check
      </SectionTitle>
      <label htmlFor="umbrella-what" className="text-sm font-semibold">
        What's being asked?
      </label>
      <input id="umbrella-what" className={`${inputClass} mb-3`} placeholder="e.g. A hangout on Thursday evening" value={a.what} onChange={(e) => setA({ ...a, what: e.target.value })} />
      <div className="flex flex-col gap-3">
        {UMBRELLA_QUESTIONS.map((q) => (
          <fieldset key={q.key}>
            <legend className="mb-1 text-sm">{q.label}</legend>
            <div className="flex gap-2">
              {[
                ['yes', q.yes],
                ['no', q.no],
              ].map(([v, label]) => (
                <button key={v} type="button" aria-pressed={a[q.key] === v} onClick={() => setA({ ...a, [q.key]: v })} className={chip(a[q.key] === v)}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      {answered && (
        <div className="mt-3 rounded-2xl border border-line p-3">
          <p className="text-sm">{umbrellaHint(a)} It's still your call.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="soft" onClick={() => save('yes')}>
              I'll say yes
            </Button>
            <Button variant="soft" onClick={() => save('no')}>
              I'll say no
            </Button>
          </div>
        </div>
      )}
      {p.total > 0 && (
        <div className="mt-4 text-sm">
          {p.recent >= 3 && (
            <p className="mb-2 rounded-2xl bg-surface-2 p-3">
              Of your last {p.recent}: {p.drains} would have drained your peace, and you kept your umbrella {p.saidNo} {p.saidNo === 1 ? 'time' : 'times'}.
              {p.yesDespiteDrain > 0 ? ` ${p.yesDespiteDrain} ${p.yesDespiteDrain === 1 ? 'was a yes' : 'were yeses'} anyway. Worth noticing, gently.` : ''}
            </p>
          )}
          <ul className="flex flex-col gap-1">
            {p.list.slice(0, 6).map((r) => (
              <li key={r.id} className="flex items-center gap-2">
                <span className="w-16 shrink-0 text-muted">{r.date ? format(parseISO(r.date), 'd MMM') : ''}</span>
                <span className="min-w-0 flex-1 truncate">{r.what || 'Something asked of me'}</span>
                <span className="text-muted">{r.verdict === 'yes' ? 'Yes' : 'No'}</span>
                <IconButton icon="X" label={`Remove ${r.what || 'this check'}`} onClick={() => useStore.getState().remove('umbrellaCheck', r.id, { label: 'Removed' })} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
