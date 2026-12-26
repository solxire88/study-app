# Software design: SOLID and patterns (lecture notes)

Widgets the lesson should use: `<PatternSwitcher />` (Strategy and open/closed section), `<ClassDiagram />` (Observer and UML section), and `<StepReveal>` with `<Step>` for a refactoring walk-through. Code samples are TypeScript-flavoured; fenced non-runnable blocks use `ts`.

## 1. Why design
- Code is read and changed far more than it is written. Good design makes change cheap.
- Two measures: **cohesion** (how well the parts of one module belong together; want high) and **coupling** (how much modules depend on each other's details; want low).
- Symptom of bad design: one small change breaks several unrelated places.

## 2. SOLID
- **S, Single responsibility**: a class has one reason to change. A `Report` that calculates, formats a PDF, saves to the database and sends email has four reasons to change. Split into `ReportCalculator`, `PdfFormatter`, `ReportRepository`, `Mailer`.
- **O, Open/closed**: open for extension, closed for modification. Adding a new shape should not require editing the function that computes areas. Use an interface `Shape { area(): number }` with `Circle`, `Rectangle`, rather than a `switch` on a type tag.
- **L, Liskov substitution**: code written for a base type must keep working with any subtype. Classic violation: `Square extends Rectangle` where setting the width also changes the height, which breaks callers that expect independent sides.
- **I, Interface segregation**: many small interfaces beat one big one. A `Printer` interface with `print`, `scan`, `fax` forces a basic printer to implement `fax`. Split into `Printer`, `Scanner`, `Fax`.
- **D, Dependency inversion**: depend on abstractions, not on concrete classes. `OrderService` depends on a `PaymentGateway` interface; `StripeGateway` implements it. Tests can pass a fake.

## 3. Strategy pattern
- Problem: a class chooses between several interchangeable algorithms with `if/else` (example: discount rules in a shopping cart).
- Solution: define an interface `PricingStrategy { apply(subtotal): number }`, one class per rule, and give the `Cart` a strategy to delegate to.
- Result: adding a rule means adding a class; `Cart` is not edited (open/closed). Each rule can be tested alone.
- Cost: more types and files. Not worth it for two stable branches.

```ts
interface PricingStrategy { apply(subtotal: number): number }
class StudentPrice implements PricingStrategy {
  apply(s: number) { return s * 0.85; }
}
class Cart {
  constructor(private price: PricingStrategy) {}
  total() { return this.price.apply(this.subtotal()); }
}
```

## 4. Observer pattern
- Problem: when one object changes, several others must react, without the first knowing who they are.
- Solution: the **subject** keeps a list of **observers** (an interface with `update()`), offers `attach`, `detach` and calls `update` on each observer when its state changes.
- Example: `WeatherStation` (subject) with `PhoneAlert` and `WebDashboard` (observers).
- Benefits: low coupling, observers can be added at runtime. Watch out: notification order is unspecified, and an observer that is never detached leaks memory.

## 5. UML class diagrams
- A class is a box with three compartments: name, attributes, operations. `+` public, `-` private. An interface has the stereotype `«interface»` and an italic name.
- Association: plain line with an arrow, with multiplicity (`1`, `0..*`, `1..5`).
- Composition: filled diamond, the part dies with the whole (a `Library` and its `Book` records). Aggregation: hollow diamond, the part can live alone.
- Realisation (implements): dashed line with a hollow triangle. Inheritance: solid line with a hollow triangle.

## 6. Refactoring
- Refactoring changes structure, not behaviour, in small steps with tests green after each step.
- Recipe for the Strategy refactor: (1) write tests around the existing `if/else`, (2) extract each branch to a function, (3) create the interface and a class per branch, (4) inject the strategy into the constructor, (5) delete the `if/else`.
- Smells that suggest it: long `if/else` or `switch` on a type, copy-pasted branches, a class that changes for unrelated reasons.

## Common mistakes
- Using a pattern because it is a pattern, not because there is a problem.
- Confusing inheritance (is-a) with composition (has-a). Prefer composition.
- Treating SOLID as laws instead of guidelines.
