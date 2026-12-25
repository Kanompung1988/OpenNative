<!-- opennative: compiled from CLAUDE.th.md sha256:4c06e554141b. Edit CLAUDE.th.md, then run /opennative compile -->

# Coffee shop POS

Reply to the user in Thai.

Point-of-sale and back-office system for a coffee shop with 12 branches. In live use every day from 06:30 to 21:00. Never deploy during these hours.

## Common commands

```bash
pnpm install
pnpm dev --filter @coffee/pos
pnpm test --run        # ต้องผ่านก่อนเปิด PR ทุกครั้ง
pnpm db:migrate
```

- Use `pnpm` only. Using npm breaks the lock file and CI will fail.

## Money

- Always store amounts as integer satang. Never use float: it has already caused shift-close totals not to match.
- VAT 7% is already included in the selling price. Do not add it when issuing a receipt; extract it with `splitVat()` in `packages/money/src/vat.ts`.
- Round only when computing the bill's final total. Never round per item.
- The member discount cannot be combined with promotions, except the personal-cup discount of 5 baht, which always applies.

## Database

- Never edit a migration file that has already been merged into main. Create a new file instead.
- The `orders` table has more than 40 million rows. Adding an index must use `CREATE INDEX CONCURRENTLY`.
- A branch that loses its internet connection stores bills locally first and sends them up later, so `created_at` and `synced_at` can be up to 72 hours apart. Sales reports must be based on `created_at`.

## Sales screen

- The sale confirmation button must use the exact words "ยืนยันรับเงิน" only. Staff were trained this way.
- Error messages that staff see must be in Thai and say what to do next.
- The screen is a 10-inch tablet. Buttons must be at least 48px high.

## Ask before doing any of these

- Changing the receipt format, because the Revenue Department must be notified.
- Changing anything in `packages/printer`, because it can only be tested on the real machine at the Ari branch (สาขาอารีย์).
- Deleting data, in any circumstances.
