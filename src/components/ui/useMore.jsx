import { useState } from 'react';
import Button from './Button.jsx';

/**
 * Long lists open with their first `size` items and a button for more, so a room with years of
 * writing opens as fast as a new one. Returns the items to draw and the button (or null).
 */
export function useMore(list, size = 40) {
  const [count, setCount] = useState(size);
  const left = list.length - count;
  const more =
    left > 0 ? (
      <Button variant="soft" className="mt-3 self-center" onClick={() => setCount(count + size)}>
        Show more ({left} still to see)
      </Button>
    ) : null;
  return [left > 0 ? list.slice(0, count) : list, more];
}
