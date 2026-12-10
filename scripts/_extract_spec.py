import json, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
p = "C:/Users/Asus/.claude/projects/C--/c7aa1818-bc79-45cd-ba33-3c107049350c.jsonl"
hits = []
for line in open(p, encoding="utf-8"):
    try:
        d = json.loads(line)
    except Exception:
        continue
    if d.get("type") != "user":
        continue
    c = d.get("message", {}).get("content", "")
    texts = []
    if isinstance(c, str):
        texts = [c]
    elif isinstance(c, list):
        texts = [b.get("text", "") for b in c if isinstance(b, dict)]
    for t in texts:
        if "Step 6" in t and len(t) > 2000:
            hits.append(t)
print("hits:", len(hits))
for h in hits[-3:]:
    print("=" * 40)
    print(h)
