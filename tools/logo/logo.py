# Draws src/ui/logo.svg from the letter shapes of Dela Gothic One (SIL OFL 1.1).
# usage: python3 tools/logo/logo.py <dir with the unpacked npm package @fontsource/dela-gothic-one>/files
import glob, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
FONTS = [TTFont(f) for f in sorted(glob.glob(sys.argv[1] + '/*-normal.woff2'))]
def row(text, x0, x1, y0, y1, gap, ids=None):
    """letters set edge to edge in a box, all the same height"""
    G = []
    for c in text:
        F = next(F for F in FONTS if ord(c) in F.getBestCmap()); gs = F.getGlyphSet(); g = gs[F.getBestCmap()[ord(c)]]; b = BoundsPen(gs); g.draw(b); G.append((gs, g, b.bounds))
    H = y1 - y0; w = [(b[2] - b[0]) * H / (b[3] - b[1]) for _, _, b in G]; k = (x1 - x0 - gap * (len(G) - 1)) / sum(w); x = x0; out = []
    for (gs, g, b), W in zip(G, w):
        p = SVGPathPen(gs, ntos=lambda v: ('%.1f' % v).rstrip('0').rstrip('.')); sy = H / (b[3] - b[1]); sx = W * k / (b[2] - b[0])
        g.draw(TransformPen(p, (sx, 0, 0, -sy, x - b[0] * sx, y0 + b[3] * sy))); out.append(f'<path d="{p.getCommands()}"/>'); x += W * k + gap
    print(text, 'stretched %.2f' % k); return ''.join(out)
W = 1000; hk = row('HK', 0, 560, 0, 300, 10); zh = row('香港', 574, W, 0, 300, 10); tr = row('TRIAD', 0, W, 316, 640, 10)
open('src/ui/logo.svg', 'w').write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 1024 664" id="mark" role="img" aria-label="HK TRIAD 香港"><defs><filter id="worn" x="-1%" y="-1%" width="102%" height="102%"><feTurbulence type="fractalNoise" baseFrequency=".09 .11" numOctaves="4" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -14 11.1" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter><g id="lt"><g class="l1">{hk}</g><g class="l2">{zh}</g><g class="l3">{tr}</g></g></defs><use href="#lt" x="9" y="9" fill="#0a0506"/><g fill="#dc1014" filter="url(#worn)"><use href="#lt"/></g></svg>''')
