# Linear algebra: matrices as maps (lecture notes, 2x2 case)

Widgets the lesson should use: `<MatrixTransform />` (section 2 or 3) and `<EigenExplorer />` (section 5). Also `<MathBlock>` for display formulas.

## 1. Vectors
- A vector in the plane is a pair $v = (x, y)$: an arrow from the origin.
- Add component by component; scaling by $k$ stretches the arrow.
- Dot product: $u\cdot v = u_1v_1 + u_2v_2 = \|u\|\|v\|\cos\theta$. It is 0 exactly when the vectors are perpendicular.
- Norm: $\|v\| = \sqrt{x^2+y^2}$.
- Basis vectors $e_1 = (1,0)$ and $e_2 = (0,1)$: every vector is $x e_1 + y e_2$.

## 2. A matrix is a map
- A $2\times2$ matrix $A = \begin{pmatrix} a & b\\ c & d\end{pmatrix}$ sends $(x,y)$ to $(ax+by,\ cx+dy)$.
- Linear map: $A(u+v) = Au+Av$ and $A(kv) = kAv$. Lines stay lines, the origin stays fixed, grid lines stay parallel and evenly spaced.
- The columns of $A$ are the images of the basis vectors: $Ae_1 = (a,c)$, $Ae_2 = (b,d)$. To know the map, know where the two basis vectors land.
- Examples: identity $\begin{pmatrix}1&0\\0&1\end{pmatrix}$; stretch $\begin{pmatrix}2&0\\0&1/2\end{pmatrix}$; shear $\begin{pmatrix}1&1\\0&1\end{pmatrix}$; reflection in the y axis $\begin{pmatrix}-1&0\\0&1\end{pmatrix}$; rotation by $\theta$: $\begin{pmatrix}\cos\theta&-\sin\theta\\\sin\theta&\cos\theta\end{pmatrix}$.

## 3. Product of matrices = composition
- $(AB)v = A(Bv)$: first apply $B$, then $A$.
- Entry $(i,j)$ of $AB$ is row $i$ of $A$ dotted with column $j$ of $B$.
- Not commutative: usually $AB \neq BA$. Example: $A=\begin{pmatrix}1&2\\3&4\end{pmatrix}$, $B=\begin{pmatrix}0&1\\1&0\end{pmatrix}$ give $AB=\begin{pmatrix}2&1\\4&3\end{pmatrix}$ (swaps the columns of $A$) and $BA=\begin{pmatrix}3&4\\1&2\end{pmatrix}$ (swaps the rows).
- It is associative: $(AB)C = A(BC)$.

## 4. Determinant and inverse
- $\det A = ad - bc$.
- Geometric meaning: the unit square becomes a parallelogram of area $|\det A|$. The sign tells whether orientation is flipped (negative) or kept (positive).
- $\det(AB) = \det A \cdot \det B$.
- If $\det A = 0$ the plane collapses onto a line or a point: information is lost and $A$ has no inverse.
- If $\det A \neq 0$: $A^{-1} = \frac{1}{ad-bc}\begin{pmatrix} d & -b\\ -c & a\end{pmatrix}$ and $A^{-1}A = I$.
- Trace: $\operatorname{tr}A = a+d$.

## 5. Eigenvectors and eigenvalues
- A nonzero vector $v$ is an eigenvector of $A$ with eigenvalue $\lambda$ if $Av = \lambda v$: $A$ only stretches $v$ (by $\lambda$, flipping it if $\lambda<0$), it does not turn it.
- Find $\lambda$: solve $\det(A - \lambda I) = 0$. For $2\times2$ this is $\lambda^2 - \operatorname{tr}(A)\,\lambda + \det A = 0$.
- Then solve $(A-\lambda I)v = 0$ for each eigenvalue.
- Example: $A=\begin{pmatrix}2&1\\1&2\end{pmatrix}$: $\lambda^2 - 4\lambda + 3 = 0$, so $\lambda = 3$ or $1$. Eigenvectors: $(1,1)$ for 3 and $(1,-1)$ for 1.
- A rotation by 90 degrees has no real eigenvector: its characteristic polynomial $\lambda^2+1$ has no real root.
- $\operatorname{tr}A$ = sum of eigenvalues, $\det A$ = product of eigenvalues.

## 6. Diagonalisation
- If $A$ has two independent eigenvectors, put them as columns of $P$ and the eigenvalues in $D = \operatorname{diag}(\lambda_1,\lambda_2)$. Then $A = PDP^{-1}$.
- Powers become easy: $A^n = PD^nP^{-1}$, with $D^n = \operatorname{diag}(\lambda_1^n,\lambda_2^n)$.
- Example: for $A=\begin{pmatrix}2&1\\1&2\end{pmatrix}$, $A^n = \tfrac12\begin{pmatrix}3^n+1 & 3^n-1\\ 3^n-1 & 3^n+1\end{pmatrix}$.
- Symmetric matrices ($A = A^T$) have perpendicular eigenvectors and real eigenvalues.

## Common mistakes
- Thinking $AB = BA$.
- Reading rows instead of columns as the images of the basis vectors.
- Forgetting that an eigenvector must be nonzero.
- Dividing by $\det A$ without checking that it is not 0.
