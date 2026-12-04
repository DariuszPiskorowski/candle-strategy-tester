<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Charting
- Orca market data is fetched client-side from GeckoTerminal for the exact configured pool with token-denominated quotes; never silently substitute Binance, because venue prices differ. The shared adapter also supplies the CLI data export.
- Chart labels use an explicit Dublin formatter on unchanged exchange timestamps, because shifting data corrupts timezone display and fixed offsets ignore daylight saving.
- Candle parsing/indicators/backtest live in src/lib (candles.ts, indicators.ts, backtest.ts); the chart renders client-only via dynamic `lightweight-charts` import in src/components/chart, because the library touches the DOM and cannot run during SSR.
- tsconfig: noUncheckedIndexedAccess and noPropertyAccessFromIndexSignature are off — the candle/indicator math uses a lot of array indexing and dynamic keys, and those checks only added noise.
- Strategy plot colors are parsed and stored separately from Pine calculation inputs, because visual changes must not alter backtest results.
- The interface theme is controlled at the document root and passed explicitly to the client-only chart, because its canvas colors do not inherit CSS tokens.
- Engines may return latestSignals in StrategyResult using their actual entry/exit indicator comparisons; the chart overlay only presents these states, so it never infers signals from plot colors or alters trading logic.
- The L+S overlay uses a read-only entry assessment on the latest confirmed candle and shows HOLD for an active position with no pending strategy exit; entry-only filters do not block HOLD, and presentation never modifies the order loop or account results.
- Stop plots are split into independent constant-level active intervals in the chart layer, because lightweight-charts connects across whitespace; presentation must not change engine calculations.

## Strategies
- SOL HA-4H uses a separate spot-only engine with source-seeded EMA, Wilder RMA, completed UTC daily HA, close-generated/next-open market orders and intrabar stops; this preserves the uploaded strategy without changing Jarvis. Its test window comes from BacktestOptions (default last four months), not source input.time values, so app and CLI retain the shared date controls.
- Strategy plots declare stopSide and optional candle colors/backgrounds/status; the chart renders these outputs without inferring trading decisions, including same-candle entry/stop exits.
- CLI broad tuning uses seeded whole-parameter sampling followed by full-range coordinate passes with a strict unique-test budget; this explores beyond local downhill stops without changing strategy calculations.
- Parameter defaults load from strategy source, never browser overrides; the Save control exports a .txt with current input defaults because deployed Workers cannot rewrite bundled project source files. Repository default changes require a source edit and deployment.
- Each strategy lives in src/strategies/<id>/ (strategy.txt + engine.ts implementing StrategyEngine) and is listed in src/strategies/registry.ts; active.json picks the default, because the app and the tuning script must share one engine contract.
- Current parameter values live in src/strategies/<id>/params.txt (name = value) applied over strategy.txt defaults by the app and the tuner; the tuner writes it in place, the app's Save button only copies its content to the clipboard (never a download), because the Lovable preview and published site run on Workers with no writable project files.
- __root has an inline boot watchdog (reloads up to 3x if the app hasn't hydrated in 15 s) and vite optimizeDeps pre-bundles dynamically imported libs, because cold dev-server starts left the preview stuck on "Ładowanie wykresu…" with 0 candles.

- Hyperliquid SOL perpetual uses its own client-side candle adapter with six-month coverage validation; never substitute Orca/Binance or treat spot holdings as perpetual collateral.
- SOL HA-4H L+S has its own engine, source-sized next-open orders, separate HA/range states and one USDC collateral account; funding is omitted per source and cross liquidation uses explicitly approximate OHLC/current SOL maintenance tiers, not historical mark prices.
