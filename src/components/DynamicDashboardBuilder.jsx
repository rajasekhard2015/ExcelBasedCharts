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
import { Maximize2, Minimize2, Plus, Settings, Trash2 } from 'lucide-react'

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

const timeGranularities = [
  { value: 'day', label: 'Day' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
]

const colors = ['#2563eb', '#0f766e', '#f59e0b', '#8b5cf6', '#ef4444', '#0ea5e9']

const findColumn = (columns, hint) => columns.find((column) => column.toLowerCase().includes(hint.toLowerCase())) || ''

const formatValue = (value) => {
  if (value === null || value === undefined || value === '') return 'Blank'
  return String(value)
}

const isNumeric = (value) => {
  const numericValue = Number(value)
  return !Number.isNaN(numericValue) && value !== ''
}

const parseDateValue = (value) => {
  if (!value) return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

const formatDateBucket = (value, granularity) => {
  if (!value) return 'Unknown'
  if (granularity === 'year') return String(value.getFullYear())
  if (granularity === 'month') {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`
  }
  return value.toISOString().slice(0, 10)
}

const getXAxisInterval = (dataLength) => {
  if (dataLength <= 8) return 0
  return Math.max(1, Math.floor(dataLength / 8))
}

const buildChartData = (rows, panel) => {
  if (!rows.length) return []

  const availableColumns = Object.keys(rows[0] ?? {}).filter(Boolean)
  const availableNumericColumns = availableColumns.filter((column) => rows.some((row) => isNumeric(row[column])))
  const xColumn = panel.xColumn || availableColumns[0] || ''
  if (!xColumn) return []

  const dateColumn = panel.dateColumn || availableColumns.find((column) => column.toLowerCase().includes('date')) || xColumn
  const measureColumns = panel.measureColumns?.length
    ? panel.measureColumns
    : panel.yColumn
      ? [panel.yColumn]
      : availableNumericColumns.length
        ? [availableNumericColumns[0]]
        : []
  if (!measureColumns.length) return []

  const grouped = new Map()
  const isTimeAxis = panel.axisMode === 'time'

  rows.forEach((row) => {
    const rawValue = row[xColumn]
    let xKey = formatValue(rawValue)
    let sortKey = xKey

    if (isTimeAxis) {
      const dateValue = parseDateValue(row[dateColumn]) || parseDateValue(rawValue)
      if (dateValue) {
        xKey = formatDateBucket(dateValue, panel.timeGranularity)
        sortKey = dateValue.getTime()
      }
    }

    if (!grouped.has(xKey)) {
      grouped.set(xKey, { name: xKey, sortKey })
    }

    const bucket = grouped.get(xKey)
    measureColumns.forEach((measureColumn) => {
      const numericValue = Number(row[measureColumn])
      if (!bucket[measureColumn]) {
        bucket[measureColumn] = { total: 0, count: 0 }
      }

      const entry = bucket[measureColumn]
      if (Number.isFinite(numericValue)) {
        entry.total += numericValue
        entry.count += 1
      }
    })
  })

  const sortedGroups = Array.from(grouped.values())
  if (isTimeAxis) {
    sortedGroups.sort((a, b) => (a.sortKey || 0) - (b.sortKey || 0))
  } else {
    sortedGroups.sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { numeric: true }))
  }

  return sortedGroups.map((item) => {
    const nextItem = { name: item.name }
    const measureColumns = Object.keys(item).filter((key) => key !== 'name' && key !== 'sortKey')
    measureColumns.forEach((measureColumn) => {
      const state = item[measureColumn]
      if (!state) {
        nextItem[measureColumn] = 0
        return
      }

      if (panel.aggregation === 'avg') {
        nextItem[measureColumn] = state.count ? state.total / state.count : 0
      } else if (panel.aggregation === 'count') {
        nextItem[measureColumn] = state.count
      } else {
        nextItem[measureColumn] = state.total
      }
    })
    return nextItem
  })
}

function DynamicDashboardBuilder({ data }) {
  const sheets = data?.sheets ?? []
  const [panels, setPanels] = useState([
    {
      id: crypto.randomUUID(),
      title: 'Revenue Trend',
      sheetName: sheets[0]?.name ?? '',
      chartType: 'line',
      xColumn: '',
      dateColumn: '',
      axisMode: 'categorical',
      timeGranularity: 'month',
      dateRangeMode: 'all',
      startDate: '',
      endDate: '',
      filterZone: 'All',
      filterCircle: 'All',
      filterBA: 'All',
      measureColumns: [],
      aggregation: 'sum',
      settingsOpen: false,
      maximized: false,
    },
  ])

  const updatePanel = (id, changes) => {
    setPanels((current) => current.map((panel) => (panel.id === id ? { ...panel, ...changes } : panel)))
  }

  const toggleMeasureColumn = (panelId, column) => {
    setPanels((current) =>
      current.map((panel) => {
        if (panel.id !== panelId) return panel
        const measureColumns = panel.measureColumns ?? []
        const exists = measureColumns.includes(column)
        return {
          ...panel,
          measureColumns: exists ? measureColumns.filter((item) => item !== column) : [...measureColumns, column],
        }
      }),
    )
  }

  const addPanel = () => {
    setPanels((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        title: `Panel ${current.length + 1}`,
        sheetName: sheets[0]?.name ?? '',
        chartType: 'bar',
        xColumn: '',
        dateColumn: '',
        axisMode: 'categorical',
        timeGranularity: 'month',
        dateRangeMode: 'all',
        startDate: '',
        endDate: '',
        filterZone: 'All',
        filterCircle: 'All',
        filterBA: 'All',
        measureColumns: [],
        aggregation: 'sum',
        settingsOpen: true,
      },
    ])
  }

  const removePanel = (id) => {
    setPanels((current) => current.filter((panel) => panel.id !== id))
  }

  const toggleSettings = (id) => {
    setPanels((current) =>
      current.map((panel) =>
        panel.id === id ? { ...panel, settingsOpen: !panel.settingsOpen } : panel,
      ),
    )
  }

  const toggleMaximize = (id) => {
    setPanels((current) =>
      current.map((panel) =>
        panel.id === id ? { ...panel, maximized: !panel.maximized } : panel,
      ),
    )
  }

  const filterRowsByPanel = (rows, panel, zoneColumn, circleColumn, baColumn) => {
    return rows.filter((row) => {
      const dateColumn = panel.dateColumn || panel.xColumn
      if (panel.dateRangeMode === 'custom' && dateColumn) {
        const parsed = parseDateValue(row[dateColumn])
        if (!parsed) return false
        const start = panel.startDate ? new Date(`${panel.startDate}T00:00:00`) : null
        const end = panel.endDate ? new Date(`${panel.endDate}T23:59:59`) : null
        if (start && end && !(parsed >= start && parsed <= end)) return false
        if (start && !end && parsed < start) return false
        if (end && !start && parsed > end) return false
      }

      if (zoneColumn && panel.filterZone && panel.filterZone !== 'All' && formatValue(row[zoneColumn]) !== panel.filterZone) {
        return false
      }
      if (circleColumn && panel.filterCircle && panel.filterCircle !== 'All' && formatValue(row[circleColumn]) !== panel.filterCircle) {
        return false
      }
      if (baColumn && panel.filterBA && panel.filterBA !== 'All' && formatValue(row[baColumn]) !== panel.filterBA) {
        return false
      }

      return true
    })
  }

  return (
    <div className="space-y-6">
      <section className="bg-white p-6 text-slate-950 shadow-xl shadow-slate-200/10 ring-1 ring-slate-200/70">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold">Dashboard builder</h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Build compact KPI panels from your workbook with clean filters and chart previews.
            </p>
          </div>
          <button
            type="button"
            onClick={addPanel}
            className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-cyan-200/20 transition hover:bg-cyan-700"
          >
            <Plus className="h-4 w-4" />
            Add panel
          </button>
        </div>
      </section>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2 xl:grid-cols-2">
        {panels.map((panel) => {
          const selectedSheet = sheets.find((sheet) => sheet.name === panel.sheetName) ?? sheets[0]
          const rows = selectedSheet?.rows ?? []
          const columns = Object.keys(rows[0] ?? {}).filter(Boolean)
          const numericColumns = columns.filter((column) => rows.some((row) => isNumeric(row[column])))
          const dateColumns = columns.filter((column) => rows.some((row) => parseDateValue(row[column])))
          const zoneColumn = findColumn(columns, 'zone')
          const circleColumn = findColumn(columns, 'circle')
          const baColumn = findColumn(columns, 'ba')
          const filteredRows = filterRowsByPanel(rows, panel, zoneColumn, circleColumn, baColumn)
          const chartData = buildChartData(filteredRows, panel)
          const seriesNames = chartData.length ? Object.keys(chartData[0]).filter((key) => key !== 'name') : []

          return (
            <section key={panel.id} className={`min-h-[24rem] border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/10 transition-transform duration-200 hover:-translate-y-0.5 ${panel.maximized ? 'xl:col-span-2' : ''}`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-semibold text-slate-950">{panel.title}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-slate-500">
                  <button type="button" onClick={() => toggleMaximize(panel.id)} className={`inline-flex h-9 w-9 items-center justify-center rounded-full border ${panel.maximized ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-slate-200 bg-white text-slate-700'} transition hover:border-slate-300 hover:bg-slate-50`} aria-label="Toggle panel maximize">
                    {panel.maximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </button>
                  <button type="button" onClick={() => toggleSettings(panel.id)} className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${panel.settingsOpen ? 'border-cyan-500 bg-cyan-500 text-slate-950' : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'}`} aria-label="Toggle panel settings">
                    <Settings className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => removePanel(panel.id)} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-rose-100 text-rose-600 transition hover:border-rose-300 hover:bg-rose-50" aria-label="Remove panel">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {panel.settingsOpen ? (
                <>
                  <div className="mb-4 grid gap-3 md:grid-cols-2 border border-slate-200 bg-slate-50 p-4">
                    <label className="text-sm font-medium text-slate-700">
                      <span className="mb-1 block">Sheet</span>
                      <select value={panel.sheetName} onChange={(event) => updatePanel(panel.id, { sheetName: event.target.value, xColumn: '', dateColumn: '', filterZone: 'All', filterCircle: 'All', filterBA: 'All', measureColumns: [] })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                        {sheets.map((sheet) => (
                          <option key={sheet.name} value={sheet.name}>{sheet.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      <span className="mb-1 block">Title</span>
                      <input value={panel.title} onChange={(event) => updatePanel(panel.id, { title: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20" />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      <span className="mb-1 block">Chart</span>
                      <select value={panel.chartType} onChange={(event) => updatePanel(panel.id, { chartType: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                        {chartTypes.map((item) => (
                          <option key={item.value} value={item.value}>{item.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      <span className="mb-1 block">X axis field</span>
                      <select value={panel.xColumn} onChange={(event) => updatePanel(panel.id, { xColumn: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                        {columns.map((column) => (
                          <option key={column} value={column}>{column}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      <span className="mb-1 block">Date field</span>
                      <select value={panel.dateColumn} onChange={(event) => updatePanel(panel.id, { dateColumn: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                        <option value="">None</option>
                        {dateColumns.map((column) => (
                          <option key={column} value={column}>{column}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      <span className="mb-1 block">Axis mode</span>
                      <select value={panel.axisMode} onChange={(event) => updatePanel(panel.id, { axisMode: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                        <option value="categorical">Categorical</option>
                        <option value="time">Time</option>
                      </select>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      <span className="mb-1 block">Time grouping</span>
                      <select value={panel.timeGranularity} onChange={(event) => updatePanel(panel.id, { timeGranularity: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                        {timeGranularities.map((item) => (
                          <option key={item.value} value={item.value}>{item.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      <span className="mb-1 block">Date range</span>
                      <select value={panel.dateRangeMode} onChange={(event) => updatePanel(panel.id, { dateRangeMode: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                        <option value="all">All dates</option>
                        <option value="custom">Custom range</option>
                      </select>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      <span className="mb-1 block">Aggregation</span>
                      <select value={panel.aggregation} onChange={(event) => updatePanel(panel.id, { aggregation: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                        {aggregations.map((item) => (
                          <option key={item.value} value={item.value}>{item.label}</option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="mb-4 rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-2 text-sm font-semibold uppercase tracking-[0.12em] text-slate-600">Location filters</div>
                    <div className="grid gap-3 md:grid-cols-3">
                      {zoneColumn ? (
                        <label className="text-sm text-slate-700">
                          <span className="mb-1 block font-medium text-slate-800">Zone</span>
                          <select value={panel.filterZone ?? 'All'} onChange={(event) => updatePanel(panel.id, { filterZone: event.target.value, filterCircle: 'All', filterBA: 'All' })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                            <option value="All">All</option>
                            {[...new Set(rows.map((row) => formatValue(row[zoneColumn])))].sort().map((value) => (
                              <option key={value} value={value}>{value}</option>
                            ))}
                          </select>
                        </label>
                      ) : null}

                      {circleColumn ? (
                        <label className="text-sm text-slate-700">
                          <span className="mb-1 block font-medium text-slate-800">Circle</span>
                          <select value={panel.filterCircle ?? 'All'} onChange={(event) => updatePanel(panel.id, { filterCircle: event.target.value, filterBA: 'All' })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                            <option value="All">All</option>
                            {[...new Set(rows.filter((row) => !panel.filterZone || panel.filterZone === 'All' || formatValue(row[zoneColumn]) === panel.filterZone).map((row) => formatValue(row[circleColumn])))].sort().map((value) => (
                              <option key={value} value={value}>{value}</option>
                            ))}
                          </select>
                        </label>
                      ) : null}

                      {baColumn ? (
                        <label className="text-sm text-slate-700">
                          <span className="mb-1 block font-medium text-slate-800">BA</span>
                          <select value={panel.filterBA ?? 'All'} onChange={(event) => updatePanel(panel.id, { filterBA: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20">
                            <option value="All">All</option>
                            {[...new Set(rows.filter((row) =>
                              (!panel.filterZone || panel.filterZone === 'All' || formatValue(row[zoneColumn]) === panel.filterZone) &&
                              (!panel.filterCircle || panel.filterCircle === 'All' || formatValue(row[circleColumn]) === panel.filterCircle)
                            ).map((row) => formatValue(row[baColumn])))].sort().map((value) => (
                              <option key={value} value={value}>{value}</option>
                            ))}
                          </select>
                        </label>
                      ) : null}
                    </div>
                  </div>

                  {panel.dateRangeMode === 'custom' ? (
                    <div className="mb-4 grid gap-3 md:grid-cols-2">
                      <label className="text-sm font-medium text-slate-700">
                        <span className="mb-1 block text-slate-800">Start date</span>
                        <input type="date" value={panel.startDate} onChange={(event) => updatePanel(panel.id, { startDate: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20" />
                      </label>
                      <label className="text-sm font-medium text-slate-700">
                        <span className="mb-1 block text-slate-800">End date</span>
                        <input type="date" value={panel.endDate} onChange={(event) => updatePanel(panel.id, { endDate: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20" />
                      </label>
                    </div>
                  ) : null}

                  <div className="mb-4 rounded-3xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-2 text-sm font-semibold uppercase tracking-[0.12em] text-slate-600">Y series</div>
                    <div className="flex flex-wrap gap-2">
                      {numericColumns.map((column) => {
                        const selected = panel.measureColumns?.includes(column)
                        return (
                          <label key={column} className={`rounded-full border px-3 py-1 text-sm ${selected ? 'border-cyan-500 bg-cyan-500 text-slate-950' : 'border-slate-200 bg-white text-slate-700'}`}>
                            <input type="checkbox" checked={selected} onChange={() => toggleMeasureColumn(panel.id, column)} className="mr-2 accent-cyan-500" />
                            {column}
                          </label>
                        )
                      })}
                    </div>
                  </div>
                </>
              ) : null}

              <div className={`relative overflow-hidden border border-slate-200 bg-slate-50 ${panel.maximized ? 'h-96' : 'h-72'}`}>
                <div className="h-full w-full">
                  {!chartData.length ? (
                    <div className="flex h-full items-center justify-center rounded-2xl bg-slate-100 text-sm text-slate-500">
                      No data for this panel yet.
                    </div>
                  ) : panel.chartType === 'pie' ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={chartData} dataKey={seriesNames[0] ?? 'value'} nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={2}>
                          {chartData.map((entry, index) => (
                            <Cell key={`${entry.name}-${index}`} fill={colors[index % colors.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : panel.chartType === 'line' ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} interval={getXAxisInterval(chartData.length)} height={56} tick={{ fill: '#0f172a', fontSize: 11 }} angle={-30} textAnchor="end" />
                        <YAxis tickLine={false} axisLine={false} />
                        <Tooltip />
                        <Legend />
                        {seriesNames.map((seriesName, index) => (
                          <Line key={seriesName} type="monotone" dataKey={seriesName} stroke={colors[index % colors.length]} strokeWidth={3} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  ) : panel.chartType === 'area' ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} interval={getXAxisInterval(chartData.length)} height={56} tick={{ fill: '#0f172a', fontSize: 11 }} angle={-30} textAnchor="end" />
                        <YAxis tickLine={false} axisLine={false} />
                        <Tooltip />
                        <Legend />
                        {seriesNames.map((seriesName, index) => (
                          <Area key={seriesName} type="monotone" dataKey={seriesName} stroke={colors[index % colors.length]} fill={colors[index % colors.length]} fillOpacity={0.2} />
                        ))}
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="name" tickLine={false} axisLine={false} interval={getXAxisInterval(chartData.length)} height={56} tick={{ fill: '#0f172a', fontSize: 11 }} angle={-30} textAnchor="end" />
                        <YAxis tickLine={false} axisLine={false} />
                        <Tooltip />
                        <Legend />
                        {seriesNames.map((seriesName, index) => (
                          <Bar key={seriesName} dataKey={seriesName} fill={colors[index % colors.length]} radius={[6, 6, 0, 0]} />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

export default DynamicDashboardBuilder
