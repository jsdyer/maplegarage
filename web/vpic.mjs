// Make names can match many companies, even "Ford" in "Affordable".
// Query by exact numeric key. No vehicle or personal identifier is needed.
const base = 'https://vpic.nhtsa.dot.gov/api/vehicles/';
export const makesUrl = base + 'GetAllMakes?format=json';
export const validId = id => /^[1-9]\d{0,8}$/.test(String(id));
export function modelUrl(make, year, type, types) {
  if (!validId(make) || !/^\d{4}$/.test(year) || year < 1996 ||
      !(String(type) === '0' || (validId(type) && Object.hasOwn(types, type))))
    throw Error('Check make, vehicle type and model year.');
  const suffix = Number(type) ? '/vehicletype/' + encodeURIComponent(types[type]) : '';
  return base + 'GetModelsForMakeIdYear/makeId/' + make + '/modelyear/' + year + suffix + '?format=json';
}

export async function getRecords(url, cancel) {
  const timeout = AbortSignal.timeout(24000);
  const response = await fetch(url, {
    credentials: 'omit', referrerPolicy: 'no-referrer',
    signal: cancel && AbortSignal.any ? AbortSignal.any([cancel, timeout]) : timeout
  });
  if (!response.ok) throw Error('NHTSA HTTP ' + response.status);
  const { Count, Message, Results } = await response.json();
  if (!Array.isArray(Results) || Results.length !== Count || !/returned successfully/i.test(Message))
    throw Error('Unexpected vPIC response');
  return Results;
}

function label(value) {
  if (typeof value !== 'string' || !value.trim()) throw Error('Missing vPIC name');
  return value.trim();
}

export function makeList(rows) {
  const makes = new Map();
  for (const row of rows) {
    if (!validId(row.Make_ID)) throw Error('Invalid make ID');
    makes.set(+row.Make_ID, label(row.Make_Name));
  }
  if (!makes.size) throw Error('Empty directory');
  return [...makes].sort((a,b) => a[1].localeCompare(b[1]));
}

export function compare(first, last, make, type) {
  const union = new Map();
  for (const [side, records] of [['a', first], ['b', last]]) {
    for (const row of records) {
      if (+row.Make_ID !== +make || !validId(row.Model_ID) ||
          (+type && +row.VehicleTypeId !== +type)) throw Error('Unexpected vPIC record');
      const id = +row.Model_ID;
      if (!union.has(id)) union.set(id, {id, a: new Set(), b: new Set()});
      union.get(id)[side].add(label(row.Model_Name));
    }
  }
  return [...union.values()].map(({id,a,b}) => ({
    id, a: [...a].join(' / '), b: [...b].join(' / '),
    group: a.size && b.size ? 'both' : a.size ? 'first' : 'last'
  })).sort((x,y) => (x.a || x.b).localeCompare(y.a || y.b) || x.id - y.id);
}
