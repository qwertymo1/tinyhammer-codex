"""One-time converter: Astartes .ods sheets -> draft JSON for data/.

Usage: python -I tools/convert_ods.py "<.../Legiones Astartes>" data

Writes data/weapons.json, data/units/<slug>.json, and src/lib/data/header-pts.json (each sheet's
printed points, used by tests). After conversion the JSON files are the source of truth; this
script is kept only as a record of how they were made. Anything it cannot classify goes into a
unit's "unclear" list for hand review.
"""
import json
import os
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

NS_T = '{urn:oasis:names:tc:opendocument:xmlns:text:1.0}'
NS_TB = '{urn:oasis:names:tc:opendocument:xmlns:table:1.0}'
NS_O = '{urn:oasis:names:tc:opendocument:xmlns:office:1.0}'


def node_text(el):
    parts = [el.text or '']
    for ch in el:
        if ch.tag == NS_T + 's':
            parts.append(' ' * int(ch.get(NS_T + 'c', '1')))
        elif ch.tag == NS_T + 'tab':
            parts.append(' ')
        elif ch.tag == NS_T + 'line-break':
            parts.append(' ')
        else:
            parts.append(node_text(ch))
        parts.append(ch.tail or '')
    return ''.join(parts)


def read_rows(path):
    with zipfile.ZipFile(path) as z:
        root = ET.fromstring(z.read('content.xml'))
    table = next(root.iter(NS_TB + 'table'))
    rows = []
    for row in table.iter(NS_TB + 'table-row'):
        cells = []
        for c in row:
            if c.tag not in (NS_TB + 'table-cell', NS_TB + 'covered-table-cell'):
                continue
            rep = min(int(c.get(NS_TB + 'number-columns-repeated', '1')), 40)
            txt = ' '.join(node_text(p).strip() for p in c if p.tag in (NS_T + 'p', NS_T + 'h')).strip()
            if not txt:
                txt = c.get(NS_O + 'value') or ''
            cells.extend([txt] * rep)
        while cells and not cells[-1]:
            cells.pop()
        if cells:
            rows.append(cells)
    return rows


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace('’', '').replace("'", '')).strip('-')


def split_top(s, sep=','):
    """Split on sep outside parentheses."""
    out, depth, cur = [], 0, ''
    for ch in s:
        if ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
        if ch == sep and depth == 0:
            out.append(cur.strip())
            cur = ''
        else:
            cur += ch
    if cur.strip():
        out.append(cur.strip())
    return [x for x in out if x and x != '-']


def num(s):
    m = re.search(r'-?\d+', s or '')
    return int(m.group()) if m else 0


def last_cost(cells):
    """Trailing note in the far-right cost column, if the row has one beyond its text."""
    if len(cells) > 2 and cells[-1] and cells[-1] != cells[0]:
        return cells[-1]
    return None


# ---------------------------------------------------------------- weapons
def convert_weapons(path):
    rows = read_rows(path)
    weapons = {}
    order = []
    parent = None
    cost_col = tl_col = None
    for r in rows:
        name = r[0]
        if name == 'Weapon' and cost_col is None:
            cost_col = next(i for i, h in enumerate(r) if h in ('Cost', 'Base'))
            tl_col = cost_col + 1
        if not name or name in ('Weapon', 'Melee', 'Ranged', 'Astartes Weapons') or name.startswith(('Any time', 'Twin-Linking')):
            if name.startswith(('Any time', 'Twin-Linking')):
                parent = None
            continue
        r = r + [''] * 20
        if r[2].startswith('When firing this weapon'):
            cost = num(r[cost_col]) if r[cost_col] else None
            w = weapons.get(name)
            if not w:
                w = {'id': slug(name), 'name': name, 'cost': cost, 'profiles': []}
                weapons[name] = w
                order.append(name)
            elif cost is not None and w['cost'] is None:
                w['cost'] = cost
            if r[tl_col]:
                w['tlCost'] = num(r[tl_col])
            w['note'] = r[2]
            parent = w
            continue
        prof = {
            'name': name,
            'range': r[2],
            'attacks': r[3],
            'type': r[4],
            'hit': num(r[5]),
            'ap': num(r[6]),
            's': r[7],
            'd': r[8],
            'abilities': split_top(r[9]),
        }
        has_cost = r[cost_col] != ''
        if parent is not None and not has_cost:
            parent['profiles'].append(prof)
            continue
        parent = None
        cost = num(r[cost_col]) if has_cost else None
        tl = num(r[tl_col]) if r[tl_col] else None
        w = weapons.get(name)
        if w:  # same weapon listed again (e.g. melee + ranged halves of a servo harness)
            w['profiles'].insert(0, prof)
            if w['cost'] is None:
                w['cost'] = cost
            continue
        w = {'id': slug(name), 'name': name, 'cost': cost, 'profiles': [prof]}
        if tl is not None:
            w['tlCost'] = tl
        weapons[name] = w
        order.append(name)
    return [weapons[n] for n in order]


