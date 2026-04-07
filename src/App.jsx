import { useEffect, useMemo, useState } from 'react'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1605640840605-14ac1855827b?auto=format&fit=crop&w=1600&q=80'

const STORAGE_KEYS = {
  monthNotes: 'calendar-month-notes',
  rangeNotes: 'calendar-range-notes',
  ui: 'calendar-ui-state',
}

const asKey = (date) => date.toISOString().split('T')[0]

const rangeKey = (range) => {
  if (!range.start || !range.end) return 'pending'
  return `${range.start}_${range.end}`
}

const readStorage = (key, fallback) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || 'null')
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

const saveStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

const readUiState = () => {
  const fallback = {
    displayDate: new Date().toISOString(),
    selectedRange: { start: null, end: null },
    notesMode: 'month',
  }

  const parsed = readStorage(STORAGE_KEYS.ui, fallback)
  const parsedDate = new Date(parsed.displayDate)

  return {
    displayDate: Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
    selectedRange:
      parsed.selectedRange && typeof parsed.selectedRange === 'object'
        ? {
            start: parsed.selectedRange.start || null,
            end: parsed.selectedRange.end || null,
          }
        : { start: null, end: null },
    notesMode: parsed.notesMode === 'range' ? 'range' : 'month',
  }
}

function getCalendarCells(displayDate) {
  const year = displayDate.getFullYear()
  const month = displayDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const firstDayOffset = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()
  const cells = []

  for (let i = firstDayOffset - 1; i >= 0; i -= 1) {
    const day = daysInPrevMonth - i
    cells.push({
      date: new Date(year, month - 1, day),
      day,
      currentMonth: false,
    })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      date: new Date(year, month, day),
      day,
      currentMonth: true,
    })
  }

  const extra = (7 - (cells.length % 7)) % 7
  for (let day = 1; day <= extra; day += 1) {
    cells.push({
      date: new Date(year, month + 1, day),
      day,
      currentMonth: false,
    })
  }

  return cells
}

