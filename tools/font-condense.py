import sys
from fontTools.ttLib import TTFont
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.pens.transformPen import TransformPen
from fontTools import subset
SX=0.9
src=sys.argv[1]; out=sys.argv[2]
f=TTFont(src)
gs=f.getGlyphSet()
cff=f['CFF '].cff; top=cff.topDictIndex[0]
cs=top.CharStrings
hmtx=f['hmtx'].metrics
for g in f.getGlyphOrder():
    adv,lsb=hmtx[g]
    pen=T2CharStringPen(round(adv*SX),gs)
    gs[g].draw(TransformPen(pen,(SX,0,0,1,0,0)))
    c=pen.getCharString(private=cs[g].private,globalSubrs=cs[g].globalSubrs)
    cs[g]=c
    hmtx[g]=(round(adv*SX),round(lsb*SX))
# kerning / positioning x-values
if 'GPOS' in f:
    from fontTools.otlLib.builder import buildValue
    def sc(v):
        if v is None: return
        for a in ('XPlacement','XAdvance'):
            if hasattr(v,a): setattr(v,a,round(getattr(v,a)*SX))
    for lk in f['GPOS'].table.LookupList.Lookup:
        for st in lk.SubTable:
            if st.LookupType==9: st=st.ExtSubTable
            t=st.LookupType if hasattr(st,'LookupType') else None
            if hasattr(st,'Value'):
                vs=st.Value if isinstance(st.Value,list) else [st.Value]
                for v in vs: sc(v)
            for ps in getattr(st,'PairSet',[]) or []:
                for r in ps.PairValueRecord: sc(r.Value1); sc(r.Value2)
            for c1 in getattr(st,'Class1Record',[]) or []:
                for c2 in c1.Class2Record: sc(c2.Value1); sc(c2.Value2)
if 'kern' in f:
    for t in f['kern'].kernTables:
        for k in t.kernTable: t.kernTable[k]=round(t.kernTable[k]*SX)
f['hhea'].advanceWidthMax=round(f['hhea'].advanceWidthMax*SX)
f['OS/2'].xAvgCharWidth=round(f['OS/2'].xAvgCharWidth*SX)
# rename (license Art.4-2: modified version must not use KoPub name)
fam='BAMB Dotum'; full='BAMB Dotum Light'; ps='BAMBDotum-Light'
nm=f['name']
for n in list(nm.names):
    if n.nameID in (1,16): n.string=fam
    elif n.nameID in (4,): n.string=full
    elif n.nameID==6: n.string=ps
    elif n.nameID==3: n.string='BAMBDotum-Light-condensed90'
    elif n.nameID in (2,17): n.string='Light'
top.FullName=full; top.FamilyName=fam; cff.fontNames=[ps]
for n in nm.names:
    if n.nameID==0: n.string=n.toUnicode()+' Modified (90% width) for BAMB app, derived from KoPubWorld Dotum Light.'
f.save(out)
