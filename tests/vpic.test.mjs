import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compare, modelUrl, makeList, getRecords} from '../web/vpic.mjs';

const rec = (Model_ID, Model_Name) => ({Make_ID: 314, Model_ID, Model_Name, VehicleTypeId: 2});
test('Exact numeric make IDs, model years and configured vehicle types only', () => {
  const types = {2: 'Passenger Car'};
  assert.ok(modelUrl(314,1996,2,types).endsWith('makeId/314/modelyear/1996/vehicletype/Passenger%20Car?format=json'));
  assert.ok(modelUrl(314,2027,0,types).endsWith('makeId/314/modelyear/2027?format=json'));
  for (const args of [[0,2021,0], ['FOR',1996,0], [1,1995,0], [1,'2007/xyz',0], [1,2015,13], [5,2000,'toString']])
    assert.throws(()=>modelUrl(...args,types));
  assert.deepEqual(makeList([{Make_ID:314,Make_Name:'Trial'}]), [[314,'Trial']]);
});
test('Matching IDs survive renames, repeated rows and reused names', () => {
  const a = [rec(1,'Old'),rec(1,'Old'),rec(2,'Classic')];
  const b = [rec(1,'New'),rec(3,'Classic')];
  assert.deepEqual(compare(a,b,314,2), [
    {id:2,a:'Classic',b:'',group:'first'},
    {id:3,a:'',b:'Classic',group:'last'},
    {id:1,a:'Old',b:'New',group:'both'}
  ]);
  assert.deepEqual(compare([],[],314,0),[]);
  assert.throws(()=>compare(a,b,315,0));
  assert.throws(()=>compare(a,b,314,3));
  assert.throws(()=>compare([rec(null,'Corolla')],b,314,0));
});
test('Malformed or incomplete responses cannot appear as a missing model year', async t => {
  const body = {Count:0,Message:'Results returned successfully',Results:[]};
  t.mock.method(globalThis,'fetch',async () => ({ok:true,json:async()=>body}));
  assert.deepEqual(await getRecords('test'), []);
  body.Count=2;
  await assert.rejects(getRecords('test'));
  body.Count=0;
  body.Message='Please retry';
  await assert.rejects(getRecords('test'));
});
