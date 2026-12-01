"""Write an offline sprite gallery with local images and embedded metadata."""
from html import escape
import json
from pathlib import Path


def write_preview(folder, title, description, items):
    template = Path(__file__).with_name('mission-sprite-preview.html.in').read_text(encoding='utf-8')
    data = json.dumps(items, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    (folder / 'index.html').write_text(
        template.replace('__TITLE__', escape(title)).replace('__DESCRIPTION__', escape(description))
        .replace('__DATA__', data), encoding='utf-8')
