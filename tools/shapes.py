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
# 1 Sun: no held tracks
p=Pic("Sun"); p.rings("yellow","disc",195,255,58,58,0,180)
ray=lambda a:seg(195+86*math.cos(math.radians(a)),255+86*math.sin(math.radians(a)),195+132*math.cos(math.radians(a)),255+132*math.sin(math.radians(a)))
p.sec("coral",[("r1",ray(-60)),("r2",ray(-120))]); p.sec("coral",[("r3",ray(60)),("r4",ray(120))]); p.sec("blue",[("r5",ray(0)),("r6",ray(180))]); PICS["Sun"]=p
# 2 Ice cream: scoop sits on the cone
p=Pic("Ice cream")
p.sec("brown",[("coneTop","M140 270 L250 270"),("coneV","M262 284 L195 445 L128 284")],"M128 270 L262 270 L195 445 Z")
p.rings("coral","scoop",195,214,58,56,90,270)
p.rings("yellow","cherry",195,116,22,22,0,180)
p.sec("coral",[("waf1","M165 300 L205 322"),("waf2","M228 318 L190 385")]); PICS["Ice cream"]=p
# 3 Tree: crown sits on the trunk
p=Pic("Tree")
p.sec("brown",[("trunkTop","M138 350 L252 350"),("trunkU","M172 368 L172 470 L218 470 L218 368")],"M172 350 L218 350 L218 470 L172 470 Z")
p.rings("green","crown",195,238,96,107,90,270)
p.rings("coral","apple1",148,222,19,19,0,180); p.rings("coral","apple2",243,262,19,19,0,180)
p.sec("brown",[("grassL","M55 482 L150 482"),("grassR","M240 482 L335 482")]); PICS["Tree"]=p
# 4 Mushroom: stem holds the cap's base
p=Pic("Mushroom")
p.sec("coral",[("dome",arc(195,300,104,118,192,348)),("capBase","M78 312 L312 312")],"M91 300 A104 118 0 0 1 299 300 L312 312 L78 312 Z")
p.sec("yellow",[("stemL","M168 312 L156 455"),("stemR","M222 312 L234 455")],"M168 312 L222 312 L234 455 L156 455 Z")
p.rings("violet","spot1",155,248,20,20,0,180); p.rings("violet","spot2",236,236,22,22,0,180)
p.sec("yellow",[("grassL","M50 470 L135 470"),("grassR","M255 470 L340 470")]); PICS["Mushroom"]=p
# 5 Snowman: three stacked rings, arms and scarf
p=Pic("Snowman")
p.rings("blue","base",195,400,72,72,0,180)
p.rings("coral","mid",195,280,52,52,90,345)
p.rings("blue","head",195,194,36,36,90,180)
p.sec("violet",[("armL","M143 280 L82 246"),("armR","M242 302 L306 318")])
p.sec("coral",[("scarf","M138 232 L252 232"),("hatBrim","M148 160 L242 160")])
p.sec("violet",[("hatL","M166 146 L166 108 L184 108"),("hatR","M224 146 L224 108 L206 108")],"M166 160 L166 108 L224 108 L224 160 Z"); PICS["Snowman"]=p
# 6 Butterfly
p=Pic("Butterfly")
p.rings("coral","wingUL",131,236,60,50,0,180); p.rings("coral","wingUR",266,236,60,50,270,360)
p.rings("yellow","wingLL",136,334,46,40,90,180); p.rings("yellow","wingLR",246,334,46,40,0,180)
p.sec("violet",[("body1","M195 205 L195 275"),("body2","M195 296 L195 372")],"M188 205 L202 205 L202 372 L188 372 Z")
p.sec("blue",[("antL","M185 180 Q165 140 137 140"),("antR","M205 180 Q225 140 253 140")]); PICS["Butterfly"]=p
# 7 Cupcake
p=Pic("Cupcake")
p.sec("blue",[("cupTop","M132 332 L258 332"),("cupU","M268 346 L240 455 L150 455 L122 346")],"M122 332 L268 332 L240 455 L150 455 Z")
p.rings("coral","frost",195,274,78,58,90,180)
p.rings("violet","cherry",195,192,24,24,90,270)
p.sec("yellow",[("stripeL","M172 352 L180 440"),("stripeR","M218 352 L210 440")])
p.sec("yellow",[("sprk1","M150 262 L172 280"),("sprk2","M222 252 L244 270")])
p.sec("blue",[("plateL","M70 470 L175 470"),("plateR","M215 470 L320 470")]); PICS["Cupcake"]=p
# 8 Car
p=Pic("Car")
p.sec("coral",[("carBottom","M85 400 L305 400"),("carTop","M318 386 L318 330 L72 330 L72 386")],"M72 330 L318 330 L318 400 L72 400 Z")
p.rings("violet","wheelL",132,426,28,28,90,270); p.rings("violet","wheelR",258,426,28,28,90,270)
p.sec("blue",[("cabL","M124 330 L152 268 L186 268"),("cabR","M206 268 L240 268 L270 330")],"M124 330 L152 268 L240 268 L270 330 Z")
p.sec("yellow",[("roadL","M35 482 L165 482"),("roadR","M225 482 L355 482")])
p.sec("blue",[("cloud1","M60 150 Q85 118 110 150 Q135 118 160 150"),("cloud2","M230 190 Q255 158 280 190 Q305 158 330 190")]); PICS["Car"]=p
# 9 Rocket
p=Pic("Rocket")
p.rings("blue","hull",195,250,52,112,90,270)
p.sec("coral",[("finL","M149 300 L100 376 L163 338"),("finR","M241 300 L290 376 L227 338")],"M149 300 L100 376 L163 338 Z M241 300 L290 376 L227 338 Z")
p.rings("violet","window",195,214,25,25,0,180)
p.sec("yellow",[("flameL","M176 376 Q160 425 188 462"),("flameR","M214 376 Q232 420 208 448")],"M176 372 Q160 425 195 470 Q232 420 214 372 Z")
p.sec("coral",[("band1","M146 282 L244 282"),("band2","M154 318 L236 318")])
p.sec("blue",[("star1","M60 130 L96 130"),("star2","M300 190 L336 190")])
p.rings("yellow","moon",310,95,26,26,0,180); PICS["Rocket"]=p
# 10 Castle
p=Pic("Castle")
p.sec("green",[("wallTop","M76 300 L314 300"),("wallU","M300 316 L300 455 L90 455 L90 316")],"M90 300 L300 300 L300 455 L90 455 Z")
p.sec("coral",[("towerL","M102 300 L102 204 L150 204 L150 300"),("towerR","M240 300 L240 204 L288 204 L288 300")],"M102 300 L102 204 L150 204 L150 300 Z M240 300 L240 204 L288 204 L288 300 Z")
p.sec("violet",[("roofL","M110 204 L126 152 L142 204"),("roofR","M248 204 L264 152 L280 204")],"M102 204 L126 146 L150 204 Z M240 204 L264 146 L288 204 Z")
p.sec("yellow",[("flagL","M126 156 L126 104 L152 116"),("flagR","M264 156 L264 104 L290 116")])
p.sec("yellow",[("door","M176 455 L176 396 Q195 370 214 396 L214 455"),("moat","M50 482 Q120 462 195 482 Q270 502 340 482")],"M176 455 L176 396 Q195 370 214 396 L214 455 Z")
p.sec("coral",[("keep","M170 300 L170 244 L220 244 L220 300"),("bird","M165 150 Q180 132 195 150 Q210 132 225 150")],"M170 300 L170 244 L220 244 L220 300 Z")
p.sec("violet",[("cloud1","M26 120 Q46 94 66 120 Q86 94 106 120"),("cloud2","M250 90 Q270 64 290 90 Q310 64 330 90")]); PICS["Castle"]=p