# Spellings used on the sheets that differ from the weapons sheet.
ALIASES = {
    'Eliminator Warhammer': ['Elmininator Warhammer'],
    'Multimelta': ['Multi-Melta'],
    'Meltagun': ['Melta Gun'],
    'Lightning Claw': ['Lightning Claws'],
    'Grav-cannon w/ Grav-Amp': ['Grav-cannon w/ Grav Amp'],
    'Predator Twin Assault Cannon': ['Twin Assault Cannon'],
}


def apply_aliases(weapons):
    for w in weapons:
        if w['name'] in ALIASES:
            w['aliases'] = ALIASES[w['name']]
    return weapons


# ---------------------------------------------------------------- datasheets
ROLE = {'HQ': 'HQ', 'CMD': 'CMD', 'BTL': 'BTL', 'SPC': 'SPC', 'ADV': 'ADV'}
STAT_COLS = ['m', 'adv', 'sr', 'cr', 'sv', 'a', 's', 't', 'w', 'ld', 'cmd', 'int']


def parse_items(s):
    items = []
    for part in s.split(';'):
        part = part.strip().rstrip('.')
        if not part:
            continue
        m = re.match(r'^(\d+)\s+(.+)$', part)
        items.append({'name': m.group(2).strip(), 'count': int(m.group(1))} if m else {'name': part, 'count': 1})
    return items


def subject_profiles(subject, model_names):
    found = [n for n in model_names if re.search(r'\b' + re.escape(n) + r's?\b', subject)]
    return found or list(model_names)


