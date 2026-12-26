# Final exam 2025 (sample)

Exercise 1 (linear algebra, 6 points). Let $A=\begin{pmatrix}1&2\\2&1\end{pmatrix}$.
a) Find the eigenvalues and eigenvectors of $A$.
b) Diagonalise $A$.
c) Compute $A^5$.
d) Is $A$ invertible? Give $\det A$ and $A^{-1}$.

Exercise 2 (algorithms, 7 points).
a) A sorted array has 255 elements. How many probes does binary search need at most?
b) Merge sort on 8 elements: what is the maximum number of comparisons, using $n\log_2 n - n + 1$?
c) Classify as $O(1)$, $O(\log n)$, $O(n)$, $O(n\log n)$ or $O(n^2)$: reading the first element of an array; finding the maximum of an unsorted array; binary search; insertion sort in the worst case; merge sort.

Exercise 3 (software design, 7 points). A `Notifier` class sends alerts with `if (channel === "email") ... else if (channel === "sms") ... else if (channel === "push") ...`.
a) Name the principle that this design breaks and explain the problem when a fourth channel, "chat", is needed.
b) Refactor with the Strategy pattern: give the interface, the classes and how `Notifier` uses them.
c) The team now wants every notification also written to an audit log, without `Notifier` knowing about the log. Which pattern fits, and which classes take part?
