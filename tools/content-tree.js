// Runs inside the WordPress editor: builds each page from core blocks and lets WordPress serialize it.
(copy) => {
  const B = wp.blocks.createBlock,
    I = { burst: 900001, table: 900002, pour: 900003, pod: 900004, open: 900005, bean: 900006, cup: 900007 },
    flow = { type: 'default' };
  const url = (n) => `https://hail.invalid/${I[n] > 900003 ? 'sprite-' : ''}${n}.webp`;
  const g = (className, kids, x = {}) => B('core/group', { className, layout: flow, ...x }, kids),
    p = (content, className) => B('core/paragraph', { content, ...(className && { className }) }),
    h = (level, content, className) => B('core/heading', { level, content, ...(className && { className }) });
  const cover = (img, x, y, className, kids, more = {}) =>
    B(
      'core/cover',
      { url: url(img), id: I[img], dimRatio: 0, focalPoint: { x, y }, className, layout: flow, ...more },
      kids,
    );
  const btn = (text, url, className) =>
    B('core/button', { text, ...(url && { url }), ...(className && { className }) });
  const out = {};
  for (const [l, c] of Object.entries(copy)) {
    const flip = l === 'en';
    const title = c.h1
      .split('|')
      .map((w) => (w[0] === '*' ? `<em>${w.slice(1)}</em>` : w))
      .join(' ');
    const step = (i) =>
      g('step', [
        B('core/image', {
          url: url(['pod', 'open', 'bean', 'cup'][i - 1]),
          id: I[['pod', 'open', 'bean', 'cup'][i - 1]],
          alt: '',
          sizeSlug: 'full',
          linkDestination: 'none',
        }),
        h(2, c[`j${i}t`]),
        p(c[`j${i}`]),
      ]);
    const taste = {};
    for (const k of Object.keys(window.HAIL_TASTE.labels)) taste[k] = c[k];
    out[l] = wp.blocks.serialize([
      cover(
        'burst',
        0.2,
        0.5,
        'hero',
        [
          g('copy', [
            p(c.eyebrow, 'eyebrow'),
            h(1, title, 'hail-title'),
            p(c.intro, 'intro'),
            B('core/buttons', { className: 'acts' }, [
              btn(c.cta, '#visit'),
              btn(c.second, '#drinks', 'as-link'),
            ]),
          ]),
          p(c.scroll, 'cue'),
        ],
        { tagName: 'section', anchor: 'top' },
      ),
      g('journey', [g('stage', [g('steps', [1, 2, 3, 4].map(step))])], {
        tagName: 'section',
        anchor: 'journey',
      }),
      g(
        'drinks',
        [g('wrap', [g('dhead', [h(2, c.d_h), p(c.d_p)]), B('hail/taste', taste), p(c.d_note, 'note')])],
        { tagName: 'section', anchor: 'drinks' },
      ),
      g(
        'place',
        [
          cover('table', 0.34, 0.5, 'stage', [
            g('ptext', [h(2, c.p_h.split('|').join('<br>'), 'hail-lines'), p(c.p_p)]),
            p(c.p_cap, 'cap'),
          ]),
        ],
        { tagName: 'section', anchor: 'place' },
      ),
      g(
        'story',
        [
          g('wrap', [
            h(2, c.s_h, 'hail-fill'),
            g('def', [p(c.s_type, 'kind'), p(c.s_def, 'big'), p(c.s_p), p(c.s_say, 'say')]),
          ]),
        ],
        { tagName: 'section', anchor: 'story' },
      ),
      cover(
        'pour',
        0.36,
        0.5,
        'visit',
        [
          g('wrap', [
            g('vcopy', [h(2, c.v_h), p(c.v_p)]),
            g('hang', [
              g('sign', [
                p(c.v_sign, 'hello'),
                g('row', [p(c.v_addr), p(c.v_soon)]),
                g('row last', [p(c.v_hours), p(c.v_soon)]),
                B('core/buttons', {}, [btn(c.v_map)]),
                p(c.v_mapsoon, 'mapnote'),
              ]),
            ]),
          ]),
        ],
        { tagName: 'section', anchor: 'visit' },
      ),
    ]);
  }
  return out;
};
