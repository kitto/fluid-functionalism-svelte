"""Monthly upstream sync: what changed upstream since the pin, and the mechanical part of a re-pin.

  UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/sync.py detect [--head REF] [--json F] [--body F]
  UPSTREAM_DIR=../fluid-functionalism python3 scripts/upstream/sync.py repin [--head REF]

detect lists every upstream file changed between the pinned sha (.upstream/state.json) and head
(default: the checkout's origin/main, else HEAD), sorts each into a unit kind and names our files
that port it, from their `Ported from mickadesign/fluid-functionalism <path> @ <sha>` headers.
It also lists changelog months and registry.json item/dependency changes in the range. With
GITHUB_OUTPUT set it writes `changed`, `head`, `title`. Exit code is 0 with or without changes.

repin moves the pin to head: state.json sha and month, the header sha of every port whose upstream
file did not change in the range, and fresh copies of upstream's changelog files and Google Fonts
catalog. Ports of changed files keep the old sha, so map.json shows them `stale` until ported.
The runbook is .upstream/SYNC.md.
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STATE = os.path.join(ROOT, '.upstream', 'state.json')
# A header names one or more upstream files, possibly over two comment lines:
#   Ported from mickadesign/fluid-functionalism app/docs/banner/page.tsx and confirmation-demo.tsx @ <sha>
HEADER = re.compile(r'Ported from mickadesign/fluid-functionalism ((?:(?!Ported from).)*?) @ ([0-9a-f]{7,40})', re.S)
PATH = re.compile(r'[\w.@/-]+\.(?:tsx?|mjs|js|md|css|json)\b')


def header_paths(text):
    """The upstream paths a header names. A bare file name sits in the first path's folder."""
    paths = PATH.findall(text)
    base = os.path.dirname(paths[0]) if paths else ''
    return [p if '/' in p or not base else f'{base}/{p}' for p in paths]
FLAVORS = ('registry/default/', 'registry/base/', 'registry/blocks/', 'registry/standard/')
# Copied as is on every sync (upstream path -> ours).
COPIED = {'lib/docs/google-fonts.json': 'src/lib/docs/google-fonts.json'}
CHANGELOG = re.compile(r'^content/changelog/(\d{4}-\d{2})\.md$')

# Unit kinds, in the order a port works through them (libs and hooks before what imports them).
KINDS = [
    ('changelog', 'Copied by `repin`'),
    ('copied', 'Copied by `repin`'),
    ('registry', 'Re-run `scripts/upstream/registry.py` and `map.py`'),
    ('component', 'Port, tests first'),
    ('test', 'Port'),
    ('site', 'Port (docs site)'),
    ('skill', 'Port into skills/fluid-functionalism-svelte'),
    ('radix', 'Skipped: Radix flavor is not ported'),
    ('generated', 'Skipped: upstream build output, ours is generated'),
    ('other', 'Review: tooling, CI or config, port only if it changes what we ship'),
]


def die(msg):
    sys.exit(f'sync: {msg}')


def up_dir():
    d = os.environ.get('UPSTREAM_DIR') or die('set UPSTREAM_DIR to a fluid-functionalism checkout')
    if not os.path.isdir(os.path.join(d, '.git')):
        die(f'{d} is not a git checkout')
    return d


def git(*args, ok=False):
    r = subprocess.run(['git', '-C', up_dir(), *args], capture_output=True, text=True)
    if r.returncode and not ok:
        die(f'git {" ".join(args)}: {r.stderr.strip()}')
    return r.stdout if not r.returncode else None


def resolve(ref):
    out = git('rev-parse', '--verify', '--quiet', f'{ref}^{{commit}}', ok=True)
    return out.strip() if out else None


def head_ref(arg):
    if arg:
        return resolve(arg) or die(f'unknown ref {arg}')
    return resolve('origin/main') or resolve('HEAD')


def state():
    return json.load(open(STATE))


def kind_of(path):
    if CHANGELOG.match(path):
        return 'changelog'
    if path in COPIED:
        return 'copied'
    if path == 'registry.json':
        return 'registry'
    if path.startswith('registry/radix/'):
        return 'radix'
    if path.startswith(FLAVORS) or path.startswith('registry/'):
        return 'component'
    if path.startswith('public/r/') or '.generated.' in path:
        return 'generated'
    if path.startswith('tests/'):
        return 'test'
    if path.startswith(('app/', 'lib/', 'content/', 'public/')):
        return 'site'
    if path.startswith('skills/'):
        return 'skill'
    return 'other'


