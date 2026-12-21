import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { FoldHeading } from '../../components/ui/Fold.jsx';
import { Icon } from '../../components/ui/RoomIcon.jsx';
import { useCollections, useToday } from '../../store/useDerived.js';
import SmallLight from '../../components/calm/SmallLight.jsx';
import { proofOfProgress } from '../../store/selectors/progress.js';

const when = (d) => {
  try {
    return format(parseISO(d), 'd MMM yyyy');
  } catch {
    return '';
  }
};

function Line({ icon, value, label }) {
  return (
    <li className="flex items-baseline gap-3 border-b border-dashed border-line py-2 last:border-0">
      <Icon name={icon} size={16} className="shrink-0 self-center text-accent" />
      <span className="flex-1 text-sm">{label}</span>
      <span className="font-heading text-xl">{value}</span>
    </li>
  );
}

/** The receipt itself: counts of finished things and the most recent few. Shared by Home and the Sanctuary. */
export function ProgressReceipt({ onNavigate }) {
  const collections = useCollections();
  const today = useToday();
  const p = useMemo(() => proofOfProgress(collections, today), [collections, today]);
  if (p.empty) {
    return <p className="text-sm text-muted">Nothing here yet. The first small finished thing will show up here, and it will count.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <ul className="rounded-2xl bg-surface-2 px-3">
        {p.exams.length > 0 && <Line icon="GraduationCap" value={p.exams.length} label={`Exams finished${p.exams[0].score != null ? ` (latest: ${p.exams[0].name} ${p.exams[0].score})` : ''}`} />}
        {p.courses.length > 0 && <Line icon="Library" value={p.courses.length} label="Courses finished" />}
        {p.books.length > 0 && <Line icon="BookOpen" value={p.books.length} label="Books read" />}
        {p.applications.length > 0 && <Line icon="Send" value={p.applications.length} label="Applications sent" />}
        {p.braveThings > 0 && <Line icon="Flame" value={p.braveThings} label="Brave things done" />}
        {p.rejections.length > 0 && <Line icon="Award" value={p.rejections.length} label="Rejections logged (each one proof you asked)" />}
        {p.milestones > 0 && <Line icon="Target" value={p.milestones} label="Goal milestones ticked" />}
        {p.habitCheckIns > 0 && <Line icon="SquareCheck" value={p.habitCheckIns} label={`Habit check-ins in the last ${p.days} days, across ${p.habitDays} days`} />}
      </ul>
      {p.recent.length > 0 && (
        <div>
          <p className="text-sm font-semibold">Lately</p>
          <ul className="mt-1 flex flex-col gap-1">
            {p.recent.map((r, i) => (
              <li key={`${r.kind}-${i}`}>
                <Link to={r.to} onClick={onNavigate} className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm hover:bg-surface-2">
                  <Icon name={r.icon} size={14} className="shrink-0 text-muted" />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="text-muted">{r.kind}:</span> {r.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted">{when(r.date)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted">All of this happened. It is yours.</p>
    </div>
  );
}

/** Home's quiet card: folded to one button until she wants to see it. */
export default function ProofOfProgress() {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <FoldHeading wrapClass="" icon="Receipt">Proof of Progress</FoldHeading>
      <p className="mb-3 text-sm text-muted">A receipt of what you have actually finished, for the days that feel like limbo.</p>
      {open ? (
        <ProgressReceipt />
      ) : (
        <Button variant="soft" onClick={() => setOpen(true)}>
          <Icon name="Receipt" size={16} /> Show me
        </Button>
      )}
      <SmallLight className="mt-4" />
    </Card>
  );
}
