# Solutions TD 3

## Exercise 1
- It breaks the single responsibility principle: four reasons to change (calculation rules, PDF layout, database schema, email delivery).
- Split: `ReportCalculator` (business numbers), `PdfFormatter` (layout), `ReportRepository` (persistence), `Mailer` (delivery). A thin `ReportService` can call them in order.
- Benefit: a change in the PDF layout no longer risks the calculation.

## Exercise 2
- Adding triangles means editing `area` (a new branch). Every edit can break circle and rectangle: open/closed is violated.
- Design: `interface Shape { area(): number }`, `class Circle implements Shape`, `class Rect implements Shape`. `area(shape)` becomes `shape.area()`. A new `Triangle implements Shape` is a new class only.

## Exercise 3
- `Library` to `Book`: composition (filled diamond on the library side), multiplicity `1` to `0..*`. A book record has no meaning without its library.
- `Member` to `Book`: association "borrows", multiplicities `0..1` on the member side and `0..5` on the book side (a member holds 0 to 5 books; a book is held by 0 or 1 member).

## Exercise 4
- (a) low coupling (depends on an abstraction).
- (b) low cohesion (unrelated functions in one class).
- (c) high coupling (depends on the internals of another class and mutates them).
- (d) high cohesion (everything in the class concerns invoices).

## Exercise 5
- `setTemp(21)`: the station stores 21, then calls `A.update(21)` then `B.update(21)`.
- After `A` detaches, `setTemp(25)` calls only `B.update(25)`. The station does not change: only its observer list did.
- Interactive: `<ClassDiagram />` and its "Walk the notification" button show the three steps.
