# bash ci/sync.sh [test] "message": puts Vitro into the website's repo and pushes; GitHub builds the package. "test" = with the self test inside, page not published
set -e; V=/home/claude/vitro; R=/home/claude/four-heroes; T=0; if [ "$1" = test ]; then T=1; shift; fi
cd $V; python3 build.py; python3 - $T <<'P'
import os, shutil, sys, hashlib
V, R, T = '/home/claude/vitro/', '/home/claude/four-heroes/vitro/', sys.argv[1] == '1'
def mirror(a, b, skip=()):
    os.makedirs(b, exist_ok=True); want = {f for f in os.listdir(a) if f not in skip}
    for f in set(os.listdir(b)) - want - set(skip): shutil.rmtree(b + f) if os.path.isdir(b + f) else os.remove(b + f)
    for f in want: mirror(a + f + '/', b + f + '/') if os.path.isdir(a + f) else shutil.copy(a + f, b + f)
mirror(V + 'app/Vitro/', R + 'Vitro/', ('Site', 'bin', 'obj')); mirror(V + 'web/', R + 'web/'); shutil.copy(V + 'build.py', R); mirror(V + 'ci/', R + 'ci/', ('site', 'selftest.js'))
if os.path.isdir(R + 'ci/site'): shutil.rmtree(R + 'ci/site')
if T:
    mirror(V + 'out/web/', R + 'ci/site/'); shutil.copy(V + 'ci/selftest.js', R + 'ci/site/'); open(R + 'ci/site/files.txt', 'a').write(hashlib.sha256(open(V + 'ci/selftest.js', 'rb').read()).hexdigest() + ' selftest.js\n')
else:
    mirror(V + 'out/web/', R + 'app/'); [shutil.copy(V + 'page/' + f, R + f) for f in os.listdir(V + 'page')]
shutil.copy(V + 'ci/vitro.yml', '/home/claude/four-heroes/.github/workflows/vitro.yml')
P
cd $R; git add -A vitro .github; git commit -qm "${1:-Vitro}" || true; git push -q 2>&1 | tail -3; git log --oneline | head -1
