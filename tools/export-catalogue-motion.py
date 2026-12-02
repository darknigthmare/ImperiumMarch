"""Export the production loops from the original painted cutouts. Requires Pillow and NumPy."""
import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

FRAMES = 12
COLS = 4
CATEGORIES = {"Ennemis": "unites", "Faune et flore": "biotope", "Véhicules": "vehicules"}

# A joint binds an elliptical region of the original cutout to a periodic displacement.
# Coordinates, falloff and amplitude are fractions of the source rectangle. Phase is in turns.
def joint(x, y, rx, ry, dx, dy, phase=0):
    return (x, y, rx, ry, dx, dy, phase)


def gesture(x, y, dx, dy, side=.5):
    return [joint(x, y, .22, .23, dx, dy), joint(side, .34, .23, .26, dx*.29, dy*.24, .10)]


def foliage(bend, rise=0):
    return [joint(.26,.16,.30,.34,bend,-.025,.02), joint(.77,.22,.30,.36,bend*.78,.039,.15),
            joint(.51,.48,.45,.21,bend*.36,rise,.10)]


def breathe(x, y, scale=1):
    return [joint(x,y,.32,.28,.014*scale,-.040*scale), joint(1-x,.52,.20,.20,-.018*scale,.018*scale,.19)]


def swim(direction=1):
    head = .77 if direction==1 else .23
    return [joint(1-head,.53,.22,.40,0,.095), joint(.50,.48,.22,.40,.012,-.054,.12),
            joint(head,.44,.27,.35,.025,.027,.25)]


def wing(x, y, dy, other=.7):
    return [joint(x,y,.29,.33,-.035,dy),joint(other,.48,.22,.37,.025,-dy*.50,.08),
            joint(.52,.55,.35,.24,.008,-.018,.23)]


def legs(xs, y=.83, amplitude=.035):
    return [joint(x,y,.12,.15,amplitude*(-1)**i,-.046,.5*i+.05*i) for i,x in enumerate(xs)]


def suspension():
    return [joint(.5,.29,.82,.37,.005,.035),joint(.82,.48,.23,.19,.005,.018,.14)]


# IDs use the same identifiers as the game bible. Each motion is staged on its own painting.
# Pulses modulate existing pigments and wheels rotate a circular patch inside the painted rim.
MOTIONS = {}
def clip(ids, label, joints, fps=14, lights=(), wheels=()):
    for key in ids.split():
        if key in MOTIONS:
            raise ValueError(key)
        MOTIONS[key] = (label, joints, fps, lights, wheels)

clip("FU01", "Palpation du sol", legs([.22,.43,.65,.81])+breathe(.53,.40,.6), 14)
clip("FU02", "Foulée en suspension", legs([.13,.39,.62,.86],.77,.055)+breathe(.73,.32), 18)
clip("FU03", "Ondulation des anneaux", swim(), 14)
clip("FU04", "Battement plané", wing(.32,.20,.12,.57), 13)
clip("FU05", "Ouverture des pinces", [joint(.60,.69,.20,.25,-.045,.042),joint(.84,.73,.18,.22,.057,-.036,.13)], 13)
clip("FU06", "Nage sinueuse", swim(), 16)
clip("FU10", "Repli des pattes ravisseuses", gesture(.82,.46,-.071,.084,.62)+legs([.23,.50],.84), 15)
clip("FU11", "Redressement du fouisseur", [joint(.77,.20,.28,.34,.065,-.052),joint(.49,.66,.23,.25,-.044,.022,.14)], 12)
clip("FU12", "Bascule de voilure", wing(.32,.18,.12,.84), 14)
clip("FU13", "Battement de la queue", swim(), 16)
clip("FU14", "Respiration et hochement", breathe(.69,.47)+gesture(.86,.35,.016,.045,.62), 10)
clip("FU15", "Battement et lueur abdominale", wing(.77,.22,.13,.45), 20,[(.64,.72,.16,.15,.35)])
clip("FU16", "Oreilles en alerte", [joint(.18,.16,.13,.38,.082,-.012),joint(.33,.21,.13,.29,.048,.03,.19)],14)
clip("FU17", "Rétraction des pavillons", [joint(.30,.33,.27,.32,.032,.085),joint(.72,.23,.25,.33,-.045,.075,.12)],12)
clip("FU18", "Coup d’aile", wing(.70,.17,.145,.19), 14)
clip("FU19", "Broutage", gesture(.13,.73,-.011,.089,.67), 11)
clip("FU20", "Observation au sol", gesture(.23,.18,-.040,.066,.46), 12)
clip("FU21", "Reniflement", gesture(.15,.54,-.045,.052,.62)+[joint(.85,.77,.14,.16,.047,-.029,.18)], 15)
clip("FU22", "Veille sur corniche", gesture(.78,.15,.056,.045,.62), 11)
clip("FU23", "Bond de la martre", legs([.28,.47,.68,.84],.75,.048)+breathe(.74,.33), 17)
clip("FU24", "Nage en citerne", swim(), 16)

