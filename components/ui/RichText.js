// Minimal, safe Markdown for AI replies: **bold**, *italic*, `code`,
// bullet/numbered lists and ### headings. Builds React elements only —
// never injects HTML, so a reply can't smuggle markup or scripts in.

const INLINE = /(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|`[^`\n]+`)/g;

function inline(text, key) {
  const out = [];
  let last = 0;
  let i = 0;
  let m;
  INLINE.lastIndex = 0;
  while ((m = INLINE.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    const k = `${key}-${i++}`;
    if (t.startsWith('**') || t.startsWith('__')) out.push(<strong key={k} className="font-extrabold">{t.slice(2, -2)}</strong>);
    else if (t.startsWith('`')) out.push(<code key={k} className="px-1.5 py-0.5 rounded-md bg-mist font-mono text-[0.9em]">{t.slice(1, -1)}</code>);
    else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const BULLET = /^\s*[-*•]\s+/;
const NUMBER = /^\s*\d+[.)]\s+/;

export default function RichText({ text }) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const blocks = [];
  let list = null;
  const flush = () => { if (list) { blocks.push(list); list = null; } };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const kind = BULLET.test(line) ? 'ul' : NUMBER.test(line) ? 'ol' : null;
    if (kind) {
      if (!list || list.kind !== kind) { flush(); list = { kind, items: [] }; }
      list.items.push(line.replace(kind === 'ul' ? BULLET : NUMBER, ''));
      return;
    }
    flush();
    if (!line.trim()) { blocks.push({ kind: 'gap', idx }); return; }
    const h = line.match(/^#{1,4}\s+(.*)$/);
    blocks.push({ kind: h ? 'h' : 'p', text: h ? h[1] : line, idx });
  });
  flush();

  return (
    <div className="space-y-1.5">
      {blocks.map((b, i) => {
        if (b.kind === 'gap') return null;
        if (b.kind === 'h') return <p key={i} className="font-extrabold">{inline(b.text, i)}</p>;
        if (b.kind === 'p') return <p key={i}>{inline(b.text, i)}</p>;
        const Tag = b.kind;
        return (
          <Tag key={i} className={`${b.kind === 'ul' ? 'list-disc' : 'list-decimal'} pl-5 space-y-1 marker:text-brand`}>
            {b.items.map((it, j) => <li key={j}>{inline(it, `${i}-${j}`)}</li>)}
          </Tag>
        );
      })}
    </div>
  );
}

/** English fragments of a mixed Russian/English reply, for the speak button. */
export function englishParts(text) {
  const clean = String(text || '').replace(/\[[^\]]*\]/g, ' ').replace(/[*`_#]/g, '');
  const parts = clean.match(/[A-Za-z][A-Za-z0-9'’ ,!?-]*[A-Za-z0-9!?]/g) || [];
  const seen = new Set();
  return parts
    .map((p) => p.trim())
    .filter((p) => /[A-Za-z]{2,}/.test(p) && !seen.has(p.toLowerCase()) && seen.add(p.toLowerCase()))
    .join('. ')
    .slice(0, 500);
}
