"""Rebuild the bundled English word list from the pinned CMU dictionary.

Usage: python scripts/build-english-lexicon.py /path/to/cmudict.dict
Source: https://github.com/cmusphinx/cmudict
Revision: 74790861f652b15e4ac49015a90074ad62a27690
License: licenses/CMUdict.txt. No network or Python is needed at app runtime.
"""
import json
import hashlib
import re
import sys
from pathlib import Path

letter_phones = dict(zip('abcdefghijklmnopqrstuvwxyz', [
    'EY', 'B IY', 'S IY', 'D IY', 'IY', 'EH F', 'JH IY', 'EY CH', 'AY',
    'JH EY', 'K EY', 'EH L', 'EH M', 'EH N', 'OW', 'P IY', 'K Y UW', 'AA R',
    'EH S', 'T IY', 'Y UW', 'V IY', 'D AH B AH L Y UW', 'EH K S', 'W AY', 'Z IY'
]))
words, spelled = set(), set()
source = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(source).hexdigest() != '81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22':
    raise SystemExit('Use cmudict.dict from the pinned revision in this script.')
for line in source.decode('utf-8').splitlines():
    word, phones = line.split(' ', 1)
    word = re.sub(r'\(\d+\)$', '', word)
    if not re.fullmatch(r"[a-z]+(?:['-][a-z]+)*", word) or len(word) < 2:
        continue
    phones = re.sub(r'[012]', '', phones.split('#')[0]).strip()
    if word.isalpha() and phones == ' '.join(letter_phones[c] for c in word):
        spelled.add(word)
    else:
        words.add(word)
out = Path(__file__).resolve().parents[1] / 'src/data/english-words.json'
out.write_text(json.dumps({'words': ' '.join(sorted(words)), 'initialisms': ' '.join(sorted(spelled - words))}, separators=(',', ':')) + '\n', encoding='utf-8')
print(f'{len(words)} words; {len(spelled - words)} initialisms; {out.stat().st_size} bytes')
