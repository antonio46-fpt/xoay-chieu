/** Liệt kê project trong Arcane và trạng thái từng service. */
const ARC_BASE = process.env.ARC_BASE || 'https://arcane.ducdz.top';

let token = '';
let envId = '';

async function goi(duong) {
  const res = await fetch(ARC_BASE + duong, { headers: { authorization: 'Bearer ' + token } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${duong} -> ${res.status}: ${text.slice(0, 160)}`);
  return JSON.parse(text);
}

(async () => {
  const login = await fetch(ARC_BASE + '/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username: process.env.ARC_USER, password: process.env.ARC_PASS })
  });
  const lj = await login.json();
  token = lj.data.token;
  envId = Object.keys(lj.data.user.permissionsByEnv)[0];

  const ds = await goi(`/api/agents/${envId}/projects`);
  const list = ds.data || ds;
  console.log('SỐ PROJECT:', list.length);
  for (const p of list) {
    console.log('\n──', p.name, '| id:', p.id);
    console.log('   trạng thái:', p.status || p.state || '?');
    console.log('   compose  :', (p.composeFile || p.compose_file || '').slice(0, 80) || '(không rõ)');
    if (p.services) {
      console.log('   services :', Array.isArray(p.services) ? p.services.map(s => s.name || s).join(', ') : JSON.stringify(p.services).slice(0, 120));
    }
    console.log('   cập nhật :', p.updatedAt || p.updated_at || '?');
  }

  if (list[0]) {
    console.log('\n=== CHI TIẾT PROJECT ===');
    const ct = await goi(`/api/agents/${envId}/projects/${list[0].id}`);
    const d = ct.data || ct;
    console.log('key:', Object.keys(d).join(', '));
    console.log(JSON.stringify(d, null, 1).slice(0, 1800));
  }
})().catch(e => {
  console.error('LOI:', e.message);
  process.exitCode = 1;
});
