import * as XLSX from 'xlsx'

export const sampleDashboardData = {
  workbookName: 'Executive Summary KPI',
  sheets: [
    {
      name: 'Executive Summary',
      rows: [
        { Month: 'Jan 2025', Revenue: 120, Target: 100, Region: 'North' },
        { Month: 'Feb 2025', Revenue: 135, Target: 115, Region: 'North' },
        { Month: 'Mar 2025', Revenue: 142, Target: 120, Region: 'North' },
        { Month: 'Apr 2025', Revenue: 160, Target: 130, Region: 'South' },
        { Month: 'May 2025', Revenue: 178, Target: 145, Region: 'South' },
        { Month: 'Jun 2025', Revenue: 194, Target: 150, Region: 'East' },
      ],
    },
    {
      name: 'Regional Performance',
      rows: [
        { Region: 'North', Score: 84, Growth: 12 },
        { Region: 'South', Score: 91, Growth: 18 },
        { Region: 'East', Score: 76, Growth: 9 },
        { Region: 'West', Score: 88, Growth: 14 },
      ],
    },
  ],
}

export const parseExcelFile = async (file) => {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })

  const sheets = workbook.SheetNames.map((sheetName) => {
    const worksheet = workbook.Sheets[sheetName]
    const rows = XLSX.utils.sheet_to_json(worksheet, {
      defval: '',
      raw: false,
    })

    return {
      name: sheetName,
      rows,
    }
  })

  return {
    workbookName: file.name.replace(/\.[^.]+$/, ''),
    sheets,
  }
}

export const createTemplateWorkbook = () => {
  const workbook = XLSX.utils.book_new()
  const worksheet = XLSX.utils.json_to_sheet([
    {
      Month: 'Jan 2025',
      Revenue: 120,
      Target: 100,
      Region: 'North',
    },
    {
      Month: 'Feb 2025',
      Revenue: 135,
      Target: 115,
      Region: 'North',
    },
    {
      Month: 'Mar 2025',
      Revenue: 142,
      Target: 120,
      Region: 'South',
    },
    {
      Month: 'Apr 2025',
      Revenue: 160,
      Target: 130,
      Region: 'South',
    },
    {
      Month: 'May 2025',
      Revenue: 178,
      Target: 145,
      Region: 'East',
    },
    {
      Month: 'Jun 2025',
      Revenue: 194,
      Target: 150,
      Region: 'East',
    },
  ])

  XLSX.utils.book_append_sheet(workbook, worksheet, 'Executive Summary')
  return workbook
}