function App() {
  const initialUiState = useMemo(() => readUiState(), [])
  const [displayDate, setDisplayDate] = useState(initialUiState.displayDate)
  const [selectedRange, setSelectedRange] = useState(initialUiState.selectedRange)
  const [notesMode, setNotesMode] = useState(initialUiState.notesMode)
  const [monthNotes, setMonthNotes] = useState(() => readStorage(STORAGE_KEYS.monthNotes, {}))
  const [rangeNotes, setRangeNotes] = useState(() => readStorage(STORAGE_KEYS.rangeNotes, {}))
  const [storageHealth, setStorageHealth] = useState({
    lastCheckedAt: null,
    hasError: false,
  })

  const monthKey = `${displayDate.getFullYear()}-${displayDate.getMonth() + 1}`
  const selectedRangeKey = rangeKey(selectedRange)

  const cells = useMemo(() => getCalendarCells(displayDate), [displayDate])

  useEffect(() => {
    saveStorage(STORAGE_KEYS.monthNotes, monthNotes)
    saveStorage(STORAGE_KEYS.rangeNotes, rangeNotes)
    saveStorage(STORAGE_KEYS.ui, {
      displayDate: displayDate.toISOString(),
      selectedRange,
      notesMode,
    })
  }, [displayDate, monthNotes, notesMode, rangeNotes, selectedRange])

  const todayKey = asKey(new Date())

  const activeNoteText =
    notesMode === 'month'
      ? monthNotes[monthKey] || ''
      : rangeNotes[selectedRangeKey] || ''

  const handleNoteChange = (value) => {
    if (notesMode === 'month') {
      setMonthNotes((current) => ({ ...current, [monthKey]: value }))
      return
    }

    setRangeNotes((current) => ({ ...current, [selectedRangeKey]: value }))
  }

  const clickDate = (date) => {
    const key = asKey(date)
    const { start, end } = selectedRange

    if (!start || (start && end)) {
      setSelectedRange({ start: key, end: null })
      return
    }

    if (key < start) {
      setSelectedRange({ start: key, end: start })
    } else {
      setSelectedRange({ start, end: key })
    }
  }

  const inRange = (key) => {
    const { start, end } = selectedRange
    if (!start || !end) return false
    return key > start && key < end
  }

  const resetRange = () => setSelectedRange({ start: null, end: null })

  const monthTitle = `${MONTH_NAMES[displayDate.getMonth()]} ${displayDate.getFullYear()}`
  const storageSnapshot = useMemo(
    () => ({
      monthNotesKeys: Object.keys(monthNotes).length,
      rangeNotesKeys: Object.keys(rangeNotes).length,
      currentView: monthTitle,
      selectedRange,
    }),
    [monthNotes, monthTitle, rangeNotes, selectedRange],
  )

  const clearAllLocalData = () => {
    localStorage.removeItem(STORAGE_KEYS.monthNotes)
    localStorage.removeItem(STORAGE_KEYS.rangeNotes)
    localStorage.removeItem(STORAGE_KEYS.ui)

    setMonthNotes({})
    setRangeNotes({})
    setSelectedRange({ start: null, end: null })
    setNotesMode('month')
    setDisplayDate(new Date())
  }

  const exportLocalData = () => {
    const payload = {
      monthNotes,
      rangeNotes,
      ui: {
        displayDate: displayDate.toISOString(),
        selectedRange,
        notesMode,
      },
    }

    navigator.clipboard.writeText(JSON.stringify(payload, null, 2)).catch(() => {})
  }

  const runStorageCheck = () => {
    const probeKey = 'calendar-storage-probe'
    const probeValue = { checkedAt: new Date().toISOString() }
    const writeOk = saveStorage(probeKey, probeValue)
    const readBack = readStorage(probeKey, null)
    localStorage.removeItem(probeKey)

    setStorageHealth({
      lastCheckedAt: probeValue.checkedAt,
      hasError: !writeOk || !readBack || readBack.checkedAt !== probeValue.checkedAt,
    })
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#f4f7fb_0%,#e2e8f0_45%,#d4d8df_100%)] p-4 md:p-8">
      <section className="mx-auto max-w-6xl rounded-[28px] bg-white shadow-[0_32px_70px_-30px_rgba(15,23,42,0.5)]">
        <div className="flex items-center justify-center gap-4 px-6 pb-3 pt-6 md:gap-5 md:px-10">
          {[...Array(18)].map((_, i) => (
            <span
              key={i}
              className="h-3 w-3 rounded-full border-[3px] border-slate-500 bg-white"
            />
          ))}
        </div>

        <div className="grid gap-0 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <div className="relative h-60 overflow-hidden md:h-72 lg:h-[420px]">
              <img
                src={HERO_IMAGE}
                alt="Mountain climber calendar hero"
                className="h-full w-full object-cover"
              />

              <div className="absolute inset-x-0 bottom-0 h-20 bg-white [clip-path:polygon(0_40%,20%_100%,50%_35%,78%_100%,100%_45%,100%_100%,0_100%)] md:h-24" />

              <div className="absolute right-0 top-5 rounded-l-3xl bg-sky-500/95 px-6 py-4 text-right text-white shadow-lg md:px-8">
                <p className="font-display text-sm uppercase tracking-[0.3em]">
                  {displayDate.getFullYear()}
                </p>
                <h1 className="font-display text-3xl leading-none md:text-4xl">
                  {MONTH_NAMES[displayDate.getMonth()]}
                </h1>
              </div>
            </div>

            <div className="grid gap-5 p-5 md:grid-cols-[0.85fr_1fr] md:gap-6 md:p-7">
              <aside className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 md:p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-lg text-slate-800">Notes</h2>
                  <select
                    value={notesMode}
                    onChange={(event) => setNotesMode(event.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    <option value="month">Month</option>
                    <option value="range">Range</option>
                  </select>
                </div>

                {notesMode === 'range' && (!selectedRange.start || !selectedRange.end) ? (
                  <p className="mb-3 text-xs text-slate-500">
                    Pick a full range to attach notes.
                  </p>
                ) : (
                  <p className="mb-3 text-xs text-slate-500">
                    {notesMode === 'month'
                      ? `Writing for ${monthTitle}`
                      : `Writing for ${selectedRange.start} to ${selectedRange.end}`}
                  </p>
                )}

                <textarea
                  value={activeNoteText}
                  onChange={(event) => handleNoteChange(event.target.value)}
                  disabled={notesMode === 'range' && (!selectedRange.start || !selectedRange.end)}
                  placeholder="Sketch plans, reminders, or your range checklist..."
                  className="h-44 w-full resize-none rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-700 outline-none ring-sky-400 transition focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100"
                />

                <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                  <p className="font-semibold uppercase tracking-[0.12em] text-slate-500">
                    Local Storage Health
                  </p>
                  <p>
                    Last check:{' '}
                    {storageHealth.lastCheckedAt
                      ? new Date(storageHealth.lastCheckedAt).toLocaleString()
                      : 'No check run yet'}
                  </p>
                  <p className={storageHealth.hasError ? 'text-red-600' : 'text-emerald-600'}>
                    Status: {storageHealth.hasError ? 'Issue detected' : 'Healthy'}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={runStorageCheck}
                      className="rounded-full border border-emerald-300 px-3 py-1 font-semibold text-emerald-700 hover:bg-emerald-50"
                    >
                      Run check
                    </button>
                    <button
                      onClick={exportLocalData}
                      className="rounded-full border border-slate-300 px-3 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Copy JSON
                    </button>
                    <button
                      onClick={clearAllLocalData}
                      className="rounded-full border border-red-300 px-3 py-1 font-semibold text-red-600 hover:bg-red-50"
                    >
                      Reset local data
                    </button>
                  </div>
                </div>
              </aside>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="font-display text-xl text-slate-900">{monthTitle}</p>
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      Select start and end date
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        setDisplayDate(
                          new Date(displayDate.getFullYear(), displayDate.getMonth() - 1, 1),
                        )
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      Prev
                    </button>
                    <button
                      onClick={() =>
                        setDisplayDate(
                          new Date(displayDate.getFullYear(), displayDate.getMonth() + 1, 1),
                        )
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      Next
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 rounded-xl border border-slate-200 bg-white p-2">
                  {WEEKDAYS.map((name) => (
                    <div
                      key={name}
                      className="pb-2 pt-1 text-center text-xs font-bold uppercase tracking-[0.14em] text-slate-500"
                    >
                      {name}
                    </div>
                  ))}

                  {cells.map((cell) => {
                    const key = asKey(cell.date)
                    const isStart = key === selectedRange.start
                    const isEnd = key === selectedRange.end
                    const isToday = key === todayKey
                    const between = inRange(key)

                    let cellStyle =
                      'text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500'

                    if (!cell.currentMonth) {
                      cellStyle = 'text-slate-300 hover:bg-slate-50'
                    }

                    if (between) {
                      cellStyle = 'bg-sky-100 text-slate-800'
                    }

                    if (isStart || isEnd) {
                      cellStyle = 'bg-sky-500 text-white shadow-sm'
                    }

                    return (
                      <button
                        key={key}
                        onClick={() => clickDate(cell.date)}
                        className={`relative flex h-10 items-center justify-center rounded-lg text-sm font-semibold transition ${cellStyle}`}
                      >
                        {cell.day}
                        {isToday && (
                          <span className="absolute -bottom-1 h-1.5 w-1.5 rounded-full bg-amber-400" />
                        )}
                      </button>
                    )
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-sky-500 px-2 py-1 font-semibold text-white">
                    Start / End
                  </span>
                  <span className="rounded-full bg-sky-100 px-2 py-1 font-semibold text-slate-700">
                    In range
                  </span>
                  <button
                    onClick={resetRange}
                    className="rounded-full border border-slate-300 px-3 py-1 font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Clear range
                  </button>
                </div>
              </div>
            </div>
          </div>

          <aside className="hidden border-l border-slate-200 bg-[linear-gradient(155deg,#e0f2fe_5%,#f8fafc_55%,#e2e8f0_100%)] p-7 lg:block">
            <h3 className="font-display text-2xl text-slate-900">Planner Snapshot</h3>
            <p className="mt-2 text-sm text-slate-600">
              Physical calendar warmth, digital flexibility. Use range mode for task windows,
              leave month notes for global reminders.
            </p>

            <div className="mt-6 space-y-3 rounded-2xl bg-white/80 p-4">
              <p className="text-xs uppercase tracking-[0.15em] text-slate-500">Current selection</p>
              <p className="font-semibold text-slate-800">
                {selectedRange.start ? selectedRange.start : 'No start selected'}
              </p>
              <p className="font-semibold text-slate-800">
                {selectedRange.end ? selectedRange.end : 'No end selected'}
              </p>
            </div>

            <div className="mt-4 rounded-2xl bg-white/80 p-4 text-sm text-slate-700">
              <p className="text-xs uppercase tracking-[0.15em] text-slate-500">Storage snapshot</p>
              <p className="mt-2">Month notes buckets: {storageSnapshot.monthNotesKeys}</p>
              <p>Range notes buckets: {storageSnapshot.rangeNotesKeys}</p>
              <p>Current month view: {storageSnapshot.currentView}</p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  )
}

export default App
