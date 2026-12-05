"""Writes registry.json from upstream's, for the items named on the command line, in order.

  UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/registry.py $(python3 scripts/upstream/items.py)

Upstream items keep their fields; files point at our ports; dependencies map one to one
(see DEPMAP); own registryDependencies are added from each file's `#lib/...` imports.
"""
import json, os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UP=os.path.join(os.environ.get('UPSTREAM_DIR') or sys.exit('set UPSTREAM_DIR to a fluid-functionalism checkout at the sha in .upstream/state.json'),'registry.json')
OUT=os.path.join(ROOT,'registry.json')
up={i['name']:i for i in json.load(open(UP))['items']}

DEPMAP={'lucide-react':'@lucide/svelte','@base-ui/react@^1.9.0':'@mattpilott/base-ui-svelte@^0.1.0',
        # Icon packs: each library's Svelte 5 package.
        '@tabler/icons-react':'@tabler/icons-svelte-runes','@phosphor-icons/react':'phosphor-svelte',
        '@hugeicons/react':'@hugeicons/svelte',
        # DayPicker has no Svelte release: the `day-picker` item is our port of it, and brings
        # DayPicker's own dependencies (date-fns, @date-fns/tz).
        '@daypicker/react@~10.0.2':None,
        # TanStack Table's framework-free core; data-table's create-table.svelte.ts is the adapter
        # in place of useReactTable.
        '@tanstack/react-table@^8.21.3':'@tanstack/table-core@^8.21.3'}
SITE='https://fluidfunctionalismsvelte.com'
DOCS_LINKS=(('https://www.fluidfunctionalism.com',SITE),
            ('https://github.com/mickadesign/fluid-functionalism/blob/main/skills/fluid-functionalism/references/craft.md',
             'https://github.com/kitto/fluid-functionalism-svelte/blob/main/skills/fluid-functionalism-svelte/references/craft.md'))
def block_files(name):
    """A block's port is one folder, registry/blocks/<name>/, installed at components/<name>/.
    Upstream groups several blocks' files under components/sidebar-app/; one folder per item
    keeps each item's index.ts its own. A `+page.svelte` is the block's page, installed at the
    route upstream's page target names (app/<route>/page.tsx -> <route>/+page.svelte, which
    shadcn-svelte writes under the app's routes folder)."""
    folder=os.path.join(ROOT,'registry','blocks',name)
    if not os.path.isdir(folder): raise SystemExit(f'missing port for block {name}')
    pages=[f['target'] for f in up[name].get('files',[]) if f['type']=='registry:page']
    out=[]
    for fn in sorted(os.listdir(folder)):
        if fn.endswith('.test.ts'): continue
        rel=os.path.relpath(os.path.join(folder,fn),ROOT)
        if fn=='+page.svelte':
            route=os.path.dirname(pages[0]).removeprefix('app/')
            out.append({'path':rel,'type':'registry:page','target':f'{route}/+page.svelte'})
        else:
            out.append({'path':rel,'type':'registry:component','target':f'{name}/{fn}'})
    return out

def files_for(name):
    """Svelte files for an upstream item: walk the folder or single file we wrote."""
    if up[name].get('type')=='registry:block': return block_files(name)
    out=[]
    for f in up[name].get('files',[]):
        p=f['path']; t=f['type']
        if t=='registry:component': t='registry:ui'  # imported from components/ui upstream too
        stem,ext=os.path.splitext(p)
        base=os.path.basename(stem)
        folder=os.path.join(ROOT,stem)
        if os.path.isdir(folder):
            kind=p.split('/')[1]  # default / base
            for fn in sorted(os.listdir(folder)):
                if fn.endswith('.test.ts'): continue
                rel=os.path.relpath(os.path.join(folder,fn),ROOT)
                out.append({'path':rel,'type':t,'target':f'{base}/{fn}'})
        else:
            for cand in (stem+'.ts', stem+'.svelte.ts', stem+'.svelte'):
                if os.path.exists(os.path.join(ROOT,cand)):
                    out.append({'path':cand,'type':t,'target':os.path.basename(cand)})
                    break
            else:
                raise SystemExit(f'missing port for {p}')
    return out

def translate(name, extra_deps=(), extra_reg=()):
    i=dict(up[name])
    if 'files' in i: i['files']=files_for(name)
    if 'dependencies' in i:
        i['dependencies']=[DEPMAP.get(d,d) for d in i['dependencies'] if DEPMAP.get(d,d) is not None]
    if extra_reg:
        i['registryDependencies']=list(i.get('registryDependencies',[]))+list(extra_reg)
    # shadcn-svelte has no `registry:item`; a file-less CSS item installs as a theme.
    if i.get('type')=='registry:item' and not i.get('files'): i['type']='registry:theme'
    if 'description' in i:
        i['description']=i['description'].replace('React context','Svelte context')
    # Docs links point at this port's site and skill (SITE in src/lib/docs/install-brief.ts).
    if 'docs' in i:
        for old,new in DOCS_LINKS: i['docs']=i['docs'].replace(old,new)
    return i

