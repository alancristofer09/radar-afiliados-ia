#!/usr/bin/env python3
"""Collect public, low-frequency market signals without logging in or scraping private pages.

Google: public Trending Now RSS (broad searches; only product matches are surfaced).
YouTube: public search RSS (recent public video titles, not views or sales).
TikTok and Meta are intentionally not scraped: their public interfaces are unstable,
personalized, login-gated, or governed by platform restrictions. The UI links to them
for manual confirmation and never fabricates counts.
"""
import json, re, time, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path

OUT = Path("data/market-signals-br.json")
GOOGLE = "https://trends.google.com/trending/rss?geo=BR"
YT = "https://www.youtube.com/feeds/videos.xml?search_query="
NOW = datetime.now(timezone.utc).replace(microsecond=0)
STAMP = NOW.isoformat().replace("+00:00", "Z")
WINDOW_DAYS = 14
CLUSTERS = [
 {"id":"ventilacao","name":"Ventilação e calor","query":"ventilador portátil","terms":["ventilador portátil","mini ventilador","climatizador portátil","ventilador de mesa"],"emoji":"🌬️"},
 {"id":"organizacao","name":"Organização da casa","query":"organizador de cozinha","terms":["organizador de cozinha","organizador de armário","organizador de gaveta","organizador de pia"],"emoji":"🏠"},
 {"id":"cozinha","name":"Utilidades de cozinha","query":"utensílios de cozinha úteis","terms":["utensílios de cozinha","potes herméticos","mini seladora","escorredor retrátil"],"emoji":"🍳"},
 {"id":"celular","name":"Acessórios para celular","query":"acessórios para celular","terms":["suporte para celular","carregador portátil","luz led celular","acessórios para celular"],"emoji":"📱"},
 {"id":"beleza","name":"Beleza prática","query":"acessórios de beleza","terms":["modelador sem calor","organizador maquiagem","escova secadora","acessórios de beleza"],"emoji":"✨"},
 {"id":"pets","name":"Produtos para pets","query":"acessórios para pets","terms":["bebedouro portátil pet","escova tira pelos","brinquedo interativo cachorro","acessórios para pets"],"emoji":"🐾"},
 {"id":"viagem","name":"Viagem e mobilidade","query":"organizador de mala","terms":["organizador de mala","necessaire viagem","bolsa dobrável","frascos de viagem"],"emoji":"🧳"},
 {"id":"estudo","name":"Estudo e rotina","query":"organização de estudos","terms":["organizador de mesa","luminária de mesa","mochila escolar","etiquetadora portátil"],"emoji":"🎒"},
 {"id":"limpeza","name":"Limpeza prática","query":"escova elétrica limpeza","terms":["escova elétrica limpeza","mop compacto","removedor de pelos","limpeza doméstica"],"emoji":"🧽"}
]

