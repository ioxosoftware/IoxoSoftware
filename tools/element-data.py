#!/usr/bin/env python3
"""Measured element data in src/data.js, read from packages; nothing is typed in.

    pip install mendeleev nucleardatapy       # into a scratch virtual environment, never into this folder
    python3 tools/element-data.py            # rewrites the measured columns of ELD and the line "const ELX=..." in src/data.js
    python3 tools/element-data.py --check    # exits non-zero if src/data.js does not hold exactly these values

Sources (mendeleev 1.4.0, nucleardatapy 1.0.2):
  ELD column 2   covalent radius in pm, Cordero et al., Dalton Trans. 2008, 2832 (mendeleev covalent_radius_cordero),
                 Z 1 to 96; left empty for He, Ne, Ar, Kr, Xe and Rn (the page shows no covalent radius for the noble gases:
                 He, Ne and Ar form no stable compounds; Kr, Xe and Rn form a few, and whether Cordero's values for them rest
                 on measured bonds cannot be checked here), and for Z > 96 (none in the set)
  ELD column 3   measured first ionisation energy in eV (mendeleev ionenergies[1]), Z 1 to 103, three decimals;
                 empty from Z 104 on, where the package's values are predictions
  ELD column 0   standard atomic weight of Ge, Se, Mo and Yb (mendeleev atomic_weight; the other 114 already agree
                 with it within 0.006 u)
  ELD column 1   Pauling electronegativity of Xe (mendeleev en_pauling); left empty for Am to Lr (Z 95 to 103), where mendeleev
                 has none and the table the column came from (periodic-table npm 0.0.8) gave the same 1.3 for all nine, a
                 placeholder; Tb 1.1 as in pymatgen periodic_table.json, with which the column agrees everywhere else but Kr, Tl
                 and Rn (final review, December 2026)
  ELD column 6   melting points of Er and Bk in K (mendeleev melting_point, rounded to whole kelvin)
  ELX.A          mass number shown for each element: its most abundant natural isotope (mendeleev isotope abundances),
                 or, for an element with no natural isotope, its longest-lived isotope (mendeleev half-lives)
  ELX.lo, ELX.hi lightest and heaviest isotope known (mendeleev isotopes): the range the neutron-count entry accepts
  ELX.nat        1 if the element has a natural isotope with a measured abundance; 0 prints the mass number in brackets
  ELX.R          rms nuclear charge radius in fm of the default isotope, from I. Angeli and K. P. Marinova, At. Data Nucl.
                 Data Tables 99, 69 (2013) (nucleardatapy file data/nuclei/radch/2013-Angeli.csv), where it is listed
  ELX.ion        ionic radius in angstrom of the ions the page can show (charge -1 to +4) in six-fold coordination,
                 R. D. Shannon, Acta Cryst. A32, 751 (1976) (mendeleev ionic_radii, coordination VI; the high-spin
                 value where a high- and a low-spin value are both listed)
  ELX.noAnion    elements whose measured electron affinity in mendeleev is zero, negative or absent: their -1 ion is
                 refused ("ea<=0" or "none")
"""
import sys, json, re, csv, os, pathlib
from mendeleev import element
import nucleardatapy
ROOT=pathlib.Path(__file__).resolve().parent.parent; FILE=ROOT/'src'/'data.js'
dat=FILE.read_text(encoding='utf8')
m=re.search(r'const ELD=(\[.*?\]);\n',dat,re.S); ELD=json.loads(m.group(1))
ang={}
for row in csv.reader(open(os.path.join(os.path.dirname(nucleardatapy.__file__),'data','nuclei','radch','2013-Angeli.csv'))):
    try: ang[(int(row[0]),int(row[3]))]=float(row[4])
    except Exception: pass
