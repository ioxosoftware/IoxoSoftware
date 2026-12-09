import json,re,shlex
SYM="H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe".split()
Zof={s.upper():i+1 for i,s in enumerate(SYM)}
D='pdb/'
def pdb(f,want=None):
    """atoms of a PDB entry (first model, no water, first alternate position). want(resname,chain,resseq)->bool selects a subset."""
    z=[];p=[];mats=[];cur={};ch=[];seen=[]
    for l in open(D+f+'.pdb'):
        if l.startswith('REMARK 350   BIOMT'):
            r=int(l[18]); cur[r]=[float(x) for x in l[23:].split()]
            if r==3: mats.append(cur[1]+cur[2]+cur[3]); cur={}
        if l.startswith('ENDMDL'): break
        if l[:6] in('ATOM  ','HETATM'):
            res=l[17:20].strip()
            if res=='HOH' or l[16] not in ' A': continue
            if want and not want(res,l[21],int(l[22:26])): continue
            e=l[76:78].strip().upper() or re.sub('[^A-Z]','',l[12:14].upper())
            if e=='D': e='H'
            z.append(Zof[e]); p+=[round(float(l[30:38])*100),round(float(l[38:46])*100),round(float(l[46:54])*100)]
            key=l[21]+('h' if l[:6]=='HETATM' and res=='HEM' else '')
            if key not in seen: seen.append(key)
            ch.append(seen.index(key))
    return z,p,mats,ch
def first_res(f,name):
    for l in open(D+f+'.pdb'):
        if l[:6]=='ATOM  ' and l[17:20].strip()==name: return l[21],int(l[22:26])
    return None
def ccd(c):
    """heavy-atom coordinates of a chemical component as observed in the PDB entry the data bank names"""
    L=[x.rstrip() for x in open(D+c+'.cif').read().split('\n')]; code=[l.split()[1] for l in L if l.startswith('_chem_comp.pdbx_model_coordinates_db_code')][0]
    h=[x for x in L if x.startswith('_chem_comp_atom.')]; i=L.index(h[-1])+1; z=[];p=[]
    cx=h.index('_chem_comp_atom.model_Cartn_x'); ce=h.index('_chem_comp_atom.type_symbol')
    while i<len(L) and L[i].strip()!='#':
        t=re.findall(r'"[^"]*"|\S+',L[i]); i+=1
        if len(t)<len(h): continue
        if t[ce].upper() in('H','D') or '?' in t[cx:cx+3]: continue
        z.append(Zof[t[ce].upper()]); p+=[round(float(t[cx+k])*100) for k in range(3)]
    return z,p,code
B={}
def add(i,name,sym,label,grp,z,p,src,mats=None,c=None):
    assert len(p)==3*len(z) and len(z)>0,i
    B[i]={'name':name,'sym':sym,'label':label,'grp':grp,'z':z,'p':p,'src':src,'noH':1}
    if mats: B[i]['m']=[round(x,5) for m in mats for x in m]
    if c: B[i]['c']=c
AA=[('GLY','Glycine','Gly'),('ALA','Alanine','Ala'),('SER','Serine','Ser'),('CYS','Cysteine','Cys'),('VAL','Valine','Val'),('THR','Threonine','Thr'),('LEU','Leucine','Leu'),('ILE','Isoleucine','Ile'),('MET','Methionine','Met'),('PRO','Proline','Pro'),('PHE','Phenylalanine','Phe'),('TYR','Tyrosine','Tyr'),('TRP','Tryptophan','Trp'),('HIS','Histidine','His'),('LYS','Lysine','Lys'),('ARG','Arginine','Arg'),('ASP','Aspartic acid','Asp'),('GLU','Glutamic acid','Glu'),('ASN','Asparagine','Asn'),('GLN','Glutamine','Gln')]
miss=[]
for c,n,s in AA:
    fr=first_res('1AKI',c)
    if not fr: miss.append(c); continue
    z,p,_,_=pdb('1AKI',lambda r,chn,q,fr=fr,c=c: r==c and chn==fr[0] and q==fr[1])
    add('aa_'+c.lower(),n,s,f'{n} · one of the 20 amino acids, cut from lysozyme where it is residue {fr[1]} of the chain','aa',z,p,'PDB 1AKI, crystal structure, residue '+str(fr[1]))
