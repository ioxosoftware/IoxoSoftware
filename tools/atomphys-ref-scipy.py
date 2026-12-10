#!/usr/bin/env python3
"""Independent solution of the scalar-relativistic radial equation, for tests/atomphys-accuracy.js.

The solver integrates the Koelling-Harmon equation as two first-order equations with its own Adams-Moulton
stepper.  Here the same physics is solved a different way: the single second-order equation

    P'' - (M'/M) (P' - P/r) = [ l(l+1)/r^2 + 2 M (V - E) ] P,     M = 1 + (E - V)/(2 c^2),  M' = -V'/(2 c^2)

(Koelling and Harmon, J. Phys. C 10, 3107 (1977), in the form used by most atomic codes) is integrated with
SciPy's adaptive DOP853 Runge-Kutta to a relative tolerance of 1e-12, outwards and inwards, and the energy is found
with Brent's method on the mismatch of the logarithmic derivative.  The potential V is the self-consistent
scalar-relativistic LDA potential of the atom, taken from the solver itself (node is called to produce it) and
stored in the output file, so the test can hand exactly the same potential back to solver.levelIn().

A second set ("tail") does the same for the treatment the page opens with: spin-polarised, scalar-relativistic, WITH the tail
correction of Latter (Phys. Rev. 99, 510 (1955)), in which the potential far from the atom is replaced by -(q+1)/r. PySCF and GPAW
have no such correction, so the levels the page shows in the orbital book are checked here instead: same potential (spin-up and
spin-down, stored in the file), independent integrator.

    pip install scipy
    python3 tools/atomphys-ref-scipy.py          # writes tests/atomphys-ref-scipy.json  (needs node)
    python3 tools/atomphys-ref-scipy.py --tail   # only (re)computes the "tail" set and keeps the rest of the file
"""
import json, os, subprocess, sys
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.integrate import solve_ivp
from scipy.optimize import brentq

here = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(here, '..', 'tests', 'atomphys-ref-scipy.json')
ATOMS = [10, 54, 79, 92, 118]
NODE = r'''
const S=require(process.argv[1])(); const out={c:S.C,atoms:[]};
for(const Z of JSON.parse(process.argv[2])){ const cfg=S.groundConfig(Z,0), r=S.solve(Z,cfg,[],{rel:true,latter:false,lda:true,keepV:true});
  const rr=[]; for(let i=0;i<r.N;i++) rr.push(r.r0*Math.exp(i*r.h));
  out.atoms.push({Z,r:rr,V:Array.from(r.V[0]),levels:r.orbs.map(o=>({n:o.n,l:o.l,hint:o.E}))}); }
console.log(JSON.stringify(out));
'''

TAIL_ATOMS = [2, 11, 26, 79]
NODE_TAIL = r'''
const S=require(process.argv[1])(); const out={c:S.C,atoms:[]};
for(const Z of JSON.parse(process.argv[2])){ const cfg=S.groundConfig(Z,0), r=S.solve(Z,cfg,[],{spin:true,rel:true,keepV:true});     // the page's default treatment: the tail correction is on
  const rr=[]; for(let i=0;i<r.N;i++) rr.push(r.r0*Math.exp(i*r.h));
  for(const s of [0,1]) out.atoms.push({Z,spin:s?'down':'up',r:rr,V:Array.from(r.V[s]),levels:r.orbs.filter(o=>o.s===s&&!o.virtual&&o.occ>0).map(o=>({n:o.n,l:o.l,hint:o.E}))}); }
console.log(JSON.stringify(out));
'''

