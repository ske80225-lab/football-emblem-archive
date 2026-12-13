"""FIFAランキング上位の代表チーム：英語版記事からバッジ画像・連盟・愛称・ホームスタジアム・協会創設年を取得

usage（tools/ で実行）:
  python3 nt_fetch.py          # 1〜50位  → _work/nt_parsed.json
  python3 nt_fetch.py 51 100   # 51〜100位 → _work/nt_parsed_51-100.json
"""
import json, re, sys, urllib.parse
import fetch_clubs as F

# (rank, country key, 英語版記事名)  2026-11-25 時点（FotMob）
TEAMS = [
 (1,"spain","Spain national football team"),(2,"argentina","Argentina national football team"),
 (3,"france","France national football team"),(4,"england","England national football team"),
 (5,"portugal","Portugal national football team"),(6,"brazil","Brazil national football team"),
 (7,"morocco","Morocco national football team"),(8,"belgium","Belgium national football team"),
 (9,"netherlands","Netherlands national football team"),(10,"colombia","Colombia national football team"),
 (11,"germany","Germany national football team"),(12,"switzerland","Switzerland national football team"),
 (13,"mexico","Mexico national football team"),(14,"italy","Italy national football team"),
 (15,"croatia","Croatia national football team"),(16,"usa","United States men's national soccer team"),
 (17,"japan","Japan national football team"),(18,"senegal","Senegal national football team"),
 (19,"norway","Norway national football team"),(20,"uruguay","Uruguay national football team"),
 (21,"denmark","Denmark national football team"),(22,"austria","Austria national football team"),
 (23,"iran","Iran national football team"),(24,"ecuador","Ecuador national football team"),
 (25,"canada","Canada men's national soccer team"),(26,"egypt","Egypt national football team"),
 (27,"australia","Australia men's national soccer team"),(28,"ivorycoast","Ivory Coast national football team"),
 (29,"nigeria","Nigeria national football team"),(30,"korea","South Korea national football team"),
 (31,"paraguay","Paraguay national football team"),(32,"algeria","Algeria national football team"),
 (33,"turkey","Turkey national football team"),(34,"sweden","Sweden men's national football team"),
 (35,"russia","Russia national football team"),(36,"ukraine","Ukraine national football team"),
 (37,"hungary","Hungary national football team"),(38,"poland","Poland national football team"),
 (39,"drcongo","DR Congo national football team"),(40,"greece","Greece national football team"),
 (41,"wales","Wales national football team"),(42,"cameroon","Cameroon national football team"),
 (43,"mali","Mali national football team"),(44,"scotland","Scotland national football team"),
 (45,"panama","Panama national football team"),(46,"serbia","Serbia national football team"),
 (47,"slovakia","Slovakia national football team"),(48,"southafrica","South Africa national soccer team"),
 (49,"slovenia","Slovenia national football team"),(50,"venezuela","Venezuela national football team"),
 (51,"chile","Chile national football team"),(52,"peru","Peru national football team"),
 (53,"czech","Czech Republic national football team"),(54,"saudi","Saudi Arabia national football team"),
 (55,"costarica","Costa Rica national football team"),(56,"ireland","Republic of Ireland national football team"),
 (57,"bosnia","Bosnia and Herzegovina national football team"),(58,"romania","Romania national football team"),
 (59,"burkinafaso","Burkina Faso national football team"),(60,"uzbekistan","Uzbekistan national football team"),
 (61,"qatar","Qatar national football team"),(62,"iraq","Iraq national football team"),
 (63,"northernireland","Northern Ireland national football team"),(64,"tunisia","Tunisia national football team"),
 (65,"albania","Albania national football team"),(66,"uae","United Arab Emirates national football team"),
 (67,"jamaica","Jamaica national football team"),(68,"honduras","Honduras national football team"),
 (69,"ghana","Ghana national football team"),(70,"iceland","Iceland men's national football team"),
 (71,"capeverde","Cape Verde national football team"),(72,"jordan","Jordan national football team"),
 (73,"northmacedonia","North Macedonia national football team"),(74,"georgia","Georgia national football team"),
 (75,"finland","Finland men's national football team"),(76,"israel","Israel national football team"),
 (77,"montenegro","Montenegro national football team"),(78,"kosovo","Kosovo national football team"),
 (79,"bolivia","Bolivia national football team"),(80,"guinea","Guinea national football team"),
 (81,"curacao","Curaçao national football team"),(82,"oman","Oman national football team"),
 (83,"angola","Angola national football team"),(84,"newzealand","New Zealand men's national football team"),
 (85,"benin","Benin national football team"),(86,"haiti","Haiti national football team"),
 (87,"gabon","Gabon national football team"),(88,"syria","Syria national football team"),
 (89,"uganda","Uganda national football team"),(90,"thailand","Thailand national football team"),
 (91,"zambia","Zambia national football team"),(92,"palestine","Palestine national football team"),
 (93,"bulgaria","Bulgaria national football team"),(94,"belarus","Belarus national football team"),
 (95,"china","China national football team"),(96,"bahrain","Bahrain national football team"),
 (97,"guatemala","Guatemala national football team"),(98,"mozambique","Mozambique national football team"),
 (99,"vietnam","Vietnam national football team"),(100,"tajikistan","Tajikistan national football team"),
]
LO, HI = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (1, 50)
TEAMS = [t for t in TEAMS if LO <= t[0] <= HI]
OUT = "nt_parsed.json" if (LO, HI) == (1, 50) else f"nt_parsed_{LO}-{HI}.json"

