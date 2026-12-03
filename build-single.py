#!/usr/bin/env python3
"""يبني نسخة ملف واحد (rizq-crm-single.html) بكل الأصول مدمجة."""
import base64, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
def read(p): return open(os.path.join(ROOT, p), encoding='utf-8').read()
def b64(p):
    return base64.b64encode(open(os.path.join(ROOT, p), 'rb').read()).decode()

html = read('index.html')

# fonts -> data URIs
fonts = read('assets/fonts/fonts.css')
def repl_font(m):
    path = m.group(1).replace('./', 'assets/fonts/')
    return "url(data:font/woff2;base64,%s) format('woff2')" % b64(path)
fonts = re.sub(r"url\('([^']+\.woff2)'\) format\('woff2'\)", repl_font, fonts)

css = read('assets/styles.css')
js = read('assets/app.js')

html = html.replace('<link rel="manifest" href="manifest.webmanifest">', '')
html = html.replace('<link rel="icon" href="icons/favicon.svg" type="image/svg+xml">',
                    '<link rel="icon" href="data:image/svg+xml;base64,%s" type="image/svg+xml">' % b64('icons/favicon.svg'))
html = html.replace('<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">',
                    '<link rel="apple-touch-icon" href="data:image/png;base64,%s">' % b64('icons/apple-touch-icon.png'))
html = html.replace('<link rel="stylesheet" href="assets/fonts/fonts.css">\n<link rel="stylesheet" href="assets/styles.css">',
                    '<style>\n%s\n%s\n</style>' % (fonts, css))
html = html.replace('<script src="assets/app.js" defer></script>', '<script>\n%s\n</script>' % js)

out = os.path.join(os.path.dirname(ROOT), 'rizq-crm-single.html')
open(out, 'w', encoding='utf-8').write(html)
print('wrote', out, round(len(html) / 1024), 'KB')
