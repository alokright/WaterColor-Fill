import json, re, random, statistics, copy, sys
sys.path.insert(0,'/home/claude/kit')
from shapes import PICS
from geo import analyse
# ---- pictures: ten new + five earlier ones ----
pics={n:{"T":copy.deepcopy(p.T),"sections":copy.deepcopy(p.sections)} for n,p in PICS.items()}
old=json.load(open('/home/claude/levels/levels.json'))
fills=json.loads(re.search(r'const FILLS=(\{.*?\});\n',open('/home/claude/play2/old.html').read(),re.S).group(1))
for lv in old:
    T=lv["T"]; by={}
    for t,v in T.items(): by.setdefault(v["c"],[]).append(t)
    fl={}
    for c,d in fills[lv["name"]]: fl.setdefault(c,[]).append(d)
    secs={c:[{"tracks":ts[i:i+2],"fill":(fl.get(c,[None]*9)[i//2] if i//2<len(fl.get(c,[])) else None)} for i in range(0,len(ts),2)] for c,ts in by.items()}
    pics[lv["name"]]={"T":copy.deepcopy(T),"sections":secs}
TARGET={1:97,2:88,3:74,4:60,5:46,6:36,7:27,8:20,9:14,10:9}
SPECS=[
 dict(pic="Sun",cat="Core",diff=1,test="Rays pin the disc. Clear a ray, then the disc."),
 dict(pic="Ice cream",cat="Core",diff=2,spares=[3,2,1],test="Three-step chain: cherry, scoop, cone."),
 dict(pic="Tree",cat="Core",diff=3,spares=[3,2,1],test="Two chains at once: apples to crown to trunk, grass to trunk."),
 dict(pic="Mushroom",cat="Core",diff=3,test="Needed colours start held; a spare slot is required."),
 dict(pic="Snowman",cat="Core",diff=4,test="Deep chain with three colours and an awkward order."),
 dict(pic="Butterfly",cat="Core",diff=4,test="Fourth colour arrives; wings pin each other and the body."),
 dict(pic="Cupcake",cat="Core",diff=5,test="Many holders on each track; order matters on every tap."),
 dict(pic="Car",cat="Core",diff=5,test="Two separate chains compete for the spare slots."),
 dict(pic="Rocket",cat="Core",diff=6,spares=[3,2],test="Six holders on one track; first level that may use two spare slots."),
 dict(pic="Castle",cat="Core",diff=7,spares=[3,2],test="Four-step chains with an awkward order."),
 dict(pic="Flower",cat="Blank tracks",diff=2,blank=["stem","cloud"],test="Grey tracks vanish when tapped and fill no slot."),
 dict(pic="House",cat="Blank tracks",diff=5,blank=["smoke","cloud"],test="A grey track holds a coloured one; clearing it is free."),
 dict(pic="Fish",cat="Two spare slots",diff=5,spare=2,test="Only two spare slots."),
 dict(pic="Sailboat",cat="Two spare slots",diff=6,spare=2,test="Two spare slots with an awkward order."),
 dict(pic="Cupcake",cat="Thick tracks",diff=5,thick=["stripeL","stripeR"],test="A thick track counts as two beads."),
 dict(pic="Cat",cat="Thick tracks",diff=6,thick=["wL1","wR1"],test="Thick tracks fill two spare slots when not needed."),
 dict(pic="Car",cat="Mixed dot counts",diff=5,regroup={"violet":[3,1],"yellow":[1,3]},test="Slots need one, two or three beads."),
 dict(pic="Castle",cat="Mixed dot counts",diff=6,regroup={"yellow":[3,1],"coral":[1,3],"violet":[1,1,2]},test="Three-bead slots keep a colour open longer."),
 dict(pic="Rocket",cat="One outlined slot",diff=7,open=1,test="Only one colour is needed at a time."),
 dict(pic="House",cat="One outlined slot",diff=8,open=1,test="One outlined slot on a chained board."),
 dict(pic="Snowman",cat="Mystery tracks",diff=5,mystery=True,test="Held tracks hide their colour until they are free."),
 dict(pic="Cat",cat="Mystery tracks",diff=8,mystery=True,spare=2,test="Hidden colours with two spare slots."),
 dict(pic="Sailboat",cat="Linked tracks",diff=5,links=[["bird","sun"],["wave1","hull"]],test="Tapping one linked track clears its partner too."),
 dict(pic="Fish",cat="Linked tracks",diff=9,spare=2,links=[["bub1","eye"],["finT","weed2"],["bub2","finB"]],test="Linked pairs with two spare slots."),
]
def build(spec):
    p=copy.deepcopy(pics[spec["pic"]]); T=p["T"]; S=p["sections"]
    for t in spec.get("blank",[]):
        T[t]["c"]="blank"
        for c in list(S):
            for s in S[c]:
                if t in s["tracks"]: s["tracks"].remove(t)
            S[c]=[s for s in S[c] if s["tracks"]]
            if not S[c]: del S[c]
    for t in spec.get("thick",[]):
        T[t]["thick"]=True; c=T[t]["c"]; new=[]
        for s in S[c]:
            if t in s["tracks"]:
                rest=[x for x in s["tracks"] if x!=t]; subs=(s["fill"] or "").replace(" M","|M").split("|") if s["fill"] else []
                new.append({"tracks":[t],"fill":subs[0] if len(subs)==len(s["tracks"]) else None})
                if rest: new.append({"tracks":rest,"fill":(subs[1] if len(subs)==len(s["tracks"]) else None)})
            else: new.append(s)
        S[c]=new
    for c,sizes in spec.get("regroup",{}).items():
        ts=[t for s in S[c] for t in s["tracks"]]; fl={s["tracks"][0]:s["fill"] for s in S[c]}; new=[]; i=0
        for z in sizes:
            g=ts[i:i+z]; i+=z; f=" ".join(fl[t] for t in g if fl.get(t))
            new.append({"tracks":g,"fill":f or None})
        assert i==len(ts); S[c]=new
    B,warn=analyse(T)
    for a,b in spec.get("links",[]): T[a]["link"]=b; T[b]["link"]=a
    if spec.get("mystery"):
        for t in B: T[t]["mystery"]=True
    for c in S:
        for s in S[c]: s["need"]=sum(2 if T[t].get("thick") else 1 for t in s["tracks"])
    return T,S,B,warn
def play(T,S,B,order,cap,nopen,policy,rng):
    """A slot shows a colour. The first bead in it claims it for that track's part (section);
    after that only the same part's tracks fill it. Other beads wait in spare slots."""
    names=list(T); cleared=set(); q=list(order); slots=[None]*nopen; spare=[]
    secof={t:(c,k) for c in S for k,s in enumerate(S[c]) for t in s["tracks"]}
    def openslot(k):
        slots[k]=[q.pop(0),None,0,None] if q else None      # colour, need, filled, section
    for k in range(nopen): openslot(k)
    def room(s,c,sec): return s and s[0]==c and ((s[3] is None) or (s[3]==sec and s[2]<s[1]))
    def put(s,c,sec):
        if s[3] is None: s[3]=sec; s[1]=S[c][sec]["need"]; s[2]=0
        s[2]+=1
    def settle():
        ch=True
        while ch:
            ch=False
            for k in range(nopen):
                s=slots[k]
                if s and s[3] is not None and s[2]>=s[1]: openslot(k); ch=True
            for k in range(nopen):
                s=slots[k]
                if not s: continue
                if s[3] is not None:
                    while s[2]<s[1] and (s[0],s[3]) in spare: spare.remove((s[0],s[3])); s[2]+=1; ch=True
                else:
                    cand=[b for b in spare if b[0]==s[0] and not any(o is not s and o and o[0]==b[0] and o[3]==b[1] for o in slots)]
                    if cand:
                        best=max(set(cand),key=lambda b:(cand.count(b),-spare.index(b)))
                        spare.remove(best); put(s,best[0],best[1]); ch=True
    free=lambda t:t not in cleared and all(b in cleared for b in B.get(t,[]))
    def wanted(t):
        if T[t]["c"]=="blank": return False
        c,sec=secof[t]
        return any(s and s[0]==c and s[3]==sec and s[2]<s[1] for s in slots) or any(s and s[0]==c and s[3] is None for s in slots)
    while len(cleared)<len(names):
        tap=[t for t in names if free(t) and (not T[t].get("link") or free(T[t]["link"]))]
        if not tap: return False
        w=[t for t in tap if wanted(t)]; bl=[t for t in tap if T[t]["c"]=="blank"]
        if policy=="random": t=rng.choice(tap)
        elif policy=="careful": t=rng.choice(w or bl or tap)
        else:
            claimed=[t for t in w if any(s and s[3]==secof[t][1] and s[0]==secof[t][0] for s in slots)]
            nx=[t for t in tap if T[t]["c"] in q[:2]]; hd=[t for t in tap if T[t]["c"]!="blank" and secof[t] in spare]
            t=rng.choice(claimed or w or bl or hd or nx or tap)
        group=[t]+([T[t]["link"]] if T[t].get("link") else [])
        for g in group:
            cleared.add(g)
            if T[g]["c"]=="blank": continue
            c,sec=secof[g]
            for _ in range(2 if T[g].get("thick") else 1):
                s=next((s for s in slots if s and s[0]==c and s[3]==sec and s[2]<s[1]),None) or next((s for s in slots if s and s[0]==c and s[3] is None),None)
                if s: put(s,c,sec)
                else:
                    spare.append((c,sec))
                    if len(spare)>cap: return False
                settle()
    return all(s is None for s in slots) and not spare
def choose(T,S,B,caps,nopen,target,rng,tries=110):
    secs=[c for c in S for _ in S[c]]; cands=[]
    for cap in caps:
        seen=set()
        for _ in range(tries):
            o=secs[:]; rng.shuffle(o)
            if tuple(o) in seen: continue
            seen.add(tuple(o))
            if not any(play(T,S,B,o,cap,nopen,"planner",rng) for _ in range(40)): continue
            w=100*statistics.mean(play(T,S,B,o,cap,nopen,"careful",rng) for _ in range(60))
            cands.append((abs(w-target),o,cap))
    cands.sort(key=lambda x:x[0]); best=None
    for _,o,cap in cands[:6]:
        w=100*statistics.mean(play(T,S,B,o,cap,nopen,"careful",rng) for _ in range(250))
        if best is None or abs(w-target)<abs(best[0]-target): best=(w,o,cap)
    w,o,cap=best
    w=100*statistics.mean(play(T,S,B,o,cap,nopen,"careful",rng) for _ in range(400))
    r=100*statistics.mean(play(T,S,B,o,cap,nopen,"random",rng) for _ in range(400))
    rs=100*statistics.mean(play(T,S,B,o,cap+1,nopen,"careful",rng) for _ in range(400))
    pl=100*statistics.mean(play(T,S,B,o,cap,nopen,"planner",rng) for _ in range(400))
    return o,round(w),round(r),round(rs),round(pl),cap
out=[]; rng=random.Random(12)
for i,spec in enumerate(SPECS):
    T,S,B,warn=build(spec); nopen=spec.get("open",2)
    o,w,r,rs,pl,cap=choose(T,S,B,spec.get("spares",[spec.get("spare",3)]),nopen,TARGET[spec["diff"]],rng)
    cols=len(S)
    lab="friendly" if w>=90 else ("mixed" if w>=60 else "awkward")
    print(f"{i+1:2d} {spec['pic']:10s} {spec['cat']:18s} diff {spec['diff']} target {TARGET[spec['diff']]:3d} | careful {w:3d} planner {pl:3d} random {r:3d} rescue +{rs-w:3d} | {cols} colours {len(T)} tracks spare {cap} open {nopen} | {lab} {warn}")
    out.append(dict(num=i+1,name=spec["pic"],cat=spec["cat"],diff=spec["diff"],target=TARGET[spec["diff"]],scriptWin=w,plannerWin=pl,randomWin=r,rescueGain=rs-w,order=lab,spare=cap,open=nopen,colours=cols,tracks=len(T),test=spec["test"],T=T,BLOCK=B,sections=S,queue=o))
json.dump(out,open('levels24.json','w'))
