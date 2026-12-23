#!/usr/bin/env python3
"""Finds native functions by words in their name, notes, or by hash.

    python3 natives/find.py entity velocity
    python3 natives/find.py 0x95BE623A0D24F67E
"""
import json
import os
import sys

here = os.path.dirname(os.path.abspath(__file__))
load = lambda name: json.load(open(os.path.join(here, name), encoding='utf-8'))
words = [w.lower() for w in sys.argv[1:]]
if not words:
    sys.exit(__doc__)
used = {n['hash']: n for n in load('riptide.json')}
every = {n['hash']: n for n in load('all.json')}
every.update({h: {**every.get(h, {}), **n} for h, n in used.items()})
hits = [n for n in every.values() if all(w in f"{n['namespace']} {n['name']} {n['hash']} {' '.join(n.get('notes', []))}".lower() for w in words)]
hits.sort(key=lambda n: (n['hash'] not in used, n['namespace'], n['name']))
for n in hits[:60]:
    print(f"{n['hash']}  {n['returns'] or '?'} {n['namespace'] or '?'}::{n['name'] or '?'}({', '.join(n['params'])})  [{n['confidence']}]")
    for note in n.get('notes', []):
        print(f'    {note}')
    if n.get('files'):
        print(f"    in riptide/{', riptide/'.join(n['files'][:4])}")
print(f'{len(hits)} found' + (', the first 60 shown' if len(hits) > 60 else ''))
