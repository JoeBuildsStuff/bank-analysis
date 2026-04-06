"use client"

import * as React from "react"
import { ResponsiveContainer, Sankey, Tooltip } from "recharts"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Card, CardContent } from "@/components/ui/card"

type PeriodMetrics = {
  names: string[]
  values: Array<number | null>
}

type SankeySourceData = {
  periods: string[]
  metricsByPeriod: Record<string, PeriodMetrics>
}

type SankeyChartData = {
  nodes: Array<{ name: string }>
  links: Array<{ source: number; target: number; value: number }>
}

type SankeyNodeRenderProps = {
  x?: number
  y?: number
  width?: number
  height?: number
  payload?: {
    name?: string
  }
}

type DisplayMode = "percent" | "amount"

function FdicSankeyNode({ x = 0, y = 0, width = 0, height = 0, payload }: SankeyNodeRenderProps) {
  const rawLabel = payload?.name ?? ""
  const label = rawLabel.length > 60 ? `${rawLabel.slice(0, 60)}...` : rawLabel

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="var(--chart-3)"
        stroke="var(--border)"
        strokeWidth={1}
      />
      <text
        x={x + width + 8}
        y={y + height / 2}
        dy="0.35em"
        textAnchor="start"
        fontSize={12}
        fill="var(--foreground)"
      >
        {label}
      </text>
    </g>
  )
}

function valueByMetric(metrics: PeriodMetrics, metricName: string) {
  const idx = metrics.names.findIndex((name) => name.trim() === metricName.trim())
  if (idx < 0 || metrics.values[idx] == null) {
    return 0
  }
  return Number(metrics.values[idx])
}

function pct(value: number) {
  return `${value.toFixed(2)}%`
}

const compactCurrencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
})

const detailedCurrencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
})

function convertPercentToAmount(percentValue: number, totalAssets: number) {
  if (totalAssets <= 0) return 0
  return (percentValue / 100) * totalAssets
}

function formatLabelValue(value: number, displayMode: DisplayMode) {
  if (displayMode === "amount") {
    return compactCurrencyFormatter.format(value)
  }
  return pct(value)
}

function formatTooltipValue(value: number, displayMode: DisplayMode) {
  if (displayMode === "amount") {
    return detailedCurrencyFormatter.format(value)
  }
  return pct(value)
}

