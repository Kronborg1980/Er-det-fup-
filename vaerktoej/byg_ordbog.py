"""Laver ord.js: en lille, komprimeret dansk ordliste (Bloom-filter) ud fra Stavekontrolden.
Brug: python3 byg_ordbog.py <mappe med index.dic og index.aff> <ord.js>"""
import sys, re, base64, math
src, out = sys.argv[1], sys.argv[2]
aff = {}; forb = compf = None
for l in open(src + '/index.aff', encoding='utf-8'):
    p = l.split()
    if len(p) >= 2 and p[0] in ('FORBIDDENWORD', 'ONLYINCOMPOUND'): 
        if p[0] == 'FORBIDDENWORD': forb = p[1]
        else: compf = p[1]
    if len(p) >= 5 and p[0] in ('SFX', 'PFX'):
        k, f, strip, add, cond = p[:5]
        strip = '' if strip == '0' else strip
        add = add.split('/')[0]; add = '' if add == '0' else add
        rx = re.compile((cond + '$') if k == 'SFX' else ('^' + cond)) if cond != '.' else None
        aff.setdefault(f, []).append((k, strip, add, rx))
forms = set()
for l in list(open(src + '/index.dic', encoding='utf-8'))[1:]:
    l = l.strip().split('\t')[0].split(' ')[0]
    if not l: continue
    w, _, fl = l.partition('/')
    fl = fl.split(',') if fl else []
    if forb in fl: continue
    if compf not in fl: forms.add(w)
    for f in fl:
        for k, s, a, rx in aff.get(f, []):
            if rx and not rx.search(w): continue
            if k == 'SFX' and w.endswith(s): forms.add(w[:len(w) - len(s)] + a)
            elif k == 'PFX' and w.startswith(s): forms.add(a + w[len(s):])
forms = {f.lower() for f in forms if re.fullmatch(r"[a-zæøåéüöä]{2,}", f.lower())}
n = len(forms); bits = 1 << math.ceil(math.log2(n * 8)); k = 5
b = bytearray(bits // 8); M = 0xffffffff
def fnv(s, h):
    for c in s: h = ((h ^ ord(c)) * 16777619) & M
    h ^= h >> 15; h = (h * 2246822507) & M; h ^= h >> 13
    return h
for w in forms:
    a, c = fnv(w, 2166136261), fnv(w, 84696351) | 1
    for i in range(k):
        x = (a + i * c) % bits; b[x >> 3] |= 1 << (x & 7)
open(out, 'w').write('/* Dansk ordliste, pakket ud fra Stavekontrolden (stavekontrolden.dk), GPL 2.0/LGPL 2.1/MPL 1.1 */\n'
  f'(globalThis.FupOrd=globalThis.FupOrd||{{}}).da={{k:{k},b64:"{base64.b64encode(bytes(b)).decode()}"}};\n')
print(n, 'ordformer', len(b)//1024, 'KB', 'fyldt', round(sum(bin(x).count('1') for x in b)/bits, 2))