def fetch(url):
 req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 (compatible; RadarAchadinhos/1.0; +https://github.com/alancristofer09/radar-afiliados-ia)","Accept":"application/atom+xml,application/rss+xml,application/xml,text/xml"})
 with urllib.request.urlopen(req,timeout=22) as r: return r.read()

def norm(s):
 s=(s or "").lower()
 s=re.sub(r"[^a-z0-9áéíóúâêôãõç ]+"," ",s)
 return re.sub(r"\s+"," ",s).strip()

def parse_google():
 root=ET.fromstring(fetch(GOOGLE)); ns={"ht":"https://trends.google.com/trending/rss"}
 rows=[]
 for item in root.findall(".//item"):
  rows.append({"query":(item.findtext("title") or "").strip(),"traffic":(item.findtext("ht:approx_traffic",namespaces=ns) or "").strip(),"published":(item.findtext("pubDate") or "").strip(),"url":(item.findtext("link") or "").strip()})
 return rows

def parse_youtube(query):
 url=YT+urllib.parse.quote(query)
 root=ET.fromstring(fetch(url))
 ns={"a":"http://www.w3.org/2005/Atom","yt":"http://www.youtube.com/xml/schemas/2015"}
 rows=[]
 for entry in root.findall("a:entry",ns):
  title=(entry.findtext("a:title",default="",namespaces=ns) or "").strip()
  link=entry.find("a:link",ns)
  published=(entry.findtext("a:published",default="",namespaces=ns) or "").strip()
  author=entry.find("a:author/a:name",ns)
  if title and link is not None:
   rows.append({"title":title,"url":link.attrib.get("href",""),"published":published,"channel":author.text if author is not None else ""})
 return rows

def parse_date(value):
 try: return datetime.fromisoformat(value.replace("Z","+00:00"))
 except Exception: return None

def main():
 OUT.parent.mkdir(exist_ok=True)
 errors=[]; google=[]
 try: google=parse_google()
 except Exception as e: errors.append({"source":"Google Trends","message":str(e)[:180]})
 results=[]
 for c in CLUSTERS:
  videos=[]; failed=0
  # 2 focused searches per cluster to reduce requests and avoid aggressive polling.
  for q in c["terms"][:2]:
   try:
    videos.extend(parse_youtube(q)); time.sleep(0.35)
   except Exception: failed+=1
  unique={}
  for v in videos:
   unique[v["url"]]=v
  recent=[]
  for v in unique.values():
   dt=parse_date(v["published"])
   if dt and NOW-timedelta(days=WINDOW_DAYS)<=dt<=NOW+timedelta(hours=1):
    v["age_days"]=max(0,round((NOW-dt).total_seconds()/86400,1)); recent.append(v)
  recent.sort(key=lambda x:x.get("published",""),reverse=True)
  matched=[]
  terms=[norm(x) for x in c["terms"]]
  for g in google:
   q=norm(g["query"])
   if any(term in q or q in term for term in terms if len(term)>6):
    matched.append(g)
  # This is a transparent heuristic for observed public signals, NOT demand or sales.
  yt_points=min(40,len(recent)*5)
  google_points=min(30,len(matched)*15)
  recency_points=0
  if recent:
   youngest=min(v["age_days"] for v in recent)
   recency_points=max(0,20-int(youngest*2))
  score=min(90,yt_points+google_points+recency_points)
  results.append({
   "id":c["id"],"name":c["name"],"query":c["query"],"emoji":c["emoji"],"terms":c["terms"],
   "google":{"matches":matched[:5],"count":len(matched),"status":"ok" if google else "unavailable"},
   "youtube":{"videos":recent[:8],"count_14d":len(recent),"status":"partial" if failed and recent else ("unavailable" if failed and not recent else "ok")},
   "signal_score":score,
   "signal_label":"Sinais públicos observados" if (matched or recent) else "Sem sinal suficiente nesta coleta",
   "confidence":"média" if matched and len(recent)>=3 else ("baixa" if matched or recent else "insuficiente")
  })
 payload={
  "country":"BR","captured_at":STAMP,"window_days":WINDOW_DAYS,
  "method":"Google Trending Now RSS + YouTube public search RSS; no private scraping, no login, no paid API.",
  "sources":{
   "google":{"status":"ok" if google else "unavailable","items":len(google),"url":GOOGLE},
   "youtube":{"status":"ok" if any(x["youtube"]["count_14d"] for x in results) else "unavailable","note":"Recent public video entries; RSS does not expose reliable view counts."},
   "tiktok":{"status":"manual","url":"https://ads.tiktok.com/business/creativecenter/inspiration/popular/hashtag/pc/en"},
   "facebook":{"status":"manual","url":"https://www.facebook.com/ads/library/"}
  },
  "errors":errors,"clusters":results
 }
 OUT.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 print("Saved market signals:",len(results),"clusters; Google:",len(google),"YouTube entries:",sum(x["youtube"]["count_14d"] for x in results))
if __name__=="__main__": main()
