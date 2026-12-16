import { useMemo } from 'react';
import Modal from '../../components/ui/Modal.jsx';
import RecordForm from '../../components/ui/RecordForm.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { headingText } from '../../lib/titleCase.js';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import { useCollections, useToday } from '../../store/useDerived.js';
import { useSettings } from '../../store/hooks.js';
import { useStore } from '../../store/index.js';
import { daysUntil, countdownText } from '../../store/selectors/mind.js';

export function useMind() {
  const collections = useCollections();
  const today = useToday();
  const settings = useSettings();
  return { collections, today, settings };
}

/** A sorted live list from the store. */
export function useLive(collections, name, sort) {
  return useMemo(() => {
    const list = Object.values(collections[name] || {}).filter((r) => !r.deletedAt);
    return sort ? list.sort(sort) : list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.createdAt).localeCompare(String(b.createdAt)));
  }, [collections, name, sort]);
}

/**
 * A card's heading. It folds the rest of its card away when tapped (remembered on this
 * device), so long pages stay short. `fold={false}` keeps it a plain heading; `summary`
 * shows while folded; `foldName` keeps a changing title remembered under one name.
 */
export function SectionTitle({ icon, children, sub, action, fold = true, summary, foldName, defaultOpen = true }) {
  if (fold)
    return (
      <FoldHeading name={foldName} icon={icon} sub={sub} summary={summary} action={action} defaultOpen={defaultOpen}>
        {children}
      </FoldHeading>
    );
  return (
    <div className="mb-3 flex flex-wrap items-start gap-2">
      <div className="min-w-[13rem] flex-1">
        <h2 className="flex items-center gap-2 font-heading text-2xl">
          {icon && <Icon name={icon} size={20} className="text-accent" />}
          {headingText(children)}
        </h2>
        {sub && <p className="text-sm text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** External links always open in a new tab. */
export function Out({ href, children, className = '' }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4 ${className}`}>
      {children}
      <Icon name="ExternalLink" size={14} />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** A soft countdown pill. Close dates get the accent; past ones stay quiet. */
export function Countdown({ date, today }) {
  const d = daysUntil(date, today);
  const near = d != null && d >= 0 && d <= 14;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${near ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted'}`}>
      <Icon name="CalendarDays" size={12} />
      {countdownText(d)}
    </span>
  );
}

export function IconButton({ icon, label, onClick, className = '' }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={`flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink hover:bg-surface-2 ${className}`}>
      <Icon name={icon} size={16} />
    </button>
  );
}

/**
 * Edit or add one record in a sheet. `editing` is a record, { new: true, ...defaults } or null.
 * `toRecord` cleans the draft before it is saved.
 */
export function EditSheet({ collection, editing, onClose, fields, title, toRecord = (d) => d, onAdded, onSaved, removeLabel }) {
  if (!editing) return null;
  const isNew = !!editing.new;
  const s = useStore.getState;
  return (
    <Modal open onClose={onClose} title={title} variant="sheet" wide>
      <RecordForm
        fields={fields}
        initial={editing}
        onCancel={onClose}
        onSave={(d) => {
          const { new: _n, id, collection: _c, createdAt, updatedAt, deletedAt, ...rest } = d;
          const rec = toRecord(rest);
          let saved;
          if (isNew) {
            saved = s().add(collection, rec);
            onAdded?.(saved);
          } else saved = s().update(collection, editing.id, rec);
          if (saved) onSaved?.(saved);
          onClose();
        }}
        onRemove={
          isNew
            ? undefined
            : () => {
                s().remove(collection, editing.id, { label: `${removeLabel || 'Removed'}` });
                onClose();
              }
        }
      />
    </Modal>
  );
}

export const chip = (on) => `min-h-11 shrink-0 rounded-full px-4 text-sm transition ${on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink hover:bg-line'}`;
