// Reads the text out of a Word (.docx) file on this device, with no extra library.
// A .docx is a zip; the writing lives in word/document.xml. Nothing is uploaded.

const td = new TextDecoder();

async function inflateRaw(bytes) {
  if (typeof DecompressionStream !== 'function') throw new Error("This browser can't open Word files. Try copying the text and pasting it instead.");
  const stream = new Response(bytes).body.pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Lists a zip's files and returns a reader for one of them. */
export function readZip(buffer) {
  const u8 = new Uint8Array(buffer);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("This doesn't look like a Word file (.docx). Older .doc files need saving as .docx first.");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const files = new Map();
  for (let n = 0; n < count && dv.getUint32(p, true) === 0x02014b50; n++) {
    const method = dv.getUint16(p + 10, true);
    const size = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = td.decode(u8.subarray(p + 46, p + 46 + nameLen));
    files.set(name, { method, size, local });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return {
    names: [...files.keys()],
    async text(name) {
      const f = files.get(name);
      if (!f) return null;
      const start = f.local + 30 + dv.getUint16(f.local + 26, true) + dv.getUint16(f.local + 28, true);
      const raw = u8.subarray(start, start + f.size);
      if (f.method === 0) return td.decode(raw);
      if (f.method === 8) return td.decode(await inflateRaw(raw));
      throw new Error('This Word file uses a format Anchored can’t read. Try “Save as” .docx again.');
    },
  };
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export const decodeXml = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e) =>
    e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()]
  );

/** Turns WordprocessingML into plain paragraphs. */
export function documentXmlToText(xml) {
  const body = xml.replace(/<w:(del|instrText|delText)\b[^>]*>[\s\S]*?<\/w:\1>/g, '');
  const paras = body.match(/<w:p\b[^>]*\/>|<w:p[\s>][\s\S]*?<\/w:p>/g) || [];
  const token = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:(?:br|cr)\b[^>]*\/>/g;
  return paras
    .map((p) => {
      let out = '';
      for (const m of p.matchAll(token)) out += m[1] !== undefined ? decodeXml(m[1]) : m[0].startsWith('<w:tab') ? '\t' : '\n';
      return out;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** { text, created } from a .docx file's bytes. `created` is YYYY-MM-DD when Word recorded it. */
export async function readDocx(buffer) {
  const zip = readZip(buffer);
  const xml = await zip.text('word/document.xml');
  if (xml == null) throw new Error("This doesn't look like a Word file (.docx).");
  const core = (await zip.text('docProps/core.xml')) || '';
  const created = (core.match(/<dcterms:created[^>]*>(\d{4}-\d{2}-\d{2})/) || [])[1] || '';
  return { text: documentXmlToText(xml), created };
}