def tracked():
    out = subprocess.run(['git', '-C', ROOT, 'ls-files', '-z'], capture_output=True, text=True, check=True).stdout
    return [p for p in out.split('\0') if p and not p.startswith(('node_modules/', 'static/r/'))]


def header_index():
    """upstream path -> {our path: sha} from the first 2000 characters of every tracked text file."""
    idx = {}
    for p in tracked():
        try:
            with open(os.path.join(ROOT, p), encoding='utf-8') as f:
                head = f.read(2000)
        except (UnicodeDecodeError, IsADirectoryError, FileNotFoundError):
            continue
        for text, sha in HEADER.findall(head):
            for up in header_paths(text):
                idx.setdefault(up, {})[p] = sha
    return idx


def changes(base, head):
    out = git('diff', '--name-status', '-M', '--no-color', base, head)
    rows = []
    for line in out.splitlines():
        parts = line.split('\t')
        st = parts[0][0]
        if st == 'R':
            rows.append({'status': 'R', 'path': parts[2], 'from': parts[1]})
        else:
            rows.append({'status': st, 'path': parts[1]})
    return rows


def numstat(base, head):
    out = git('diff', '--numstat', '-M', base, head)
    n = {}
    for line in out.splitlines():
        a, d, p = line.split('\t', 2)
        if ' => ' in p:
            p = re.sub(r'\{[^}]* => ([^}]*)\}', r'\1', p).replace('//', '/')
            p = p.split(' => ')[-1]
        n[p] = (int(a) if a != '-' else 0, int(d) if d != '-' else 0)
    return n


def registry_at(ref):
    src = git('show', f'{ref}:registry.json', ok=True)
    return {i['name']: i for i in json.loads(src)['items']} if src else {}


def registry_delta(base, head):
    a, b = registry_at(base), registry_at(head)
    out = []
    for name in sorted(set(a) | set(b)):
        if name not in a:
            out.append(f'new item `{name}`')
        elif name not in b:
            out.append(f'removed item `{name}`')
        else:
            for field in ('dependencies', 'registryDependencies'):
                x, y = set(a[name].get(field, [])), set(b[name].get(field, []))
                for d in sorted(y - x):
                    out.append(f'`{name}` {field} + `{d}`')
                for d in sorted(x - y):
                    out.append(f'`{name}` {field} - `{d}`')
    return out


def months(ref):
    out = git('ls-tree', '--name-only', f'{ref}:content/changelog', ok=True) or ''
    return sorted(m.group(1) for n in out.split() if (m := CHANGELOG.match(f'content/changelog/{n}')))


def detect(head_arg):
    st = state()
    base = resolve(st['sha']) or die(f"pinned sha {st['sha']} is not in the upstream checkout (history rewritten?)")
    head = head_ref(head_arg)
    if not head:
        die('no head ref')
    plan = {'base': base[:8], 'head': head[:8], 'upstream': st['upstream'], 'units': [], 'registry': [],
            'months': [], 'commits': 0}
    if base == head:
        return plan
    if git('merge-base', '--is-ancestor', base, head, ok=True) is None:
        die(f'pinned sha {base[:8]} is not an ancestor of {head[:8]}: upstream history changed, a person has to re-pin')
    plan['commits'] = int(git('rev-list', '--count', f'{base}..{head}').strip())
    if not plan['commits']:
        return plan
    idx = header_index()
    stats = numstat(base, head)
    for row in changes(base, head):
        p = row['path']
        ours = sorted(set(idx.get(p, {})) | set(idx.get(row.get('from', ''), {})))
        if row['status'] == 'A' and not ours and CHANGELOG.match(p):
            ours = [p]
        add, rm = stats.get(p, (0, 0))
        plan['units'].append({**row, 'kind': kind_of(p), 'ours': ours, 'added': add, 'removed': rm})
    order = [k for k, _ in KINDS]
    plan['units'].sort(key=lambda u: (order.index(u['kind']), u['path']))
    plan['registry'] = registry_delta(base, head)
    seen = set(months(base))
    plan['months'] = [m for m in months(head) if m not in seen]
    plan['month'] = (months(head) or [st.get('month')])[-1]
    return plan


def title(plan):
    when = f" ({', '.join(plan['months'])} changelog)" if plan['months'] else ''
    return f"Sync upstream {plan['base']}..{plan['head']}{when}"


