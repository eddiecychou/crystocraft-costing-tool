import { useState } from 'react'
import { ChevronDown, Circle, Plus, ArrowUpRight } from 'lucide-react'
import WorkCalendar, { Reminders } from './WorkCalendar'
import { workCalendar } from '../../workCalendar'
import { formatOcDate } from '../../ocTime'
import { company, customerTaskGroups, dayGroups } from '../../myDay'
import { saveCustomerWorkItem } from '../../domain/customerWorkItems'

function date(value, today) {
  if (!value) return 'No date'
  if (value === today) return 'Today'
  return formatOcDate(value, {
    day: 'numeric',
    month: 'short',
    ...(today.slice(0, 4) !== value.slice(0, 4) ? { year: 'numeric' } : {}),
  })
}
function Task({ item, today, project, edit, open }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  async function complete() {
    setBusy(true)
    try {
      await saveCustomerWorkItem(item.customerId, item, { ...item, state: 'done' })
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }
  return (
    <div className="border-t border-line px-3 sm:px-5 py-2">
      <div className="flex items-start gap-2">
        <button
          className="-ml-2 min-w-11 min-h-11 flex items-center justify-center text-ink-60 hover:text-brand-600"
          aria-label={'Finish ' + item.text}
          onClick={complete}
          disabled={busy}
        >
          <Circle size={19} strokeWidth={1.5} />
        </button>
        <div className="min-w-0 flex-1 py-1">
          <button
            className="text-left w-full flex gap-x-2 items-start justify-between hover:text-brand-600"
            onClick={() => edit({ item })}
          >
            <span className="text-base [overflow-wrap:anywhere]">{item.text}</span>
            <span
              className={
                'text-xs shrink-0 pt-1 ' +
                (item.due_on && item.due_on < today ? 'text-brand-600 font-semibold' : 'text-ink-60')
              }
            >
              {!open && item.due_on && item.due_on < today && <span className="block">Overdue</span>}
              {(item.due_on || !item.expected_on) && date(item.due_on, today)}
            </span>
          </button>
          <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs items-center mt-1 text-ink-60 [overflow-wrap:anywhere]">
            {open && (
              <button
                className="hover:underline inline-flex items-center gap-1 text-brand-600 text-left"
                onClick={() => open(item.customerId)}
              >
                {company(item.customer)}
                <ArrowUpRight size={12} />
              </button>
            )}
            {project && (
              <button
                className={'hover:underline text-left ' + (open ? 'border-l border-line pl-2' : '')}
                onClick={() => edit({ item: project })}
              >
                {project.text}
              </button>
            )}
            {item.state === 'waiting' && (
              <span className="bg-ivory px-2 py-0.5">Waiting for {item.waiting_on || 'reply'}</span>
            )}
            {item.expected_on && <span>Expected {date(item.expected_on, today)}</span>}
          </div>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-brand-600 text-sm">
          {error}
        </p>
      )}
    </div>
  )
}
function Section({ label, children, count }) {
  const [expanded, setExpanded] = useState(['Overdue', 'Today', 'Next 7 days'].includes(label))
  return (
    <section aria-label={label} className="card">
      <button
        className={
          'flex items-center gap-3 w-full px-4 sm:px-6 py-3 ' + (label === 'Overdue' ? 'text-brand-600' : '')
        }
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <span className="font-medium">{label}</span>
        <span className="text-xs bg-ivory rounded-full px-2 py-1">{count}</span>
        <ChevronDown size={16} className={'ml-auto ' + (expanded ? '' : '-rotate-90')} />
      </button>
      {expanded && children}
    </section>
  )
}
function CustomerTasks({ list, today, edit, open, linked }) {
  const [expanded, setExpanded] = useState(true)
  const { customer, customerId } = list[0]
  const name = company(customer)
  return (
    <section className="card" aria-label={'Tasks for ' + name}>
      <div className="flex items-center px-3 sm:px-5 gap-2 py-1">
        <button
          className="flex gap-1 min-h-11 items-center min-w-0 text-left font-medium text-brand-600 hover:underline"
          onClick={() => open(customerId)}
        >
          <span className="[overflow-wrap:anywhere]">{name}</span>
          <ArrowUpRight size={14} className="shrink-0" />
        </button>
        <button
          className="ml-auto flex gap-2 items-center justify-end min-h-11 min-w-11 shrink-0"
          aria-label={'Toggle tasks for ' + name}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <span className="text-xs px-2 py-1 rounded-full bg-ivory">{list.length}</span>
          <ChevronDown size={16} className={expanded ? '' : '-rotate-90'} />
        </button>
      </div>
      {expanded &&
        list.map((item) => (
          <Task
            key={identity(item)}
            {...{ item, today, edit }}
            project={linked.get(item.customerId + '/' + item.project_key)}
          />
        ))}
    </section>
  )
}
const identity = (t) => [t.customerId, t.source, t.id].join('/')
export default function DayBoard({ tab, customers, tasks, projects, today, open, edit, loading, error }) {
  const [expanded, setExpanded] = useState(false)
  const [byCustomer, setByCustomer] = useState(true)
  const [day, setDay] = useState(null)
  const { dates, reminders } = workCalendar(tasks, projects, today)
  const [search, setSearch] = useState(''),
    [completed, setCompleted] = useState(false)
  const companies = new Map(customers.map((c) => [c.id, company(c)]))
  const key = (i) => i.customerId + '/' + i.project_key
  const linked = new Map(projects.map((p) => [key(p), p]))
  const visible = projects.filter(
    (p) =>
      (p.state === 'done') === completed &&
      [companies.get(p.customerId), p.text, p.contact, p.stage]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  const actions = new Map()
  for (const t of tasks)
    if (t.project_key) {
      const k = key(t)
      if (!actions.has(k)) actions.set(k, [])
      actions.get(k).push(t)
    }
  const due = (p) => actions.get(key(p))?.[0]?.due_on || p.expected_on || '9999'
  if (loading) return <p role="status">Loading customer work…</p>
  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="text-brand-600">
          {error}
        </p>
      )}
      {tab === 'Calendar' ? (
        <WorkCalendar
          {...{ dates, today, edit, companies, linked }}
          selected={day || today}
          setSelected={(d) => setDay(d === today ? null : d)}
        />
      ) : tab === 'My Day' ? (
        <>
          <Reminders {...{ reminders, today, edit, companies, linked, expanded, setExpanded }} />
          {(!expanded || !reminders.length) && (
            <>
              <div className="flex flex-wrap gap-2 justify-between items-center">
                <div>
                  <h2 className="text-lg">My tasks</h2>
                  <span className="text-xs text-ink-60">{tasks.length} open</span>
                </div>
                <div
                  role="group"
                  aria-label="Group tasks by"
                  className="flex border border-line bg-white text-sm"
                >
                  {['Customer', 'Date'].map((label) => {
                    const active = byCustomer === (label === 'Customer')
                    return (
                      <button
                        key={label}
                        className={'px-3 min-h-11 ' + (active ? 'bg-ink text-white' : 'text-ink-60')}
                        aria-pressed={active}
                        onClick={() => setByCustomer(label === 'Customer')}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>
              {byCustomer && !tasks.length && !error && (
                <p className="card p-4 text-sm text-ink-60">No open tasks.</p>
              )}
              {byCustomer
                ? customerTaskGroups(tasks).map((list) => (
                    <CustomerTasks key={list[0].customerId} {...{ list, today, edit, open, linked }} />
                  ))
                : Object.entries(dayGroups(tasks, today)).map(([label, list]) =>
                    list.length || label === 'Today' ? (
                      <Section key={label} label={label} count={list.length}>
                        {list.map((item) => (
                          <Task
                            key={identity(item)}
                            {...{ item, today, edit, open }}
                            project={linked.get(key(item))}
                          />
                        ))}
                        {!list.length && !error && (
                          <p className="px-5 py-3 text-sm text-ink-60 border-t border-line">
                            No tasks due today.
                          </p>
                        )}
                      </Section>
                    ) : null,
                  )}
            </>
          )}
        </>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap items-center text-sm">
            <input
              aria-label="Search projects"
              type="search"
              className="input flex-1 min-w-40"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find a project…"
            />
            <select
              aria-label="Project status"
              className="input !w-auto"
              value={completed ? 'Completed' : 'Active'}
              onChange={(e) => setCompleted(e.target.value === 'Completed')}
            >
              <option>Active</option>
              <option>Completed</option>
            </select>
            <button
              className="btn-secondary inline-flex gap-1 items-center text-xs min-h-11"
              onClick={() => edit({ kind: 'project' })}
            >
              <Plus size={15} />
              New project
            </button>
          </div>
          {!visible.length && !error && (
            <p className="card p-5">No matching projects. Choose New project to get started.</p>
          )}
          {visible
            .sort((a, b) => due(a).localeCompare(due(b)) || a.text.localeCompare(b.text))
            .map((p) => {
              const items = actions.get(key(p)) || []
              return (
                <section className="card" key={key(p)}>
                  <div className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      <button
                        className="text-xs text-brand-600 hover:underline text-left"
                        onClick={() => open(p.customerId)}
                      >
                        {companies.get(p.customerId)} ↗
                      </button>
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          className="text-left text-lg hover:underline"
                          onClick={() => edit({ item: p })}
                        >
                          {p.text}
                        </button>
                        <span className="rounded-full text-xs bg-ivory px-2 py-1">{p.stage}</span>
                      </div>
                      <p className="text-xs text-ink-60 mt-1">
                        {[
                          p.contact,
                          p.expected_on && 'Expected ' + date(p.expected_on, today),
                          !items.length && !completed && 'No next action',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <div className="flex gap-4 text-sm text-brand-600">
                      <button className="min-h-11 hover:underline" onClick={() => edit({ item: p })}>
                        Edit project
                      </button>
                      {!completed && (
                        <button
                          className="min-h-11 hover:underline"
                          onClick={() => edit({ customerId: p.customerId, projectKey: p.project_key })}
                        >
                          + Add task
                        </button>
                      )}
                    </div>
                  </div>
                  {items.map((item) => (
                    <Task key={identity(item)} {...{ item, today, edit }} />
                  ))}
                </section>
              )
            })}
        </>
      )}
    </div>
  )
}
