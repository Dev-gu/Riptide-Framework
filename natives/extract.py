#!/usr/bin/env python3
"""Lists the game's native functions: all.json (every one with a name or signature) and riptide.json / RIPTIDE.md (the
ones Riptide calls, what for, and where).

    python3 natives/extract.py [riptide folder]     (left out: ../riptide next to this folder)
"""
import collections
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'riptide')
WRAP = re.compile(r'static inline (\S+(?: \*)?) (\w+)\((.*?)\) \{ (?:return )?vh::invoke<[^>]*>\((0x[0-9A-Fa-f]+)ull')
HASH = re.compile(r'0x([0-9A-Fa-f]{12,16})(?:ull|ULL)?\b')
CONST = re.compile(r'\b(k\w+|n[A-Z]\w+)\s*=\s*0x([0-9A-Fa-f]{12,16})(?:ull|ULL)')
CALL = re.compile(r'\b([A-Z][A-Z0-9_]+)::(_?[A-Za-z0-9_]+)\s*\(')


def database():
    """The wrappers of ViceHook's natives.h: hash -> native."""
    out, space, sure = {}, '', ''
    for line in open(os.path.join(SRC, 'sdk/vicehook/inc/natives.h'), encoding='utf-8'):
        m = re.match(r'namespace (\w+)', line)
        if m:
            space = m[1]
            continue
        m = re.match(r'\s*// ([a-z-]+)$', line)
        if m:
            sure = m[1]
            continue
        m = WRAP.search(line)
        if m:
            ret, name, args, h = m.groups()
            h = '0x%016X' % int(h, 16)
            out[h] = {'hash': h, 'namespace': space, 'name': name, 'returns': ret, 'params': [a.strip() for a in args.split(',') if a.strip()], 'confidence': sure}
    return out


def tidy(text):
    text = re.sub(r'\s+', ' ', text).strip(' /;,')
    return text if 2 < len(text) <= 260 else ''


def used(db):
    """Every native the source calls, by wrapper or by hash, with the comments that stand next to it."""
    names = {(n['namespace'], n['name']): h for h, n in db.items()}
    found = collections.OrderedDict()
    called_by_hash = set()
    files = []
    for folder, _, fs in sorted(os.walk(os.path.join(SRC, 'src'))):
        files += [os.path.join(folder, f) for f in sorted(fs) if f.endswith(('.cpp', '.h', '.hpp'))]
    texts = {}
    for path in files:
        t = texts[path] = open(path, encoding='utf-8', errors='replace').read()
        for m in re.finditer(r'(?:invoke\s*<[^;()]*?>|nativeOk|nativeInit|nativeCall|callNative)\s*\(\s*0x([0-9A-Fa-f]{12,16})', t):
            called_by_hash.add('0x%016X' % int(m[1], 16))
        consts = {m[1]: '0x%016X' % int(m[2], 16) for m in CONST.finditer(t)}
        for m in re.finditer(r'(?:invoke\s*<[^;()]*?>|nativeOk|nativeInit|nativeCall|callNative)\s*\(\s*(k\w+|n[A-Z]\w+)', t):
            if m[1] in consts:
                called_by_hash.add(consts[m[1]])
    for path in files:
        short = 'src/' + os.path.relpath(path, os.path.join(SRC, 'src')).replace(os.sep, '/')
        for no, line in enumerate(texts[path].split('\n'), 1):
            hits = {'0x%016X' % int(m[1], 16) for m in HASH.finditer(line)}
            hits = {h for h in hits if h in db or h in called_by_hash}
            hits |= {names[(m[1], m[2])] for m in CALL.finditer(line) if (m[1], m[2]) in names}
            for h in hits:
                e = found.setdefault(h, {'files': collections.OrderedDict(), 'notes': [], 'as': []})
                e['files'].setdefault(short, no)
                note = tidy(line.split('//', 1)[1]) if '//' in line and len(hits) == 1 else ''
                if note and note not in e['notes']:
                    e['notes'].append(note)
                for m in CONST.finditer(line):
                    if '0x%016X' % int(m[2], 16) == h and m[1] not in e['as']:
                        e['as'].append(m[1])
    return found


def main():
    db = database()
    use = used(db)
    everything = sorted(db.values(), key=lambda n: (n['namespace'], n['name']))
    with open(os.path.join(HERE, 'all.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('[\n' + ',\n'.join(json.dumps(n) for n in everything) + '\n]\n')
    rows = []
    for h, e in use.items():
        n = dict(db.get(h) or {'hash': h, 'namespace': '', 'name': '', 'returns': '', 'params': [], 'confidence': 'not in the database'})
        n.update(calledAs=e['as'], notes=e['notes'][:6], files=[f'{f}:{l}' for f, l in e['files'].items()])
        rows.append(n)
    rows.sort(key=lambda n: (n['namespace'] or '~', n['name'], n['hash']))
    with open(os.path.join(HERE, 'riptide.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('[\n' + ',\n'.join(json.dumps(n, ensure_ascii=False) for n in rows) + '\n]\n')
    groups = collections.OrderedDict()
    for n in rows:
        groups.setdefault(n['namespace'] or 'Not in the database', []).append(n)
    cell = lambda s: s.replace('|', '\\|').replace('<', '&lt;')
    with open(os.path.join(HERE, 'RIPTIDE.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'# The natives Riptide calls\n\n{len(rows)} native functions, taken from the source by `natives/extract.py`. Notes are the comments that stand beside the call. The file is where to look for a working example; the same list for programs is `riptide.json`.\n\n')
        f.write(' · '.join(f'[{g}](#{g.lower().replace(" ", "-")}) {len(v)}' for g, v in groups.items()) + '\n')
        for g, v in groups.items():
            f.write(f'\n## {g}\n\n| Native | Hash | Takes | Gives | Notes | Example |\n| --- | --- | --- | --- | --- | --- |\n')
            for n in v:
                name = '' if re.match(r'_0x', n['name']) else n['name']
                notes = '; '.join(([', '.join(n['calledAs'])] if n['calledAs'] else []) + n['notes'][:2])
                first = n['files'][0]
                more = f' and {len(n["files"]) - 1} more' if len(n['files']) > 1 else ''
                f.write(f'| {("`" + name + "`") if name else ""} | `{n["hash"]}` | {cell(", ".join(n["params"]))} | {cell(n["returns"])} | {cell(notes)} | [{first}](../riptide/{first.rsplit(":", 1)[0]}#L{first.rsplit(":", 1)[1]}){more} |\n')
    print(f'{len(db)} natives in the database, {len(rows)} called by Riptide ({sum(not n["namespace"] for n in rows)} of them not in the database)')


main()
