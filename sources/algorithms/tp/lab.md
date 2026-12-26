# TP 2: Counting what algorithms do (JavaScript)

All code runs in the browser (CodePlayground, JavaScript only, no network, no randomness). Use this deterministic generator for test data:

```js
function makeData(n, seed = 7) {
  const a = [];
  let s = seed;
  for (let i = 0; i < n; i++) {
    s = (s * 1103515245 + 12345) % 2147483648;
    a.push(s % 10000);
  }
  return a;
}
```

## Task 1. Linear search with a counter
Write `linearSearch(a, target)` returning `{ index, probes }`. Run it on `makeData(1000)` looking for its last element.
Solution:
```js
function linearSearch(a, target) {
  let probes = 0;
  for (let i = 0; i < a.length; i++) {
    probes++;
    if (a[i] === target) return { index: i, probes };
  }
  return { index: -1, probes };
}
const data = makeData(1000);
console.log(linearSearch(data, data[999]));
```
Expected: `probes` is at most 1000 (first match of that value may come earlier).

## Task 2. Binary search with a counter
Sort a copy with `(x, y) => x - y`, then write `binarySearch(a, target)` returning `{ index, probes }`.
Solution:
```js
function binarySearch(a, target) {
  let lo = 0, hi = a.length - 1, probes = 0;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    probes++;
    if (a[mid] === target) return { index: mid, probes };
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return { index: -1, probes };
}
const sorted = [...data].sort((x, y) => x - y);
console.log(binarySearch(sorted, sorted[0]));
console.log(binarySearch(sorted, -5));
```
Expected: probes at most 10 for 1000 items (absent value -5 takes 10 probes).

## Task 3. Count comparisons of insertion sort and merge sort
Solution:
```js
function insertionSort(input) {
  const a = [...input];
  let comparisons = 0;
  for (let i = 1; i < a.length; i++) {
    let j = i;
    while (j > 0) {
      comparisons++;
      if (a[j - 1] <= a[j]) break;
      [a[j - 1], a[j]] = [a[j], a[j - 1]];
      j--;
    }
  }
  return { sorted: a, comparisons };
}
function mergeSort(input) {
  let comparisons = 0;
  const sort = (a) => {
    if (a.length < 2) return a;
    const mid = a.length >> 1;
    const l = sort(a.slice(0, mid)), r = sort(a.slice(mid));
    const out = [];
    let i = 0, j = 0;
    while (i < l.length && j < r.length) {
      comparisons++;
      out.push(l[i] <= r[j] ? l[i++] : r[j++]);
    }
    return out.concat(l.slice(i), r.slice(j));
  };
  const sorted = sort(input);
  return { sorted, comparisons };
}
for (const n of [100, 1000]) {
  const d = makeData(n);
  console.log(n, insertionSort(d).comparisons, mergeSort(d).comparisons);
}
```
Expected: the insertion count grows about 100 times when n grows 10 times (quadratic); the merge count grows about 15 times (n log n). Exact numbers come from a real run; the agent must run the code and copy the real output.

## Task 4. Best case of insertion sort
Run `insertionSort` on an already sorted list of 1000 items. Expected comparisons: 999 (n - 1), linear.