function buildSankeyData(metrics: PeriodMetrics, displayMode: DisplayMode): SankeyChartData {
  const totalAssets = valueByMetric(metrics, "Total Assets")
  const toDisplayValue = (value: number) =>
    displayMode === "amount" ? convertPercentToAmount(value, totalAssets) : value

  const totalInterestIncomeRaw = valueByMetric(metrics, "Total interest income")
  const totalNoninterestIncomeRaw = valueByMetric(metrics, "Total noninterest income")
  const centerTotalRaw = totalInterestIncomeRaw + totalNoninterestIncomeRaw

  const totalInterestExpenseRaw = valueByMetric(metrics, "Total interest expense")
  const provisionRaw = valueByMetric(metrics, "Provision for loan and lease losses")
  const totalNoninterestExpenseRaw = valueByMetric(metrics, "Total noninterest expense")
  const incomeTaxesRaw = valueByMetric(metrics, "Applicable income taxes")
  const securitiesGainsRaw = valueByMetric(metrics, "Securities gains (losses)")
  const securitiesFlowRaw = securitiesGainsRaw !== 0 ? Math.abs(securitiesGainsRaw) : 0.02
  const netIncomeBankRaw = valueByMetric(metrics, "Net income (loss) attributable to bank")

  const salariesRaw = valueByMetric(metrics, "Salaries and employee benefits")
  const premisesRaw = valueByMetric(metrics, "Premises and equipment expense")
  const otherNoninterestRaw = valueByMetric(metrics, "Other noninterest expense")
  const cashDividendsRaw = valueByMetric(metrics, "Cash dividends")
  const retainedEarningsRaw = valueByMetric(metrics, "Retained earnings")

  let outputs = [
    totalInterestExpenseRaw,
    provisionRaw,
    totalNoninterestExpenseRaw,
    incomeTaxesRaw,
    securitiesFlowRaw,
    netIncomeBankRaw,
  ]

  const outputSum = outputs.reduce((sum, value) => sum + value, 0)
  if (outputSum > 0) {
    const scale = centerTotalRaw / outputSum
    outputs = outputs.map((value) => value * scale)
  }

  const totalInterestIncome = toDisplayValue(totalInterestIncomeRaw)
  const totalNoninterestIncome = toDisplayValue(totalNoninterestIncomeRaw)
  const centerTotal = toDisplayValue(centerTotalRaw)
  const totalInterestExpense = toDisplayValue(totalInterestExpenseRaw)
  const totalNoninterestExpense = toDisplayValue(totalNoninterestExpenseRaw)
  const salaries = toDisplayValue(salariesRaw)
  const premises = toDisplayValue(premisesRaw)
  const otherNoninterest = toDisplayValue(otherNoninterestRaw)
  const provision = toDisplayValue(provisionRaw)
  const netIncomeBank = toDisplayValue(netIncomeBankRaw)
  const cashDividends = toDisplayValue(cashDividendsRaw)
  const retainedEarnings = toDisplayValue(retainedEarningsRaw)
  const incomeTaxes = toDisplayValue(incomeTaxesRaw)
  const securitiesFlow = toDisplayValue(securitiesFlowRaw)

  const outputsDisplay = outputs.map((value) => toDisplayValue(value))

  const interestIncomeLabel = `Interest income (${formatLabelValue(totalInterestIncome, displayMode)})`
  const noninterestIncomeLabel = `Noninterest income (${formatLabelValue(totalNoninterestIncome, displayMode)})`
  const revenueLabel = `Revenue (${formatLabelValue(centerTotal, displayMode)})`
  const interestExpenseLabel = `Interest expense (${formatLabelValue(totalInterestExpense, displayMode)})`
  const noninterestExpenseLabel = `Noninterest expense (${formatLabelValue(totalNoninterestExpense, displayMode)})`
  const salariesLabel = `Salaries & benefits (${formatLabelValue(salaries, displayMode)})`
  const otherExpenseLabel = `Other noninterest (${formatLabelValue(otherNoninterest, displayMode)})`
  const premisesLabel = `Premises & equipment (${formatLabelValue(premises, displayMode)})`
  const provisionLabel = `Loan loss provision (${formatLabelValue(provision, displayMode)})`
  const netIncomeLabel = `Net income (${formatLabelValue(netIncomeBank, displayMode)})`
  const cashDividendsLabel = `Dividends (${formatLabelValue(cashDividends, displayMode)})`
  const retainedEarningsLabel = `Retained earnings (${formatLabelValue(retainedEarnings, displayMode)})`
  const incomeTaxesLabel = `Income taxes (${formatLabelValue(incomeTaxes, displayMode)})`
  const securitiesLabel = `Securities gains/losses (${formatLabelValue(securitiesFlow, displayMode)})`

  const nodeLabels = [
    interestIncomeLabel,
    noninterestIncomeLabel,
    revenueLabel,
    interestExpenseLabel,
    noninterestExpenseLabel,
    salariesLabel,
    otherExpenseLabel,
    premisesLabel,
    provisionLabel,
    netIncomeLabel,
    cashDividendsLabel,
    retainedEarningsLabel,
    incomeTaxesLabel,
    securitiesLabel,
  ]

  const nodeIndexByLabel = nodeLabels.reduce<Record<string, number>>((acc, label, idx) => {
    acc[label] = idx
    return acc
  }, {})

  const links: SankeyChartData["links"] = [
    {
      source: nodeIndexByLabel[interestIncomeLabel],
      target: nodeIndexByLabel[revenueLabel],
      value: totalInterestIncome,
    },
    {
      source: nodeIndexByLabel[noninterestIncomeLabel],
      target: nodeIndexByLabel[revenueLabel],
      value: totalNoninterestIncome,
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[interestExpenseLabel],
      value: outputsDisplay[0],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[noninterestExpenseLabel],
      value: outputsDisplay[2],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[netIncomeLabel],
      value: outputsDisplay[5],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[provisionLabel],
      value: outputsDisplay[1],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[incomeTaxesLabel],
      value: outputsDisplay[3],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[securitiesLabel],
      value: outputsDisplay[4],
    },
  ]

  const noninterestSum = salariesRaw + premisesRaw + otherNoninterestRaw
  const salariesFlow =
    noninterestSum > 0 ? (outputsDisplay[2] * salariesRaw) / noninterestSum : outputsDisplay[2] / 3
  const premisesFlow =
    noninterestSum > 0 ? (outputsDisplay[2] * premisesRaw) / noninterestSum : outputsDisplay[2] / 3
  const otherNoninterestFlow =
    noninterestSum > 0 ? (outputsDisplay[2] * otherNoninterestRaw) / noninterestSum : outputsDisplay[2] / 3

  links.push(
    {
      source: nodeIndexByLabel[noninterestExpenseLabel],
      target: nodeIndexByLabel[salariesLabel],
      value: salariesFlow,
    },
    {
      source: nodeIndexByLabel[noninterestExpenseLabel],
      target: nodeIndexByLabel[otherExpenseLabel],
      value: otherNoninterestFlow,
    },
    {
      source: nodeIndexByLabel[noninterestExpenseLabel],
      target: nodeIndexByLabel[premisesLabel],
      value: premisesFlow,
    }
  )

  const netIncomeSum = cashDividendsRaw + retainedEarningsRaw
  const cashDivFlow =
    netIncomeSum > 0 ? (outputsDisplay[5] * cashDividendsRaw) / netIncomeSum : outputsDisplay[5] / 2
  const retainedFlow =
    netIncomeSum > 0 ? (outputsDisplay[5] * retainedEarningsRaw) / netIncomeSum : outputsDisplay[5] / 2

  links.push(
    {
      source: nodeIndexByLabel[netIncomeLabel],
      target: nodeIndexByLabel[cashDividendsLabel],
      value: cashDivFlow,
    },
    {
      source: nodeIndexByLabel[netIncomeLabel],
      target: nodeIndexByLabel[retainedEarningsLabel],
      value: retainedFlow,
    }
  )

  return {
    nodes: nodeLabels.map((name) => ({ name })),
    links,
  }
}

