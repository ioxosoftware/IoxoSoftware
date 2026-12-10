#!/usr/bin/env python3
"""Prints the element tables embedded at the top of io.js, taken from data shipped inside ASE (pip install ase).
   Symbols: IUPAC. Masses: Meija et al., Pure Appl. Chem. 88, 265 (2016) as shipped in ase.data.atomic_masses.
   Covalent radii: Cordero et al., Dalton Trans. 2008, 2832 as shipped in ase.data.covalent_radii (Z 1..96;
   ASE fills heavier elements with a 2.0 placeholder, which is written here as 0 = 'no published value').
   Run: python3 tools/io-make-tables.py   and paste the three lines into io.js (tests/io-test.js checks they match)."""
import json, sys
import ase, ase.data as d
sym = list(d.chemical_symbols[1:119])
mass = [round(float(x), 4) for x in d.atomic_masses[1:119]]
rad = [round(float(x), 2) if z <= 96 else 0 for z, x in enumerate(d.covalent_radii[1:119], 1)]
out = {"ase": ase.__version__, "sym": sym, "mass": mass, "rcov": rad}
if len(sys.argv) > 1 and sys.argv[1] == "--json":
    print(json.dumps(out))
else:
    print('  const SYM="' + " ".join(sym) + '".split(" ");')
    print("  const MASS=[" + ",".join(repr(x) for x in mass) + "];")
    print("  const RCOV=[" + ",".join(repr(x) for x in rad) + "];")