Y=3.15576e7
U={'sec':1,'msec':1e-3,'usec':1e-6,'nsec':1e-9,'psec':1e-12,'asec':1e-18,'zsec':1e-21,'ysec':1e-24,'minute':60,'hour':3600,'day':86400,
   'year':Y,'kyear':Y*1e3,'Myear':Y*1e6,'Gyear':Y*1e9,'Tyear':Y*1e12,'Pyear':Y*1e15,'Eyear':Y*1e18,'Zyear':Y*1e21,'Yyear':Y*1e24}
NOBLE={2,10,18,36,54,86}
X={'A':[],'lo':[],'hi':[],'nat':[],'R':{},'ion':{},'noAnion':{}}
for Z in range(1,119):
    e=element(Z); row=ELD[Z-1]
    iso=e.isotopes; nat=[i for i in iso if i.abundance]
    if nat: A=max(nat,key=lambda i:i.abundance).mass_number
    else:   # an isotope with no half-life in the package is not counted as long-lived
        A=max(iso,key=lambda i:(float(i.half_life)*U[i.half_life_unit]) if i.half_life is not None and i.half_life_unit else -1).mass_number
    X['A'].append(A); X['lo'].append(min(i.mass_number for i in iso)); X['hi'].append(max(i.mass_number for i in iso)); X['nat'].append(1 if nat else 0)
    if (Z,A) in ang: X['R'][str(Z)]=ang[(Z,A)]
    for q in (-1,1,2,3,4):
        vi=[r for r in e.ionic_radii if r.charge==q and r.coordination=='VI']
        if vi:
            hs=[r for r in vi if r.spin=='HS']; r=(hs or vi)[0]
            X['ion'][f'{Z}_{q}']=round(r.ionic_radius/100,4)
    ea=e.electron_affinity
    if ea is None: X['noAnion'][str(Z)]='none'
    elif ea<=0: X['noAnion'][str(Z)]='ea<=0'
    # ELD columns
    row[2]=None if (Z in NOBLE or Z>96 or e.covalent_radius_cordero is None) else round(e.covalent_radius_cordero)
    row[3]=round(e.ionenergies[1],3) if Z<=103 and e.ionenergies.get(1) is not None else None
    if e.symbol in ('Ge','Se','Mo','Yb'): row[0]=e.atomic_weight
    if e.symbol=='Xe': row[1]=e.en_pauling
    if 95<=Z<=103: row[1]=None
    if e.symbol=='Tb': row[1]=1.1
    if e.symbol in ('Er','Bk'): row[6]=round(e.melting_point)
js=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'))
def num(v):   # numbers as JavaScript prints them, so the ELD line round-trips through tools/atom-modes-table.js unchanged
    if isinstance(v,float) and v==int(v) and abs(v)<1e15: return str(int(v))
    if isinstance(v,float):
        r=repr(v)
        if 'e-' in r:
            mant,ex=r.split('e-'); ex=int(ex); d=mant.replace('.','').lstrip('-'); r='0.'+'0'*(ex-1)+d
        return r
    return js(v)
eld='['+','.join('['+','.join(num(v) for v in r)+']' for r in ELD)+']'
new=dat[:m.start()]+'const ELD='+eld+';\n'+dat[m.end():]
new=new.replace('/* mass u, Pauling electronegativity, empirical radius pm, measured first ionization eV,','/* mass u, Pauling electronegativity, covalent radius pm (Cordero 2008), measured first ionization eV (mendeleev),')
line='const ELX='+js(X)+';   /* isotopes, charge radii, ionic radii and unbound anions: tools/element-data.py */'
old=re.search(r'^const ELX=.*$',new,re.M)
new=new[:old.start()]+line+new[old.end():] if old else new.rstrip('\n')+'\n'+line+'\n'
if '--check' in sys.argv:
    print('src/data.js holds exactly these values' if new==dat else 'DIFFERS'); sys.exit(0 if new==dat else 1)
FILE.write_text(new,encoding='utf8')
print('wrote ELD columns 0, 1, 2, 3, 6 and const ELX;',len(X['R']),'measured charge radii,',len(X['ion']),'ionic radii,',len(X['noAnion']),'elements without a bound anion')
