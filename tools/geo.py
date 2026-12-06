import re, math, itertools
def samples(d,n=60):
    tok=re.findall(r'[MLQC]|-?\d+\.?\d*',d); i=0; pts=[]; cur=None
    def num(k):
        nonlocal i; v=[float(tok[i+j]) for j in range(k)]; i+=k; return v
    while i<len(tok):
        c=tok[i]; i+=1
        if c=='M': cur=tuple(num(2)); pts.append(cur)
        elif c=='L':
            p=tuple(num(2)); pts+=[(cur[0]+(p[0]-cur[0])*k/n,cur[1]+(p[1]-cur[1])*k/n) for k in range(1,n+1)]; cur=p
        elif c=='Q':
            a=num(4); c1=(a[0],a[1]); p=(a[2],a[3])
            pts+=[((1-t)**2*cur[0]+2*t*(1-t)*c1[0]+t*t*p[0],(1-t)**2*cur[1]+2*t*(1-t)*c1[1]+t*t*p[1]) for t in [k/n for k in range(1,n+1)]]; cur=p
        elif c=='C':
            a=num(6); c1=(a[0],a[1]);c2=(a[2],a[3]);p=(a[4],a[5])
            pts+=[((1-t)**3*cur[0]+3*t*(1-t)**2*c1[0]+3*t*t*(1-t)*c2[0]+t**3*p[0],(1-t)**3*cur[1]+3*t*(1-t)**2*c1[1]+3*t*t*(1-t)*c2[1]+t**3*p[1]) for t in [k/n for k in range(1,n+1)]]; cur=p
    return pts
def analyse(T):
    S={t:samples(v["d"]) for t,v in T.items()}; E={t:(S[t][0],S[t][-1]) for t in T}
    B={t:[] for t in T}; warn=[]
    for a in T:
        for b in T:
            if a==b: continue
            for e in E[b]:
                d=min(math.dist(e,p) for p in S[a])
                if d<7.5:
                    if b not in B[a]: B[a].append(b)
                    if T[a]["c"]==T[b]["c"]: warn.append(f"same colour touch {b} on {a}")
                elif d<13: warn.append(f"ambiguous {b} near {a}: {d:.1f}")
    ends=[(t,e) for t in T for e in E[t]]
    for (t1,e1),(t2,e2) in itertools.combinations(ends,2):
        if math.dist(e1,e2)<17: warn.append(f"beads overlap {t1}/{t2} {math.dist(e1,e2):.1f}")
    for t,(a,b) in E.items():
        for (x,y) in (a,b):
            if not (14<=x<=376 and 14<=y<=502): warn.append(f"out of area {t} {x:.0f},{y:.0f}")
    done=set()
    while True:
        f=[t for t in T if t not in done and all(b in done for b in B[t])]
        if not f: break
        done|=set(f)
    if len(done)<len(T): warn.append("CYCLE "+str([t for t in T if t not in done]))
    return {k:v for k,v in B.items() if v},warn
