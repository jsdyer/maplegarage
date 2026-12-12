import {
  $,
  el,
  box,
  button,
  link,
  options,
  read,
  params,
  ready,
  fail,
  download,
  meter,
} from './common.mjs';
import { decade, name, matches } from './model.mjs';
import { installModels } from './models.mjs';
import { experiment } from './wheel.mjs';
const unique = (a) => [...new Set(a)].sort(),
  pairs = (a) => a.map((x) => [x, x]),
  labels = (a) => a.map((c) => [c.id, name(c) + ' · ' + c.town]);
function card(root, c) {
  root.hidden = !c;
  if (!c) return;
  const plate = box(
    'div',
    'plate',
    el('small', c.town + ' · ' + c.province),
    el('h3', c.make + ' ' + c.model),
    el('strong', c.year),
    el('span', c.basis),
  );
  const dl = el('dl');
  for (const [k, v] of [
    ['Badge', c.make],
    ['Assembly', c.town + ', ' + c.province],
    ['Design credit', c.design || 'Unlisted on this card'],
    [
      'Period price',
      c.priceCAD ? '$' + c.priceCAD.toLocaleString('en-CA') + ' CAD' : null,
    ],
  ])
    if (v) dl.append(el('dt', k), el('dd', v));
  root.replaceChildren(
    plate,
    dl,
    el('p', c.note),
    link('Open the record at ' + c.source + ' →', c.url, 'record'),
    ...Object.entries(c.more).map(([label, url]) => link(label, url, 'record')),
  );
}
async function main() {
  const [cars, cfg] = await Promise.all([read('cars'), read('settings')]);
  const sorted = [...cars].sort((a, b) => name(a).localeCompare(name(b))),
    get = (id) => cars.find((c) => c.id === id);
  const wheel = experiment(cfg, params);
  let picked = params.get('car') || cfg.first,
    rows;
  const state = () => ({
    q: $('q').value,
    province: $('province').value,
    town: $('town').value,
    era: $('decade').value,
    car: picked,
    compare: $('compare').value,
    ...wheel(),
    panel: 'wheel',
  });
  function towns(v) {
    options(
      $('town'),
      [
        ['', 'All towns'],
        ...pairs(
          unique(
            cars
              .filter(
                (c) =>
                  !$('province').value || c.province === $('province').value,
              )
              .map((c) => c.town),
          ),
        ),
      ],
      v,
    );
  }
  options(
    $('province'),
    [['', 'All provinces'], ...pairs(unique(cars.map((c) => c.province)))],
    params.get('province'),
  );
  towns(params.get('town'));
  options(
    $('decade'),
    [['', 'All decades'], ...pairs(unique(cars.map(decade)))],
    params.get('era'),
  );
  options(
    $('compare'),
    [['', 'No second car'], ...labels(sorted)],
    params.get('compare'),
  );
  $('q').value = params.get('q') || '';
  function show() {
    const c = rows.find((c) => c.id === picked);
    card($('car'), c);
    if (c && c.year >= 1996) {
      const make = Object.keys(cfg.models.badges).find(
        id => cfg.models.badges[id] === c.make.toUpperCase(),
      );
      if (make) {
        const [, a, b] = cfg.models.examples[0];
        const target = new URLSearchParams({
          panel: 'models', make, first: c.year, last: c.year === b ? a : b, type: 0,
        });
        $('car').append(link('Compare U.S. model years for ' + c.make + ' →',
          '#' + target, 'record'));
      }
    }
    card($('other'), c ? get($('compare').value) : null);
    $('choices').value = picked;
    $('choices').disabled = !c;
    $('compare').disabled = !c;
    for (const b of $('shelf').children)
      b.setAttribute('aria-pressed', String(b.dataset.id === picked));
  }
  function draw() {
    const s = state(),
      base = sorted.filter((c) => matches(c, { ...s, era: '' }));
    rows = base.filter((c) => !s.era || decade(c) === s.era);
    if (!rows.some((c) => c.id === picked)) picked = rows[0]?.id || '';
    $('count').textContent = rows.length
      ? rows.length +
        ' of ' +
        cars.length +
        ' examples · ' +
        unique(rows.map((c) => c.town)).length +
        ' town labels · ' +
        unique(rows.map((c) => c.province)).length +
        ' provinces. Select any car for its source.'
      : 'No matching example. Clear a filter or try a different spelling.';
    options(
      $('choices'),
      rows.length ? labels(rows) : [['', 'No matches']],
      picked,
    );
    $('shelf').replaceChildren(
      ...rows.map((c) => {
        const b = button(name(c), () => {
          picked = c.id;
          show();
        });
        b.dataset.id = c.id;
        b.append(el('span', c.town + ' · ' + c.province));
        return b;
      }),
    );
    const counts = unique(base.map(decade)).map((d) => [
        d,
        base.filter((c) => decade(c) === d).length,
      ]),
      max = Math.max(1, ...counts.map((x) => x[1]));
    $('decades').replaceChildren(
      ...counts.map(([d, n]) => {
        const b = button(
          d,
          () => {
            $('decade').value = s.era === d ? '' : d;
            draw();
            $('showroom').scrollIntoView();
            $('choices').focus();
          },
          'hbar',
        );
        b.append(meter(n, max), el('strong', n));
        b.setAttribute('aria-pressed', String(s.era === d));
        return b;
      }),
    );
    $('csv').disabled = !rows.length;
    show();
    const active = $('shelf').querySelector('[aria-pressed=true]');
    if (active) $('shelf').scrollTop = active.offsetTop - $('shelf').offsetTop;
  }
  $('choices').onchange = () => {
    picked = $('choices').value;
    show();
  };
  $('compare').onchange = show;
  $('q').oninput = draw;
  $('province').onchange = () => {
    towns('');
    draw();
  };
  $('town').onchange = $('decade').onchange = draw;
  function reset(q) {
    $('q').value = q;
    $('province').value = $('decade').value = $('compare').value = '';
    towns('');
    picked = cfg.first;
    draw();
  }
  $('reset').onclick = () => reset('');
  for (const q of cfg.examples) $('examples').append(button(q, () => reset(q)));
  $('csv').onclick = () => {
    const keys = [
      'year',
      'basis',
      'make',
      'model',
      'town',
      'province',
      'design',
      'priceCAD',
      'note',
      'source',
      'url',
    ];
    download('maple-garage.csv', [
      [...keys, 'additional sources'],
      ...rows.map((c) => [
        ...keys.map((k) => c[k] ?? ''),
        Object.values(c.more).join(' '),
      ]),
    ]);
  };
  draw();
  ready(state);
  installModels(cars, cfg.models, (id) => {
    reset('');
    picked = id;
    show();
    location.hash = 'showroom';
  });
  $('shareCars').onclick = async () => {
    const u = new URL(location.href);
    u.hash = new URLSearchParams({ ...state(), panel: 'cars' }).toString();
    history.replaceState(null, '', u);
    try {
      await navigator.clipboard.writeText(u.href);
      $('copied').textContent = 'Showroom link copied.';
    } catch {
      $('copied').textContent = 'Copy the link from your address bar.';
    }
  };
  if (location.hash === '#wheel' || params.get('panel') === 'wheel')
    $('wheel').scrollIntoView();
}
main().catch(fail);
