"""One offline page to look through the bible visuals added in 0.19. Reads the manifests, embeds nothing."""
import json
from html import escape as e
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'assets/production'
load = lambda d: json.loads((ROOT / d / 'manifest.json').read_text())
img = lambda src, alt, cls='': f'<img loading="lazy" decoding="async" class="{cls}" src="{e(src)}" alt="{e(alt)}">'
card = lambda head, body: f'<article><h3>{e(head)}</h3>{body}</article>'


def section(key, title, note, cards): return f'<section id="{key}"><h2>{e(title)}</h2><p>{e(note)}</p><div class="grid {key}">{"".join(cards)}</div></section>'


ct, ex, ve, fa, un = map(load, ('contrats', 'expressions', 'complements-vehicules', 'emblemes-factions', 'actions-unites'))
expr = lambda i: ''.join(f'<figure><svg viewBox="{s["portrait"][0]} 0 480 480" role="img" aria-label="{e(i["name"])}, {s["id"]}"><image href="expressions/{i["file"]}" width="1920" height="600"/></svg><figcaption>{s["id"]}</figcaption></figure>' for s in i['states'])
units = {}
for f in un['units'] if 'units' in un else un['items']: units[f['id']] = f
parts = [
    section('contrats', ct['title'], ct['note'], [card(f"{i['id']} · {i['title']}", img('contrats/' + i['file'], i['title'])) for i in ct['items']]),
    section('expressions', ex['title'], ex['note'], [card(f"{i['id']} · {i['name']}", f'<div class="row">{expr(i)}</div>') for i in ex['items']]),
    section('emblemes', fa['title'], fa['note'], [card(f"{i['id']} · {i['name']}", img('emblemes-factions/' + i['file'], i['name']) + f"<p>{e(i['meaning'])}</p>") for i in fa['items']]),
    section('vehicules', ve['title'], ve['note'], [card(f"{i['id']} · {i['name']}", '<div class="row">' + ''.join(f"<figure>{img('complements-vehicules/' + s['file'], s['id'])}<figcaption>{e(s['id'])}</figcaption></figure>" for s in i['states']) + '</div>') for i in ve['items']]),
    section('unites', 'Poses d’action des quarante unités', 'Quatre poses par unité. Les poses dérivées viennent des sprites peints existants.', [card(f"{k} · {u.get('name', '')}", '<div class="row">' + ''.join(f"<figure>{img('actions-unites/' + s['file'], s['label'])}<figcaption>{e(s['label'])}</figcaption></figure>" for s in u['states']) + '</div>') for k, u in units.items()]),
]
(ROOT / 'complements-bible.html').write_text(f'''<!doctype html>
<html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Compléments visuels de la bible</title>
<style>:root{{color-scheme:dark;font:16px/1.5 system-ui,sans-serif;background:#12191c;color:#e6e8df}}body{{margin:0 auto;max-width:1500px;padding:clamp(1rem,3vw,2.5rem)}}nav{{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem}}nav a{{color:#e3c98d}}h2{{margin-top:2.5em}}section>p{{max-width:75ch;color:#aab5ae}}.grid{{display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,430px),1fr))}}.emblemes{{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}}article{{background:#1b2427;padding:.9rem;min-width:0}}h3{{font-size:1rem;margin:0 0 .6rem}}img,svg{{display:block;width:100%;height:auto}}.row{{display:grid;grid-template-columns:repeat(2,1fr);gap:.5rem}}.expressions .row{{grid-template-columns:repeat(4,1fr)}}figure{{margin:0;background:#59656a;align-self:end}}figcaption{{font-size:.8rem;padding:.25rem .4rem;background:#1b2427}}article p{{font-size:.9rem}}</style>
<h1>Compléments visuels de la bible</h1><p>Visuels de conception, pas des captures du jeu.</p><nav><a href="#contrats">Contrats</a><a href="#expressions">Expressions</a><a href="#emblemes">Factions</a><a href="#vehicules">Véhicules</a><a href="#unites">Unités</a></nav>
{"".join(parts)}</html>
''')
print('complements-bible.html written')
