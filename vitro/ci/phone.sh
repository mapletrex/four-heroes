# bash ci/phone.sh 1.1 : puts the newest built app under its own name next to the helpers (a phone that already has "Vitro.msix" would call it "Vitro.msix 2", and the Xbox does not take that) and links it on the page
set -e; V=$1; N=Vitro-$(echo $V | tr -d .).msix; cd /home/claude/four-heroes; git fetch -q origin +vitro-out:refs/remotes/origin/vitro-out +helpers:refs/remotes/origin/helpers
B=$(git rev-parse origin/vitro-out:Vitro.msix); T=$( (git ls-tree origin/helpers | grep -v 'Vitro-'; printf "100644 blob $B\t$N\n") | git mktree); C=$(git commit-tree $T -p origin/helpers -m "Vitro $V for phones"); git push -q origin $C:refs/heads/helpers 2>/dev/null
python3 -I - $V $N $(git cat-file -s $B) <<'P'
import re,sys
V,N,S=sys.argv[1:]; p='/home/claude/vitro/page/index.html'; s=open(p).read()
s,n=re.subn(r'<a class="f" href="[^"]*"><b>The app[^<]*</b><span>[^<]*</span><i>[^<]*</i></a>',f'<a class="f" href="https://github.com/mapletrex/four-heroes/raw/helpers/{N}"><b>The app, version {V}</b><span>{N}</span><i>{int(S)/1048576:.1f} MB</i></a>',s); assert n==1
open(p,'w').write(s); open('/home/claude/four-heroes/vitro/index.html','w').write(s)
P
git add vitro/index.html; git commit -qm "Vitro page: version $V"; git push -q 2>/dev/null; a=$(curl -sL -m 60 https://github.com/mapletrex/four-heroes/raw/helpers/$N | sha256sum | cut -c1-16); b=$(git cat-file blob $B | sha256sum | cut -c1-16); [ $a = $b ] && echo "$N ok" || echo "$N DIFFERENT"