def body(plan):
    url = plan['upstream'].rstrip('/')
    lines = [
        f"Upstream moved from `{plan['base']}` to `{plan['head']}`: {plan['commits']} commits, "
        f"[compare]({url}/compare/{plan['base']}...{plan['head']}).",
        '',
    ]
    if plan['months']:
        lines += ['New changelog months: ' + ', '.join(f'[{m}]({url}/blob/{plan["head"]}/content/changelog/{m}.md)' for m in plan['months']), '']
    if plan['registry']:
        lines += ['registry.json changes:', ''] + [f'- {r}' for r in plan['registry']] + ['']
    lines += ['Port it by following `.upstream/SYNC.md`.', '']
    labels = dict(KINDS)
    for kind, _ in KINDS:
        units = [u for u in plan['units'] if u['kind'] == kind]
        if not units:
            continue
        lines += [f'### {kind} ({len(units)})', '', labels[kind], '']
        for u in units:
            ours = ', '.join(f'`{o}`' for o in u['ours'][:6]) + (f' +{len(u["ours"]) - 6}' if len(u['ours']) > 6 else '')
            moved = f" (from `{u['from']}`)" if u['status'] == 'R' else ''
            box = '- [ ]' if kind not in ('radix', 'generated') else '-'
            lines.append(f"{box} {u['status']} `{u['path']}`{moved} +{u['added']}/-{u['removed']}"
                         + (f' → {ours}' if ours else (' → no port yet' if kind in ('component', 'test', 'site') else '')))
        lines.append('')
    return '\n'.join(lines)


def out(name, value):
    gh = os.environ.get('GITHUB_OUTPUT')
    if gh:
        with open(gh, 'a') as f:
            f.write(f'{name}={value}\n')


def cmd_detect(args):
    plan = detect(opt(args, '--head'))
    changed = bool(plan['units'])
    if (j := opt(args, '--json')):
        json.dump(plan, open(j, 'w'), indent='\t')
    if (b := opt(args, '--body')):
        open(b, 'w').write(body(plan) if changed else 'Upstream has not moved since the pin.\n')
    out('changed', 'true' if changed else 'false')
    out('head', plan['head'])
    out('title', title(plan))
    print(title(plan) if changed else f"Up to date at {plan['base']}")
    if changed:
        for u in plan['units']:
            print(f"  {u['kind']:<10} {u['status']} {u['path']}" + (f"  -> {len(u['ours'])} ports" if u['ours'] else ''))


def cmd_repin(args):
    plan = detect(opt(args, '--head'))
    if not plan['units']:
        print('nothing to re-pin')
        return
    st = state()
    old, new = st['sha'], plan['head']
    changed = {u['path'] for u in plan['units']} | {u['from'] for u in plan['units'] if 'from' in u}
    bumped = kept = 0
    for p in tracked():
        full = os.path.join(ROOT, p)
        try:
            src = open(full, encoding='utf-8').read()
        except (UnicodeDecodeError, IsADirectoryError, FileNotFoundError):
            continue
        head, rest = src[:2000], src[2000:]
        if not HEADER.search(head):
            continue

        def bump(m):
            nonlocal bumped, kept
            ups, sha = header_paths(m.group(1)), m.group(2)
            if not ups or any(u in changed for u in ups) or not (old.startswith(sha) or sha.startswith(old)):
                kept += 1
                return m.group(0)
            bumped += 1
            return m.group(0).replace(f'@ {sha}', f'@ {new}')

        new_head = HEADER.sub(bump, head)
        if new_head != head:
            open(full, 'w', encoding='utf-8').write(new_head + rest)
    copies = []
    for up, ours in COPIED.items():
        data = git('show', f'{new}:{up}', ok=True)
        if data is not None:
            open(os.path.join(ROOT, ours), 'w', encoding='utf-8').write(data)
            copies.append(ours)
    for m in months(new):
        data = git('show', f'{new}:content/changelog/{m}.md')
        copies.append(f'content/changelog/{m}.md')
        open(os.path.join(ROOT, copies[-1]), 'w', encoding='utf-8').write(data)
    # The copies are kept in our formatting, so only upstream's content shows in the diff.
    if subprocess.run(['pnpm', 'exec', 'oxfmt', *copies], cwd=ROOT, capture_output=True).returncode:
        print(f'oxfmt failed: run `pnpm exec oxfmt {" ".join(copies)}` after `pnpm install`')
    st['sha'], st['month'] = new, plan.get('month') or st.get('month')
    with open(STATE, 'w') as f:
        json.dump(st, f, indent='\t')
        f.write('\n')
    print(f'pin {old} -> {new}; {bumped} headers moved, {kept} left for porting; changelog and copies refreshed')


def opt(args, name):
    return args[args.index(name) + 1] if name in args and args.index(name) + 1 < len(args) else None


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    {'detect': cmd_detect, 'repin': cmd_repin}.get(cmd, lambda a: die('usage: sync.py detect|repin [--head REF]'))(sys.argv[2:])
