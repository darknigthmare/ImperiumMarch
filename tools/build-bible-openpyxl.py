"""Bring docs/ORDRE_DE_CENDRE_Bible.xlsx up to date with data/bible.json, without the unavailable artifact tool.

The existing workbook is the template: its widths, styles, tables, validations and status colours are kept and extended.
Cached formula results are written too, so a viewer that does not calculate still shows the counts.
Usage: python3 tools/build-bible-openpyxl.py [output.xlsx] [--check]
"""
import copy, json, math, re, sys, zipfile
from pathlib import Path
from openpyxl import load_workbook
from openpyxl.formatting.formatting import ConditionalFormattingList
from openpyxl.workbook.properties import CalcProperties
from openpyxl.utils import get_column_letter as L

ROOT = Path(__file__).resolve().parents[1]; BOOK = ROOT / 'docs/ORDRE_DE_CENDRE_Bible.xlsx'
STATUS = ('Conçu', 'Prototype', 'À produire', 'Vérifié')
MONTHS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()


def value_of(value, key):
    if key == 'legs' and re.fullmatch(r'\d+', str(value)): return int(value)
    if key == 'height' and re.fullmatch(r'\d+([.,]\d+)?\s*m', str(value)):
        n = float(re.sub(r'\s*m$', '', str(value)).replace(',', '.')); return int(n) if n.is_integer() else n
    if isinstance(value, list): return '\n'.join(map(str, value))
    return json.dumps(value, ensure_ascii=False) if isinstance(value, dict) else value


def main():
    args = [a for a in sys.argv[1:] if a != '--check']; source = json.loads((ROOT / 'data/bible.json').read_text()); meta = source['meta']
    book = load_workbook(BOOK); front = book['Synthèse']; cached = {}
    if '--check' in sys.argv:
        for spec in source['sheets']:
            rows = [[book[spec['name']].cell(7 + i, 1 + j).value for j in range(len(spec['columns']))] for i in range(book[spec['name']].max_row - 6)]
            assert rows == [[value_of(r.get(c['key']), c['key']) for c in spec['columns']] for r in spec['rows']], f"{spec['name']} differs from data/bible.json"
        print('Workbook matches', sum(len(s['rows']) for s in source['sheets']), 'source rows.'); return
    for index, spec in enumerate(source['sheets']):
        sheet = book[spec['name']]; cols = spec['columns']; n = len(cols); old = sheet.max_row; last = 6 + len(spec['rows'])
        assert [sheet.cell(6, i + 1).value.replace(' (m)', '') for i in range(n)] == [c['label'] for c in cols], spec['name']
        assert last >= old, f"{spec['name']} would lose rows"
        styles = [[copy.copy(sheet.cell(r, i + 1)._style) for i in range(n)] for r in (7, 8)]
        sheet['A3'] = spec.get('description', ''); sheet['A4'] = f"ORDRE DE CENDRE. {len(spec['rows'])} fiches. {meta['version']}"
        widths = [max(12 if i == 0 else 17, min(c.get('width') or 32, 58)) for i, c in enumerate(cols)]
        for r, row in enumerate(spec['rows']):
            lines = 1
            for i, c in enumerate(cols):
                cell = sheet.cell(r + 7, i + 1); v = value_of(row.get(c['key']), c['key']); cell.value = v
                if r + 7 > old: cell._style = copy.copy(styles[r % 2][i])
                if isinstance(v, str): lines = max(lines, sum(max(1, math.ceil(len(x) / max(10, widths[i] - 3))) for x in v.split('\n')))
            sheet.row_dimensions[r + 7].height = max(35, min(400, lines * 14 + 10))
        table = next(iter(sheet.tables.values())); table.ref = f'A6:{L(n)}{last}'
        if table.autoFilter: table.autoFilter.ref = table.ref
        k = next(i for i, c in enumerate(cols) if c['key'] == 'status'); area = f'{L(k + 1)}7:{L(k + 1)}{last}'
        rules = [rule for rng in sheet.conditional_formatting for rule in rng.rules]; sheet.conditional_formatting = ConditionalFormattingList()
        for rule in rules: sheet.conditional_formatting.add(area, rule)
        for dv in sheet.data_validations.dataValidation: dv.sqref = type(dv.sqref)(area)
        r = 12 + index; assert front[f'A{r}'].value == spec['name']
        front[f'B{r}'] = f"=COUNTA('{spec['name']}'!$A$7:$A${last})"; cached[f'B{r}'] = len(spec['rows'])
        for s, status in enumerate(STATUS):
            c = 'CDEF'[s]; front[f'{c}{r}'] = f"=COUNTIFS('{spec['name']}'!${L(k + 1)}$7:${L(k + 1)}${last},{c}$11)"; cached[f'{c}{r}'] = sum(x['status'] == status for x in spec['rows'])
        cached[f'G{r}'] = cached[f'B{r}'] - sum(cached[f'{c}{r}'] for c in 'CDEF')
    total = 12 + len(source['sheets'])
    for c in 'BCDEFG': cached[f'{c}{total}'] = sum(cached[f'{c}{r}'] for r in range(12, total))
    y, m, d = meta['date'].split('-'); rel = meta['release']; ids = rel['playableCampaignMissions']; names = rel['playableWalkerNames']
    front['A4'] = f"Nom de code ImperiumMarch. Version {meta['version']}. Référence du {int(d)} {MONTHS[int(m) - 1]} {y}."
    front['A7'] = f"{ids[0]}–{ids[-1]} jouables au stade prototype. {rel['remainingCampaignMissionDesigns']} autres missions principales conçues. OP01–OP03 restent autonomes."
    front['A8'] = f"{len(names)} châssis : {', '.join(names)}. Radiateur réparable, stocks finis."
    out = Path(args[0]) if args else BOOK; tmp = out.with_suffix('.tmp'); book.calculation = CalcProperties(fullCalcOnLoad=True); book.save(tmp)
    with zipfile.ZipFile(tmp) as a, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for item in a.infolist():
            data = a.read(item)
            if item.filename == 'xl/worksheets/sheet1.xml':
                data, k = re.subn(r'(<c r="([A-Z]+\d+)"[^>]*>)<f>(.*?)</f><v\s*/?>(?:</v>)?', lambda q: f'{q[1]}<f>{q[3]}</f><v>{cached[q[2]]}</v>', data.decode()); data = data.encode()
                assert k == len(cached), (k, len(cached))
            z.writestr(item, data)
    tmp.unlink(); print(out.name, cached[f'B{total}'], 'rows', {s: cached[f'{c}{total}'] for c, s in zip('CDEF', STATUS)})


if __name__ == '__main__': main()
