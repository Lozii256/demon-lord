import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const required = ['AGENTS.md','docs/PROJECT_STATE.md','docs/TASKS.md','docs/GAME_DESIGN.md','docs/BALANCE.md','docs/CHANGELOG.md','docs/TEST_PLAN.md'];
const errors = [];
const release = process.argv.includes('--release');
for (const name of required) {
  const file = path.join(root,name);
  if (!existsSync(file) || !readFileSync(file,'utf8').trim()) errors.push('Missing/empty: '+name);
}
const tasksPath = path.join(root,'docs/TASKS.md');
let count=0, open=0;
if (existsSync(tasksPath)) {
  const text = readFileSync(tasksPath,'utf8');
  const starts = text.split('<!-- ACTIVE_TASKS_START -->');
  const ends = starts[1]?.split('<!-- ACTIVE_TASKS_END -->') ?? [];
  if (starts.length !== 2 || ends.length !== 2) errors.push('TASKS: exactly one active task table marker pair required');
  else {
    const rows = ends[0].trim().split(/\r?\n/).filter(line => line.trim());
    const expected = ['ID','상태','사용자 요구 / 완료 조건','변경 대상','검수·테스트 증거'];
    const fieldsOf=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim());
    if (rows.length<2 || JSON.stringify(fieldsOf(rows[0]))!==JSON.stringify(expected) || !fieldsOf(rows[1]??'').every(v=>/^:?-{3,}:?$/.test(v)) || fieldsOf(rows[1]??'').length!==5) errors.push('TASKS: invalid active table header');
    const seen = new Set();
    const valid = new Set(['TODO','IN_PROGRESS','IMPLEMENTED','VERIFIED','BLOCKED','CANCELLED']);
    for (const row of rows.slice(2)) {
      const parts=fieldsOf(row);
      const [id,status,requirement,target,evidence]=parts;
      if (!row.trim().startsWith('|') || !row.trim().endsWith('|') || parts.length!==5 || !/^REQ-\d{8}-\d{2,}$/.test(id??'') || seen.has(id) || !valid.has(status)) {
        errors.push('TASKS: invalid/duplicate row '+row); continue;
      }
      seen.add(id); count++;
      if (!requirement || !target || /^[-—–]$/.test(requirement) || /^[-—–]$/.test(target)) errors.push(id+': missing requirement or target');
      if (['VERIFIED','BLOCKED','CANCELLED'].includes(status) && (!evidence || /^[-—–]|^(?:없음|미검증|추후|N\/A|TBD)$/i.test(evidence))) errors.push(id+': actual evidence or reason required');
      if (!['VERIFIED','CANCELLED'].includes(status)) {open++; if(release)errors.push(id+': release blocked by '+status);}
    }
  }
}
for (const error of errors) console.error(error);
if(errors.length) process.exitCode=1;
else console.log('Handoff records OK: '+count+' active task(s), '+open+' unfinished. '+(release?'Release ledger check passed; actual test evidence still requires review.':'Review actual implementation and test evidence separately.'));
