# TD 2: Complexity, search and sorting

Exercise 1. How many times does `count++` run? Give the exact value and the Big-O.
```
for i in 0..n-1:
  for j in 0..i:
    count++
```

Exercise 2. A sorted list has 1000 items. What is the largest number of probes binary search needs? Compare with linear search. (Use the BinarySearchTrace widget in the solution.)

Exercise 3. Run insertion sort (swap adjacent items while the left one is larger) on [5, 2, 4, 1]. Write the array after each insertion, and count comparisons and swaps. Relate the swaps to the inversions.

Exercise 4. Merge sort satisfies $T(n)=2T(n/2)+n$ with $T(1)=0$. Compute $T(8)$ by unrolling, then give $T(n)$ for $n=2^k$.

Exercise 5. For $n = 10^6$, compare $n\log_2 n$ and $n^2$. How many times more steps does the quadratic sort need? (Use SortRace in the solution to show the gap on 14 items.)
