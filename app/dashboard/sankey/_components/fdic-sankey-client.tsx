"use client"

import * as React from "react"
import { ResponsiveContainer, Sankey, Tooltip } from "recharts"
import { Slider } from "@/components/ui/slider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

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

function FdicSankeyNode({ x = 0, y = 0, width = 0, height = 0, payload }: SankeyNodeRenderProps) {
  const rawLabel = payload?.name ?? ""
  const label = rawLabel.length > 60 ? `${rawLabel.slice(0, 60)}...` : rawLabel

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill="#4b5563" stroke="#1f2937" strokeWidth={1} />
      <text x={x + width + 8} y={y + height / 2} dy="0.35em" textAnchor="start" fontSize={12} fill="#111827">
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

function buildSankeyData(metrics: PeriodMetrics): SankeyChartData {
  const totalInterestIncome = valueByMetric(metrics, "Total interest income")
  const totalNoninterestIncome = valueByMetric(metrics, "Total noninterest income")
  const centerTotal = totalInterestIncome + totalNoninterestIncome

  const totalInterestExpense = valueByMetric(metrics, "Total interest expense")
  const provision = valueByMetric(metrics, "Provision for loan and lease losses")
  const totalNoninterestExpense = valueByMetric(metrics, "Total noninterest expense")
  const incomeTaxes = valueByMetric(metrics, "Applicable income taxes")
  const securitiesGains = valueByMetric(metrics, "Securities gains (losses)")
  const securitiesFlow = securitiesGains !== 0 ? Math.abs(securitiesGains) : 0.02
  const netIncomeBank = valueByMetric(metrics, "Net income (loss) attributable to bank")

  const salaries = valueByMetric(metrics, "Salaries and employee benefits")
  const premises = valueByMetric(metrics, "Premises and equipment expense")
  const otherNoninterest = valueByMetric(metrics, "Other noninterest expense")
  const cashDividends = valueByMetric(metrics, "Cash dividends")
  const retainedEarnings = valueByMetric(metrics, "Retained earnings")

  let outputs = [
    totalInterestExpense,
    provision,
    totalNoninterestExpense,
    incomeTaxes,
    securitiesFlow,
    netIncomeBank,
  ]

  const outputSum = outputs.reduce((sum, value) => sum + value, 0)
  if (outputSum > 0) {
    const scale = centerTotal / outputSum
    outputs = outputs.map((value) => value * scale)
  }

  const nodeLabels = [
    `Total interest income (${pct(totalInterestIncome)})`,
    `Total noninterest income (${pct(totalNoninterestIncome)})`,
    `Total revenue (${pct(centerTotal)})`,
    `Total interest expense (${pct(totalInterestExpense)})`,
    `Provision for loan losses (${pct(provision)})`,
    `Total noninterest expense (${pct(totalNoninterestExpense)})`,
    `Salaries and employee benefits (${pct(salaries)})`,
    `Premises and equipment expense (${pct(premises)})`,
    `Other noninterest expense (${pct(otherNoninterest)})`,
    `Income taxes (${pct(incomeTaxes)})`,
    `Securities gains (losses) (${pct(securitiesFlow)})`,
    `Net income (loss) attributable to bank (${pct(netIncomeBank)})`,
    `Cash dividends (${pct(cashDividends)})`,
    `Retained earnings for the period (${pct(retainedEarnings)})`,
  ]

  const nodeIndexByLabel = nodeLabels.reduce<Record<string, number>>((acc, label, idx) => {
    acc[label] = idx
    return acc
  }, {})

  const revenueLabel = `Total revenue (${pct(centerTotal)})`
  const noninterestExpenseLabel = `Total noninterest expense (${pct(totalNoninterestExpense)})`
  const netIncomeLabel = `Net income (loss) attributable to bank (${pct(netIncomeBank)})`

  const links: SankeyChartData["links"] = [
    {
      source: nodeIndexByLabel[`Total interest income (${pct(totalInterestIncome)})`],
      target: nodeIndexByLabel[revenueLabel],
      value: totalInterestIncome,
    },
    {
      source: nodeIndexByLabel[`Total noninterest income (${pct(totalNoninterestIncome)})`],
      target: nodeIndexByLabel[revenueLabel],
      value: totalNoninterestIncome,
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[`Total interest expense (${pct(totalInterestExpense)})`],
      value: outputs[0],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[`Provision for loan losses (${pct(provision)})`],
      value: outputs[1],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[noninterestExpenseLabel],
      value: outputs[2],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[`Income taxes (${pct(incomeTaxes)})`],
      value: outputs[3],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[`Securities gains (losses) (${pct(securitiesFlow)})`],
      value: outputs[4],
    },
    {
      source: nodeIndexByLabel[revenueLabel],
      target: nodeIndexByLabel[netIncomeLabel],
      value: outputs[5],
    },
  ]

  const noninterestSum = salaries + premises + otherNoninterest
  const salariesFlow = noninterestSum > 0 ? (outputs[2] * salaries) / noninterestSum : outputs[2] / 3
  const premisesFlow = noninterestSum > 0 ? (outputs[2] * premises) / noninterestSum : outputs[2] / 3
  const otherNoninterestFlow =
    noninterestSum > 0 ? (outputs[2] * otherNoninterest) / noninterestSum : outputs[2] / 3

  links.push(
    {
      source: nodeIndexByLabel[noninterestExpenseLabel],
      target: nodeIndexByLabel[`Salaries and employee benefits (${pct(salaries)})`],
      value: salariesFlow,
    },
    {
      source: nodeIndexByLabel[noninterestExpenseLabel],
      target: nodeIndexByLabel[`Premises and equipment expense (${pct(premises)})`],
      value: premisesFlow,
    },
    {
      source: nodeIndexByLabel[noninterestExpenseLabel],
      target: nodeIndexByLabel[`Other noninterest expense (${pct(otherNoninterest)})`],
      value: otherNoninterestFlow,
    }
  )

  const netIncomeSum = cashDividends + retainedEarnings
  const cashDivFlow = netIncomeSum > 0 ? (outputs[5] * cashDividends) / netIncomeSum : outputs[5] / 2
  const retainedFlow = netIncomeSum > 0 ? (outputs[5] * retainedEarnings) / netIncomeSum : outputs[5] / 2

  links.push(
    {
      source: nodeIndexByLabel[netIncomeLabel],
      target: nodeIndexByLabel[`Cash dividends (${pct(cashDividends)})`],
      value: cashDivFlow,
    },
    {
      source: nodeIndexByLabel[netIncomeLabel],
      target: nodeIndexByLabel[`Retained earnings for the period (${pct(retainedEarnings)})`],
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
    return buildSankeyData(currentMetrics)
  }, [currentMetrics])

  return (
    <div className="flex h-full w-full flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>FDIC Income Statement Sankey</CardTitle>
          <CardDescription>
            Quarterly Banking Profile flow as % of total assets. Use the slider to compare reporting periods.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!sourceData && !error && <p className="text-muted-foreground text-sm">Loading FDIC data...</p>}
          {error && <p className="text-sm text-red-500">{error}</p>}

          {sourceData && (
            <div className="space-y-2">
              <div className="text-sm">
                Reporting period: <span className="font-semibold">{currentPeriod}</span>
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
              <div className="text-muted-foreground text-xs">
                {sourceData.periods[0]} to {sourceData.periods[sourceData.periods.length - 1]}
              </div>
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
                margin={{ top: 24, right: 320, bottom: 24, left: 24 }}
                node={<FdicSankeyNode />}
                link={{ fill: "none", stroke: "#2563eb", strokeOpacity: 0.45 }}
              >
                <Tooltip />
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