export function FdicSankeyClient() {
  const [sourceData, setSourceData] = React.useState<SankeySourceData | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [periodIndex, setPeriodIndex] = React.useState(0)
  const [displayMode, setDisplayMode] = React.useState<DisplayMode>("percent")

  React.useEffect(() => {
    let mounted = true

    async function loadData() {
      try {
        setError(null)
        const response = await fetch("/data/fdic_qbp_time_series.json")
        if (!response.ok) {
          throw new Error(`Could not load FDIC data (${response.status})`)
        }
        const payload = (await response.json()) as SankeySourceData
        if (!payload.periods?.length) {
          throw new Error("No periods found in FDIC data file")
        }

        if (!mounted) return
        setSourceData(payload)
        setPeriodIndex(payload.periods.length - 1)
      } catch (err) {
        if (!mounted) return
        setError(err instanceof Error ? err.message : "Failed to load FDIC data")
      }
    }

    loadData()

    return () => {
      mounted = false
    }
  }, [])

  const currentPeriod = sourceData?.periods[periodIndex]
  const currentMetrics = currentPeriod ? sourceData?.metricsByPeriod[currentPeriod] : null

  const chartData = React.useMemo(() => {
    if (!currentMetrics) return null
    return buildSankeyData(currentMetrics, displayMode)
  }, [currentMetrics, displayMode])

  return (
    <div className="flex h-full w-full flex-col gap-4">
      <Card>
        <CardContent className="space-y-4">
          {!sourceData && !error && <p className="text-muted-foreground text-sm">Loading FDIC data...</p>}
          {error && <p className="text-sm text-red-500">{error}</p>}

          {sourceData && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="text-sm">
                  Reporting period: <span className="font-semibold">{currentPeriod}</span>
                </div>
                <ToggleGroup
                  type="single"
                  size="sm"
                  variant="outline"
                  value={displayMode}
                  onValueChange={(value) => {
                    if (value === "percent" || value === "amount") {
                      setDisplayMode(value)
                    }
                  }}
                  aria-label="Select value display mode"
                >
                  <ToggleGroupItem value="percent" aria-label="Show percentage values">
                    %
                  </ToggleGroupItem>
                  <ToggleGroupItem value="amount" aria-label="Show aggregate dollar values">
                    $
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
              <Slider
                min={0}
                max={Math.max(0, sourceData.periods.length - 1)}
                step={1}
                value={[periodIndex]}
                onValueChange={(value) => {
                  const next = value[0] ?? 0
                  setPeriodIndex(next)
                }}
                aria-label="Select reporting period"
              />
              <p className="text-muted-foreground text-xs">
                {displayMode === "amount"
                  ? "Dollar view estimates aggregate values from percent-of-assets metrics."
                  : "Percent view shows FDIC values as percent of assets."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="flex-1 min-h-[620px]">
        <CardContent className="h-full pt-6">
          {chartData ? (
            <ResponsiveContainer width="100%" height="100%">
              <Sankey
                data={chartData}
                nodePadding={20}
                nodeWidth={12}
                sort={false}
                margin={{ right: 200, bottom: 50, top: 10 }}
                node={<FdicSankeyNode />}
                link={{ fill: "none", stroke: "var(--chart-2)", strokeOpacity: 0.45 }}
              >
                <Tooltip formatter={(value: number) => formatTooltipValue(Number(value), displayMode)} />
              </Sankey>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-sm">Select a period to display chart data.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
