# Business model canvas calculator

A live business model canvas for Delivery Pilot, with a page explaining each idea behind it.

- [Home: what it does and how to use it](https://rifaterdemsahin.github.io/business-model-canvas-calculator/)
- [Open the calculator](https://rifaterdemsahin.github.io/business-model-canvas-calculator/calculator.html)
- [A sceptical review of Delivery Pilot](https://rifaterdemsahin.github.io/business-model-canvas-calculator/review.html)

## The canvas

- [Customer segments](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/customer-segments.html)
- [Value propositions](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/value-propositions.html)
- [Channels](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/channels.html)
- [Customer relationships](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/customer-relationships.html)
- [Revenue streams](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/revenue-streams.html)
- [Key resources](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/key-resources.html)
- [Key activities](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/key-activities.html)
- [Key partners](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/key-partners.html)
- [Cost structure](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/cost-structure.html)

## The numbers

- [A sceptical review of the prices, hours and funnel](https://rifaterdemsahin.github.io/business-model-canvas-calculator/review.html)
- [How a session splits](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/session-split.html)
- [Break-even](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/break-even.html)
- [Reaching a profit goal](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/profit-goal.html)
- [OKRs](https://rifaterdemsahin.github.io/business-model-canvas-calculator/concepts/okrs.html)

## Files

- [`index.html`](index.html): the home page
- [`calculator.html`](calculator.html): the calculator, with Premium/VIP tiers, a founding/future price toggle and an effective hourly rate
- [`review.html`](review.html): the sceptical review, unit economics, capacity, pricing and 90-day plan
- [`concepts/`](concepts): one page for each canvas block and each calculation
- [`assets/menu.js`](assets/menu.js): the shared top menu. Add a page here and it appears everywhere
- [`assets/menu.css`](assets/menu.css) and [`assets/site.css`](assets/site.css): menu and page styles

There is no build step. A push to `main` deploys the site to GitHub Pages through [`static.yml`](.github/workflows/static.yml).

The concept pages keep their original worked example (£60 room, £60 assistant, £7 Skool) so the arithmetic is easy to follow. The calculator now uses the Cambridge numbers ($25 room/insurance/ads, no assistant) and Skool Hobby’s $9 + 10% + $0.30 fee, so the live totals differ from those pages. The review explains why.
