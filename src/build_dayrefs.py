# Usage: save the manuscript as MANUSCRIPT.md at the top of the repository (never commit it), then run: python3 src/build_dayrefs.py
# Reads the manuscript (kept outside the repo) and writes only verse numbers: which Qur'an verses each chapter cites.
import json,re,collections,sys
t=open("MANUSCRIPT.md").read()
q=json.load(open("public/data/quran.json")); ay={s[0]:s[4] for s in q["surahs"]}
rd=json.load(open("src/content/reading_days.json")); days=rd if isinstance(rd,list) else rd.get("days")
ch2day={}; chtitle={}
for x in days:
    for s in x["segments"]:
        m=re.search(r"Chapter (\d+):\s*(.*?)\\?$",s["title"])
        if m: ch2day[int(m.group(1))]=x["day"]; chtitle[int(m.group(1))]=m.group(2).strip("\\ ")
heads=[(m.start(),int(m.group(1))) for m in re.finditer(r"^#+\s*\**\s*(?:Day\s+\d+\s+—\s+)?Chapter\s+(\d+)[^\n]*",t,re.M)]
last={}
for pos,n in heads: last[n]=pos
order=sorted(last.items(), key=lambda kv: kv[1]); endall=t.index("# **Closing Prayer**")
BIBLE=r"(Matthew|Mark|Luke|John|Psalms?|Proverbs|Romans|Corinthians|Philippians|James|Genesis|Exodus|Isaiah|Zechariah|Ecclesiastes|Galatians|Ephesians|Hebrews|Peter|Timothy|Deuteronomy|Micah|Job|Kings|Samuel|Colossians|Thessalonians|Jeremiah|Leviticus|Numbers|Acts|Revelation|Sermon|Letter|Saying|Hadith|Bukh|Muslim|Tirmidh|Dawud|Majah|Kafi|Bihar|Nahj)"
rx=re.compile(r"(?<![\d:])(\d{1,3}):(\d{1,3})(?:\s*[–-]\s*(\d{1,3}))?(?![\d:])")
def refs_of(c):
    out=[]
    for m in rx.finditer(c):
        s,a=int(m.group(1)),int(m.group(2)); b=int(m.group(3)) if m.group(3) else None
        pre=c[max(0,m.start()-28):m.start()]; post=c[m.end():m.end()+6]
        if re.search(BIBLE+r"[\s\w.,’']{0,14}$",pre) or re.search(r"^\s*(a\.?m|p\.?m|AM|PM)",post) or s not in ay or a<1 or a>ay[s] or (b and (b<=a or b>ay[s])): continue
        r=f"{s}:{a}"+(f"-{b}" if b else "")
        if r not in out: out.append(r)
    return out
D=collections.OrderedDict()
pre=t[t.index("# **Preface**"):t.index("# **Part One")]; pr=refs_of(pre)
if pr: D.setdefault("0",[]).append({"ch":0,"title":"Preface","refs":pr})
for idx,(n,pos) in enumerate(order):
    end=order[idx+1][1] if idx+1<len(order) else endall
    r=refs_of(t[pos:end])
    if r: D.setdefault(str(ch2day[n]),[]).append({"ch":n,"title":chtitle.get(n,""),"refs":r})
# surahs the book names as a whole, by chapter (checked by hand against the manuscript)
SUR={"1":[[55,1],[102,1],[94,3]],"5":[[103,17]]}
json.dump({"days":D,"surahs":SUR},open("src/content/day_refs.json","w"),ensure_ascii=False,separators=(",",":"))
print({d:[(c["ch"],len(c["refs"])) for c in v] for d,v in D.items()}); print("total",sum(len(c["refs"]) for v in D.values() for c in v), "| titles:",[chtitle[k] for k in (1,2,3,17)])
