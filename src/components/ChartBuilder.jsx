import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Filter, Sparkles, Table2 } from 'lucide-react'

const chartTypes = [
  { value: 'bar', label: 'Bar' },
  { value: 'line', label: 'Line' },
  { value: 'area', label: 'Area' },
  { value: 'pie', label: 'Pie' },
]

const aggregations = [
  { value: 'sum', label: 'Sum' },
  { value: 'avg', label: 'Average' },
  { value: 'count', label: 'Count' },
]

const colors = ['#2563eb', '#0f766e', '#f59e0b', '#8b5cf6', '#ef4444', '#0ea5e9']

const formatValue = (value) => {
  if (value === null || value === undefined || value === '') return 'Blank'
  return String(value)
}

const isNumeric = (value) => {
  const numericValue = Number(value)
  return !Number.isNaN(numericValue) && value !== ''
}

const createChartData = (rows, xColumn, yColumn, seriesColumn, aggregation) => {
  if (!rows.length || !xColumn || !yColumn) return []

  const grouped = new Map()
  const seriesNames = seriesColumn
    ? [...new Set(rows.map((row) => formatValue(row[seriesColumn])))]
    : ['Value']

  rows.forEach((row) => {
    const xKey = formatValue(row[xColumn])
    const seriesKey = seriesColumn ? formatValue(row[seriesColumn]) : 'Value'
    const numericValue = Number(row[yColumn])

    if (!grouped.has(xKey)) {
      grouped.set(xKey, { name: xKey })
    }

    const bucket = grouped.get(xKey)
    if (!bucket[seriesKey]) {
      bucket[seriesKey] = { total: 0, count: 0 }
    }

    const entry = bucket[seriesKey]
    if (Number.isFinite(numericValue)) {
      entry.total += numericValue
      entry.count += 1
    }
  })

  const chartRows = Array.from(grouped.values()).map((item) => {
    const nextItem = { name: item.name }

    seriesNames.forEach((seriesName) => {
      const state = item[seriesName]
      if (!state) {
        nextItem[seriesName] = 0
        return
      }

      if (aggregation === 'avg') {
        nextItem[seriesName] = state.count ? state.total / state.count : 0
      } else if (aggregation === 'count') {
        nextItem[seriesName] = state.count
      } else {
        nextItem[seriesName] = state.total
      }
    })

    return nextItem
  })

  return chartRows
}

