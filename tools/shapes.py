import math
def P(x,y): return f"{round(x,1):g} {round(y,1):g}"
def arc(cx,cy,rx,ry,a0,a1):
    """Elliptical arc from angle a0 to a1 (degrees, increasing, y down) as cubic segments."""
    n=max(1,math.ceil((a1-a0)/90)); d=(a1-a0)/n; out=[]
    pt=lambda a:(cx+rx*math.cos(math.radians(a)),cy+ry*math.sin(math.radians(a)))
    x0,y0=pt(a0); out.append("M"+P(x0,y0)); k=4/3*math.tan(math.radians(d)/4)
    for i in range(n):
        b0=math.radians(a0+i*d); b1=math.radians(a0+(i+1)*d)
        c1=(cx+rx*(math.cos(b0)-k*math.sin(b0)),cy+ry*(math.sin(b0)+k*math.cos(b0)))
        c2=(cx+rx*(math.cos(b1)+k*math.sin(b1)),cy+ry*(math.sin(b1)-k*math.cos(b1)))
        e=pt(a0+(i+1)*d); out.append("C"+P(*c1)+" "+P(*c2)+" "+P(*e))
    return " ".join(out)
def ring(cx,cy,rx,ry,gA,gB,chord=21):
    h=math.degrees(math.asin(min(1,chord/2/min(rx,ry))))
    return arc(cx,cy,rx,ry,gA+h,gB-h), arc(cx,cy,rx,ry,gB+h,gA+360-h), f"M{cx-rx} {cy} a{rx} {ry} 0 1 0 {2*rx} 0 a{rx} {ry} 0 1 0 {-2*rx} 0 Z"
def seg(x0,y0,x1,y1): return f"M{P(x0,y0)} L{P(x1,y1)}"
class Pic:
    def __init__(s,name): s.name=name; s.T={}; s.sections={}
    def sec(s,colour,tracks,fill=None):
        """tracks: list of (id, path). One section = these tracks, coloured together."""
        for t,d in tracks: s.T[t]={"c":colour,"d":d}
        s.sections.setdefault(colour,[]).append({"tracks":[t for t,_ in tracks],"fill":fill})
        return s
    def rings(s,colour,name,cx,cy,rx,ry,gA,gB):
        a,b,f=ring(cx,cy,rx,ry,gA,gB); return s.sec(colour,[(name+"A",a),(name+"B",b)],f)