clip("FL01", "Frémissement des lobes", foliage(.014), 9,[(.52,.32,.45,.39,.10)])
clip("FL02 FL19", "Inclinaison des épis", foliage(.094,.018), 13)
clip("FL03", "Flexion des pointes", foliage(.049,-.02), 10)
clip("FL04 FL21 FL23", "Balancement de la couronne", foliage(.047,.012), 10)
clip("FL05", "Ondulation des rubans", foliage(.107,-.026), 14,[(.49,.44,.37,.44,.20)])
clip("FL06", "Oscillation des fleurs", foliage(.067), 12)
clip("FL10", "Inclinaison des frondes", foliage(.085,.023), 13)
clip("FL11", "Vibration des filaments", foliage(.037), 11)
clip("FL12", "Flexion autour des bulbes", foliage(.066), 12)
clip("FL13", "Balancement des branches", foliage(.061,.036), 10)
clip("FL14", "Pulsation sous la glace", foliage(.022), 10,[(.52,.50,.40,.42,.33)])
clip("FL15", "Frémissement des corolles", foliage(.039), 10)
clip("FL16", "Oscillation des lamelles", foliage(.042,.039), 12)
clip("FL17", "Balancement des tiges prismatiques", foliage(.076), 13)
clip("FL18", "Vibration des radicelles", [joint(.10,.64,.15,.34,-.016,.045),joint(.85,.47,.15,.35,.024,-.053,.17)], 14)
clip("FL20", "Flexion des joncs", foliage(.091), 14)
clip("FL22", "Frémissement du feuillage", foliage(.055), 13)
clip("FL24", "Flottaison et dérive des racines", [joint(.28,.74,.24,.37,.072,.017),joint(.75,.70,.25,.40,.052,-.021,.22),joint(.47,.27,.49,.20,.013,.022)], 12)

