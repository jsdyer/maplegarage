import { $, el, link, button, num, options, meter, download } from './common.mjs';
import { makesUrl, modelUrl, getRecords, makeList, compare, validId } from './vpic.mjs';

function report({make, first, last, type, name, urls, share}, rows) {
  const stamp = new Date().toISOString();
  const groups = [['first', first + ' only'], ['both', 'Both years'], ['last', last + ' only']];
  const count = key => rows.filter(row => row.group === key).length;
  const a = rows.length - count('last'), b = rows.length - count('first');
  $('reportTitle').textContent = name + ' · ' + type;
  $('modelHeadline').textContent = a && b
    ? 'Of ' + a + ' model IDs listed for ' + first + ', ' + count('both') +
      ' also appear among the ' + b + ' for ' + last + '. Select a bar to filter.'
    : 'NHTSA returned no entries for ' + [a ? null : first, b ? null : last].filter(Boolean).join(' and ') +
      '. Try a different year or include all vehicle types. Coverage can vary.';
  $('firstColumn').textContent = first + ' (' + a + ')';
  $('lastColumn').textContent = last + ' (' + b + ')';
  $('modelSources').replaceChildren('NHTSA vPIC · Retrieved ' + stamp.slice(0,10) + ' UTC · ',
    link(first + ' data', urls[0]), ' · ', link(last + ' data', urls[1]));
  $('modelCopied').textContent = '';
  $('modelQuery').value = '';
  let selected = '', visible = [];
  function filter() {
    const query = $('modelQuery').value.trim().toLowerCase();
    visible = rows.filter(row => (!selected || selected === row.group) &&
      [row.a, row.b, String(row.id)].some(s => s.toLowerCase().includes(query)));
    for (const tab of $('buckets').children)
      tab.setAttribute('aria-pressed', String(tab.dataset.group === selected));
    $('modelCount').textContent = 'Showing ' + visible.length + ' of ' + rows.length + ' distinct model IDs. A dash means no listing that year.';
    $('modelRows').replaceChildren(...visible.map(row => {
      const tr = el('tr');
      const id = el('th', row.id);
      id.scope = 'row';
      tr.append(id, el('td', row.a || '—'), el('td', row.b || '—'));
      return tr;
    }));
    $('exportModels').disabled = !visible.length;
    $('modelRows').closest('.modelsScroll').scrollTop = 0;
  }
  $('buckets').replaceChildren(...groups.map(([key,label]) => {
    const tab = button('', () => {
      selected = selected === key ? '' : key;
      filter();
    });
    tab.dataset.group = key;
    tab.append(el('span',label), el('strong',count(key)), meter(count(key), rows.length));
    return tab;
  }));
  $('modelQuery').oninput = filter;
  $('allModels').onclick = () => {
    selected = $('modelQuery').value = '';
    filter();
  };
  $('exportModels').onclick = () => download('vpic-' + make + '-' + first + '-' + last + '.csv', [
    ['make_id','make','vehicle_type','model_id',first,last,'retrieved_utc','source_'+first,'source_'+last],
    ...visible.map(r => [make, name, type, r.id, r.a, r.b, stamp, ...urls])
  ]);
  $('copyModels').onclick = async () => {
    try {
      history.replaceState(null, '', share);
      await navigator.clipboard.writeText(location.href);
      $('modelCopied').textContent = 'Link copied. Choose Compare years to refresh the results.';
    } catch {
      $('modelCopied').textContent = 'Copy the comparison link from your address bar.';
    }
  };
  filter();
  $('modelReport').hidden = false;
  $('reportTitle').focus();
}

