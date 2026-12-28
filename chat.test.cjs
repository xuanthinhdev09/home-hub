const test = require('node:test');
const assert = require('node:assert/strict');
const createChat = require('./chat.cjs');

test('Hermes validates input and uses NVIDIA NIM', async t => {
  let payload, target, respond;
  const server = createChat(async (url, opts) => {
    target = url;
    payload = JSON.parse(opts.body);
    return respond();
  }, '', 4);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const post = data => fetch('http://127.0.0.1:' + server.address().port + '/api/chat', {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(data)
  });
  for (const message of [' ', 'x'.repeat(601), null, {}]) {
    assert.equal((await post({lang:'vi', message})).status, 400);
  }
  assert.equal(payload, undefined);
  const input = {lang:'vi', message:'Học ở đâu?', model:'other', role:'system'};
  respond = () => Response.json({choices:[{message:{content:'Thư phòng'}}]});
  assert.deepEqual(await (await post(input)).json(), {reply:'Thư phòng'});
  assert.equal(target, 'https://integrate.api.nvidia.com/v1/chat/completions');
  assert.equal(payload.model, 'nvidia/nemotron-3.5-lightning-30b-a3b');
  assert.match(payload.messages[0].content, /Thư Phòng/);
  assert.match(payload.messages[0].content, /\/hsk/);
  assert.deepEqual(payload.messages[1], {role:'user', content:input.message});
  respond = () => new Response('internal', {status:404});
  assert.equal((await post({...input, lang:'en'})).status, 503);
  assert.match(payload.messages[0].content, /Study/);
  respond = () => { throw Error('offline'); };
  assert.equal((await post(input)).status, 502);
  let release;
  const started = new Promise(resolve => {
    respond = () => new Promise(done => { release = done; resolve(); });
  });
  const first = post(input);
  await started;
  assert.equal((await post(input)).status, 429);
  release(Response.json({}));
  assert.equal((await first).status, 502);
  assert.equal((await post(input)).status, 429);
});