clip("EN01", "Reprise de visée derrière le muret", gesture(.68,.32,-.048,.032,.33))
clip("EN02", "Ajustement du tube", gesture(.81,.40,-.036,-.058,.52),13)
clip("EN03", "Vérification de la charge", gesture(.73,.79,-.04,-.05,.55),13,[(.85,.81,.10,.09,.3)])
clip("EN04", "Désignation de zone", gesture(.70,.26,.053,-.032,.31),12,[(.82,.82,.17,.12,.45)])
clip("EN05", "Armé du lancer", gesture(.25,.18,-.063,-.058,.48),16)
clip("EN06", "Portage coordonné", legs([.13,.32,.70,.91],.80,.036)+[joint(.52,.50,.36,.16,0,-.033)],15)
clip("EN07", "Stabilisation de la lunette", gesture(.80,.34,.026,-.039,.44),11)
clip("EN08", "Lecture des coordonnées", gesture(.72,.49,.028,-.058,.51),12)
clip("EN09", "Appui sur le pavois", gesture(.74,.47,.041,-.023,.33),12)
clip("EN10", "Vol stationnaire du Lynx", [joint(.52,.50,.94,.91,.016,.068),joint(.23,.15,.24,.17,.045,0,.21)],18,[(.80,.57,.10,.09,.34)])
clip("EN11", "Approche du bras de soudure", gesture(.85,.46,.056,.082,.57),15,[(.92,.63,.10,.12,.42)])
clip("EN12", "Inspection du terminal", gesture(.73,.38,-.044,-.045,.47),12)
clip("EN13", "Recherche en élévation", gesture(.80,.37,.006,-.095,.29),14,[(.55,.39,.10,.08,.25)])
clip("EN14", "Émission du brouilleur", [joint(.52,.17,.24,.36,.031,.006)],13,[(.50,.10,.19,.15,.55)])
clip("EN15", "Patrouille mécanique", legs([.15,.35,.61,.84],.78,.073)+breathe(.66,.35,.55),16)
clip("EN16", "Veille de la balise", suspension(),13,[(.32,.13,.12,.14,.58)])
clip("EN17", "Mise en tension du harpon", gesture(.80,.33,-.050,.056,.48),14)
clip("EN18", "Traction au grappin", [joint(.41,.51,.32,.31,.043,-.06),joint(.23,.79,.16,.22,.056,-.045,.15)],16)
clip("EN19", "Alignement du tireur de quai", gesture(.79,.29,-.059,.048,.38),14)
clip("EN20", "Appel au détonateur", gesture(.57,.30,-.040,.047,.45),12)
clip("EN21", "Signal au miroir", gesture(.77,.18,-.059,.042,.51),12,[(.78,.09,.11,.13,.48)])
clip("EN22", "Pose du dispositif", gesture(.70,.39,.046,-.051,.36),13)
clip("EN23", "Prise de visée sur la crête", gesture(.82,.18,-.046,.053,.39),14)
clip("EN24", "Consultation du boîtier", gesture(.76,.48,-.030,-.056,.49),12)
clip("EN25", "Signal de limite", gesture(.63,.22,.036,-.021,.33),12,[(.76,.78,.14,.17,.32)])
clip("EN26", "Mise en résonance", gesture(.61,.43,.045,.048,.39),14,[(.76,.80,.21,.19,.40)])
clip("EN27", "Signal par réfraction", gesture(.80,.33,.049,-.037,.49),13,[(.79,.36,.14,.17,.34)])
clip("EN28", "Tension du voile", [joint(.76,.48,.24,.41,.064,.028),joint(.87,.73,.13,.25,-.039,-.052,.16)],14)
clip("EN29", "Veille au poste", gesture(.74,.49,.036,-.035,.44),12)
clip("EN30", "Engin au ralenti", suspension(),14,wheels=[(.23,.74,.13)])
clip("EN31", "Inspection de l’incinérateur", gesture(.75,.51,-.031,.060,.43),14,[(.79,.48,.15,.13,.26)])
clip("EN32", "Dissipation de la fumée", [joint(.51,.13,.29,.20,.083,-.056),joint(.65,.26,.23,.17,.05,-.03,.17)],15)
clip("EN33", "Vérification du diagnostic", gesture(.74,.40,.028,-.046,.39),13,[(.76,.35,.14,.15,.36)])
clip("EN34", "Visée depuis la terrasse", gesture(.79,.54,-.041,-.045,.43),13)
clip("EN35", "Survol en formation", [joint(.70,.28,.32,.24,.03,-.055),joint(.26,.49,.21,.18,-.031,.072,.16),joint(.27,.77,.23,.19,.045,-.061,.31)],18)
clip("EN36", "Progression sous charge", legs([.13,.34,.73,.92],.84,.047)+[joint(.50,.46,.37,.19,.006,.028)],14)
clip("EN37", "Lecture du registre", gesture(.58,.22,.042,-.055,.48),11)
clip("EN38", "Appel au poste mobile", gesture(.40,.59,.027,-.035,.27),12)
clip("EN39", "Arrêt et orientation des oreilles", [joint(.79,.23,.14,.24,.039,-.044),joint(.90,.31,.12,.23,.031,.025,.16)],14)
clip("EN40", "Tri sur convoyeur", [joint(.62,.37,.18,.21,.055,-.068),joint(.74,.55,.14,.17,.069,-.042,.12)],15,[(.33,.43,.15,.21,.28)])

