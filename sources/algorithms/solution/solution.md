# Solutions TD 2

## Exercise 1
- Round $i$ runs the inner loop $i+1$ times (j = 0..i). Total $=\sum_{i=0}^{n-1}(i+1) = \frac{n(n+1)}{2}$.
- $\frac{n(n+1)}{2} = \frac{n^2}{2}+\frac n2 = O(n^2)$.
- Check: $n=4$ gives $1+2+3+4 = 10 = 4\cdot5/2$.

## Exercise 2
- Binary search probes at most $\lfloor\log_2 1000\rfloor+1$. Since $2^9=512 \le 1000 < 1024=2^{10}$, $\lfloor\log_2 1000\rfloor = 9$, so at most 10 probes.
- Linear search: up to 1000 comparisons.
- Interactive: `<BinarySearchTrace />` with target 98 or 40 shows a few probes on 32 items (max 6 = floor(log2 32)+1).

## Exercise 3
Start [5, 2, 4, 1].
- Insert 2: compare 5 and 2, swap. Array [2, 5, 4, 1]. (1 comparison, 1 swap)
- Insert 4: compare 5 and 4, swap; compare 2 and 4, stop. Array [2, 4, 5, 1]. (2 comparisons, 1 swap)
- Insert 1: compare with 5, 4, 2: three swaps, reaches the left end. Array [1, 2, 4, 5]. (3 comparisons, 3 swaps)
- Totals: 6 comparisons, 5 swaps.
- Inversions of [5,2,4,1]: (5,2), (5,4), (5,1), (2,1), (4,1) = 5. Swaps = inversions.

## Exercise 4
- $T(8) = 2T(4)+8$, $T(4)=2T(2)+4$, $T(2)=2T(1)+2 = 2$. So $T(4)=2\cdot2+4=8$ and $T(8)=2\cdot8+8=24$.
- Unrolling: $T(n) = n$ (level 0) $+\ n$ (level 1) $+\dots$ for $\log_2 n$ levels, so $T(n) = n\log_2 n$.
- Check: $8\log_2 8 = 24$.

## Exercise 5
- $n\log_2 n = 10^6\times 19.93 \approx 2.0\times10^7$. $n^2 = 10^{12}$.
- Ratio $= n/\log_2 n \approx 10^6/19.93 \approx 50\,000$. The quadratic sort needs about fifty thousand times more steps.
- Interactive: `<SortRace left="insertion" right="merge" input="reversed" />`.
