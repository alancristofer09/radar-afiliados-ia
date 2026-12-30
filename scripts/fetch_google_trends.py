#!/usr/bin/env python3
"""Fetch Google's public Trending Now RSS for Brazil and keep a small snapshot history."""
import json
import os
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path

FEED_URL = "https://trends.google.com/trending/rss?geo=BR"
NS = {"ht": "https://trends.google.com/trending/rss"}
DATA_DIR = Path("data")
LATEST = DATA_DIR / "google-trends-br.json"
HISTORY = DATA_DIR / "google-trends-history-br.json"

def fetch_feed():
    request = urllib.request.Request(
        FEED_URL,
        headers={"User-Agent": "Mozilla/5.0 (compatible; RadarAchadinhos/1.0)"}
    )
    with urllib.request.urlopen(request, timeout=35) as response:
        root = ET.fromstring(response.read())

    items = []
    for item in root.findall(".//item"):
        query = (item.findtext("title") or "").strip()
        if not query:
            continue
        news = []
        for node in item.findall("ht:news_item", NS):
            title = (node.findtext("ht:news_item_title", namespaces=NS) or "").strip()
            url = (node.findtext("ht:news_item_url", namespaces=NS) or "").strip()
            source = (node.findtext("ht:news_item_source", namespaces=NS) or "").strip()
            if title:
                news.append({"title": title, "url": url, "source": source})
        items.append({
            "query": query,
            "traffic": (item.findtext("ht:approx_traffic", namespaces=NS) or "").strip(),
            "published": (item.findtext("pubDate") or "").strip(),
            "news": news[:3]
        })
    if not items:
        raise RuntimeError("Google Trends RSS returned no trend items; keeping the previous snapshot.")
    return items

def main():
    DATA_DIR.mkdir(exist_ok=True)
    now = datetime.now(timezone.utc).replace(microsecond=0)
    stamp = now.isoformat().replace("+00:00", "Z")
    items = fetch_feed()

    history = []
    if HISTORY.exists():
        try:
            history = json.loads(HISTORY.read_text(encoding="utf-8")).get("snapshots", [])
        except (json.JSONDecodeError, AttributeError):
            history = []

    history.append({
        "captured_at": stamp,
        "trends": [{"query": x["query"], "traffic": x["traffic"]} for x in items]
    })
    cutoff = now - timedelta(days=30)
    kept = []
    for snapshot in history:
        try:
            captured = datetime.fromisoformat(snapshot["captured_at"].replace("Z", "+00:00"))
            if captured >= cutoff:
                kept.append(snapshot)
        except (KeyError, ValueError, TypeError):
            continue

    latest = {
        "country": "BR",
        "source": FEED_URL,
        "captured_at": stamp,
        "count": len(items),
        "trends": items
    }
    HISTORY.write_text(json.dumps({
        "country": "BR",
        "source": FEED_URL,
        "retention_days": 30,
        "snapshots": kept
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    LATEST.write_text(json.dumps(latest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved {len(items)} Brazilian trends and {len(kept)} snapshots at {stamp}")

if __name__ == "__main__":
    main()
