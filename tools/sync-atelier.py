"""Build Atelier's embedded Panis page from the public one, retaining its native bridge."""
import argparse
import re
from pathlib import Path


def section(source, start, end):
    i = source.index(start)
    return source[i:source.index(end, i)]


def bundled(page, native):
    adapter = section(native, '/* BEGIN ATELIER MODEL */', '/* END ATELIER MODEL */')
    if 'window.atelierAdapter' not in adapter:
        raise ValueError('Missing Atelier capture adapter')
    tag = section(native, '<html ', '>')
    if 'data-studio="bread"' not in tag:
        raise ValueError('Expected the Atelier Panis page')
    page = page.replace('<html lang="en"', tag, 1)
    page = re.sub(r'^<link [^\n]*fonts[.]googleapis[.]com[^\n]*', '', page, flags=re.M)
    css = section(native, '<link rel="stylesheet" href="../../identity.css">', '</head>')
    page = page.replace('</head>', css + '</head>', 1)
    scripts = section(page, '<script src="https://cdn.jsdelivr.net/', '<script id="core">')
    local = section(native, '<script src="../../vendor/', '<script id="core">')
    if scripts.count('<script src=') != local.count('<script src='):
        raise ValueError('Update the bundled dependencies before syncing Panis')
    page = page.replace(scripts, local, 1)
    start = '// ---------- start ----------'
    if page.count(start) != 1:
        raise ValueError('Missing Panis startup block')
    return page.replace(start, adapter + '/* END ATELIER MODEL */\n' + start)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('app', type=Path, help='Atelier.app or a Studio source directory')
    parser.add_argument('--check', action='store_true', help='Verify only, leaving files untouched')
    args = parser.parse_args()
    root = args.app
    if root.suffix == '.app':
        root = root / 'Contents/Resources/Studio'
    target = root / 'web/studios/bread/index.html'
    current = target.read_text()
    expected = bundled((Path(__file__).resolve().parents[1] / 'index.html').read_text(), current)
    if expected != current:
        if args.check:
            raise SystemExit('Atelier and Panis differ')
        target.write_text(expected)
        print('Updated', target)
    else:
        print('Atelier and Panis match')
