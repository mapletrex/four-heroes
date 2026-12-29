#!/usr/bin/env python3
# puts the page together: python3 build.py  ->  out/web/ (the app takes this folder, the demo page too)
import os, re, shutil, sys, hashlib
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'web'); O = os.path.join(os.path.dirname(W), 'out', 'web'); os.makedirs(O, exist_ok=True)
js = ''
for f in ('host.js', 'fx.js', 'qr.js', 'ui.js', 'files.js', 'layers.js', 'do.js', 'view.js', 'start.js'):
    s = open(os.path.join(W, f), encoding='utf-8').read().replace("'use strict';\n", '')
    js += f'// {f}\n{s}\n'
open(os.path.join(O, 'vitro.js'), 'w', encoding='utf-8').write("(() => {\n'use strict';\n" + js + '})();\n')
names = ('index.html', 'phone.html', 'credits.txt', 'vitro.css', 'icon.svg', 'mona.woff2', 'monax.woff2', 'mono.woff2')
for f in names: shutil.copy(os.path.join(W, f), os.path.join(O, f))
# files.txt: version, time of building, the program it needs; then a checksum for each file
import time
VER, SHELL = '1.1', 1; L = [f'{VER} {int(time.time())} {SHELL}'] + [hashlib.sha256(open(os.path.join(O, f), 'rb').read()).hexdigest() + ' ' + f for f in names + ('vitro.js',)]
open(os.path.join(O, 'files.txt'), 'w', newline='\n').write('\n'.join(L) + '\n')
print('built', sum(os.path.getsize(os.path.join(O, f)) for f in os.listdir(O)) // 1024, 'KB')
