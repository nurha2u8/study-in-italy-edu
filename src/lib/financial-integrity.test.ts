import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith(".test.ts") && !entry.name.endsWith(".test.tsx")) {
      out.push(full);
    }
  }
  return out;
}

describe("Task 11B.1 Financial Integrity & Canonical University Link Regressions", () => {
  const sourceFiles = walkFiles(ROOT);

  it("never links university cards or directories to legacy /blog/$slug", () => {
    const offenders: string[] = [];
    for (const file of sourceFiles) {
      const text = fs.readFileSync(file, "utf8");
      if (/to=["']\/blog\/\$slug["']/.test(text)) {
        offenders.push(path.relative(ROOT, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("never contains unverified €8,500, €6,079.45, 'no fixed euro threshold', 6-month bank statement, or 'Verified Financial Benchmarks' promises", () => {
    const forbidden = [
      /€\s*8,500/,
      /€\s*৮,৫০০/,
      /6,079\.45/,
      /no fixed (?:euro|financial) threshold/i,
      /কোনো নির্দিষ্ট ইউরো সীমা/,
      /6-month (?:active )?bank statement/i,
      /Verified Financial Benchmarks/i,
      /Up to €8,500\/yr Cash Living Grant/i,
    ];
    const hits: string[] = [];
    for (const file of sourceFiles) {
      const text = fs.readFileSync(file, "utf8");
      for (const rx of forbidden) {
        if (rx.test(text)) {
          hits.push(`${path.relative(ROOT, file)} matched ${rx}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });
});
