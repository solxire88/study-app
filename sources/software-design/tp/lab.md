# TP 3: Refactor if/else into Strategy (JavaScript)

All code runs in the browser (CodePlayground, JavaScript only). Use plain classes; no TypeScript in runnable code.

## Task 1. Start from the if/else cart
```js
class Cart {
  constructor(items) { this.items = items; }
  subtotal() { return this.items.reduce((s, i) => s + i.price * i.qty, 0); }
  total(kind) {
    const s = this.subtotal();
    if (kind === "student") return s * 0.85;
    if (kind === "friday") return s >= 50 ? s * 0.7 : s;
    return s;
  }
}
const cart = new Cart([{ price: 12, qty: 1 }, { price: 48, qty: 1 }, { price: 6, qty: 1 }]);
console.log(cart.total("regular"), cart.total("student"), cart.total("friday"));
```
Expected output (subtotal 66): `66 56.1 46.199999999999996`. Mention that floating point shows 46.199999999999996; the agent must run it and report the real output. A follow-up line may use `.toFixed(2)`.

## Task 2. Write the strategies
Solution:
```js
class RegularPrice { apply(s) { return s; } }
class StudentPrice { apply(s) { return s * 0.85; } }
class BlackFridayPrice { apply(s) { return s >= 50 ? s * 0.7 : s; } }
class StrategyCart {
  constructor(items, strategy) { this.items = items; this.strategy = strategy; }
  subtotal() { return this.items.reduce((s, i) => s + i.price * i.qty, 0); }
  total() { return this.strategy.apply(this.subtotal()); }
}
const items = [{ price: 12, qty: 1 }, { price: 48, qty: 1 }, { price: 6, qty: 1 }];
for (const s of [new RegularPrice(), new StudentPrice(), new BlackFridayPrice()]) {
  console.log(s.constructor.name, new StrategyCart(items, s).total().toFixed(2));
}
```
Expected: `RegularPrice 66.00`, `StudentPrice 56.10`, `BlackFridayPrice 46.20`.

## Task 3. Add a rule without editing the cart
Add `class LoyaltyPrice { apply(s) { return s * 0.9; } }` and check `new StrategyCart(items, new LoyaltyPrice()).total().toFixed(2)` gives `59.40`. Question: which existing class did you edit? Answer: none.

## Task 4. A tiny Observer
Solution:
```js
class Station {
  constructor() { this.observers = []; this.temp = 0; }
  attach(o) { this.observers.push(o); }
  detach(o) { this.observers = this.observers.filter((x) => x !== o); }
  setTemp(t) { this.temp = t; this.observers.forEach((o) => o.update(t)); }
}
const log = [];
const a = { update: (t) => log.push("A saw " + t) };
const b = { update: (t) => log.push("B saw " + t) };
const st = new Station();
st.attach(a); st.attach(b);
st.setTemp(21);
st.detach(a);
st.setTemp(25);
console.log(log);
```
Expected: `[ 'A saw 21', 'B saw 21', 'B saw 25' ]`.
