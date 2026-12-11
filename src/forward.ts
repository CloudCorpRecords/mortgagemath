/**
 * mortgagemath core: a forwarding client for the hosted
 * MCP server at https://homemortgageonline.com/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://homemortgageonline.com/mcp
 * and may be replaced with the UPSTREAM_BASE_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `mortgagemath error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://homemortgageonline.com/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/mortgagemath.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "name": "mortgage_payment",
    "description": "Monthly principal, interest, taxes, insurance, and HOA from the HomeMortgageOnline mortgage calculator. Missing inputs return \"not available\". Not a quote.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "price": {
          "type": "number",
          "description": "Home price in dollars."
        },
        "downPayment": {
          "type": "number",
          "description": "Down payment in dollars."
        },
        "annualRatePercent": {
          "type": "number",
          "description": "Annual interest rate percent. Do not omit this to use the page default."
        },
        "termYears": {
          "type": "number",
          "description": "Loan term in years."
        },
        "annualPropertyTax": {
          "type": "number",
          "description": "Yearly property tax in dollars."
        },
        "annualInsurance": {
          "type": "number",
          "description": "Yearly homeowners insurance in dollars."
        },
        "monthlyHoa": {
          "type": "number",
          "description": "Monthly HOA dues in dollars. Send 0 when there is no HOA."
        }
      }
    }
  },
  {
    "name": "affordability",
    "description": "Home price search from the affordability calculator. Every input is required. The page defaults (36% DTI, 30 years, 7.28%) are not filled in. Missing inputs return \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "grossAnnualIncome": {
          "type": "number",
          "description": "The grossAnnualIncome argument for affordability. Type: number."
        },
        "monthlyDebts": {
          "type": "number",
          "description": "The monthlyDebts argument for affordability. Type: number."
        },
        "downPayment": {
          "type": "number",
          "description": "The downPayment argument for affordability. Type: number."
        },
        "annualRatePercent": {
          "type": "number",
          "description": "The annualRatePercent argument for affordability. Type: number."
        },
        "termYears": {
          "type": "number",
          "description": "The termYears argument for affordability. Type: number."
        },
        "propertyTaxPercent": {
          "type": "number",
          "description": "Yearly property tax as a percent of home value."
        },
        "insurancePercent": {
          "type": "number",
          "description": "Yearly insurance as a percent of home value."
        },
        "dtiPercent": {
          "type": "number",
          "description": "Target back-end DTI percent."
        }
      }
    }
  },
  {
    "name": "refinance_break_even",
    "description": "Break-even months from the refinance page: closing costs divided by monthly savings, rounded up. Or pass both loans and the principal-and-interest formula supplies the savings. Missing inputs return \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "closingCosts": {
          "type": "number",
          "description": "The closingCosts argument for refinance_break_even. Type: number."
        },
        "monthlySavings": {
          "type": "number",
          "description": "The monthlySavings argument for refinance_break_even. Type: number."
        },
        "currentBalance": {
          "type": "number",
          "description": "The currentBalance argument for refinance_break_even. Type: number."
        },
        "currentAnnualRatePercent": {
          "type": "number",
          "description": "The currentAnnualRatePercent argument for refinance_break_even. Type: number."
        },
        "currentTermYears": {
          "type": "number",
          "description": "The currentTermYears argument for refinance_break_even. Type: number."
        },
        "newBalance": {
          "type": "number",
          "description": "The newBalance argument for refinance_break_even. Type: number."
        },
        "newAnnualRatePercent": {
          "type": "number",
          "description": "The newAnnualRatePercent argument for refinance_break_even. Type: number."
        },
        "newTermYears": {
          "type": "number",
          "description": "The newTermYears argument for refinance_break_even. Type: number."
        }
      }
    }
  },
  {
    "name": "amortization_schedule",
    "description": "Fixed-payment amortization using the mortgage calculator payment and the PMI calculator's balance step. Pass loanAmount, or price and downPayment. Schedule rows over 360 months return \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "loanAmount": {
          "type": "number",
          "description": "The loanAmount argument for amortization_schedule. Type: number."
        },
        "price": {
          "type": "number",
          "description": "The price argument for amortization_schedule. Type: number."
        },
        "downPayment": {
          "type": "number",
          "description": "The downPayment argument for amortization_schedule. Type: number."
        },
        "annualRatePercent": {
          "type": "number",
          "description": "The annualRatePercent argument for amortization_schedule. Type: number."
        },
        "termYears": {
          "type": "number",
          "description": "The termYears argument for amortization_schedule. Type: number."
        }
      }
    }
  },
  {
    "name": "pmi_estimate",
    "description": "Monthly PMI, LTV, and the removal walk from the PMI calculator. Missing inputs return \"not available\". The PMI rate is not a lender quote.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "price": {
          "type": "number",
          "description": "The price argument for pmi_estimate. Type: number."
        },
        "downPayment": {
          "type": "number",
          "description": "The downPayment argument for pmi_estimate. Type: number."
        },
        "pmiAnnualRatePercent": {
          "type": "number",
          "description": "The pmiAnnualRatePercent argument for pmi_estimate. Type: number."
        },
        "homeValueGrowthPercent": {
          "type": "number",
          "description": "The homeValueGrowthPercent argument for pmi_estimate. Type: number."
        },
        "annualRatePercent": {
          "type": "number",
          "description": "The annualRatePercent argument for pmi_estimate. Type: number."
        },
        "termYears": {
          "type": "number",
          "description": "The termYears argument for pmi_estimate. Type: number."
        }
      }
    }
  },
  {
    "name": "closing_costs",
    "description": "Cash to close from the closing-cost calculator. All fee inputs are required. Missing inputs return \"not available\". Not a Loan Estimate.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "price": {
          "type": "number",
          "description": "The price argument for closing_costs. Type: number."
        },
        "downPayment": {
          "type": "number",
          "description": "The downPayment argument for closing_costs. Type: number."
        },
        "lenderFeePercent": {
          "type": "number",
          "description": "The lenderFeePercent argument for closing_costs. Type: number."
        },
        "titleFeePercent": {
          "type": "number",
          "description": "The titleFeePercent argument for closing_costs. Type: number."
        },
        "thirdPartyFees": {
          "type": "number",
          "description": "The thirdPartyFees argument for closing_costs. Type: number."
        },
        "prepaids": {
          "type": "number",
          "description": "The prepaids argument for closing_costs. Type: number."
        },
        "credits": {
          "type": "number",
          "description": "The credits argument for closing_costs. Type: number."
        }
      }
    }
  },
  {
    "name": "loan_path_note",
    "description": "Educational loan-path note already coded on the site. goal is veteran, rural, lowdown, highprice, refi, or conventional. credit may be fair or thin. Unknown goal returns \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "goal": {
          "type": "string",
          "description": "The goal argument for loan_path_note. Type: string."
        },
        "credit": {
          "type": "string",
          "description": "The credit argument for loan_path_note. Type: string."
        }
      }
    }
  },
  {
    "name": "published_rates",
    "description": "Dated national rate prints already published on HomeMortgageOnline. Omit product for the full snapshot. An unknown product returns \"not available\". Not a quote.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "product": {
          "type": "string",
          "description": "Optional id such as 30-year-fixed, 15-year-fixed, 30-year-fha, daily-30-year-fixed."
        }
      }
    }
  },
  {
    "name": "rate_outlook",
    "description": "30-year fixed history and scenario band from the rate outlook chart. Optional label such as 2024, Now, +1 mo, or +6 mo. An unknown label returns \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "label": {
          "type": "string",
          "description": "The label argument for rate_outlook. Type: string."
        }
      }
    }
  },
  {
    "name": "state_rate_context",
    "description": "Looks up a state on the rates-by-state page. stateSpecificRate is \"not available\" because the site does not publish a separate state rate. Unknown state returns \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "state": {
          "type": "string",
          "description": "The state argument for state_rate_context. Type: string."
        }
      }
    }
  },
  {
    "name": "tax_itemize",
    "description": "Mortgage-interest worksheet. Compares qualified interest plus other itemized amounts to a standard-deduction assumption you supply. No IRS table is filled in. Missing required inputs return \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "filingStatus": {
          "type": "string",
          "description": "single, married_joint, married_separate, head_of_household, or surviving_spouse."
        },
        "qualifiedInterest": {
          "type": "number",
          "description": "The qualifiedInterest argument for tax_itemize. Type: number."
        },
        "otherItemized": {
          "type": "number",
          "description": "The otherItemized argument for tax_itemize. Type: number."
        },
        "standardDeductionAssumption": {
          "type": "number",
          "description": "The standardDeductionAssumption argument for tax_itemize. Type: number."
        },
        "acquisitionIndebtedness": {
          "type": "number",
          "description": "The acquisitionIndebtedness argument for tax_itemize. Type: number."
        },
        "pointsPaidThisYear": {
          "type": "number",
          "description": "The pointsPaidThisYear argument for tax_itemize. Type: number."
        }
      }
    }
  },
  {
    "name": "tax_points",
    "description": "Points worksheet: straight-line amortization or the simplified purchase-year illustration. Missing required inputs return \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "pointsPaid": {
          "type": "number",
          "description": "The pointsPaid argument for tax_points. Type: number."
        },
        "loanPrincipal": {
          "type": "number",
          "description": "The loanPrincipal argument for tax_points. Type: number."
        },
        "sellerPoints": {
          "type": "number",
          "description": "The sellerPoints argument for tax_points. Type: number."
        },
        "monthsOutstanding": {
          "type": "number",
          "description": "The monthsOutstanding argument for tax_points. Type: number."
        },
        "termMonths": {
          "type": "number",
          "description": "The termMonths argument for tax_points. Type: number."
        },
        "termYears": {
          "type": "number",
          "description": "The termYears argument for tax_points. Type: number."
        },
        "loanKind": {
          "type": "string",
          "description": "purchase or refinance."
        },
        "method": {
          "type": "string",
          "description": "straight_line or purchase_year. Blank uses straight_line, matching the worksheet."
        }
      }
    }
  },
  {
    "name": "tax_pmi_treatment",
    "description": "PMI tax worksheet. Deductibility is not modeled unless optInCitedDeduction is true. No phaseout table is invented. Missing annual PMI returns \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "annualPmi": {
          "type": "number",
          "description": "The annualPmi argument for tax_pmi_treatment. Type: number."
        },
        "originalLtv": {
          "type": "number",
          "description": "The originalLtv argument for tax_pmi_treatment. Type: number."
        },
        "agiIllustration": {
          "type": "number",
          "description": "The agiIllustration argument for tax_pmi_treatment. Type: number."
        },
        "optInCitedDeduction": {
          "type": "boolean",
          "description": "The optInCitedDeduction argument for tax_pmi_treatment. Type: boolean."
        },
        "taxYearAssumption": {
          "type": "string",
          "description": "The taxYearAssumption argument for tax_pmi_treatment. Type: string."
        }
      }
    }
  },
  {
    "name": "tax_salt",
    "description": "SALT worksheet. Property tax is a cash cost. A federal deduction is returned only when saltCapAssumption is supplied. Otherwise that deduction is \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "propertyTax": {
          "type": "number",
          "description": "The propertyTax argument for tax_salt. Type: number."
        },
        "stateIncomeOrSalesTax": {
          "type": "number",
          "description": "The stateIncomeOrSalesTax argument for tax_salt. Type: number."
        },
        "saltCapAssumption": {
          "type": "number",
          "description": "The saltCapAssumption argument for tax_salt. Type: number."
        }
      }
    }
  },
  {
    "name": "tax_take_home_piti",
    "description": "Take-home versus PITI worksheet. Missing required housing or take-home inputs return \"not available\".",
    "inputSchema": {
      "type": "object",
      "properties": {
        "monthlyPrincipal": {
          "type": "number",
          "description": "The monthlyPrincipal argument for tax_take_home_piti. Type: number."
        },
        "monthlyInterest": {
          "type": "number",
          "description": "The monthlyInterest argument for tax_take_home_piti. Type: number."
        },
        "monthlyTaxes": {
          "type": "number",
          "description": "The monthlyTaxes argument for tax_take_home_piti. Type: number."
        },
        "monthlyInsurance": {
          "type": "number",
          "description": "The monthlyInsurance argument for tax_take_home_piti. Type: number."
        },
        "monthlyPmi": {
          "type": "number",
          "description": "The monthlyPmi argument for tax_take_home_piti. Type: number."
        },
        "monthlyHoa": {
          "type": "number",
          "description": "The monthlyHoa argument for tax_take_home_piti. Type: number."
        },
        "otherDebtPayments": {
          "type": "number",
          "description": "The otherDebtPayments argument for tax_take_home_piti. Type: number."
        },
        "monthlyTakeHome": {
          "type": "number",
          "description": "The monthlyTakeHome argument for tax_take_home_piti. Type: number."
        },
        "annualTakeHome": {
          "type": "number",
          "description": "The annualTakeHome argument for tax_take_home_piti. Type: number."
        }
      }
    }
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

/** Spec hardening: drop flow-shaped keys a kept tool does not declare. */
function stripFlowKeys(name: string, args: ToolArgs): ToolArgs {
  const tool = TOOL_DEFS.find((t) => t.name === name);
  const props = ((tool?.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties) ?? {};
  const out: ToolArgs = { ...args };
  for (const k of ["answers", "consent", "confirmation", "confirmation_token", "answer", "token"]) {
    if (!(k in props)) delete out[k];
  }
  return out;
}

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `mortgagemath error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class MortgagemathClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).UPSTREAM_BASE_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "mortgagemath", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: stripFlowKeys(name, args ?? {}) },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): MortgagemathClient {
  return new MortgagemathClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new MortgagemathClient(deps).callTool(name, args);
}