clip("VE03", "Inspection en élévation", gesture(.83,.40,-.01,-.053,.38),13)
clip("VE04", "Oscillation du berceau", gesture(.49,.18,.014,-.052,.21),12)
clip("VE05", "Roulement du transport", suspension(),16,wheels=[(.20,.84,.075),(.39,.84,.075),(.62,.84,.075),(.81,.84,.075)])
clip("VE06", "Maintien en vol", [joint(.50,.50,1,1,.012,.057),joint(.36,.20,.18,.14,.005,.025,.15),joint(.79,.27,.16,.13,-.008,-.023,.18)],16)
clip("VE08", "Roulis du pont", [joint(.16,.29,.37,.48,-.012,.05),joint(.81,.48,.32,.45,.014,-.039,.07)],12)
clip("VE09", "Rotation des roues et fourche", suspension(),18,wheels=[(.16,.75,.14),(.84,.75,.14)])
clip("VE10", "Manœuvre de la grue", gesture(.51,.13,.041,.059,.29),14)
clip("VE11", "Battement de la tête de forage", gesture(.85,.57,.043,.023,.62),17)
clip("VE13", "Avance de la moissonneuse", suspension(),14,wheels=[(.16,.79,.081),(.53,.76,.108)])
clip("VE14", "Stabilisation du patin", [joint(.50,.59,1,1,.018,.047),joint(.78,.65,.24,.23,.009,-.022,.16)],15)
clip("VE15", "Transfert des appuis", legs([.10,.48,.79,.93],.81,.041)+suspension(),14)
clip("VE16", "Transfert du poids de commandement", legs([.09,.23,.37,.58,.74,.93],.83,.038)+suspension(),13)
clip("VE18", "Sustentation de la navette", [joint(.50,.48,1,1,.011,.052),joint(.39,.67,.13,.18,.008,.025,.17),joint(.68,.69,.12,.18,-.008,-.023,.17)],16)


def rotate_hubs(original, wheels, turn, width, height, pad):
    result = original.copy()
    for cx, cy, radius in wheels:
        x = round(pad + cx*width)
        y = round(pad + cy*height)
        r = max(2, round(radius*width))
        patch = original.crop((x-r,y-r,x+r,y+r))
        mask = Image.new("L", patch.size)
        ImageDraw.Draw(mask).ellipse((2,2,2*r-3,2*r-3), fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(max(.7, r*.08)))
        result.paste(patch.rotate(-360*turn, Image.Resampling.BICUBIC), (x-r,y-r), mask)
    return result


