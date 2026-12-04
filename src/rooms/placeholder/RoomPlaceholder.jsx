import Card from '../../components/ui/Card.jsx';

/** A gentle holding page for rooms that are built in later phases. */
export default function RoomPlaceholder({ room }) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-4xl text-[color:var(--shell-text)]">
        <span aria-hidden="true">{room.icon}</span> {room.label}
      </h1>
      <Card>
        <p className="font-heading text-2xl">This room is being prepared with care.</p>
        <p className="mt-2 text-muted">It opens in phase {room.phase}. Until then, the + button can hold anything you want to keep.</p>
      </Card>
    </div>
  );
}
