import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowUpRight, FileSpreadsheet, TrendingUp } from 'lucide-react'

const cardClass = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'

function Dashboard({ data }) {
  const dashboardData = useMemo(() => {
    if (!data?.sheets?.length) return []

    const summarySheet = data.sheets.find((sheet) => sheet.name.includes('Executive'))
    const rows = summarySheet?.rows ?? []

    return rows.map((row) => ({
      month: row.Month ?? row['Month/Quarter'] ?? row['Period'] ?? 'Unknown',
      revenue: Number(row.Revenue ?? row['Revenue'] ?? 0),
      target: Number(row.Target ?? row['Target'] ?? 0),
      region: row.Region ?? row['Region'] ?? 'Unknown',
    }))
  }, [data])

  const summaryStats = useMemo(() => {
    if (!dashboardData.length) return []

    const totalRevenue = dashboardData.reduce((sum, item) => sum + item.revenue, 0)
    const totalTarget = dashboardData.reduce((sum, item) => sum + item.target, 0)
    const attainment = Math.round((totalRevenue / totalTarget) * 100)
    const bestMonth = [...dashboardData].sort((a, b) => b.revenue - a.revenue)[0]

    return [
      { label: 'Revenue', value: `$${totalRevenue.toLocaleString()}`, delta: '+12.4%' },
      { label: 'Target Attainment', value: `${attainment}%`, delta: '+6.2%' },
      { label: 'Best Performer', value: bestMonth?.month ?? 'N/A', delta: 'Top month' },
    ]
  }, [dashboardData])

  if (!data?.sheets?.length) {
    return null
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white">
        <div>
          <p className="text-sm text-slate-300">KPI Intelligence Workspace</p>
          <h1 className="text-3xl font-semibold">{data.workbookName || 'Executive Summary Dashboard'}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Upload an Excel template and generate an executive-ready KPI dashboard with trend, target, and regional insights.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <FileSpreadsheet className="h-4 w-4" />
            {data.sheets.length} sheets detected
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {summaryStats.map((item) => (
          <div key={item.label} className={cardClass}>
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{item.label}</p>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-3 text-2xl font-semibold text-slate-900">{item.value}</div>
            <div className="mt-2 flex items-center gap-1 text-sm text-emerald-600">
              <ArrowUpRight className="h-4 w-4" />
              {item.delta}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <div className={cardClass}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Revenue vs Target</h2>
              <p className="text-sm text-slate-500">Performance trend across periods</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dashboardData}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} name="Revenue" />
                <Line type="monotone" dataKey="target" stroke="#f59e0b" strokeWidth={3} name="Target" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Performance by Region</h2>
            <p className="text-sm text-slate-500">Bar chart summary for each region</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboardData}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="region" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="revenue" fill="#0f766e" radius={[6, 6, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className={cardClass}>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">Sheet Inventory</h2>
          <p className="text-sm text-slate-500">Detected sheets from the uploaded workbook</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {data.sheets.map((sheet) => (
            <div key={sheet.name} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-medium text-slate-800">{sheet.name}</p>
              <p className="mt-1 text-sm text-slate-500">{sheet.rows?.length ?? 0} rows available</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
