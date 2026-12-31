#!/usr/bin/env python3
"""Builds public/dict/phrases.json: phrases the translator knows without the internet.

Usage: python3 scripts/build-phrases.py
From phrases.txt (everyday phrases) and sentences.txt. Output: [[[english, ...], [russian, ...], [uzbek, ...]], ...]
"""
import hashlib, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
rows = []
for name in ('phrases.txt', 'sentences.txt'):
    with open(os.path.join(HERE, name), encoding='utf8') as f:
        for line in f:
            if line.strip() and line[0] != '#':
                row = [[p.strip() for p in part.split(' / ')] for part in line.strip().split(' | ')]
                assert len(row) == 3, line
                rows.append(row)
text = json.dumps(rows, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(HERE, '..', 'public', 'dict', 'phrases.json'), 'w', encoding='utf8') as f:
    f.write(text)
with open(os.path.join(HERE, '..', 'src', 'phrases-version.js'), 'w', encoding='utf8') as f:
    f.write(f"// Written by scripts/build-phrases.py.\nexport default '{hashlib.sha256(text.encode()).hexdigest()[:8]}';\n")
print(len(rows), 'phrases')