PICS={}
R=math.radians
def on(cx,cy,rx,ry,a): return (cx+rx*math.cos(R(a)),cy+ry*math.sin(R(a)))
# 1 Sun: every ray is pinned to the disc
p=Pic("Sun"); p.rings("yellow","disc",195,255,58,58,0,180)
ray=lambda a:seg(*on(195,255,58,58,a),*on(195,255,118,118,a))
p.sec("coral",[("r1",ray(30)),("r2",ray(150))]); p.sec("coral",[("r3",ray(210)),("r4",ray(330))]); p.sec("blue",[("r5",ray(90)),("r6",ray(270))]); PICS["Sun"]=p
# 2 Ice cream: cherry on scoop, scoop on cone, wafer lines pin the cone
p=Pic("Ice cream")
p.sec("brown",[("coneTop","M140 270 L250 270"),("coneV","M262 284 L195 445 L128 284")],"M128 270 L262 270 L195 445 Z")
p.rings("coral","scoop",195,214,58,56,90,180)
p.rings("yellow","cherry",195,138,22,22,90,270)
p.sec("coral",[("waf1","M148.1 332.3 L241.9 332.3"),("waf2","M168.2 380.6 L221.8 380.6")]); PICS["Ice cream"]=p
# 3 Tree: apples pin the crown, crown pins the trunk, grass pins the trunk sides
p=Pic("Tree")
p.sec("brown",[("trunkTop","M138 350 L252 350"),("trunkU","M172 368 L172 470 L218 470 L218 368")],"M172 350 L218 350 L218 470 L172 470 Z")
p.rings("green","crown",195,238,96,107,90,270)
p.rings("coral","apple1",85,238,19,19,0,180); p.rings("coral","apple2",305,238,19,19,0,180)
p.sec("green",[("grassL","M60 452 L172 452"),("grassR","M218 452 L330 452")]); PICS["Tree"]=p
# 4 Mushroom: spots pin the dome, stem pins the cap base, grass pins the stem
p=Pic("Mushroom")
p.sec("coral",[("dome",arc(195,300,104,118,192,348)),("capBase","M78 312 L312 312")],"M91 300 A104 118 0 0 1 299 300 L312 312 L78 312 Z")
p.sec("yellow",[("stemL","M168 312 L156 455"),("stemR","M222 312 L234 455")],"M168 312 L222 312 L234 455 L156 455 Z")
p.rings("violet","spot1",138.2,223.3,20,20,53.5,233.5); p.rings("violet","spot2",251.8,223.3,20,20,126.5,306.5)
p.sec("violet",[("grassL","M50 420 L158.9 420"),("grassR","M231.1 420 L340 420")]); PICS["Mushroom"]=p
# 5 Snowman
p=Pic("Snowman")
p.rings("blue","base",195,400,72,72,0,180)
p.rings("coral","mid",195,280,52,52,90,345)
p.rings("blue","head",195,194,36,36,90,270)
p.sec("violet",[("armL","M143 280 L82 246"),("armR","M242 302 L306 318")])
p.sec("coral",[("scarf","M138 232 L252 232"),("hatBrim","M140 160 L250 160")])
p.sec("violet",[("hatL","M158 160 L158 108 L182 108"),("hatR","M232 160 L232 108 L208 108")],"M158 160 L158 108 L232 108 L232 160 Z"); PICS["Snowman"]=p
# 6 Butterfly
p=Pic("Butterfly")
p.rings("coral","wingUL",131,236,60,50,0,180); p.rings("coral","wingUR",272,236,60,50,0,180)
p.rings("yellow","wingLL",146,329,46,40,0,270); p.rings("yellow","wingLR",262,326,46,40,180,270)
p.sec("violet",[("body1","M195 195 L195 275"),("body2","M195 296 L195 372")],"M188 195 L202 195 L202 372 L188 372 Z")
p.sec("blue",[("antL","M131 186 Q118 150 96 140"),("antR","M272 186 Q285 150 307 140")]); PICS["Butterfly"]=p
# 7 Cupcake
p=Pic("Cupcake")
p.sec("blue",[("cupTop","M132 332 L258 332"),("cupU","M268 346 L240 455 L150 455 L122 346")],"M122 332 L268 332 L240 455 L150 455 Z")
p.rings("coral","frost",195,274,78,58,90,225)
p.rings("violet","cherry",195,192,24,24,90,270)
p.sec("yellow",[("stripeL","M158 332 L168 455"),("stripeR","M232 332 L222 455")])
p.sec("yellow",[("sprk1","M121.7 293.8 L162 288"),("sprk2","M268.3 293.8 L228 288")])
p.sec("violet",[("plateL","M60 440 L146 440"),("plateR","M244 440 L330 440")]); PICS["Cupcake"]=p
# 8 Car
p=Pic("Car")
p.sec("coral",[("carBottom","M85 400 L305 400"),("carTop","M318 386 L318 330 L72 330 L72 386")],"M72 330 L318 330 L318 400 L72 400 Z")
p.rings("violet","wheelL",132,426,28,28,90,270); p.rings("violet","wheelR",258,426,28,28,90,270)
p.sec("blue",[("cabL","M124 330 L152 268 L186 268"),("cabR","M206 268 L240 268 L270 330")],"M124 330 L152 268 L240 268 L270 330 Z")
p.sec("yellow",[("roadL","M40 454 L185 454"),("roadR","M205 454 L350 454")])
p.sec("yellow",[("winL","M165 268 L165 330"),("winR","M225 268 L225 330")]); PICS["Car"]=p
# 9 Rocket
p=Pic("Rocket")
p.rings("blue","hull",195,250,52,112,90,300)
p.sec("coral",[("finL","M146.4 290 L98 372 L158.6 330"),("finR","M243.6 290 L292 372 L231.4 330")],"M146.4 290 L98 372 L158.6 330 Z M243.6 290 L292 372 L231.4 330 Z")
p.rings("violet","window",195,214,25,25,90,270)
p.sec("yellow",[("flameL","M169 347 Q150 410 176 470"),("flameR","M221 347 Q246 405 232 470")],"M169 347 Q150 410 204 474 Q246 405 221 347 Z")
p.sec("coral",[("band1","M144 239 L246 239"),("band2","M151 310 L239 310")])
p.sec("yellow",[("noseband","M150 195 L240 195"),("antenna","M195 138 L195 92")])
p.sec("blue",[("groundL","M50 470 L195 470"),("groundR","M212 470 L340 470")]); PICS["Rocket"]=p
# 10 Castle
p=Pic("Castle")
p.sec("green",[("wallTop","M76 300 L314 300"),("wallU","M300 316 L300 455 L90 455 L90 316")],"M90 300 L300 300 L300 455 L90 455 Z")
p.sec("coral",[("towerL","M102 300 L102 204 L150 204 L150 300"),("towerR","M240 300 L240 204 L288 204 L288 300")],"M102 300 L102 204 L150 204 L150 300 Z M240 300 L240 204 L288 204 L288 300 Z")
p.sec("violet",[("roofL","M110 204 L126 152 L142 204"),("roofR","M248 204 L264 152 L280 204")],"M102 204 L126 146 L150 204 Z M240 204 L264 146 L288 204 Z")
p.sec("yellow",[("flagL","M126 156 L126 104 L152 116"),("flagR","M264 156 L264 104 L290 116")])
p.sec("yellow",[("door","M176 455 L176 396 Q195 370 214 396 L214 455"),("keepFlag","M195 244 L195 196 L221 208")],"M176 455 L176 396 Q195 370 214 396 L214 455 Z")
p.sec("coral",[("keep","M170 300 L170 244 L220 244 L220 300"),("gateBar","M176 424 L214 424")],"M170 300 L170 244 L220 244 L220 300 Z")
p.sec("violet",[("winL","M102 252 L150 252"),("winR","M240 252 L288 252")]); PICS["Castle"]=p
