import { richOf, showsRich } from '../../lib/richText.js';

/**
 * Shows a piece of her writing with its formatting. The HTML is cleaned again here
 * (only bold, italics, lists, quotes, fonts and sizes survive), so nothing else can run.
 */
export default function RichText({ record, className = '' }) {
  if (!showsRich(record)) return <div className={`whitespace-pre-wrap ${className}`}>{record?.body}</div>;
  return <div className={`rich-text ${className}`} dangerouslySetInnerHTML={{ __html: richOf(record) }} />;
}