def level(r, V, Z, c, n, l, hint):
    x = np.log(r); rV = CubicSpline(x, r*V)
    Vf = lambda rr: rV(np.log(rr))/rr
    dVf = lambda rr: (rV(np.log(rr), 1) - rV(np.log(rr)))/rr**2
    def rhs(rr, y, E):
        P, dP = y; v = Vf(rr); M = 1 + (E - v)/(2*c*c); dM = -dVf(rr)/(2*c*c)
        return [dP, (dM/M)*(dP - P/rr) + (l*(l + 1)/rr**2 + 2*M*(v - E))*P]
    gam = np.sqrt(l*(l + 1) + 1 - (Z/c)**2); r0 = r[0]
    def ends(E):
        # outer turning point and a far point where the wave has decayed by exp(-40)
        w = l*(l + 1)/(2*r*r) + V - E; i = len(r) - 1
        while w[i] > 0: i -= 1
        rt = r[i]; S = 0.0; j = i + 1
        while j < len(r) - 1 and S < 40: S += np.sqrt(max(0.0, 2*w[j]))*(r[j + 1] - r[j]); j += 1
        return rt, r[j]
    def shoot(E, full=False):
        rt, rf = ends(E)
        so = solve_ivp(rhs, [r0, rt], [1.0, gam/r0], args=(E,), method='DOP853', rtol=1e-12, atol=0, dense_output=full)
        kap = np.sqrt(2*(l*(l + 1)/(2*rf*rf) + Vf(rf) - E))
        si = solve_ivp(rhs, [rf, rt], [1.0, -kap], args=(E,), method='DOP853', rtol=1e-12, atol=0, dense_output=full)
        if full: return so, si, rt, rf
        return so.y[1, -1]/so.y[0, -1] - si.y[1, -1]/si.y[0, -1]
    d = 2e-4*max(1.0, abs(hint))          # the solver's value is used only to choose the search window
    E = brentq(shoot, hint - d, hint + d, xtol=1e-14*max(1.0, abs(hint)), rtol=1e-15)
    so, si, rt, rf = shoot(E, True)
    xs = np.exp(np.linspace(np.log(r0), np.log(rt), 20001)); P = so.sol(xs)[0]
    nodes = int(np.sum(P[:-1]*P[1:] < 0))
    return E, nodes

def tail_set():
    raw = subprocess.run(['node', '-e', NODE_TAIL, os.path.join(here, '..', 'solver.js'), json.dumps(TAIL_ATOMS)], capture_output=True, text=True, check=True).stdout
    src = json.loads(raw); c = src['c']; out = []
    for a in src['atoms']:
        r = np.array(a['r']); V = np.array(a['V']); levels = []
        for lv in a['levels']:
            E, nodes = level(r, V, a['Z'], c, lv['n'], lv['l'], lv['hint'])
            assert nodes == lv['n'] - lv['l'] - 1, (a['Z'], lv, nodes)
            levels.append({'n': lv['n'], 'l': lv['l'], 'E': E}); print('tail', a['Z'], a['spin'], lv['n'], lv['l'], E, E - lv['hint'], flush=True)
        out.append({'Z': a['Z'], 'spin': a['spin'], 'V': a['V'], 'levels': levels})
    return out


if __name__ == '__main__':
    if '--tail' in sys.argv:
        data = json.load(open(OUT)); data['tail'] = tail_set()
        data['about_tail'] = 'the same for the spin-up and spin-down potentials of the page\'s default treatment (spin-polarised, scalar-relativistic, Latter tail correction on)'
        json.dump(data, open(OUT, 'w')); sys.exit(0)
    raw = subprocess.run(['node', '-e', NODE, os.path.join(here, '..', 'solver.js'), json.dumps(ATOMS)], capture_output=True, text=True, check=True).stdout
    src = json.loads(raw); c = src['c']
    data = {'about': 'SciPy DOP853 solution of the second-order Koelling-Harmon equation in the stored potentials; generated by tools/atomphys-ref-scipy.py; hartree, bohr', 'c': c, 'atoms': []}
    for a in src['atoms']:
        r = np.array(a['r']); V = np.array(a['V']); levels = []
        for lv in a['levels']:
            E, nodes = level(r, V, a['Z'], c, lv['n'], lv['l'], lv['hint'])
            assert nodes == lv['n'] - lv['l'] - 1, (a['Z'], lv, nodes)
            levels.append({'n': lv['n'], 'l': lv['l'], 'E': E}); print(a['Z'], lv['n'], lv['l'], E, E - lv['hint'], flush=True)
        data['atoms'].append({'Z': a['Z'], 'V': a['V'], 'levels': levels})
    data['tail'] = tail_set()
    data['about_tail'] = 'the same for the spin-up and spin-down potentials of the page\'s default treatment (spin-polarised, scalar-relativistic, Latter tail correction on)'
    json.dump(data, open(OUT, 'w'))