export function installModels(cars, cfg, choose) {
  let directory = Object.entries(cfg.badges).map(([k,v]) => [Number(k), v]);
  let pending;
  const make = $('makeId'), type = $('vehicleType');
  const allTypes = {'0':'All vehicle types', ...cfg.types};
  options(type, Object.entries(allTypes), '0');

  function update() {
    if (pending) {
      pending.abort();
      pending = null;
      $('lookup').disabled = false;
    }
    $('modelReport').hidden = true;
    $('modelStatus').textContent = '';
    const badge = cfg.badges[make.value];
    const same = cars.filter(c => c.make.toUpperCase() === badge);
    $('badgeTitle').parentElement.hidden = !same.length;
    $('badgeTitle').textContent = 'Canadian assembly · ' + (badge || '');
    $('badgeCards').replaceChildren(...same.map(c => button(
      c.year + ' ' + c.model + ' · ' + c.town, () => choose(c.id))));
  }
  function populate(id) {
    const q = $('makeQuery').value.toLowerCase().trim();
    const found = directory.filter(([key, label]) => label.toLowerCase().includes(q) || String(key).includes(q));
    // Keep exact matches selectable even for a very short make, such as MG.
    const ranked = q ? found.sort(([a,s],[b,t]) =>
      Number(t.toLowerCase() === q || String(b) === q) - Number(s.toLowerCase() === q || String(a) === q)) : found;
    const choices = ranked.slice(0, 100);
    if (validId(id) && !choices.some(([k]) => k === +id))
      choices.unshift(directory.find(([k]) => k === +id) || [+id, 'vPIC make']);
    options(make, choices.map(([k,v]) => [k, v + ' · ' + k]), id);
    if (!$('makeFinder').hidden)
      $('makeStatus').textContent = !found.length ? 'No matches. Try part of a name.' :
        num(found.length) + ' matches' + (found.length > 100 ? '. First 100 shown. Type to narrow the list.' : '.');
    update();
  }
  function preset([id, a, b, t]) {
    $('makeQuery').value = '';
    populate(id);
    $('yearA').value = a;
    $('yearB').value = b;
    type.value = t;
  }
  for (const example of cfg.examples) {
    const [id, a, b] = example;
    $('modelExamples').append(button(cfg.badges[id] + ' · ' + a + ' / ' + b, () => {
      preset(example);
      $('modelForm').requestSubmit();
    }));
  }
  $('moreMakes').onclick = async () => {
    $('moreMakes').disabled = true;
    $('makeStatus').textContent = 'Loading the NHTSA directory…';
    try {
      directory = makeList(await getRecords(makesUrl));
      $('makeFinder').hidden = false;
      $('moreMakes').hidden = true;
      populate(make.value);
      $('makeQuery').focus();
    } catch {
      $('makeStatus').textContent = 'Directory unavailable. Try again or use the starting makes.';
    } finally {
      $('moreMakes').disabled = false;
    }
  };
  $('makeQuery').oninput = () => populate();
  for (const input of [make, type, $('yearA'), $('yearB')]) input.oninput = update;
  $('modelForm').onsubmit = async event => {
    event.preventDefault();
    if ($('lookup').disabled) return;
    update();

    const spec = {make: make.value, first: $('yearA').value, last: $('yearB').value, type: type.value};
    if (spec.first === spec.last) {
      $('modelStatus').textContent = 'Choose two different model years.';
      return;
    }
    const request = pending = new AbortController();
    $('lookup').disabled = true;
    try {
      const urls = [spec.first, spec.last].map(y => modelUrl(spec.make,y,spec.type,cfg.types));
      const data = [];
      for (const [i,url] of urls.entries()) {
        $('modelStatus').textContent = 'Checking NHTSA for ' + (i ? spec.last : spec.first) + '…';
        const records = await getRecords(url, request.signal);
        if (request !== pending) return;
        data.push(records);
      }
      const rows = compare(...data, spec.make,spec.type);
      const name = (data[0][0] || data[1][0])?.Make_Name || make.selectedOptions[0].text;
      const share = '#' + new URLSearchParams({panel:'models', ...spec});
      history.replaceState(null, '', share);
      $('modelStatus').textContent = '';
      report({...spec, name, type: allTypes[spec.type], urls, share}, rows);
    } catch {
      if (pending === request)
        $('modelStatus').textContent = 'Could not verify both years with NHTSA. Please retry later. The Canadian showroom works independently.';
    } finally {
      if (pending === request) {
        pending = null;
        $('lookup').disabled = false;
      }
    }
  };

  preset(cfg.examples[0]);
  function route() {
    const hash = location.hash.slice(1);
    if (hash === 'sources') return;
    const p = new URLSearchParams(hash);
    const show = hash === 'models' || p.get('panel') === 'models';
    if (show && p.has('make')) {
      const args = ['make','first','last','type'].map(k => p.get(k));
      try {
        for (const y of args.slice(1,3)) modelUrl(args[0],y,args[3],cfg.types);
        preset(args);
        $('modelStatus').textContent = 'Choose Compare years to check the latest records.';
      } catch { $('modelStatus').textContent = 'Check the make and years in this link.'; }
    }
    if (!show && pending) update();
    $('modelDesk').hidden = !show;
    $('museumDesk').hidden = show;
    $(show ? 'modelsTab' : 'canadaTab').setAttribute('aria-current','page');
    $(show ? 'canadaTab' : 'modelsTab').removeAttribute('aria-current');
    if (show && p.has('make')) $('modelsTab').scrollIntoView();
    if (hash === 'showroom' || hash === 'wheel') $(hash).scrollIntoView();
  }
  window.addEventListener('hashchange', route);
  route();
}
