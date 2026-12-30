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
HISTORY = Path("data/market-signals-history-br.json")
GOOGLE = "https://trends.google.com/trending/rss?geo=BR"
YT = "https://openrss.org/youtube.com/results?search_query="
NOW = datetime.now(timezone.utc).replace(microsecond=0)
STAMP = NOW.isoformat().replace("+00:00", "Z")
WINDOW_DAYS = 14
CLUSTERS = [
 {"id":"ventilacao","name":"Ventilação e calor","query":"ventilador portátil","terms":["ventilador portátil","mini ventilador","climatizador portátil","ventilador de mesa"],"emoji":"🌬️","shopee_fit":"Alta se preço acessível: demonstração imediata do alívio do calor.","viral_angle":"Teste visual de antes/depois e reação ao calor.","viral_formats":["teste em ambiente quente","comparação de tamanho","vale a pena?"]},
 {"id":"organizacao","name":"Organização da casa","query":"organizador de cozinha","terms":["organizador de cozinha","organizador de armário","organizador de gaveta","organizador de pia"],"emoji":"🏠","shopee_fit":"Muito bom quando barato, compacto e resolve bagunça visível.","viral_angle":"Transformação satisfatória, organização e antes/depois.","viral_formats":["gaveta caótica para organizada","satisfying restock","truque de espaço"]},
 {"id":"cozinha","name":"Utilidades de cozinha","query":"utensílios de cozinha úteis","terms":["utensílios de cozinha","potes herméticos","mini seladora","escorredor retrátil"],"emoji":"🍳","shopee_fit":"Forte para itens baratos com função demonstrável em poucos segundos.","viral_angle":"Surpresa, truque visual e satisfação ao resolver um problema.","viral_formats":["objeto inesperado em ação","teste rápido","truque de cozinha"]},
 {"id":"celular","name":"Acessórios para celular","query":"acessórios para celular","terms":["suporte para celular","carregador portátil","luz led celular","acessórios para celular"],"emoji":"📱","shopee_fit":"Bom para acessórios de baixo ticket e utilidade cotidiana; checar compatibilidade.","viral_angle":"Demonstração inesperada, setup e melhoria visual.","viral_formats":["setup antes/depois","função escondida","teste de praticidade"]},
 {"id":"beleza","name":"Beleza prática","query":"acessórios de beleza","terms":["modelador sem calor","organizador maquiagem","escova secadora","acessórios de beleza"],"emoji":"✨","shopee_fit":"Acessórios baratos e simples podem converter; evitar promessas irreais.","viral_angle":"Transformação visual, tutorial rápido e resultado satisfatório.","viral_formats":["transformação em poucos segundos","get ready with me","teste honesto"]},
 {"id":"pets","name":"Produtos para pets","query":"acessórios para pets","terms":["bebedouro portátil pet","escova tira pelos","brinquedo interativo cachorro","acessórios para pets"],"emoji":"🐾","shopee_fit":"Itens acessíveis e úteis para rotina, passeio ou limpeza.","viral_angle":"Reação espontânea de animais, fofura e identificação.","viral_formats":["reação do pet","pet testando novidade","situação engraçada"]},
 {"id":"viagem","name":"Viagem e mobilidade","query":"organizador de mala","terms":["organizador de mala","necessaire viagem","bolsa dobrável","frascos de viagem"],"emoji":"🧳","shopee_fit":"Priorizar itens compactos e acessíveis que resolvam um perrengue comum.","viral_angle":"Demonstração de espaço, praticidade e hacks de viagem.","viral_formats":["como cabe tudo?","arrume a mala comigo","perrengue resolvido"]},
 {"id":"estudo","name":"Estudo e rotina","query":"organização de estudos","terms":["organizador de mesa","luminária de mesa","mochila escolar","etiquetadora portátil"],"emoji":"🎒","shopee_fit":"Bom para itens de baixo custo que organizam a rotina.","viral_angle":"Rotina satisfatória, setup e identificação com estudo/trabalho.","viral_formats":["desk makeover","rotina organizada","antes/depois da mesa"]},
 {"id":"limpeza","name":"Limpeza prática","query":"escova elétrica limpeza","terms":["escova elétrica limpeza","mop compacto","removedor de pelos","limpeza doméstica"],"emoji":"🧽","shopee_fit":"Excelente se preço baixo e resultado fácil de provar; verificar durabilidade.","viral_angle":"Conteúdo satisfatório com sujeira removida e transformação nítida.","viral_formats":["limpeza satisfying","metade limpa/metade suja","teste de esforço"]}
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
 rows=[]
 # OpenRSS search feeds may be Atom or RSS; accept both formats.
 entries=list(root.findall(".//{http://www.w3.org/2005/Atom}entry"))+list(root.findall(".//item"))
 for entry in entries:
  def child_text(names):
   for name in names:
    el=entry.find(name)
    if el is not None and el.text: return el.text.strip()
   return ""
  title=child_text(["{http://www.w3.org/2005/Atom}title","title"])
  published=child_text(["{http://www.w3.org/2005/Atom}published","{http://purl.org/dc/terms/}created","pubDate"])
  link_el=entry.find("{http://www.w3.org/2005/Atom}link")
  link=link_el.attrib.get("href","") if link_el is not None else child_text(["link"])
  author=entry.find("{http://www.w3.org/2005/Atom}author/{http://www.w3.org/2005/Atom}name")
  channel=author.text.strip() if author is not None and author.text else ""
  if title and link: rows.append({"title":title,"url":link,"published":published,"channel":channel})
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
  query_errors=[]
  for q in c["terms"][:2]:
   try:
    found=parse_youtube(q); videos.extend(found); time.sleep(0.6)
   except Exception as e:
    failed+=1
    query_errors.append({"query":q,"message":str(e)[:180]})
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
   # Ignore short/noisy queries (e.g. "dou") and require a meaningful
   # product-term overlap; RSS items are not automatically product trends.
   q_tokens={w for w in q.split() if len(w)>=4}
   if len(q)<5 or not q_tokens:
    continue
   hit=False
   for term in terms:
    term_tokens={w for w in term.split() if len(w)>=4}
    if term and (term in q or (q in term and len(q)>=7) or (q_tokens & term_tokens)):
     hit=True
     break
   if hit:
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
   "shopee_fit":c.get("shopee_fit","Selecionar itens acessíveis, úteis e fáceis de demonstrar."),
   "viral_angle":c.get("viral_angle","Avaliar curiosidade, transformação, identificação e compartilhamento."),
   "viral_formats":c.get("viral_formats",[]),
   "google":{"matches":matched[:5],"count":len(matched),"status":"ok" if google else "unavailable"},
   "youtube":{"videos":recent[:8],"count_14d":len(recent),"status":"partial" if failed and recent else ("unavailable" if failed and not recent else "ok"),"queries_attempted":c["terms"][:2],"errors":query_errors},
   "signal_score":score,
   "signal_label":"Sinais públicos observados" if (matched or recent) else "Sem sinal suficiente nesta coleta",
   "confidence":"média" if matched and len(recent)>=3 else ("baixa" if matched or recent else "insuficiente")
  })
 # Keep snapshots so future versions can compare repeated observations. A single
 # collection is never presented as a trend; this is a history log, not demand data.
 try:
  history=json.loads(HISTORY.read_text(encoding="utf-8")) if HISTORY.exists() else {"country":"BR","snapshots":[]}
 except Exception:
  history={"country":"BR","snapshots":[]}
 snapshot={"captured_at":STAMP,"clusters":[{"id":x["id"],"google_matches":x["google"]["count"],"youtube_videos_14d":x["youtube"]["count_14d"],"google_status":x["google"]["status"],"youtube_status":x["youtube"]["status"]} for x in results]}
 history.setdefault("snapshots",[]).append(snapshot)
 cutoff=NOW-timedelta(days=90)
 kept=[]
 for item in history["snapshots"]:
  dt=parse_date(item.get("captured_at",""))
  if dt and dt>=cutoff: kept.append(item)
 history["snapshots"]=kept[-400:]
 HISTORY.write_text(json.dumps(history,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 payload={
  "country":"BR","captured_at":STAMP,"window_days":WINDOW_DAYS,
  "history":{"snapshots":len(history["snapshots"]),"retention_days":90,"note":"Histórico de coletas; tendência só deve ser calculada após observações suficientes e comparáveis."},
  "method":"Google Trending Now RSS (only current trending topics) + OpenRSS YouTube search feeds (recent public uploads); no private scraping, no login, no paid API. This does not measure sales or absolute search volume.",
  "sources":{
   "google":{"status":"ok" if google else "unavailable","items":len(google),"url":GOOGLE,"scope":"Trending Now: up to 10 current topics, not historical interest by product."},
   "youtube":{"status":"ok" if any(x["youtube"]["status"]=="ok" and x["youtube"]["count_14d"] for x in results) else ("partial" if any(x["youtube"]["status"]=="ok" for x in results) else "unavailable"),"note":"OpenRSS search feeds; recent public uploads only. No reliable view counts or sales data.","errors":[e for x in results for e in x["youtube"].get("errors",[])]},
   "tiktok":{"status":"manual","url":"https://ads.tiktok.com/business/creativecenter/inspiration/popular/hashtag/pc/en"},
   "facebook":{"status":"manual","url":"https://www.facebook.com/ads/library/"}
  },
  "errors":errors,"clusters":results
 }
 OUT.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 print("Saved market signals:",len(results),"clusters; Google Trending Now topics:",len(google),"YouTube entries:",sum(x["youtube"]["count_14d"] for x in results))
 print("YouTube status:",payload["sources"]["youtube"]["status"],"errors:",len(payload["sources"]["youtube"]["errors"]))
if __name__=="__main__": main()
