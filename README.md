# mortgagemath

Mortgage calculators: payments, affordability, amortization, PMI, closing costs, taxes. mortgagemath is a local forwarding client for the hosted MCP service at homemortgageonline.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`mortgage_payment`** — Monthly principal, interest, taxes, insurance, and HOA from the HomeMortgageOnline mortgage calculator.
- **`affordability`** — Home price search from the affordability calculator.
- **`refinance_break_even`** — Break-even months from the refinance page: closing costs divided by monthly savings, rounded up.
- **`amortization_schedule`** — Fixed-payment amortization using the mortgage calculator payment and the PMI calculator's balance step.
- **`pmi_estimate`** — Monthly PMI, LTV, and the removal walk from the PMI calculator.
- **`closing_costs`** — Cash to close from the closing-cost calculator.
- **`loan_path_note`** — Educational loan-path note already coded on the site.
- **`published_rates`** — Dated national rate prints already published on HomeMortgageOnline.
- **`rate_outlook`** — 30-year fixed history and scenario band from the rate outlook chart.
- **`state_rate_context`** — Looks up a state on the rates-by-state page.
- **`tax_itemize`** — Mortgage-interest worksheet.
- **`tax_points`** — Points worksheet: straight-line amortization or the simplified purchase-year illustration.
- **`tax_pmi_treatment`** — PMI tax worksheet.
- **`tax_salt`** — SALT worksheet.
- **`tax_take_home_piti`** — Take-home versus PITI worksheet.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/mortgagemath mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "mortgagemath": {
      "command": "npx",
      "args": ["-y", "@reneturcios/mortgagemath", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/mortgagemath
docker run --rm ghcr.io/cloudcorprecords/mortgagemath mortgage_payment '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
mortgagemath mortgage_payment '{}'
mortgagemath affordability '{}'
mortgagemath --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `UPSTREAM_BASE_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://homemortgageonline.com/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so mortgagemath sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `mortgagemath error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The kept captured surface is 15 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