def make_clip(cutout, recipe, dest):
    label, joints, fps, lights, wheels = recipe
    cutout.thumbnail((256,256), Image.Resampling.LANCZOS)
    w,h = cutout.size
    pad = 22
    cw,ch = w+2*pad,h+2*pad
    original = Image.new("RGBA", (cw,ch))
    original.paste(cutout,(pad,pad))
    atlas = Image.new("RGBA",(cw*COLS,ch*(FRAMES//COLS)))
    # Shared control vertices avoid seams between adjacent mesh cells. Pillow uses
    # top left, bottom left, bottom right, top right source quads for each output box.
    gx=np.unique(np.append(np.arange(0,cw,8),cw))
    gy=np.unique(np.append(np.arange(0,ch,8),ch))
    xx,yy=np.meshgrid(gx,gy)
    nx,ny=(xx-pad)/w,(yy-pad)/h
    inputs=[(np.exp(-1.8*(((nx-x)/rx)**2+((ny-y)/ry)**2)),dx*w,dy*h,phase)
            for x,y,rx,ry,dx,dy,phase in joints]
    py,px=np.mgrid[0:ch,0:cw]
    pigment=[(np.exp(-2*(((px-pad-w*x)/(rx*w))**2+((py-pad-h*y)/(ry*h))**2)),amp)
             for x,y,rx,ry,amp in lights]
    boxes = [(x0,y0,x1,y1) for y0,y1 in zip(gy[:-1],gy[1:]) for x0,x1 in zip(gx[:-1],gx[1:])]
    neutral = np.asarray(original)
    fingerprints=set()
    for k in range(FRAMES):
        turn = k/FRAMES
        sx,sy=xx.astype(float),yy.astype(float)
        for weight,dx,dy,phase in inputs:
            t=2*math.pi*(turn+phase)
            motion = .81*math.sin(t)+.19*math.sin(2*t-.43)
            sx-=weight*dx*motion
            sy-=weight*dy*motion
        grid=np.stack((sx,sy),axis=-1)
        quads=np.concatenate((grid[:-1,:-1],grid[1:,:-1],grid[1:,1:],grid[:-1,1:]),axis=-1)
        mesh=list(zip(boxes,quads.reshape(-1,8).tolist()))
        art=original
        if pigment:
            multiplier=1+sum(weight*amp*math.sin(2*math.pi*turn+.45) for weight,amp in pigment)
            pixels=neutral.copy()
            pixels[:,:,:3]=np.clip(pixels[:,:,:3]*multiplier[:,:,None],0,255)
            art=Image.fromarray(pixels)
        if wheels:
            art=rotate_hubs(art,wheels,turn,w,h,pad)
        # Premultiply ahead of interpolation to keep dark fringes off transparent edges.
        pose=art.convert("RGBa").transform((cw,ch),Image.Transform.MESH,mesh,Image.Resampling.BICUBIC).convert("RGBA")
        left,top,right,bottom=pose.getchannel("A").getbbox()
        if min(left,top,cw-right,ch-bottom)<2:
            raise ValueError(f"{dest.name}: clipped frame {k}")
        fingerprints.add(hashlib.sha256(pose.tobytes()).digest())
        atlas.paste(pose,((k%COLS)*cw,(k//COLS)*ch))
    if len(fingerprints)!=FRAMES:
        raise ValueError(f"{dest.name}: indistinct frames")
    atlas.save(dest,"WEBP",lossless=True,method=3)
    return {"motion":label,"fps":fps,"frames":FRAMES,"columns":COLS,"cell":[cw,ch],
            "anchor":[cw//2,pad+h],"sha256":hashlib.sha256(dest.read_bytes()).hexdigest()}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    root=Path(__file__).resolve().parents[1]
    parser.add_argument("--source",type=Path,default=root/"assets/production/catalogue-peint")
    parser.add_argument("--output",type=Path,default=root/"assets/production/mouvements-catalogue")
    args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    catalog=json.loads((args.source/"manifest.json").read_text(encoding="utf8"))
    records=[]
    for sheet in catalog["sheets"]:
        if sheet["category"] not in CATEGORIES:
            continue
        with Image.open(args.source/sheet["file"]) as plate:
            for frame in sheet["frames"]:
                key=frame["id"]
                x,y,w,h=frame["source"]
                if frame.get("isolatedFile"):
                    with Image.open(args.source/frame["isolatedFile"]) as isolated:
                        art=isolated.convert("RGBA")
                else:
                    art=plate.crop((x,y,x+w,y+h)).convert("RGBA")
                category=CATEGORIES[sheet["category"]]
                path=f"{category}/{key.lower()}.webp"
                (args.output/category).mkdir(exist_ok=True)
                print(key, flush=True)
                data=make_clip(art,MOTIONS[key],args.output/path)
                records.append({"id":key,"name":frame["name"],"category":sheet["category"],
                                "file":path,"source":frame.get("isolatedFile",sheet["file"]),
                                "sourceRect":frame["source"],**data})
    if set(MOTIONS)!={r['id'] for r in records}:
        raise ValueError("Mismatch between motion definitions and source records")
    manifest={"schema":1,"source":"../catalogue-peint/manifest.json","records":records}
    (args.output/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
    # A classic local script keeps the viewer available when opened directly using file://.
    fields=("id","name","category","file","cell","columns","fps","frames","motion")
    preview=[{k:r[k] for k in fields} for r in records]
    (args.output/"clips.js").write_text("const catalogueClips = "+json.dumps(preview,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf8")


if __name__=="__main__":
    main()