def convert_sheet(path, glossary_text):
    rows = read_rows(path)
    head = rows[0]
    name = head[0]
    tags = [c for c in head[1:] if c]
    role = next(ROLE[t] for t in tags if t in ROLE)
    os_ = next(num(t) for t in tags if t.startswith('OS'))
    pts = next(num(t) for t in tags if t.startswith('Pt'))
    limit = next((num(t) for t in tags if t.startswith('Limit')), None)
    hdr = rows[1]
    alias = {'BS': 'SR', 'WS': 'CR'}
    col = {alias.get(h, h): i for i, h in enumerate(hdr) if h}
    sheet = {
        'id': slug(name), 'name': name, 'role': role, 'os': os_, 'models': [], 'composition': '',
        'equipment': {}, 'options': [], 'upgrades': [], 'abilities': [], 'keywords': [],
        'factionKeywords': [], 'lists': {},
    }
    if limit:
        sheet['limit'] = limit
    unclear = []
    if 'AV' in col:
        avs = ', '.join(f"{r[1]} {r[col['AV']]}" for r in rows[2:] if len(r) > col['AV'] and r[0][:1].isdigit())
        unclear.append(f'The sheet has an AV column ({avs}) that the rules never define.')
    i = 2
    base_name = None
    while i < len(rows) and not rows[i][0].startswith('This unit consists of'):
        r = rows[i] + [''] * 20
        no = r[0]
        mname = r[1]
        lo, _, hi = no.partition('-')
        lo, hi = int(lo), int(hi or lo)
        variant = lo == 0
        mn, mx = (0, 1) if variant else (lo, max(lo, hi))
        prof = {'name': mname, 'min': mn, 'max': mx}
        for k, h in zip(STAT_COLS, ['M', 'Adv', 'SR', 'CR', 'SV', 'A', 'S', 'T', 'W', 'Ld', 'Cmd', 'Int']):
            prof[k] = num(r[col[h]])
        prof['pts'] = num(r[col['Pt/Ea']])
        if 'Base' in col and r[col['Base']]:
            prof['base'] = r[col['Base']]
        if variant:
            prof['variantOf'] = base_name
        else:
            base_name = base_name or mname
        sheet['models'].append(prof)
        i += 1
    names = [m['name'] for m in sheet['models']]
    section = None
    applies = None
    seen_upgrades = {}
    while i < len(rows):
        r = rows[i]
        text = r[0]
        i += 1
        m = re.match(r'^(Wargear Options|Abilities|Other Wargear|Additional Wargear)(?: \((.+)\))?$', text)
        if m:
            section = m.group(1)
            applies = subject_profiles(m.group(2), names) if m.group(2) else None
            continue
        if text.startswith('This unit consists of'):
            sheet['composition'] = text.split(':', 1)[1].strip()
            continue
        em = re.match(r'^(.*?) is equipped with: (.+)$', text)
        if em:
            for p in subject_profiles(em.group(1), names):
                sheet['equipment'][p] = parse_items(em.group(2))
            continue
        km = re.match(r'^(Unit|Faction) Keywords(?: \(.+\))?$', text)
        if km:
            vals = [x.strip() for x in ' '.join(c for c in r[1:] if c).split(',') if x.strip()]
            key = 'keywords' if km.group(1) == 'Unit' else 'factionKeywords'
            sheet[key] = sheet[key] + [v for v in vals if v not in sheet[key]]
            section = 'lists'
            continue
        if text == 'Weapon':  # inline weapon table on the sheet; profiles live in weapons.json
            section = 'inline-weapons'
            continue
        if section == 'inline-weapons' and len(r) > 4:
            continue
        dm = re.match(r'^([^:]{2,60}): (.+)$', text)
        if section == 'lists' and dm:  # a definition row under the lists, e.g. a litany or a standard
            c = last_cost(r)
            if c and re.fullmatch(r'\d+', c):
                sheet['upgrades'].append({'id': slug(dm.group(1)), 'name': dm.group(1).strip(),
                                          'text': dm.group(2).strip(), 'cost': int(c), 'per': 'unit'})
            else:
                sheet['abilities'].append({'name': dm.group(1).strip(), 'text': dm.group(2).strip()})
            continue
        if section == 'lists' or (section is None and len(r) >= 2 and r[1] == '' and len(r) > 2):
            cells = [c for c in r[1:] if c]
            if len(cells) >= 2 and re.fullmatch(r'\d+', cells[-1]) and len(cells[0]) > 40:
                sheet['upgrades'].append({'id': slug(text), 'name': text, 'text': ' '.join(cells[:-1]),
                                          'cost': int(cells[-1]), 'per': 'unit'})
                continue
            joined = ' '.join(cells)
            if ';' in joined:
                vals = [' & '.join(re.sub(r'^\d+\s+', '', y.strip()) for y in x.split(' and '))
                        for x in joined.split(';') if x.strip()]
            else:
                vals = [x.strip() for x in joined.split(',') if x.strip()]
            sheet['lists'][text] = vals
            if not vals:
                unclear.append(f'The "{text}" list is empty on the source sheet.')
            continue
        cost = last_cost(r)
        if section == 'Wargear Options':
            tm = re.search(r'Dedicated Transport from the following: (.+)$', text)
            if tm:
                sheet['dedicatedTransports'] = [x['name'] for x in parse_items(tm.group(1))]
            mastery = re.search(r'Psyker Mastery Level (\d)', text)
            if mastery and cost and re.fullmatch(r'\d+', cost) and 'upgrade' in text:
                uname = f'Psyker Mastery Level {mastery.group(1)}'
                n_seen = seen_upgrades.get(uname, 0)
                seen_upgrades[uname] = n_seen + 1
                variants = [m['name'] for m in sheet['models'] if m.get('variantOf')]
                bases = [m['name'] for m in sheet['models'] if not m.get('variantOf')]
                up = {'id': slug(uname) + ('-terminator' if n_seen else ''), 'name': uname, 'text': text,
                      'cost': int(cost), 'per': 'unit', 'mastery': int(mastery.group(1)),
                      'appliesTo': variants if n_seen else bases}
                sheet['upgrades'].append(up)
                continue
            if re.search(r'upgrade to Artificer Armor', text) and cost and re.fullmatch(r'\d+', cost):
                sheet['upgrades'].append({'id': 'artificer-armor', 'name': 'Artificer Armor', 'text': text,
                                          'cost': int(cost), 'per': 'model', **({'appliesTo': applies} if applies else {})})
                continue
            opt = {'text': text}
            if applies:
                opt['appliesTo'] = applies
            if cost:
                opt['costNote'] = cost
            sheet['options'].append(opt)
            continue
        if section == 'Abilities':
            am = re.match(r'^([^:]{2,60}): (.+)$', text)
            if am:
                ab = {'name': am.group(1).strip(), 'text': am.group(2).strip()}
                if applies:
                    ab['applies'] = applies
                sheet['abilities'].append(ab)
            else:
                for part in re.split(r'[.,]\s*', text):
                    part = part.strip()
                    if part:
                        ab = {'name': part, 'text': glossary_text.get(part.lower(), '')}
                        if applies:
                            ab['applies'] = applies
                        if not ab['text']:
                            unclear.append(f'Ability "{part}" has no text on the sheet or in the rules.')
                        sheet['abilities'].append(ab)
            continue
        if section in ('Other Wargear', 'Additional Wargear'):
            wm = re.match(r'^([^:]{2,60}): (.+)$', text)
            if wm and cost:
                uname = wm.group(1).strip()
                uid = slug(uname)
                if any(u['id'] == uid for u in sheet['upgrades']):
                    uid += '-' + slug(applies[0]) if applies else '-2'
                up = {'id': uid, 'name': uname, 'text': wm.group(2).strip(), 'cost': num(cost),
                      'per': 'model' if '/ea' in cost else 'unit'}
                if applies:
                    up['appliesTo'] = applies
                sheet['upgrades'].append(up)
            elif wm:  # wargear described without a price: show it with the abilities
                ab = {'name': wm.group(1).strip(), 'text': wm.group(2).strip()}
                if applies:
                    ab['applies'] = applies
                sheet['abilities'].append(ab)
            else:
                unclear.append(f'Wargear line not understood: {text}')
            continue
        unclear.append(f'Line not understood: {text}')
    for ab in sheet['abilities']:
        if 'applies' in ab:
            ab['appliesTo'] = ab.pop('applies')
    if unclear:
        sheet['unclear'] = unclear
    return sheet, pts


