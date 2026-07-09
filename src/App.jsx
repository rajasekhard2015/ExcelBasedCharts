import { useState } from 'react'
import { UploadCloud } from 'lucide-react'
import DynamicDashboardBuilder from './components/DynamicDashboardBuilder'
import { parseExcelFile } from './utils/excelParser'

function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [isParsing, setIsParsing] = useState(false)

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      setIsParsing(true)
      setError('')
      const parsed = await parseExcelFile(file)
      setData(parsed)
    } catch (uploadError) {
      console.error(uploadError)
      setError('Unable to read the Excel file. Please upload a valid .xlsx or .xlsb file.')
    } finally {
      setIsParsing(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-xl shadow-sm">
        <div className="mx-auto flex w-full max-w-full items-center justify-between px-6 py-4 sm:px-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-600 text-xl font-semibold text-white">
              T
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.01em] text-slate-500">CXT</p>
              <p className="text-xs text-slate-400">Analytical Tool</p>
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800">
            <UploadCloud className="h-4 w-4" />
            Upload Excel
            <input type="file" accept=".xlsx,.xls,.csv,.xlsb" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>
      </header>

      <main className="min-h-[calc(100vh-88px)] w-full px-6 py-10 sm:px-10">
        {data ? (
          <DynamicDashboardBuilder data={data} />
        ) : (
          <section className="flex min-h-[calc(100vh-88px)] items-center justify-center bg-white p-10 shadow-sm shadow-slate-200/20">
            <div className="max-w-2xl text-center">
              <h2 className="text-2xl font-semibold text-slate-950">Upload your Excel workbook to begin</h2>
              <p className="mt-4 text-sm leading-7 text-slate-600">
                Use the Upload Excel button above to load data, then add new panels in a clean, full-screen dashboard layout.
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
