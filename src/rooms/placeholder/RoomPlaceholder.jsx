import Card from '../../components/ui/Card.jsx';
import { RoomHeading } from '../../components/ui/RoomIcon.jsx';

/** A gentle holding page for rooms that are built in later phases. */
export default function RoomPlaceholder({ room }) {
  return (
    <div className="flex flex-col gap-4">
      <RoomHeading icon={room.icon}>{room.label}</RoomHeading>
      <Card>
        <p className="font-heading text-2xl">This room is being prepared with care.</p>
        <p className="mt-2 text-muted">It opens in phase {room.phase}. Until then, the + button can hold anything you want to keep.</p>
      </Card>
    </div>
  );
}
