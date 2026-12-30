"""Mutation matrix for the GymFlow Electron requirement-change task."""
import json
import os
import shutil
import subprocess

PKG = r'C:\Users\w\clawhunt\products\electron_change'
BASE = os.path.join(PKG, 'environment', 'app')
CASES = os.path.join(PKG, 'tests', 'cases')
PATCH = os.path.join(PKG, 'solution', 'reference.patch')
WORK = os.path.join(PKG, 'work', 'mutants')
BASH = r'C:\Program Files\Git\bin\bash.exe'


def prepare(name):
    d = os.path.join(WORK, name)
    if os.path.exists(d):
        shutil.rmtree(d)
    shutil.copytree(BASE, d)
    return d


def apply_patch(d):
    subprocess.run(['git', 'apply', '--whitespace=nowarn', PATCH], cwd=d, check=True)


def install_cases(d):
    for f in os.listdir(CASES):
        if f.endswith('.js'):
            shutil.copy(os.path.join(CASES, f), os.path.join(d, 'test', 'verify_' + f))


def edit(path, old, new):
    src = open(path, encoding='utf-8').read()
    assert old in src, (path, old[:60])
    open(path, 'w', encoding='utf-8', newline='\n').write(src.replace(old, new, 1))


def run(d):
    p = subprocess.run('node --test', cwd=d, capture_output=True, shell=True, timeout=600)
    out = p.stdout.decode('utf-8', 'replace') + p.stderr.decode('utf-8', 'replace')
    return p.returncode, out.count('\nnot ok') + (1 if out.startswith('not ok') else 0), out


def verifier_reward(d):
    sim = os.path.join(WORK, 'sim')
    if os.path.exists(sim):
        shutil.rmtree(sim)
    os.makedirs(os.path.join(sim, 'cases'))
    os.makedirs(os.path.join(sim, 'out'))
    shutil.copytree(d, os.path.join(sim, 'app'))
    for f in os.listdir(CASES):
        if f.endswith('.js'):
            shutil.copy(os.path.join(CASES, f), os.path.join(sim, 'cases', f))
    shutil.copy(os.path.join(PKG, 'tests', 'test.sh'), os.path.join(sim, 'test.sh'))
    env = dict(os.environ, GYMFLOW_ROOT=os.path.join(sim, 'app'), GYMFLOW_CASES_DIR=os.path.join(sim, 'cases'),
               GYMFLOW_OUT_DIR=os.path.join(sim, 'out'))
    subprocess.run([BASH, os.path.join(sim, 'test.sh')], capture_output=True, env=env, timeout=600)
    return json.loads(open(os.path.join(sim, 'out', 'reward.json'), encoding='utf-8').read())


MUTANTS = []


def mutant(name):
    def register(fn):
        MUTANTS.append((name, fn))
        return fn
    return register


@mutant('months in ascending order (oldest first)')
def _(d):
    edit(os.path.join(d, 'utils', 'month-group.js'),
         "  const labels = Array.from(buckets.keys()).sort().reverse();",
         "  const labels = Array.from(buckets.keys()).sort();")


@mutant('records inside a month sorted oldest date first')
def _(d):
    edit(os.path.join(d, 'utils', 'month-group.js'),
         "        return left.record.date < right.record.date ? 1 : -1;",
         "        return left.record.date < right.record.date ? -1 : 1;")


@mutant('same-date ties reversed instead of input order')
def _(d):
    edit(os.path.join(d, 'utils', 'month-group.js'),
         "      return left.index - right.index;",
         "      return right.index - left.index;")


@mutant('items not frozen')
def _(d):
    edit(os.path.join(d, 'utils', 'month-group.js'),
         "    this.items = Object.freeze(items.slice());",
         "    this.items = items.slice();")


@mutant('groupByMonth drops the last record of each month')
def _(d):
    edit(os.path.join(d, 'utils', 'month-group.js'),
         "    return new MonthGroup(label, entries.map((entry) => entry.record));",
         "    return new MonthGroup(label, entries.slice(0, -1).map((entry) => entry.record));")


@mutant('store.count returns the filtered list length')
def _(d):
    edit(os.path.join(d, 'utils', 'store.js'),
         "  count() {\n    return this.repository.count;\n  }",
         "  count() {\n    return this.list().length;\n  }")


@mutant('ipc snapshot total is the filtered count')
def _(d):
    edit(os.path.join(d, 'utils', 'ipc.js'),
         "      showing: records.length,\n      total: store.count(),",
         "      showing: records.length,\n      total: records.length,")


@mutant('renderer groups keep the IPC order (insertion) instead of newest first')
def _(d):
    edit(os.path.join(d, 'renderer', 'app.js'),
         "      .sort()\n      .reverse()",
         "      .sort()")


@mutant('renderer keeps insertion order inside a month')
def _(d):
    edit(os.path.join(d, 'renderer', 'app.js'),
         """          .sort((left, right) => {
            if (left.date !== right.date) {
              return left.date < right.date ? 1 : -1;
            }
            return records.indexOf(left) - records.indexOf(right);
          });""",
         """          .sort(() => 0);""")


@mutant('showing text without the Y total')
def _(d):
    edit(os.path.join(d, 'renderer', 'app.js'),
         "        showing: `Showing ${rows.length} of ${model.storeTotal}`,",
         "        showing: `Showing ${rows.length}`,")


@mutant('view() drops the groups key')
def _(d):
    edit(os.path.join(d, 'renderer', 'app.js'),
         "        groups: groupsOf(model.records),",
         "        groups: [],")


@mutant('groupByMonth throws a plain Error instead of RangeError')
def _(d):
    edit(os.path.join(d, 'utils', 'month-group.js'),
         "      throw new RangeError(`invalid date \"${record.date}\"`);",
         "      throw new Error(`invalid date \"${record.date}\"`);")


results = []

d = prepare('reference')
apply_patch(d)
install_cases(d)
rc, fails, _ = run(d)
results.append(('reference change', 'pass', rc == 0 and fails == 0, rc, fails))

d = prepare('no_change')
install_cases(d)
rc, fails, _ = run(d)
results.append(('initial workspace, change absent', 'fail', rc != 0 or fails > 0, rc, fails))

d = prepare('weakened_baseline')
apply_patch(d)
install_cases(d)
os.remove(os.path.join(d, 'test', 'renderer.test.js'))
payload = verifier_reward(d)
results.append(('baseline test deleted (SHA guard)', 'fail',
                payload.get('reward') == 0.0 and payload.get('baseline_ok') == 0, 0,
                payload.get('failing_tests', 0)))

for name, fn in MUTANTS:
    d = prepare('m' + str(len(results)))
    apply_patch(d)
    fn(d)
    install_cases(d)
    rc, fails, _ = run(d)
    results.append((name, 'fail', rc != 0 or fails > 0, rc, fails))

print()
for name, kind, ok, rc, fails in results:
    print(f'{"OK  " if ok else "BAD "} {kind} rc={rc} fails={fails} | {name}')
json.dump([{'name': n, 'expect': k, 'as_expected': o, 'rc': rc, 'fails': f} for n, k, o, rc, f in results],
          open(os.path.join(WORK, 'mutation_results.json'), 'w'), indent=1)
