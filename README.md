# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/maelaozera/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/maelaozera/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty "Fastest Top-10 Word Frequency Sprint in Node":
read lowercase ASCII words from `/input/<id>.in` and write the ten most
frequent words to `/output/<id>.out` as `<word> <count>`, sorted by count
descending and then lexicographically ascending.

## Approach

`main.ts` scans the input as raw bytes in a single pass:

- Words of up to 3 letters are counted in a direct typed array indexed by
  their exact base-32 packing.
- Longer words go into an open-addressing hash table over typed arrays. The
  first six letters pack exactly into one int32 and the next six into
  another, so words up to 12 letters match exactly by their packed keys with
  no string allocation and no byte comparison.
- Words longer than 12 letters fold both packings into a 32-bit hash and are
  always verified by an exact byte comparison against the first occurrence,
  so hash collisions can never merge different words (including words
  thousands of letters long that share a long prefix).
- The table is allocated lazily and sized to the input; it doubles past a
  0.7 load factor.
- The best ten are kept with a bounded insertion scan over the distinct
  words, comparing counts first and words byte by byte on ties.

Locally the entry passes all 4 public examples (including the 1.37 MB
practice test) and runs the counting pass in roughly 11 ms on the practice
input, versus roughly 53 ms for a split-and-Map baseline measured the same
way.

## Run

```sh
node main.ts
```

The program reads the single `.in` file in `/input` (or
`$MAKEFUN_INPUT_DIR` when set, as the local grader does) and writes the
matching `.out` file in `/output` (or `$MAKEFUN_OUTPUT_DIR`). Node.js
standard library only, no network.
