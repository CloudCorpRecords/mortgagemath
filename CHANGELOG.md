# Changelog

## 0.1.0 (2026-12-10)

- First release: a forwarding client for the hosted com.homemortgageonline/mortgage-tools MCP server (v1.0.0). All captured tools are answered locally for tools/list, and every tools/call is forwarded upstream over a streamable-HTTP JSON-RPC session (initialize, notifications/initialized, tools/call, honouring the Mcp-Session-Id header when the upstream issues one).
- Tools: `mortgage_payment`, `affordability`, `refinance_break_even`, `amortization_schedule`, `pmi_estimate`, `closing_costs`, `loan_path_note`, `published_rates`, `rate_outlook`, `state_rate_context`, `tax_itemize`, `tax_points`, `tax_pmi_treatment`, `tax_salt`, `tax_take_home_piti` — the kept captured surface, 15 tools.
- Upstream results pass through verbatim, including the isError flag; upstream failures surface as `mortgagemath error:` text results.
- One bin serves the CLI (one subcommand per tool, plus `--version`) and the stdio MCP server (`mcp` subcommand). The registry record declares no headers on the remote, so no auth header is ever sent.
