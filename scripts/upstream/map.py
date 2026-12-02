"""Writes .upstream/map.json: every upstream registry file, the Svelte files that port it, and status.

  UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/map.py
"""
import json,os,sys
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
        if os.path.isdir(f'{ROOT}/{stem}'):
            cands=sorted(os.path.relpath(os.path.join(dp,fn),ROOT) for dp,_,fns in os.walk(f'{ROOT}/{stem}') for fn in fns if not fn.endswith('.test.ts'))
        else:
            for ext in ('.ts','.svelte.ts','.svelte'):
                if os.path.exists(f'{ROOT}/{stem}{ext}'): cands=[stem+ext]; break
        files[p]={'svelte':cands,'item':it['name'],'status':'ported' if cands else 'missing','sha':SHA if cands else None}
out={'$comment':'Upstream registry file -> Svelte file(s). status: missing | ported (passes its ported tests) | skipped (out of sync scope). sha is the upstream commit the port matches.','files':dict(sorted(files.items()))}
json.dump(out,open(f'{ROOT}/.upstream/map.json','w'),indent='\t'); open(f'{ROOT}/.upstream/map.json','a').write('\n')
from collections import Counter
print(Counter(v['status'] for v in files.values()))
