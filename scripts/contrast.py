"""Перевірка контрасту WCAG 2.1 для пар токенів обох тем (читає src/styles/tokens.css).
Запуск: python3 scripts/contrast.py > contrast.md"""
import re, pathlib
css = (pathlib.Path(__file__).parent.parent / 'src/styles/tokens.css').read_text()
prim = dict(re.findall(r'--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})', css.split('/* ---------- Typography')[0]))
def block(sel):
    i = css.index(sel); return css[i:css.index('}', i)]
def tok(b):
    d = {}
    for k, v in re.findall(r'--([a-z0-9-]+):\s*([^;]+);', b):
        v = v.strip(); m = re.match(r'var\(--([a-z0-9-]+)\)', v)
        d[k] = prim.get(m.group(1), v) if m else v
    return d
dark = tok(block(":root,\n[data-theme='dark']")); light = tok(block("[data-theme='light'] {"))
def hexof(rgb): return '#' + ''.join('%02x' % round(v) for v in rgb)
def blend(v, base):
    # напівпрозорий колір (rgba) змішується з опорним непрозорим фоном
    v = v.strip()
    if v.startswith('rgba'):
        r, g, b, a = [float(x) for x in re.findall(r'[\d.]+', v)]
        bb = [int(base[i:i+2], 16) for i in (1, 3, 5)]
        return hexof([a * c + (1 - a) * s for c, s in zip((r, g, b), bb)])
    return v
def flatten(theme):
    out = dict(theme)
    bg = out['bg']
    for k in ('surface', 'surface-2', 'surface-3', 'border-strong'): out[k] = blend(out[k], bg)
    for k in out:
        if k.endswith('-soft') or k.startswith('accent-soft'): out[k] = blend(out[k], out['surface'])
    return out
dark, light = flatten(dark), flatten(light)
def lum(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    f = lambda x: x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4
    r, g, b = map(f, c); return .2126 * r + .7152 * g + .0722 * b
def cr(a, b):
    x, y = sorted([lum(a), lum(b)], reverse=True); return (x + .05) / (y + .05)
P = [('text','bg','Основний текст / фон сторінки','t'),('text','surface','Основний текст / картка','t'),('text-2','surface','Другорядний текст / картка','t'),('text-3','surface-2','Плейсхолдер / поле вводу','t'),('text-3','bg','Підписи (caption) / фон','t'),('accent-text','surface','Посилання / картка','t'),('accent-text','bg','Посилання / фон','t'),('on-accent','accent','Текст основної кнопки','t'),('on-accent','accent-hover','Основна кнопка: hover','t'),('on-accent','accent-pressed','Основна кнопка: pressed','t'),('on-danger','danger-fill','Кнопка небезпечної дії','t'),('success','surface','Текст успіху','t'),('warning','surface','Текст попередження','t'),('error','surface','Текст помилки','t'),('info','surface','Інформаційний текст','t'),('secondary','surface','Вторинний акцент (ранг)','t'),('success','success-soft','Тег успіху на тонованому фоні','t'),('error','error-soft','Тег помилки на тонованому фоні','t'),('warning','warning-soft','Тег попередження на тонованому фоні','t'),('accent-text','accent-soft','Тег «Рейтингова» / активний чіп','t'),('border-strong','surface-2','Межа поля вводу','u'),('focus','bg','Кільце фокусу','u'),('star','surface','Іконка зірки рейтингу','u'),('accent-ui','surface','Сегменти шкали збігу, розклад, перемикач','u')]
print('| Пара (текст / фон) | Де використовується | Норма | Light | Dark | Результат |')
print('|---|---|---|---|---|---|')
for a, b, w, t in P:
    n = 3 if t == 'u' else 4.5
    l = cr(light[a], light[b])
    bg = dark[b]
    d = cr(dark[a], bg)
    print(f"| `{a}` / `{b}` | {w} | {'3:1 (UI)' if t == 'u' else '4.5:1'} | {light[a].upper()} / {light[b].upper()} — **{l:.2f}** | {dark[a].upper()} / {bg.upper()} — **{d:.2f}** | {'✅ AA' if min(l, d) >= n else '❌ не проходить'} |")