en = F.batch_query([t for _,_,t in TEAMS], "en", {"prop":"revisions|langlinks","rvprop":"content","rvslots":"main","lllang":"ja"})
out = []
for rank, c, t in TEAMS:
    p = en.get(t, {})
    txt = p.get("revisions",[{}])[0].get("slots",{}).get("main",{}).get("content","")
    m = re.search(r"\{\{\s*Infobox national football team", txt, re.I)
    box = txt[m.start():m.start()+8000] if m else ""
    img = re.sub(r"<!--.*?-->", "", F.field(box, ["Badge","badge","Logo","logo"]), flags=re.S).strip()
    img = re.sub(r"^\[\[|\]\]$","",img); img = re.sub(r"^(File|Image):","",img,flags=re.I).split("|")[0].strip()
    img = urllib.parse.unquote(img)
    if not re.search(r"\.(svg|png|jpe?g|gif)$", img, re.I): img = ""
    out.append({"rank":rank,"country":c,"enTitle":p.get("title"),"ja":(p.get("langlinks") or [{}])[0].get("title"),
        "image":img,"conf":F.clean(F.field(box,["Confederation"])),"assoc":F.clean(F.field(box,["Association"])),
        "nickEn":F.clean(F.field(box,["Nickname"])),"stadiumEn":F.clean(F.field(box,["Home Stadium","home stadium"])),
        "code":F.clean(F.field(box,["FIFA Trigramme"]))})
ja = F.batch_query([x["ja"] for x in out if x["ja"]], "ja", {"prop":"revisions","rvprop":"content","rvslots":"main"})
for x in out:
    txt = ja.get(x["ja"],{}).get("revisions",[{}])[0].get("slots",{}).get("main",{}).get("content","") if x["ja"] else ""
    i = txt.find("{{サッカーナショナルチーム"); j = txt[i:i+6000] if i>=0 else ""
    x.update(nickJa=F.clean(F.field(j,["愛称"])), assocJa=F.clean(F.field(j,["協会"])), stadiumJa=F.clean(F.field(j,["ホームスタジアム"])))
files = sorted({"File:"+x["image"].replace("_"," ") for x in out if x["image"]})
url = {}
r = F.api({"action":"query","titles":"|".join(files),"prop":"imageinfo","iiprop":"url","iiurlwidth":500})
norm = {n["to"]:n["from"] for n in r["query"].get("normalized",[])}
for p in r["query"]["pages"]:
    ii = p.get("imageinfo")
    if ii: url[norm.get(p["title"],p["title"])] = (ii[0].get("thumburl") or ii[0]["url"]).split("?")[0]
for x in out:
    e = url.get("File:"+x["image"].replace("_"," ")) if x["image"] else None
    x["emblem"] = e.split("?")[0] if e else None
# 協会の創設年（代表記事の Association 欄のリンク先から）
assoc = {}
for x in out:
    t = en.get(x["enTitle"] and next((k for k in en if en[k].get("title")==x["enTitle"]), None) or "", {})
    t = t.get("revisions",[{}])[0].get("slots",{}).get("main",{}).get("content","")
    m = re.search(r"\|\s*Association\s*=\s*\[\[([^|\]]+)", t); x["assocEn"] = m.group(1) if m else None
a = F.batch_query([x["assocEn"] for x in out if x["assocEn"]], "en", {"prop":"revisions","rvprop":"content","rvslots":"main"})
for x in out:
    t = a.get(x["assocEn"],{}).get("revisions",[{}])[0].get("slots",{}).get("main",{}).get("content","") if x["assocEn"] else ""
    x["founded"] = F.year(F.field(t[:8000],["founded","Founded","formation"]))
json.dump(out, open(OUT,"w"), ensure_ascii=False, indent=1)
print("no emblem:", [x["country"] for x in out if not x["emblem"]])
