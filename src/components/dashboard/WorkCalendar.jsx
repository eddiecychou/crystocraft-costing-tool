import { Bell, ChevronDown, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { formatOcDate } from '../../ocTime'
import { calendarDays, nextMonth } from '../../workCalendar'

const shortDate = (d) => formatOcDate(d, { day: 'numeric', month: 'short' })
function EventList({ events, companies, linked, edit, today, showDate = false }) {
  return (
    <div className="divide-y divide-line">
      {events.map(({ item, type, id, date }) => {
        const project = item.kind === 'task' && linked.get(item.customerId + '/' + item.project_key)
        const label = item.state === 'waiting' ? 'Waiting for ' + (item.waiting_on || 'reply') : item.stage
        return (
          <button
            key={id}
            className="block w-full text-left px-4 py-3 hover:bg-ivory focus-visible:outline-offset-[-3px] [overflow-wrap:anywhere]"
            onClick={() => edit({ item })}
          >
            <span className="flex flex-wrap gap-x-2 text-xs">
              <span className={date < today ? 'text-brand-600 font-semibold' : 'text-ink-60'}>
                {showDate && shortDate(date) + ' · '}
                {type}
              </span>
              {label && <span className="text-ink-60">· {label}</span>}
            </span>
            <span className="block my-1">{item.text}</span>
            <span className="block text-xs text-ink-60">
              {[companies.get(item.customerId), project?.text].filter(Boolean).join(' · ')}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function Reminders({ reminders, today, expanded, setExpanded, ...props }) {
  if (!reminders.length) return null
  const before = reminders.filter((r) => r.date < today).length
  const now = reminders.filter((r) => r.date === today).length
  const after = reminders.length - before - now
  return (
    <section className="card border-l-2 border-l-brand-600" aria-label="Automatic reminders">
      <button
        className="flex gap-3 px-4 py-3 w-full items-center text-sm text-left"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <Bell size={18} className="text-brand-600 shrink-0" />
        <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <strong>Reminders</strong>
          <span className="text-ink-60">
            {[before && before + ' overdue', now && now + ' today', after && after + ' tomorrow']
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <ChevronDown size={16} className={'ml-auto shrink-0 ' + (expanded ? 'rotate-180' : '')} />
      </button>
      {expanded && (
        <div className="border-t border-line">
          <EventList events={reminders} today={today} showDate {...props} />
          <button
            onClick={() => setExpanded(false)}
            className="border-t border-line w-full min-h-11 text-sm text-brand-600"
          >
            Show all tasks
          </button>
        </div>
      )}
    </section>
  )
}

export default function WorkCalendar({ dates, today, edit, selected, setSelected, ...props }) {
  const month = selected.slice(0, 7)
  const events = dates.get(selected) || []
  const monthLabel = formatOcDate(selected, { month: 'long', year: 'numeric' })
  return (
    <div className="grid xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,1fr)] gap-4 items-start">
      <section aria-label="Work calendar" className="card min-w-0">
        <div className="flex items-center justify-between px-2 sm:px-4 py-2">
          <h2 className="!normal-case !tracking-normal !text-sm sm:!text-lg">{monthLabel}</h2>
          <div className="flex items-center">
            <button className="text-brand-600 px-2 min-h-11 text-sm" onClick={() => setSelected(today)}>
              Today
            </button>
            {[-1, 1].map((n) => (
              <button
                key={n}
                aria-label={n < 0 ? 'Previous month' : 'Next month'}
                className="w-11 h-11 grid place-items-center hover:bg-ivory"
                onClick={() => setSelected(nextMonth(selected, n))}
              >
                {n < 0 ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-7 text-xs text-center border-t border-line">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <span key={d} className="py-2 text-ink-60">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {calendarDays(selected).map((d) => {
            const entries = dates.get(d) || [],
              active = selected === d,
              muted = !d.startsWith(month)
            return (
              <button
                key={d}
                aria-pressed={active}
                aria-current={d === today ? 'date' : undefined}
                aria-label={d + ' · ' + entries.length + ' events'}
                onClick={() => setSelected(d)}
                className={
                  'min-w-0 h-12 sm:h-24 flex flex-col items-center sm:items-start px-0.5 sm:px-2 pt-1 border-t border-r border-line text-sm ' +
                  (active ? 'bg-ink text-white' : muted ? 'text-ink-50 bg-ivory' : 'hover:bg-ivory')
                }
              >
                <span
                  className={
                    'grid place-items-center w-6 h-6 ' +
                    (d === today
                      ? 'rounded-full font-semibold ' +
                        (active ? 'ring-1 ring-white' : 'bg-brand-600 text-white')
                      : '')
                  }
                >
                  {Number(d.slice(-2))}
                </span>
                <span className="sm:hidden flex gap-0.5 mt-1">
                  {entries.slice(0, 3).map((e) => (
                    <span
                      key={e.id}
                      className={
                        'w-1.5 h-1.5 rounded-full ' +
                        (e.type === 'Expected'
                          ? active
                            ? 'border border-white'
                            : 'border border-ink'
                          : active
                            ? 'bg-white'
                            : 'bg-brand-600')
                      }
                    />
                  ))}
                </span>
                <span className="hidden sm:block w-full text-left text-xs">
                  {entries.slice(0, 2).map((e) => (
                    <span className="block truncate mt-1" title={e.item.text} key={e.id}>
                      <span
                        className={
                          active ? 'text-white' : e.type === 'Expected' ? 'text-ink' : 'text-brand-600'
                        }
                      >
                        {e.type === 'Expected' ? '○ ' : '● '}
                      </span>
                      {e.item.text}
                    </span>
                  ))}
                  {entries.length > 2 && <span>+{entries.length - 2} more</span>}
                </span>
              </button>
            )
          })}
        </div>
        <div className="border-t border-line flex gap-5 text-xs text-ink-60 px-4 py-3">
          <span>
            <span className="text-brand-600">●</span> Follow up
          </span>
          <span>○ Expected</span>
        </div>
      </section>
      <section aria-label="Day agenda" className="card min-w-0">
        <div className="flex items-center justify-between px-4 py-2 border-b border-line">
          <div>
            <div className="text-xs text-ink-60">
              {selected === today ? 'Today' : formatOcDate(selected, { weekday: 'long' })}
            </div>
            <div className="text-lg">{shortDate(selected)}</div>
          </div>
          <button
            className="text-sm text-brand-600 flex gap-1 items-center min-h-11"
            onClick={() => edit({ initialDay: selected })}
          >
            <Plus size={15} />
            Add task
          </button>
        </div>
        {events.length ? (
          <EventList events={events} {...props} edit={edit} today={today} />
        ) : (
          <p className="text-sm text-ink-60 p-4">Nothing scheduled for this day.</p>
        )}
      </section>
    </div>
  )
}
