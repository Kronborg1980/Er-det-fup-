import fs from 'fs'; import vm from 'vm';
for (const f of ['kendte', 'ord', 'motor', 'hjaelper']) vm.runInThisContext(fs.readFileSync(new URL(`../app/${f}.js`, import.meta.url), 'utf8'), { filename: f });
export const Fup = globalThis.Fup;
