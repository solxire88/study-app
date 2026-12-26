# TD 3: SOLID and patterns

Exercise 1. A class `Report` has `calculate()`, `formatAsPdf()`, `saveToDatabase()` and `sendByEmail()`. Which SOLID principle does it break? Propose a split and say what each new class is responsible for.

Exercise 2. `function area(shape) { if (shape.kind === "circle") return Math.PI * shape.r ** 2; if (shape.kind === "rect") return shape.w * shape.h; }`. What happens when we add triangles? Rewrite the design so that adding a shape touches no existing code.

Exercise 3. Draw (describe) a UML class diagram: a `Library` owns many `Book`s; a `Member` can borrow between 0 and 5 books at a time; a book is borrowed by at most one member. Give the multiplicities and the kind of each relation.

Exercise 4. Classify each sentence as high or low coupling and high or low cohesion: (a) `OrderService` calls `PaymentGateway` through an interface; (b) a `Utils` class with `parseDate`, `sendEmail`, `drawChart`; (c) `OrderService` reads the fields of `Customer` directly and changes them; (d) `Invoice` holds only invoice data and its total computation.

Exercise 5. A `WeatherStation` has two attached observers `A` and `B` (in that order). Describe the calls triggered by `setTemp(21)`. Then observer `A` detaches and `setTemp(25)` is called: what changes? (Use ClassDiagram in the solution.)
