# Algorithms and complexity (lecture notes)

Widgets the lesson should use: `<BinarySearchTrace />` (searching section), `<SortRace />` (sorting section), and `<CodePlayground>` (JavaScript only) for a runnable cost counter.

## 1. Why count operations
- Running time in seconds depends on the machine. We count basic steps as a function of the input size $n$.
- We keep the growth rate and drop constants: $3n^2+10n+7$ is $O(n^2)$.
- Big-O is an upper bound on growth: $f(n)=O(g(n))$ if $f(n)\le c\,g(n)$ for all large $n$, for some constant $c$.
- Common classes, slowest growth first: $O(1)$, $O(\log n)$, $O(n)$, $O(n\log n)$, $O(n^2)$, $O(2^n)$.
- Worst case (what we usually state), best case, average case differ. Insertion sort: worst $O(n^2)$, best $O(n)$ on sorted input.

## 2. Counting loops
- One loop over $n$ items: $n$ steps, $O(n)$.
- Nested loop where the inner loop runs $i+1$ times in round $i$: $1+2+\dots+n = n(n+1)/2$, so $O(n^2)$.
- A loop that halves the remaining size each round runs about $\log_2 n$ times.

## 3. Searching
- Linear search: look at items one by one. Worst case $n$ comparisons. Works on any list.
- Binary search: needs a sorted array. Compare with the middle item and discard half of the window. Window $[lo, hi]$, $mid = \lfloor (lo+hi)/2\rfloor$.
- At most $\lfloor \log_2 n\rfloor + 1$ probes. For $n = 1000$: 10 probes instead of 1000. For $n=10^6$: 20 probes.
- Cost of sorting first: sorting once pays off when you search many times.

```js
function binarySearch(a, target) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}
```

## 4. Quadratic sorts
- Bubble sort: repeatedly swap adjacent items that are out of order; each pass puts the largest remaining item at the end. Stop early if a pass swaps nothing. $O(n^2)$; $O(n)$ if already sorted.
- Insertion sort: keep a sorted prefix and insert the next item by swapping it left while it is smaller than its neighbour. The number of swaps equals the number of inversions (pairs out of order). $O(n^2)$ worst, $O(n)$ best, good on nearly sorted data.
- Selection sort: find the minimum of the rest and swap it into place. Always about $n^2/2$ comparisons, but at most $n-1$ swaps.

## 5. Merge sort
- Divide and conquer: split in two halves, sort each recursively, merge two sorted halves in linear time.
- Recurrence: $T(n) = 2T(n/2) + n$, $T(1)=0$. Unrolling: each of the $\log_2 n$ levels costs $n$, so $T(n) = n\log_2 n$ (for $n$ a power of 2). $T(8)=24$.
- Real comparison count is at most $n\log_2 n - n + 1$.
- Needs extra memory $O(n)$ for merging. It is stable (equal items keep their order).
- Any sort based on comparisons needs $\Omega(n\log n)$ comparisons in the worst case.

## 6. Which one to pick
- Tiny or nearly sorted input: insertion sort.
- General input: merge sort (or the library sort).
- $n = 10^6$: $n\log_2 n \approx 2\times10^7$ steps, $n^2 = 10^{12}$ steps. The ratio is about 50 000.

## Common mistakes
- Forgetting that binary search needs sorted input.
- Saying "O(n^2) is always slower": for tiny $n$, constants matter.
- Writing $\log$ without a base is fine in Big-O (bases differ by a constant).