print('amino acids missing from lysozyme:',miss)
for c,f,n,s,lab in [('DA','1BNA','Adenine nucleotide','A','a letter of DNA'),('DT','1BNA','Thymine nucleotide','T','a letter of DNA'),('DG','1BNA','Guanine nucleotide','G','a letter of DNA'),('DC','1BNA','Cytosine nucleotide','C','a letter of DNA'),('U','1EHZ','Uracil nucleotide','U','RNA\'s replacement for thymine')]:
    fr=first_res(f,c); fr=(fr[0],3) if c=='DC' else fr; z,p,_,_=pdb(f,lambda r,chn,q,fr=fr,c=c: r==c and chn==fr[0] and q==fr[1])
    src='the DNA helix' if f=='1BNA' else 'transfer RNA'
    add('nt_'+c.lower(),n,s,f'{n} · {lab}: base, sugar and phosphate, cut from {src}','base',z,p,f'PDB {f}, crystal structure, residue {fr[1]}')
for c,i,n,s,lab in [('BGC','glucose','Glucose','Glc','the sugar cells burn for energy'),('ATP','atp','ATP','ATP','adenosine triphosphate, the cell\'s energy currency'),('NAD','nad','NAD⁺','NAD','an electron carrier in metabolism'),('PLM','palmitic','Palmitic acid','C16','a fatty acid, the tail of membrane lipids'),('CLR','cholesterol','Cholesterol','Chol','stiffens animal cell membranes'),('HEM','heme','Haem','Haem','the iron ring that carries oxygen in blood'),('CLA','chlorophyll','Chlorophyll a','Chl','the magnesium ring that captures light in plants'),('CFF','caffeine','Caffeine','Caf','a small drug molecule, for scale')]:
    z,p,code=ccd(c); add(i,n,s,f'{n} · {lab}, as observed bound in a crystal','small',z,p,f'PDB {code}, crystal structure')
for f,i,n,s,lab in [('1BNA','dna','DNA double helix','DNA','12 base pairs of B-form DNA, one and a bit turns of the helix'),('1EHZ','trna','Transfer RNA','tRNA','76 nucleotides folded into an L; it carries one amino acid to the ribosome'),('1CRN','crambin','Crambin','Crn','a small plant protein of 46 amino acids'),('3I40','insulin','Insulin','Ins','human insulin, 51 amino acids in two chains'),('1AKI','lysozyme','Lysozyme','Lyz','an enzyme of 129 amino acids that cuts bacterial cell walls'),('4HHB','hemoglobin','Haemoglobin','Hb','the oxygen carrier of blood: four chains, each holding an iron haem')]:
    z,p,m,ch=pdb(f); add(i,n,s,n+' · '+lab,'macro',z,p,'PDB '+f+', crystal structure',c=ch)
z,p,m,ch=pdb('1A34'); add('stmv','Satellite tobacco mosaic virus','STMV','Satellite tobacco mosaic virus · a complete virus particle: 60 copies of one protein around its RNA, 17 nm across','org',z,p,'PDB 1A34, crystal structure, 60 symmetry copies',mats=m,c=ch); del B['stmv']['noH']
js='/* Structures of biological molecules as observed in crystals. Coordinates in hundredths of an angstrom. Source: RCSB Protein Data Bank (public domain). */\nconst BIO='+json.dumps(B,separators=(',',':'),ensure_ascii=False)+';\n'
open('/home/user/atom-terminal/src/bio.js','w').write(js)
print(len(js),'bytes;',len(B),'entries'); print({k:(len(v['z']),v['src']) for k,v in B.items() if v['grp'] in('small','base')}); print('aa atoms',[len(B['aa_'+c.lower()]['z']) for c,_,_ in AA if 'aa_'+c.lower() in B])
