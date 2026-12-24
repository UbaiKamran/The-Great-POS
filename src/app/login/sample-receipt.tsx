const ITEMS = [
  ['Super Basmati Rice 5kg', '1 × 1,720', '1,720'],
  ['Cooking Oil 1L Pouch', '2 × 550', '1,100'],
  ['Farm Eggs (Dozen)', '1 × 335', '335'],
  ['Full Cream Milk 1L', '3 × 320', '960'],
  ['Black Tea 190g', '1 × 490', '490'],
];

/** Decorative: a bill feeding out of the printer slot. */
export function SampleReceipt() {
  return (
    <section aria-hidden="true" className="relative hidden flex-col items-center overflow-hidden bg-primary text-primary-foreground lg:flex">
      <div className="mt-[12vh] h-3 w-[26rem] max-w-[80%] rounded-full bg-sidebar-accent" />
      <div className="-mt-1.5 w-[22rem] max-w-[70%] overflow-hidden px-1 pb-6">
        <div className="receipt-feed receipt-edge bg-card px-7 pt-8 pb-6 text-sm text-card-foreground">
          <p className="text-center font-heading text-xl font-semibold">Thank you</p>
          <p className="mb-5 text-center text-xs text-muted-foreground">Sample receipt</p>
          <ul className="space-y-3 border-y border-dashed border-input py-4">
            {ITEMS.map(([name, detail, amount]) => (
              <li key={name} className="flex items-end justify-between gap-4">
                <span>{name}<span className="block text-xs text-muted-foreground tabular-nums">{detail}</span></span>
                <span className="tabular-nums">{amount}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-baseline justify-between font-semibold"><span>Total</span><span className="text-2xl tabular-nums">PKR 4,605</span></p>
          <p className="mt-1 flex justify-between text-xs text-muted-foreground"><span>Paid in cash</span><span className="tabular-nums">5,000</span></p>
          <p className="flex justify-between text-xs text-muted-foreground"><span>Change</span><span className="tabular-nums">395</span></p>
        </div>
      </div>
      <p className="mt-auto mb-[9vh] max-w-md px-8 text-center font-heading text-2xl leading-snug font-semibold text-balance">
        Every sale, purchase and rupee owed, in one place.
      </p>
    </section>
  );
}
