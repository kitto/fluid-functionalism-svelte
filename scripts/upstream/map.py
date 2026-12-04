"""Writes .upstream/map.json: every upstream registry file, the Svelte files that port it, and status.

  UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/map.py
"""
import json,os,re,sys
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UP=os.path.join(os.environ.get('UPSTREAM_DIR') or sys.exit('set UPSTREAM_DIR to a fluid-functionalism checkout at the sha in .upstream/state.json'),'registry.json')
ours=json.load(open(f'{ROOT}/registry.json'))
SHA=json.load(open(f'{ROOT}/.upstream/state.json'))['sha']
by_up={}
for it in ours['items']:
    for f in it.get('files',[]):
        p=f['path']
        # map to upstream path
        parts=p.split('/')
        # registry/default/lib/shape-context/x -> registry/default/lib/shape-context.tsx|.ts
        by_up.setdefault(it['name'],[]).append(p)
HEADER=re.compile(r'Ported from mickadesign/fluid-functionalism (\S+) @ ([0-9a-f]{7,40})')
def same_sha(a,b): return a.startswith(b) or b.startswith(a)
def only_reexports(src):
    """A barrel (`export … from` lines and comments only) ports nothing, so it needs no header."""
    code=re.sub(r'/\*.*?\*/|//[^\n]*','',src,flags=re.S)
    stmts=[t.strip() for t in code.split(';') if t.strip()]
    return all(re.fullmatch(r'export\s+(type\s+)?(\*|\{[^}]*\})(\s+as\s+\w+)?\s+from\s+[\'"][^\'"]+[\'"]',t,re.S) for t in stmts)
def port_status(upstream_path,cands):
    """The sha comes from the ports' own headers, not the pin: a file is only `ported` once the
    port that names it says it matches the pinned commit."""
    if not cands: return {'status':'missing','sha':None}
    shas=set()
    for c in cands:
        src=open(f'{ROOT}/{c}',encoding='utf-8').read()
        named={sha for path,sha in HEADER.findall(src[:600]) if path==upstream_path}
        # Every file of the port but a barrel has to name this upstream file: one without a
        # header could be unported or stale behind a sibling that was brought up to date.
        if not named and not only_reexports(src): return {'status':'unverified','sha':None}
        shas|=named
    # Barrels alone port nothing either: no file names this upstream file.
    if not shas: return {'status':'unverified','sha':None}
    sha=max(shas,key=len)
    # Headers that disagree mean some files were re-ported and some were not.
    if not all(same_sha(a,sha) for a in shas):
        return {'status':'stale','sha':sorted(a for a in shas if not same_sha(a,SHA))[0]}
    return {'status':'ported' if same_sha(sha,SHA) else 'stale','sha':sha}
files={}
for it in json.load(open(UP))['items']:
    for f in it.get('files',[]):
        p=f['path']
        if p in files: continue
        stem=os.path.splitext(p)[0]
        if p.startswith('registry/radix/'):
            files[p]={'svelte':[], 'item':it['name'], 'status':'skipped', 'note':'Radix flavor is not ported'}
            continue
        cands=[]
        block=f'{ROOT}/registry/blocks/{it["name"]}'
        if it.get('type')=='registry:block' and os.path.isdir(block):
            # A block's port is its item's folder (see registry.py); a file belongs to the
            # upstream file its header names.
            for fn in sorted(os.listdir(block)):
                if fn.endswith('.test.ts'): continue
                rel=os.path.relpath(os.path.join(block,fn),ROOT)
                if any(path==p for path,_ in HEADER.findall(open(f'{ROOT}/{rel}',encoding='utf-8').read()[:600])):
                    cands.append(rel)
        elif os.path.isdir(f'{ROOT}/{stem}'):
            cands=sorted(os.path.relpath(os.path.join(dp,fn),ROOT) for dp,_,fns in os.walk(f'{ROOT}/{stem}') for fn in fns if not fn.endswith('.test.ts'))
        else:
            for ext in ('.ts','.svelte.ts','.svelte'):
                if os.path.exists(f'{ROOT}/{stem}{ext}'): cands=[stem+ext]; break
        files[p]={'svelte':cands,'item':it['name'],**port_status(p,cands)}
out={'$comment':'Upstream registry file -> Svelte file(s). status: missing | ported (its headers name the pinned sha) | stale (its headers name an older sha) | unverified (no header names this file) | skipped (out of sync scope). sha is the upstream commit the port matches, read from its headers.','files':dict(sorted(files.items()))}
json.dump(out,open(f'{ROOT}/.upstream/map.json','w'),indent='\t'); open(f'{ROOT}/.upstream/map.json','a').write('\n')
from collections import Counter
print(Counter(v['status'] for v in files.values()))
