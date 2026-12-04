import { useState } from 'react';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { DEBATE_TAGS } from '../../data/seed/mind.js';
import { useMind, useLive, SectionTitle, Out, IconButton, EditSheet, chip } from './shared.jsx';

export const DEBATE_STATUSES = ['To watch', 'Watched', 'Reflected'];
const STEELMAN = 'State the other side so well they would agree.';

const fields = [
  { key: 'title', label: 'Title' },
  { key: 'link', label: 'Link', type: 'url', placeholder: 'https://' },
  { key: 'speaker', label: 'Speaker(s)' },
  { key: 'source', label: 'Where', type: 'select', options: ['', 'Oxford Union', 'Harvard', 'Cambridge Union', 'Intelligence Squared', 'A talk', 'Other'] },
  { key: 'motion', label: 'Motion', wide: true },
  { key: 'tags', label: 'Tags', type: 'tags', options: DEBATE_TAGS },
  { key: 'status', label: 'Status', type: 'select', options: DEBATE_STATUSES },
  { key: 'strongestFor', label: 'The strongest argument for', type: 'textarea' },
  { key: 'strongestAgainst', label: 'The strongest argument against', type: 'textarea' },
  { key: 'changedMind', label: 'What changed my mind (if anything)', type: 'textarea' },
  { key: 'counter', label: 'My own counter-argument', type: 'textarea' },
  { key: 'steelman', label: `Steelman: ${STEELMAN}`, type: 'textarea' },
];

export default function Debates() {
  const { collections } = useMind();
  const all = useLive(collections, 'debate');
  const [status, setStatus] = useState('all');
  const [tag, setTag] = useState(null);
  const [editing, setEditing] = useState(null);
  const list = all.filter((d) => (status === 'all' || d.status === status) && (!tag || (d.tags || []).includes(tag)));

  return (
    <Card>
      <SectionTitle
        icon="Mic"
        sub="Your answer to echo chambers. A 'To watch' debate can be the reward in a temptation bundle on Today."
        action={
          <Button variant="soft" onClick={() => setEditing({ new: true, title: '', link: '', speaker: '', source: '', motion: '', tags: [], status: 'To watch' })}>
            <Icon name="Plus" size={16} /> Add
          </Button>
        }
      >
        Debate & Ideas shelf
      </SectionTitle>
      <div className="-mx-1 mb-2 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Status">
        {['all', ...DEBATE_STATUSES].map((s) => (
          <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className={chip(status === s)}>
            {s === 'all' ? 'All' : s}
          </button>
        ))}
      </div>
      <div className="-mx-1 mb-3 flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Tag">
        {DEBATE_TAGS.map((t) => (
          <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)} className={`${chip(tag === t)} text-xs`}>
            {t}
          </button>
        ))}
      </div>
      {!list.length && <p className="text-sm text-muted">Nothing here yet. Save one debate you've been meaning to watch.</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {list.map((d) => (
          <li key={d.id} className="flex flex-col gap-2 rounded-2xl bg-surface-2 p-4">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs uppercase tracking-widest text-muted">{[d.source, d.speaker].filter(Boolean).join(' · ')}</p>
                <p className="font-heading text-xl">{d.title || d.motion || 'Untitled'}</p>
                {d.motion && d.title && <p className="text-sm italic">“{d.motion}”</p>}
              </div>
              <IconButton icon="Pencil" label={`Edit ${d.title || 'debate'}`} onClick={() => setEditing({ ...d, tags: d.tags || [] })} />
            </div>
            <div className="flex flex-wrap gap-1 text-xs">
              <span className="rounded-full bg-surface px-2.5 py-1 font-semibold">{d.status}</span>
              {(d.tags || []).map((t) => (
                <span key={t} className="rounded-full border border-line px-2.5 py-1">
                  {t}
                </span>
              ))}
            </div>
            {d.status !== 'To watch' && !d.steelman && <p className="text-sm text-muted">Steelman prompt: {STEELMAN}</p>}
            {d.changedMind && (
              <p className="text-sm">
                <strong>What changed my mind:</strong> {d.changedMind}
              </p>
            )}
            {d.link && <Out href={d.link} className="text-sm">Watch</Out>}
          </li>
        ))}
      </ul>
      <EditSheet collection="debate" editing={editing} onClose={() => setEditing(null)} fields={fields} title={editing?.new ? 'Add a debate or talk' : 'Edit'} removeLabel="Removed" />
    </Card>
  );
}
