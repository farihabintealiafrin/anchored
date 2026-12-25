import { createPortal } from 'react-dom';

/**
 * Draws a full-screen layer straight on the page. Rooms sit in their own layer under the
 * phone's bottom bar, so anything drawn inside a room would have its last row covered by it.
 */
export default function Portal({ children }) {
  return createPortal(children, document.body);
}
