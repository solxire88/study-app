# Final exam 2025: solution

## Exercise 1
a) $\operatorname{tr}A=2$, $\det A=1-4=-3$. $\lambda^2-2\lambda-3=(\lambda-3)(\lambda+1)$. Eigenvalues $3$ and $-1$. For $3$: $A-3I=\begin{pmatrix}-2&2\\2&-2\end{pmatrix}$, eigenvector $(1,1)$. For $-1$: $A+I=\begin{pmatrix}2&2\\2&2\end{pmatrix}$, eigenvector $(1,-1)$.
b) $P=\begin{pmatrix}1&1\\1&-1\end{pmatrix}$, $D=\operatorname{diag}(3,-1)$, $A=PDP^{-1}$ with $P^{-1}=\frac12\begin{pmatrix}1&1\\1&-1\end{pmatrix}$.
c) $A^5=PD^5P^{-1}$ with $D^5=\operatorname{diag}(243,-1)$. Result $A^5=\frac12\begin{pmatrix}243-1&243+1\\243+1&243-1\end{pmatrix}=\begin{pmatrix}121&122\\122&121\end{pmatrix}$. Check: $A^2=\begin{pmatrix}5&4\\4&5\end{pmatrix}$, $A^4=\begin{pmatrix}41&40\\40&41\end{pmatrix}$, $A^5=A^4A=\begin{pmatrix}121&122\\122&121\end{pmatrix}$.
d) $\det A=-3\ne0$, invertible. $A^{-1}=\frac1{-3}\begin{pmatrix}1&-2\\-2&1\end{pmatrix}=\frac13\begin{pmatrix}-1&2\\2&-1\end{pmatrix}$. Check on the (1,1) entry of $AA^{-1}$: $\frac13(1\cdot(-1)+2\cdot2)=1$.

## Exercise 2
a) $255=2^8-1$, so at most $\lfloor\log_2 255\rfloor+1=7+1=8$ probes.
b) $8\cdot3-8+1=17$ comparisons at most.
c) first element: $O(1)$; maximum of unsorted array: $O(n)$; binary search: $O(\log n)$; insertion sort worst case: $O(n^2)$; merge sort: $O(n\log n)$.

## Exercise 3
a) Open/closed principle. A fourth channel means editing `Notifier` and re-testing the three working branches; the class grows with every channel.
b) `interface Channel { send(msg: string): void }`, classes `EmailChannel`, `SmsChannel`, `PushChannel`. `class Notifier { constructor(private channel: Channel) {} notify(msg) { this.channel.send(msg); } }`. Chat = one new class `ChatChannel`, nothing else edited.
c) Observer pattern: `Notifier` is the subject with `attach`/`detach`; `AuditLogger` implements `Observer` with `update(msg)`. `Notifier` only knows the `Observer` interface.