names=sys.argv[1:]
items=[]
for n in names:
    if n=='motion':
        items.append({'name':'motion','type':'registry:lib','title':'Motion adapter','description':'Svelte-only: drives the vanilla motion engine from attachments and out: transitions, standing in for motion/react. Same engine and spring tokens as upstream.','dependencies':['motion'],'files':[{'path':'registry/default/lib/motion/index.ts','type':'registry:lib','target':'motion/index.ts'},{'path':'registry/default/lib/motion/motion-config.svelte','type':'registry:lib','target':'motion/motion-config.svelte'},{'path':'registry/default/lib/motion/motion.svelte.ts','type':'registry:lib','target':'motion/motion.svelte.ts'}],'categories':['lib'],'registryDependencies':[]})
        continue
    if n=='day-picker':
        folder=os.path.join(ROOT,'registry','default','lib','day-picker')
        files=[]
        for dirpath,_,names in sorted(os.walk(folder)):
            for fn in sorted(names):
                rel=os.path.relpath(os.path.join(dirpath,fn),ROOT)
                files.append({'path':rel,'type':'registry:lib','target':'day-picker/'+os.path.relpath(os.path.join(dirpath,fn),folder)})
        items.append({'name':'day-picker','type':'registry:lib','title':'DayPicker','description':'Svelte-only: a Svelte 5 port of DayPicker 10 (react-day-picker, MIT), which the Calendar is built on. DayPicker\'s date math, matchers, labels and formatters unchanged; its component and hooks in runes.','dependencies':['date-fns@^4.1.0','@date-fns/tz@^1.4.1'],'files':sorted(files,key=lambda f:f['path']),'categories':['lib'],'registryDependencies':[]})
        continue
    if n=='live':
        items.append({'name':'live','type':'registry:lib','title':'Live view','description':'Svelte-only helper: a hook result whose properties read the current value, so call sites keep upstream\'s shape.','files':[{'path':'registry/default/lib/live.ts','type':'registry:lib','target':'live.ts'}],'categories':['lib'],'registryDependencies':[]})
        continue
    extra=()
    if n in ('shape-context','size-context','icon-context'): extra=('live',)
    it=translate(n, extra_reg=extra)
    it.setdefault('registryDependencies',[]); it.setdefault('files',[])
    items.append(it)
# Imports that shadcn-svelte's default registry provides, by the item that installs them.
EXTERNAL={'components/ui/skeleton/index.js':'skeleton'}
# Own registry deps from the files' `#lib/...` imports, so an item installs what it imports.
import re
PREFIX={'registry:lib':'','registry:hook':'hooks/','registry:ui':'components/ui/','registry:component':'components/','registry:block':'components/'}
provides={}
for it in items:
    # Standard hover installs at fluid hover's paths; imports of those paths name fluid hover.
    if it['name'].endswith('-standard'): continue
    for f in it['files']:
        if f['type'] not in PREFIX: continue  # a page is never imported
        installed=PREFIX[f['type']]+f['target']
        stem=re.sub(r'(\.svelte)?\.ts$','',installed)
        provides[stem+'.js']=it['name']; provides[installed]=it['name']; provides[re.sub(r'\.ts$','.js',installed)]=it['name']
for it in items:
    deps=list(it['registryDependencies'])
    for f in it['files']:
        src=open(os.path.join(ROOT,f['path'])).read()
        for imp in re.findall(r"from '#lib/([^']+)'",src):
            owner=provides.get(imp)
            # shadcn-svelte's own items, named bare in registryDependencies as upstream names
            # shadcn's (data-table's `skeleton`).
            if owner is None and EXTERNAL.get(imp) in deps: continue
            if owner is None: raise SystemExit(f"{f['path']}: no item provides #lib/{imp}")
            # Upstream names the flavor-neutral item (`button`); ours is `button-base`, served as `button`.
            same=owner in deps or (owner.endswith('-base') and owner[:-5] in deps)
            # A standard twin's own files sit at its fluid twin's paths.
            twin=it['name'].endswith('-standard') and owner==it['name'][:-len('-standard')]
            if owner!=it['name'] and not same and not twin: deps.append(owner)
    it['registryDependencies']=deps
reg={'$schema':'https://shadcn-svelte.com/schema/registry.json','name':'fluid-functionalism-svelte','homepage':'https://github.com/kitto/fluid-functionalism-svelte',
     'aliases':{'lib':'#lib','utils':'#lib/utils','ui':'#lib/components/ui','hooks':'#lib/hooks','components':'#lib/components'},
     'items':items}
json.dump(reg,open(OUT,'w'),indent='\t',ensure_ascii=False)
open(OUT,'a').write('\n')
print(len(items),'items')
