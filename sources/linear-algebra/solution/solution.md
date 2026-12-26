# Solutions TD 1

## Exercise 1
- $AB$: row 1 of $A$ = (1,2): $1\cdot0+2\cdot1 = 2$, $1\cdot1+2\cdot0 = 1$. Row 2 = (3,4): $3\cdot0+4\cdot1=4$, $3\cdot1+4\cdot0=3$. So $AB=\begin{pmatrix}2&1\\4&3\end{pmatrix}$.
- $BA$: row 1 of $B$ = (0,1): $0\cdot1+1\cdot3 = 3$, $0\cdot2+1\cdot4 = 4$. Row 2 = (1,0): $1$, $2$. So $BA=\begin{pmatrix}3&4\\1&2\end{pmatrix}$.
- $AB \neq BA$: right multiplication by $B$ swaps columns, left multiplication swaps rows.
- $\det A = 1\cdot4-2\cdot3 = -2$. $\det B = 0\cdot0-1\cdot1 = -1$. $\det(AB) = 2\cdot3-1\cdot4 = 2 = (-2)(-1)$. Product rule holds.

## Exercise 2
- $\det M = 2\cdot2-4\cdot1 = 0$: not invertible (rows are proportional: it collapses the plane onto a line).
- $\det N = 3\cdot2-1\cdot5 = 1$. $N^{-1} = \frac11\begin{pmatrix}2&-1\\-5&3\end{pmatrix}$.
- Check: $NN^{-1}$: $3\cdot2+1\cdot(-5)=1$, $3\cdot(-1)+1\cdot3=0$, $5\cdot2+2\cdot(-5)=0$, $5\cdot(-1)+2\cdot3=1$. Identity.

## Exercise 3
- $\operatorname{tr}A = 7$, $\det A = 12-2 = 10$. $\lambda^2-7\lambda+10 = (\lambda-5)(\lambda-2)$. So $\lambda_1=5$, $\lambda_2=2$.
- $\lambda=5$: $A-5I = \begin{pmatrix}-1&1\\2&-2\end{pmatrix}$, equation $-x+y=0$, eigenvector $(1,1)$. Check: $A(1,1) = (5,5)$.
- $\lambda=2$: $A-2I=\begin{pmatrix}2&1\\2&1\end{pmatrix}$, equation $2x+y=0$, eigenvector $(1,-2)$. Check: $A(1,-2)=(4-2,\ 2-6) = (2,-4) = 2(1,-2)$.

## Exercise 4
- $P=\begin{pmatrix}1&1\\1&-2\end{pmatrix}$, $D=\begin{pmatrix}5&0\\0&2\end{pmatrix}$, $A=PDP^{-1}$.
- Direct: $A^2=\begin{pmatrix}18&7\\14&11\end{pmatrix}$, $A^3=A^2A=\begin{pmatrix}86&39\\78&47\end{pmatrix}$.
- Check with eigenvalues: $A^3$ has eigenvalues $5^3=125$ and $2^3=8$, so trace $=133$ and $86+47=133$. Determinant $=1000=10^3$ and $86\cdot47-39\cdot78 = 4042-3042 = 1000$.
- Final answer: $A^3=\begin{pmatrix}86&39\\78&47\end{pmatrix}$.

## Exercise 5
- Need $|ad-bc| = 6$ with $ad-bc<0$. Example: $\begin{pmatrix}0&2\\3&0\end{pmatrix}$: $\det = 0\cdot0-2\cdot3 = -6$.
- Picture: $Ae_1=(0,3)$ and $Ae_2=(2,0)$. The unit square becomes a $2\times3$ rectangle (area 6) and the basis vectors swap sides (orientation flipped).
- Another valid answer: $\begin{pmatrix}2&0\\0&-3\end{pmatrix}$ (det $-6$).
- Interactive: put `<MatrixTransform m={[0, 2, 3, 0]} />` in the solution; the readout shows determinant -6.
