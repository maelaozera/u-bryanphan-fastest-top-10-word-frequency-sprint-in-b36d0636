// Fastest Top-10 Word Frequency Sprint in Node.
// Byte scan over the input buffer. Words of up to 3 letters are counted in a
// direct array indexed by their base-32 packing (digits 1..26, so the packing
// is exact and length is implicit). Longer words go into an open-addressing
// hash table over typed arrays: the first six letters pack exactly into one
// int32 and the next six into another, so words up to 12 letters are matched
// exactly by their two packed keys with no byte comparison. Words longer
// than 12 letters fold both packings into a 32-bit hash and are always
// verified by an exact byte comparison against the first occurrence, so a
// hash collision can never merge two different words.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const inName = readdirSync(inDir).find((name) => name.endsWith('.in'));
const buf = readFileSync(inDir + '/' + inName);
const n = buf.length;

// Direct counts for words of 1..3 letters: packed key < 32^3.
const shortCounts = new Int32Array(32768);
const shortStart = new Int32Array(32768);
const shortTouched = [];

// Hash table, allocated lazily on the first word longer than 3 letters.
// Entry stride 5: packed/hash key, start+1 (0 = empty), length, count, second key.
let cap = n < 1100000 ? 131072 : 65536;
let mask = cap - 1;
let tab = null;
let distinct = 0;

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) {
    i++;
    continue;
  }
  const start = i;
  let p = 0;
  let q = 0;
  let cnt = 0;
  while (c >= 97 && c <= 122 && cnt < 6) {
    p = (p << 5) + c - 96;
    i++;
    cnt++;
    c = buf[i];
  }
  if (c >= 97 && c <= 122) {
    cnt = 0;
    while (c >= 97 && c <= 122 && cnt < 6) {
      q = (q << 5) + c - 96;
      i++;
      cnt++;
      c = buf[i];
    }
    if (c >= 97 && c <= 122) {
      p = (Math.imul(p, 1000003) ^ q) | 0;
      q = 0;
      while (c >= 97 && c <= 122) {
        p = (p << 5) + c - 96;
        i++;
        c = buf[i];
      }
    }
  }
  const len = i - start;
  if (len <= 3) {
    if (shortCounts[p] === 0) {
      shortTouched.push(p);
      shortStart[p] = start;
    }
    shortCounts[p]++;
    continue;
  }
  if (tab === null) tab = new Int32Array(cap * 5);
  p |= 0;
  const h = p ^ ((q << 11) | (q >>> 21));
  let idx = (Math.imul(h ^ (h >>> 16), 2246822519) >>> 0) & mask;
  for (;;) {
    const o = idx * 5;
    const st = tab[o + 1];
    if (st === 0) {
      tab[o] = p;
      tab[o + 1] = start + 1;
      tab[o + 2] = len;
      tab[o + 3] = 1;
      tab[o + 4] = q;
      distinct++;
      if (distinct * 10 > cap * 7) {
        const old = tab;
        const oldCap = cap;
        cap *= 2;
        mask = cap - 1;
        tab = new Int32Array(cap * 5);
        for (let j = 0; j < oldCap; j++) {
          const oo = j * 5;
          if (old[oo + 1] === 0) continue;
          const oh = old[oo] ^ ((old[oo + 4] << 11) | (old[oo + 4] >>> 21));
          let ni = (Math.imul(oh ^ (oh >>> 16), 2246822519) >>> 0) & mask;
          while (tab[ni * 5 + 1] !== 0) ni = (ni + 1) & mask;
          const no = ni * 5;
          tab[no] = old[oo];
          tab[no + 1] = old[oo + 1];
          tab[no + 2] = old[oo + 2];
          tab[no + 3] = old[oo + 3];
          tab[no + 4] = old[oo + 4];
        }
      }
      break;
    }
    if (tab[o] === p && tab[o + 2] === len && tab[o + 4] === q) {
      if (len <= 12) {
        tab[o + 3]++;
        break;
      }
      const s0 = st - 1;
      let k = 0;
      while (k < len && buf[s0 + k] === buf[start + k]) k++;
      if (k === len) {
        tab[o + 3]++;
        break;
      }
    }
    idx = (idx + 1) & mask;
  }
}

// Keep the best ten: count descending, then word ascending byte by byte.
const tStart = new Int32Array(10);
const tLen = new Int32Array(10);
const tCount = new Int32Array(10);
let tSize = 0;

function lexLess(s1, l1, s2, l2) {
  const m = l1 < l2 ? l1 : l2;
  for (let k = 0; k < m; k++) {
    const a = buf[s1 + k];
    const b = buf[s2 + k];
    if (a !== b) return a < b;
  }
  return l1 < l2;
}

function consider(start, len, count) {
  if (tSize === 10) {
    if (count < tCount[9]) return;
    if (count === tCount[9] && !lexLess(start, len, tStart[9], tLen[9])) return;
  }
  let pos = tSize < 9 ? tSize : 9;
  while (pos > 0) {
    const pc = tCount[pos - 1];
    if (pc > count) break;
    if (pc === count && lexLess(tStart[pos - 1], tLen[pos - 1], start, len)) break;
    pos--;
  }
  const top = tSize < 9 ? tSize : 9;
  for (let j = top; j > pos; j--) {
    tStart[j] = tStart[j - 1];
    tLen[j] = tLen[j - 1];
    tCount[j] = tCount[j - 1];
  }
  tStart[pos] = start;
  tLen[pos] = len;
  tCount[pos] = count;
  if (tSize < 10) tSize++;
}

if (tab !== null) {
  for (let j = 0; j < cap; j++) {
    const o = j * 5;
    if (tab[o + 1] === 0) continue;
    const count = tab[o + 3];
    if (tSize === 10 && count < tCount[9]) continue;
    consider(tab[o + 1] - 1, tab[o + 2], count);
  }
}
for (let t = 0; t < shortTouched.length; t++) {
  const p = shortTouched[t];
  consider(shortStart[p], p < 32 ? 1 : p < 1024 ? 2 : 3, shortCounts[p]);
}

let out = '';
for (let j = 0; j < tSize; j++) {
  out += buf.toString('latin1', tStart[j], tStart[j] + tLen[j]) + ' ' + tCount[j] + '\n';
}
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + '/' + inName.slice(0, -3) + '.out', out);
