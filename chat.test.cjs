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
  assert.equal((await post({...input, message:'Làm sao tăng 20 điểm TOEIC?'})).status, 429);
});

test('directory matches the public snapshot and both chat languages', async t => {
  const sandbox = {window:{}};
  require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname + '/config.js','utf8'), sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.window.HOUSE_ROOMS)), require('./stats.json').rooms);
  const {vi, en} = sandbox.window.HOUSE_CONFIG.i18n;
  const layout = locale => locale.floors.flatMap(f => f.rooms.map(r => [f.level,r.id,r.type,r.progress,r.url]));
  assert.deepEqual(layout(vi), layout(en));
  const server = createChat(() => { throw Error('unexpected upstream call'); }, '', 0);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  for (const [lang, message] of [['vi','Giới thiệu các tầng và phòng'], ['en','List all rooms']]) {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/chat', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({lang,message})
    });
    assert.equal(res.status, 200);
    const {reply} = await res.json();
    assert.match(reply, lang === 'vi' ? /Tầng 3 — Phòng #3 đang xây dựng .*Phòng #4 đang xây dựng/ : /3F — Room #3 under construction .*Room #4 under construction/);
    assert.match(reply, /(?:Tầng 2|2F) — ASTRA TOEIC 800 (?:đã hoàn thành|completed).*\/toeic\//);
    assert.match(reply, /(?:Tầng 1|1F) — (?:Thư Phòng|Study).*(?:tiếng Trung|Chinese).*\/hsk/);
    assert.match(reply, /B1 — (?:Phòng Máy|Server Room) · Hermes/);
  }
});

test('directory questions and corrections work without NIM quota', async t => {
  const server = createChat(assert.fail, '', 0);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  async function ask(message, lang = 'vi') {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/chat', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({lang,message})
    });
    assert.equal(res.status, 200, message);
    return (await res.json()).reply;
  }
  const plan = await ask('Nhà có mấy tầng?');
  assert.match(plan, /4 tầng, gồm 3 tầng nổi và 1 tầng hầm/);
  assert.match(plan, /Tầng 3 — Phòng #3 đang xây dựng .*Phòng #4 đang xây dựng/);
  assert.match(plan, /Tầng 2 — ASTRA TOEIC 800 .*\/toeic\//);
  assert.match(plan, /Tầng 1 — Thư Phòng .*tiếng Trung.*\/hsk/);
  assert.match(plan, /B1 — Phòng Máy · Hermes/);
  const correction = await ask('kiểm tra lại xem, tôi thấy tầng 2 là toeic mà');
  assert.match(correction, /đính chính theo cấu hình.*\n.*\nTầng 2 — ASTRA TOEIC 800 .*\/toeic\//);
  assert.doesNotMatch(correction, /giao diện|mình thấy|đã nhìn/i);
  for (const [question, expected] of [
    ['Phòng #4 ở tầng mấy?', /Tầng 3 — .*Phòng #4/],
    ['Tầng 2 có gì?', /Tầng 2 — ASTRA/],
    ['B1 có gì?', /B1 — Phòng Máy/],
    ['Thư phòng nằm ở đâu?', /Tầng 1 — Thư Phòng/],
    ['Phòng Máy Hermes ở đâu?', /B1 — Phòng Máy/],
    ['Nha co bao nhieu phong?', /5 phòng/]
  ]) assert.match((await ask(question)).split('\n').slice(0,2).join('\n'), expected, question);
  assert.match(await ask('TOEIC ở tầng 1 đúng không?'), /nằm ở 2F\.\n.*\nTầng 2 — ASTRA/);
  assert.match(await ask('Phòng #40 ở đâu?'), /Không có phòng #40/);
  assert.match(await ask('Phòng 4 ở tầng 4 à?'), /Không có tầng 4\..*\n.*\nTầng 3 — .*Phòng #4/);
  assert.match(await ask('How many floors are there?', 'en'), /4 floors .*3 above ground, 1 below ground/);
});