function ChartBuilder({ data }) {
  const sheets = data?.sheets ?? []
  const [selectedSheetName, setSelectedSheetName] = useState(sheets[0]?.name ?? '')
  const [xColumn, setXColumn] = useState('')
  const [yColumn, setYColumn] = useState('')
  const [seriesColumn, setSeriesColumn] = useState('')
  const [chartType, setChartType] = useState('bar')
  const [aggregation, setAggregation] = useState('sum')
  const [filters, setFilters] = useState({})

  const selectedSheet = useMemo(
    () => sheets.find((sheet) => sheet.name === selectedSheetName) ?? sheets[0],
    [selectedSheetName, sheets],
  )

  const rows = selectedSheet?.rows ?? []
  const columns = useMemo(() => Object.keys(rows[0] ?? {}).filter(Boolean), [rows])
  const numericColumns = useMemo(
    () => columns.filter((column) => rows.some((row) => isNumeric(row[column]))),
    [columns, rows],
  )

  useEffect(() => {
    if (!columns.length) return

    if (!xColumn || !columns.includes(xColumn)) {
      setXColumn(columns[0])
    }

    if (!yColumn || !columns.includes(yColumn)) {
      setYColumn(numericColumns[0] ?? columns[0])
    }

    if (!seriesColumn || !columns.includes(seriesColumn)) {
      setSeriesColumn('')
    }

    setFilters((current) => {
      const next = {}
      columns.forEach((column) => {
        next[column] = current[column] ?? 'All'
      })
      return next
    })
  }, [columns, numericColumns, xColumn, yColumn, seriesColumn])

  const filterOptions = useMemo(() => {
    const options = {}
    columns.forEach((column) => {
      const values = [...new Set(rows.map((row) => formatValue(row[column])))].sort()
      options[column] = values
    })
    return options
  }, [columns, rows])

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      return Object.entries(filters).every(([column, selectedValue]) => {
        if (!selectedValue || selectedValue === 'All') return true
        return formatValue(row[column]) === selectedValue
      })
    })
  }, [filters, rows])

  const chartData = useMemo(() => {
    return createChartData(filteredRows, xColumn, yColumn, seriesColumn, aggregation)
  }, [aggregation, filteredRows, seriesColumn, xColumn, yColumn])

  const seriesNames = useMemo(() => {
    if (!chartData.length) return []
    return Object.keys(chartData[0]).filter((key) => key !== 'name')
  }, [chartData])

  const summaryStats = useMemo(() => {
    if (!filteredRows.length) return null
    const totalValue = filteredRows.reduce((sum, row) => sum + Number(row[yColumn] || 0), 0)
    const uniqueCategories = new Set(filteredRows.map((row) => formatValue(row[xColumn]))).size
    return {
      totalValue,
      uniqueCategories,
      rows: filteredRows.length,
    }
  }, [filteredRows, xColumn, yColumn])

  const handleFilterChange = (column, value) => {
    setFilters((current) => ({ ...current, [column]: value }))
  }

  const renderChart = () => {
    if (!chartData.length) {
      return (
        <div className="flex h-80 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
          No data available for the current selection.
        </div>
      )
    }

    if (chartType === 'pie') {
      return (
        <ResponsiveContainer width="100%" height={320}>
          <PieChart>
            <Pie data={chartData} dataKey={seriesNames[0] ?? 'value'} nameKey="name" innerRadius={60} outerRadius={110} paddingAngle={2}>
              {chartData.map((entry, index) => (
                <Cell key={`${entry.name}-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      )
    }

    const chartProps = {
      data: chartData,
      margin: { top: 10, right: 20, left: 0, bottom: 10 },
    }

    if (chartType === 'line') {
      return (
        <ResponsiveContainer width="100%" height={320}>
          <LineChart {...chartProps}>
            <CartesianGrid stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Legend />
            {seriesNames.map((seriesName, index) => (
              <Line key={seriesName} type="monotone" dataKey={seriesName} stroke={colors[index % colors.length]} strokeWidth={3} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )
    }

    if (chartType === 'area') {
      return (
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart {...chartProps}>
            <CartesianGrid stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Legend />
            {seriesNames.map((seriesName, index) => (
              <Area key={seriesName} type="monotone" dataKey={seriesName} stroke={colors[index % colors.length]} fill={colors[index % colors.length]} fillOpacity={0.2} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      )
    }

    return (
      <ResponsiveContainer width="100%" height={320}>
        <BarChart {...chartProps}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} />
          <Tooltip />
          <Legend />
          {seriesNames.map((seriesName, index) => (
            <Bar key={seriesName} dataKey={seriesName} fill={colors[index % colors.length]} radius={[6, 6, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    )
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-sm text-slate-300">
              <Sparkles className="h-4 w-4" />
              Column-aware analytics
            </div>
            <h2 className="text-2xl font-semibold">Build charts from your Excel columns and filters</h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Select the sheet, pick the fields you want on the axes, filter by Excel-like values, and switch between bar, line, area, and pie charts instantly.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-sm text-slate-300">
            {rows.length} rows loaded from {selectedSheet?.name ?? 'sheet'}
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              <span className="mb-2 block">Sheet</span>
              <select value={selectedSheetName} onChange={(event) => setSelectedSheetName(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
                {sheets.map((sheet) => (
                  <option key={sheet.name} value={sheet.name}>{sheet.name}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-slate-700">
              <span className="mb-2 block">Chart type</span>
              <select value={chartType} onChange={(event) => setChartType(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
                {chartTypes.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-slate-700">
              <span className="mb-2 block">X axis</span>
              <select value={xColumn} onChange={(event) => setXColumn(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
                {columns.map((column) => (
                  <option key={column} value={column}>{column}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-slate-700">
              <span className="mb-2 block">Y axis / measure</span>
              <select value={yColumn} onChange={(event) => setYColumn(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
                {numericColumns.map((column) => (
                  <option key={column} value={column}>{column}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-slate-700">
              <span className="mb-2 block">Series / group by</span>
              <select value={seriesColumn} onChange={(event) => setSeriesColumn(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
                <option value="">None</option>
                {columns.map((column) => (
                  <option key={column} value={column}>{column}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-slate-700">
              <span className="mb-2 block">Aggregation</span>
              <select value={aggregation} onChange={(event) => setAggregation(event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
                {aggregations.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Filter className="h-4 w-4" />
            Excel-style filters
          </div>
          <div className="space-y-3">
            {columns.map((column) => (
              <label key={column} className="block text-sm text-slate-700">
                <span className="mb-1 block font-medium">{column}</span>
                <select value={filters[column] ?? 'All'} onChange={(event) => handleFilterChange(column, event.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700">
                  <option value="All">All</option>
                  {filterOptions[column]?.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Filtered rows</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{summaryStats?.rows ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Categories</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{summaryStats?.uniqueCategories ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Measure total</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{summaryStats ? summaryStats.totalValue.toLocaleString() : 0}</p>
        </div>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Table2 className="h-4 w-4" />
          Live chart preview
        </div>
        {renderChart()}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 text-sm font-semibold text-slate-700">Preview rows</div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-slate-600">
            <thead>
              <tr className="border-b border-slate-200 text-left">
                {columns.slice(0, 8).map((column) => (
                  <th key={column} className="px-3 py-2 font-semibold text-slate-700">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.slice(0, 8).map((row, index) => (
                <tr key={`${row.id ?? index}`} className="border-b border-slate-100">
                  {columns.slice(0, 8).map((column) => (
                    <td key={column} className="px-3 py-2">{formatValue(row[column])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default ChartBuilder