def main():
    src, data = sys.argv[1], sys.argv[2]
    repo = os.path.dirname(os.path.abspath(data))
    glossary = json.load(open(os.path.join(data, 'glossary.json'), encoding='utf-8'))
    gtext = {e['name'].lower(): e['text'] for e in glossary}
    atsknf = open(os.path.join(data, 'rules', '10-astartes.md'), encoding='utf-8').read()
    gtext['and they shall know no fear'] = re.search(r'## And They Shall Know No Fear\n\n(.+)', atsknf).group(1).strip()
    weapons = apply_aliases(convert_weapons(os.path.join(src, 'Astartes Weapons.ods')))
    json.dump(weapons, open(os.path.join(data, 'weapons.json'), 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
    print('weapons', len(weapons))
    os.makedirs(os.path.join(data, 'units'), exist_ok=True)
    header = {}
    for sub in ('HQ', 'Command', 'Battleline', 'Special', 'Advanced'):
        for fn in sorted(os.listdir(os.path.join(src, sub))):
            if not fn.endswith('.ods'):
                continue
            sheet, pts = convert_sheet(os.path.join(src, sub, fn), gtext)
            header[sheet['id']] = pts
            json.dump(sheet, open(os.path.join(data, 'units', sheet['id'] + '.json'), 'w', encoding='utf-8'),
                      indent=2, ensure_ascii=False)
            print(f"{sheet['id']:32} {sheet['role']} pts={pts} unclear={len(sheet.get('unclear', []))}")
    json.dump(header, open(os.path.join(repo, 'src', 'lib', 'data', 'header-pts.json'), 'w'), indent=2)
    ids = sorted(header)
    for uid in ids:
        p = os.path.join(data, 'units', uid + '.json')
        sheet = json.load(open(p, encoding='utf-8'))
        if 'dedicatedTransports' in sheet:
            sheet['dedicatedTransports'] = [next(i for i in ids if i.startswith(slug(n))) for n in sheet['dedicatedTransports']]
            json.dump(sheet, open(p, 'w', encoding='utf-8'), indent=2, ensure_ascii=False)


if __name__ == '__main__':
    main()
