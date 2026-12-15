/**
 * So sánh key giữa vi/ và en/ — xử lý đúng flat key có dấu chấm (e.g. "client.retail")
 * Chỉ so sánh key ở cùng level, không flatten nested path.
 */
import { readdirSync, readFileSync } from 'fs';
import { resolve } from 'path';

const files = readdirSync(resolve('src/locales/vi')).filter((f) => f.endsWith('.json'));
const localesDir = resolve('src/locales');

/**
 * Thu thập tất cả key paths, giữ nguyên key có dấu chấm bằng cách quote lại.
 * Ví dụ: { a: { "b.c": "x", d: "y" } } → ["a.['b.c']", "a.d"]
 */
function getAllKeys(obj, prefix = '') {
  const keys = [];
  for (const [key, value] of Object.entries(obj)) {
    // Nếu key chứa dấu chấm → quote lại để phân biệt với nesting
    const safeKey = key.includes('.') ? `['${key}']` : key;
    const fullKey = prefix ? `${prefix}.${safeKey}` : safeKey;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...getAllKeys(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

let totalMissing = 0;

for (const file of files) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`FILE: ${file}`);
  console.log('='.repeat(60));

  let viData, enData;
  try {
    viData = JSON.parse(readFileSync(resolve(localesDir, 'vi', file), 'utf-8'));
  } catch {
    console.log(`  ❌ vi/${file} not found or invalid JSON`);
    continue;
  }
  try {
    enData = JSON.parse(readFileSync(resolve(localesDir, 'en', file), 'utf-8'));
  } catch {
    console.log(`  ❌ en/${file} not found or invalid JSON`);
    continue;
  }

  const viKeys = new Set(getAllKeys(viData));
  const enKeys = new Set(getAllKeys(enData));

  const missingInEn = [...viKeys].filter(k => !enKeys.has(k));
  const missingInVi = [...enKeys].filter(k => !viKeys.has(k));

  if (missingInEn.length === 0 && missingInVi.length === 0) {
    console.log(`  ✅ Synced — ${viKeys.size} keys match`);
  } else {
    if (missingInEn.length > 0) {
      console.log(`\n  🔴 Missing in EN (${missingInEn.length} keys):`);
      for (const k of missingInEn) console.log(`    - ${k}`);
      totalMissing += missingInEn.length;
    }
    if (missingInVi.length > 0) {
      console.log(`\n  🔴 Missing in VI (${missingInVi.length} keys):`);
      for (const k of missingInVi) console.log(`    - ${k}`);
      totalMissing += missingInVi.length;
    }
  }
}

if (totalMissing === 0) {
  console.log(`\n🎉 All files synced!`);
} else {
  console.log(`\n⚠️  ${totalMissing} missing keys total.`);
}
