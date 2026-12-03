'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { clsx } from 'clsx'
import { EditAnswers, Image, TextField, useCart, useReducedMotion, useStorefront, type CartLine } from '@dripfunnel/storefront-core/theme'
import { NO_STRING, extraOf, isNoneLabel, isRacquet, noStringChoice, plainAnswersOf, roleOfLabel, useMoney, usePlaceholder, useRacquetForm, type Question, type RacquetForm, type Role } from './RacquetCustomise'
import { cartEdit as styles } from '../styles/cartEdit'

type Amount = { amount: string; currency: string }
type RawPrice = { mode?: string | null; per?: string | null; percentBps?: number | null; amount?: Amount | null } | null
type RawQuestion = {
  id?: string | null
  kind?: string | null
  label?: string | null
  help?: string | null
  required?: boolean | null
  versionIds?: string[] | null
  shownIf?: { questionId?: string | null; choiceId?: string | null } | null
  price?: RawPrice
  choices?: { id?: string | null; label?: string | null; available?: boolean | null; price?: RawPrice }[] | null
}
type RawProduct = { product: { versions?: { id: string; price?: Amount | null }[] | null; questions?: RawQuestion[] | null } | null }

// The product's versions and questions by its slug, the fields the product page reads (commas separate GraphQL fields).
const priceFields = 'mode,per,percentBps,amount{amount,currency}'
const racquetQuery =
  'query($slug:String!){product(slug:$slug){versions{id,price{amount,currency}},questions{id,kind,label,help,required,versionIds,shownIf{questionId,choiceId},price{' +
  priceFields +
  '},choices{id,label,available,price{' +
  priceFields +
  '}}}}}'

const modes = ['FIXED', 'PERCENT', 'PER_CHARACTER'] as const
const priceOf = (p: RawPrice | undefined): Question['price'] => {
  const mode = modes.find((m) => m === p?.mode)
  return p && mode ? { mode, per: p.per === 'LINE' ? 'LINE' : 'ITEM', percentBps: p.percentBps ?? null, amount: p.amount ?? null } : null
}
/** The product's questions as the product page reads them; one without an id, a label or a known kind is left out. */
const questionsOf = (raw: RawQuestion[] | null | undefined): Question[] =>
  (raw ?? []).flatMap((q) => {
    const kind = (['CHOICE', 'TEXT', 'UPLOAD'] as const).find((k) => k === q.kind)
    if (!q.id || !q.label || !kind) return []
    const shownIf = q.shownIf?.questionId && q.shownIf.choiceId ? { questionId: q.shownIf.questionId, choiceId: q.shownIf.choiceId } : null
    const choices = (q.choices ?? []).flatMap((c) => (c.id && c.label ? [{ id: c.id, label: c.label, available: c.available ?? true, price: priceOf(c.price) }] : []))
    return [{ id: q.id, kind, label: q.label, help: q.help ?? null, required: q.required ?? false, versionIds: q.versionIds ?? null, shownIf, price: priceOf(q.price), choices }]
  })

/**
 * A line bought without customising ("No, continue without"): no answers, or only the merchant's free "none" choices its
 * required questions need (Stringing › Not Required). The engine has no flag for it; this is how the line itself says so.
 * Its answers aren't listed, it has no Edit, and it costs the racquet's own price.
 */
export const isPlainLine = (line: CartLine) =>
  line.answers.every((a) => a.kind === 'CHOICE' && a.choices.length > 0 && a.choices.every((c) => isNoneLabel(c.label)) && (a.amount === null || Number(a.amount.amount) === 0))

/** A racquet line: every answer it carries is one of the four dropdowns (grip, stringing, tension, knots). */
// Any of the four counts: every question is optional, so a racquet customised with only its tension and knots (no grip,
// no stringing) is still a customised racquet. A line bought without customising has no Edit.
const isRacquetLine = (line: CartLine) => !isPlainLine(line) && line.answers.every((a) => a.kind === 'CHOICE' && roleOfLabel(a.question) !== null)

const checkQuery =
  'query($slug:String!){product(slug:$slug){questions{id,kind,label,required,versionIds,shownIf{questionId,choiceId},price{' +
  priceFields +
  '},choices{id,label,available,price{' +
  priceFields +
  '}}}}}'

type EditAnswer = Parameters<ReturnType<typeof useCart>['editAnswers']>[1][number]
/** What's wrong with a held line, in the shopper's words; and, for one bought without customising, the answers that put it right. */
export type LineCheck = { reasons: string[]; plain: EditAnswer[] | null }

/**
 * Why the engine flags a line `check_answers`: it checks the line's saved answers against the product's questions as they
 * are now, so a line saved before the merchant made a question required (Badminton Grip, Tension, Number of Knot), or whose
 * choice was since taken off sale or out of the question, is held back from checkout. This reads the product's questions
 * and names each of those, so the shopper knows what to change; null until read, or when it can't be told.
 *
 * A line bought without customising is held when the merchant has since made a question required (Accurate 77's
 * Stringing): `plain` is then the merchant's own free "none" choices for it, which keep it uncustomised at its own price,
 * or null where a required question has none, and only customising (or removing) it will do.
 */
export const useLineCheck = (line: CartLine): LineCheck | null => {
  const { client, t } = useStorefront()
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const slug = line.problem === 'check_answers' ? line.slug : null
  useEffect(() => {
    if (!slug) return
    let live = true
    client.request<RawProduct>(checkQuery, { slug }).then(
      (answer) => live && setQuestions(questionsOf(answer.product?.questions)),
      () => live && setQuestions(null),
    )
    return () => {
      live = false
    }
  }, [client, slug])
  if (!slug || !questions) return null
  const given = new Map(line.answers.map((a) => [a.questionId, a]))
  const asked = questions.filter((q) => q.versionIds === null || q.versionIds.includes(line.versionId))
  const plainLine = isPlainLine(line)
  const reasons: string[] = []
  for (const a of line.answers) {
    const q = asked.find((x) => x.id === a.questionId)
    if (!q) {
      reasons.push(t('site.cartCheck.gone', { question: a.question }))
      continue
    }
    for (const c of a.choices) {
      const now = q.choices.find((x) => x.id === c.choiceId)
      if (!now || !now.available) reasons.push(t('site.cartCheck.offSale', { choice: c.label, question: q.label }))
    }
  }
  for (const q of asked) {
    const shown = q.shownIf === null || given.get(q.shownIf.questionId)?.choices.some((c) => c.choiceId === q.shownIf?.choiceId)
    if (q.required && shown && !given.has(q.id)) reasons.push(plainLine ? t('site.cartCheck.plainMissing', { question: q.label }) : t('site.cartCheck.missing', { question: q.label }))
  }
  return { reasons, plain: plainLine ? plainAnswersOf(asked, line.versionId) : null }
}

/** The racquet's own price before its extras, from what the engine charged for the line, when the product can't say. */
const baseFromLine = (line: CartLine): Amount | null => {
  if (!line.unitPrice) return null
  const extras = line.answers.reduce((sum, a) => sum + (a.amount ? Number(a.amount.amount) / (a.per === 'LINE' ? Math.max(line.quantity, 1) : 1) : 0), 0)
  return { amount: String(Math.round(Number(line.unitPrice.amount) - extras)), currency: line.unitPrice.currency }
}

/**
 * Edit on a cart line. A customised badminton racquet opens the side drawer with its four dropdowns; any other customised
 * line keeps core's own Edit.
 */
export const CartLineEdit = ({ line, className }: { line: CartLine; className?: string }) => {
  const { t } = useStorefront()
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!saved) return
    const timer = setTimeout(() => setSaved(false), 4000)
    return () => clearTimeout(timer)
  }, [saved])
  if (isPlainLine(line) && line.problem === null) return null
  if (!line.lineId || !line.slug || !(isRacquetLine(line) || isPlainLine(line))) return <EditAnswers line={line} className={className} />
  const close = (didSave: boolean) => {
    setOpen(false)
    setSaved(didSave)
    button.current?.focus()
  }
  return (
    <>
      <button
        ref={button}
        type="button"
        className={clsx(className, styles.editButton)}
        disabled={line.pending}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('site.cartEdit.editNamed', { name: line.name })}
        onClick={() => setOpen(true)}
      >
        <svg className={styles.editIcon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" />
        </svg>
        {line.problem === 'check_answers' ? t('site.cartEdit.fix') : t('site.cartEdit.edit')}
      </button>
      <span role="status" className={styles.saved}>
        {saved ? t('site.cartEdit.saved') : null}
      </span>
      {open ? <CustomiseDrawer line={line} onClose={close} /> : null}
    </>
  )
}

type Loaded = { status: 'loading' } | { status: 'error' } | { status: 'ready'; questions: Question[]; base: Amount | null }

/** The drawer: the line's racquet at the top, its four dropdowns, the price, and Cancel / Save changes held at the bottom. */
const CustomiseDrawer = ({ line, onClose }: { line: CartLine; onClose: (saved: boolean) => void }) => {
  const { client, t } = useStorefront()
  const still = useReducedMotion()
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const closeButton = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const slug = line.slug ?? ''

  useEffect(() => {
    let live = true
    setLoaded({ status: 'loading' })
    client.request<RawProduct>(racquetQuery, { slug }).then(
      (answer) => {
        if (!live) return
        const p = answer.product
        const version = p?.versions?.find((v) => v.id === line.versionId)
        setLoaded({ status: 'ready', questions: questionsOf(p?.questions), base: version?.price ?? baseFromLine(line) })
      },
      () => {
        if (live) setLoaded({ status: 'error' })
      },
    )
    return () => {
      live = false
    }
    // The line's answers change once saved; the questions are read again only for another product or a retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, slug, attempt])

  useEffect(() => {
    closeButton.current?.focus()
  }, [])

  const close = (didSave: boolean) => {
    if (still) return onClose(didSave)
    setLeaving(true)
    setTimeout(() => onClose(didSave), 220)
  }

  // Tab and Shift+Tab stay inside the drawer while it is open; Escape closes it, discarding the changes.
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      close(false)
    }
  }
  const wrapTo = (end: 'first' | 'last') => () => {
    if (end === 'first') closeButton.current?.focus()
    else panel.current?.focus()
  }

  return (
    <div className={styles.root} onKeyDown={keys}>
      <button type="button" tabIndex={-1} aria-hidden="true" className={clsx(styles.overlay, leaving && styles.overlayLeaving)} onClick={() => close(false)} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={clsx(styles.drawer, leaving && styles.drawerLeaving)}>
        <span tabIndex={0} className={styles.trap} onFocus={wrapTo('last')} />
        <header className={styles.head}>
          {line.photo ? <Image image={line.photo} alt="" ratio={1} sizes="48px" className={styles.thumb} /> : <span className={styles.thumbEmpty} />}
          <div className={styles.headText}>
            <h2 id={titleId} className={styles.title}>
              {t('site.cartEdit.title')}
            </h2>
            <p className={styles.product}>
              {line.name}
              {line.versionName ? <span className={styles.variant}> · {line.versionName}</span> : null}
            </p>
          </div>
          <button ref={closeButton} type="button" className={styles.close} aria-label={t('site.cartEdit.close')} onClick={() => close(false)}>
            <svg className={styles.closeIcon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>
        {loaded.status === 'loading' ? (
          <div className={styles.body} aria-busy="true">
            <p className={styles.hidden}>{t('site.cartEdit.loading')}</p>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={styles.skeletonField}>
                <span className={styles.skeletonLabel} />
                <span className={styles.skeletonBox} />
              </div>
            ))}
          </div>
        ) : loaded.status === 'error' ? (
          <div className={styles.body}>
            <div className={styles.state} role="alert">
              <p className={styles.stateTitle}>{t('site.cartEdit.failed')}</p>
              <button type="button" className={styles.secondary} onClick={() => setAttempt((n) => n + 1)}>
                {t('site.cartEdit.retry')}
              </button>
            </div>
          </div>
        ) : (
          <DrawerForm line={line} questions={loaded.questions} base={loaded.base} onCancel={() => close(false)} onSaved={() => close(true)} />
        )}
        {loaded.status !== 'ready' ? (
          <footer className={styles.foot}>
            <div className={styles.footButtons}>
              <button type="button" className={styles.secondary} onClick={() => close(false)}>
                {t('site.cartEdit.cancel')}
              </button>
            </div>
          </footer>
        ) : null}
        <span tabIndex={0} className={styles.trap} onFocus={wrapTo('first')} />
      </div>
    </div>
  )
}

/** The four dropdowns filled with the line's saved choices, the running price, and Save changes, which edits the line in place. */
const DrawerForm = ({ line, questions, base, onCancel, onSaved }: { line: CartLine; questions: Question[]; base: Amount | null; onCancel: () => void; onSaved: () => void }) => {
  const { t } = useStorefront()
  const cart = useCart()
  const product = { questions }
  const initial = new Map(line.answers.flatMap((a) => (a.kind === 'CHOICE' && a.choices[0] ? [[a.questionId, a.choices[0].choiceId] as const] : [])))
  const form = useRacquetForm(product, line.versionId, base, initial, line.problem === 'check_answers')
  const money = useMoney(form.currency)
  const placeholder = usePlaceholder()
  const [saving, setSaving] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const racquet = isRacquet(product, line.versionId)
  const qty = Math.max(line.quantity, 1)
  const charges = form.lines.reduce((sum, l) => sum + l.amount, 0)
  const lineTotal = form.baseMinor * qty + form.lines.reduce((sum, l) => sum + (l.perLine ? l.amount : l.amount * qty), 0)
  const saved = JSON.stringify(line.answers.map((a) => [a.questionId, a.choices.map((c) => c.choiceId)]).sort())
  const now = JSON.stringify(form.answers.map((a) => [a.questionId, (a.choices ?? []).map((c) => c.choiceId)]).sort())

  const save = async () => {
    setRefusal(null)
    if (!form.check()) return
    // A held line is sent again even unchanged, so the engine checks its choices against the questions as they are now.
    if ((now === saved && line.problem === null) || !line.lineId) return onSaved()
    setSaving(true)
    const refused = await cart.editAnswers(line.lineId, form.answers)
    setSaving(false)
    if (refused) setRefusal(refused)
    else onSaved()
  }

  if (!racquet || form.fields.length === 0) {
    return (
      <>
        <div className={styles.body}>
          <div className={styles.state}>
            <p className={styles.stateTitle}>{t('site.cartEdit.empty')}</p>
          </div>
        </div>
        <footer className={styles.foot}>
          <div className={styles.footButtons}>
            <button type="button" className={styles.secondary} onClick={onCancel}>
              {t('site.cartEdit.cancel')}
            </button>
          </div>
        </footer>
      </>
    )
  }

  return (
    <>
      <div className={styles.body}>
        <div className={styles.fields}>
          {form.fields.map(({ role, q }) => (
            <CustomiseField key={q.id} form={form} role={role} q={q} placeholder={placeholder(role)} money={money} />
          ))}
        </div>
        <section className={styles.summary} aria-labelledby="cart-edit-price">
          <h3 id="cart-edit-price" className={styles.summaryTitle}>
            {t('site.cartEdit.priceTitle')}
          </h3>
          <dl className={styles.rows} aria-live="polite">
            <div className={styles.row}>
              <dt>{t('site.cartEdit.original')}</dt>
              <dd>{money(form.baseMinor)}</dd>
            </div>
            {form.lines.map((l) => (
              <div key={l.id} className={styles.row}>
                <dt>
                  {l.label}
                  <span className={styles.rowPick}>{l.name}</span>
                </dt>
                <dd>{l.amount > 0 ? t('site.customise.plus', { price: money(l.amount) }) : t('site.customise.included')}</dd>
              </div>
            ))}
            <div className={styles.rowStrong}>
              <dt>{t('site.cartEdit.charges')}</dt>
              <dd>{t('site.customise.plus', { price: money(charges) })}</dd>
            </div>
            <div className={styles.rowTotal}>
              <dt>{t('site.cartEdit.each')}</dt>
              <dd>{money(form.total)}</dd>
            </div>
            {qty > 1 ? (
              <div className={styles.row}>
                <dt>{t('site.cartEdit.forCount', { count: qty })}</dt>
                <dd>{money(lineTotal)}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>
      <footer className={styles.foot}>
        {form.invalid || refusal ? (
          <p className={styles.alert} role="alert">
            {form.invalid ? t('site.customise.fixAbove') : refusal === 'ANSWERS_INVALID' ? t('site.cartEdit.invalid') : t('site.cartEdit.saveFailed')}
          </p>
        ) : null}
        <div className={styles.footTotal}>
          <span>{t('site.cartEdit.total')}</span>
          <strong>{money(lineTotal)}</strong>
        </div>
        <div className={styles.footButtons}>
          <button type="button" className={styles.secondary} onClick={onCancel} disabled={saving}>
            {t('site.cartEdit.cancel')}
          </button>
          <button type="button" className={styles.primary} onClick={() => void save()} disabled={saving} aria-busy={saving}>
            {saving ? t('site.cartEdit.saving') : t('site.cartEdit.save')}
          </button>
        </div>
      </footer>
    </>
  )
}

type Option = { value: string; label: string; price: string | null }

/**
 * One dropdown: a button showing the pick, opening a searchable list of the admin's choices with their prices. The cart's
 * drawer and the product page's modal both use it.
 */
export const CustomiseField = ({ form, role, q, placeholder, money }: { form: RacquetForm; role: Role; q: Question; placeholder: string; money: (minor: number) => string }) => {
  const { t } = useStorefront()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [words, setWords] = useState('')
  const [active, setActive] = useState(0)
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const activeItem = useRef<HTMLLIElement>(null)
  const required = form.required(role, q)
  const problem = form.problemOf(role, q)
  const available = q.choices.filter((c) => c.available)
  const options: Option[] = [
    // No grip is a valid answer; so is no string, as the merchant's own Not Required choice or, without one, the form's.
    ...(role === 'grip' ? [{ value: '', label: t('site.customise.noGrip'), price: null }] : []),
    ...(role === 'string' && !noStringChoice(q) ? [{ value: NO_STRING, label: t('site.customise.notRequired'), price: null }] : []),
    ...available.map((c) => {
      const add = extraOf(q, c, form.baseMinor)
      return { value: c.id, label: c.label, price: add > 0 ? t('site.customise.plus', { price: money(add) }) : null }
    }),
  ]
  const value = form.picks.get(q.id) ?? ''
  const chosen = value ? options.find((o) => o.value === value) : undefined
  const searchable = available.length > 6
  const needle = words.trim().toLowerCase()
  const shown = needle ? options.filter((o) => o.value !== '' && o.label.toLowerCase().includes(needle)) : options

  useEffect(() => {
    if (open) list.current?.focus()
  }, [open])
  useEffect(() => {
    activeItem.current?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const show = () => {
    setWords('')
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const hide = (refocus: boolean) => {
    setOpen(false)
    if (refocus) trigger.current?.focus()
  }
  const choose = (o: Option) => {
    form.pick(q, o.value)
    hide(true)
  }
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        show()
      }
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      hide(true)
    } else if (e.key === 'Tab') {
      hide(false)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, shown.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      setActive(e.key === 'Home' ? 0 : shown.length - 1)
    } else if (e.key === 'Enter' && e.target === list.current) {
      e.preventDefault()
      const o = shown[active]
      if (o) choose(o)
    }
  }
  // Typing while the list has focus searches it, so a keyboard needs no extra step to reach the search box.
  const typeAhead = (e: KeyboardEvent<HTMLUListElement>) => {
    if (!searchable || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Backspace') {
      setWords((w) => w.slice(0, -1))
      setActive(0)
    } else if (e.key.length === 1 && e.key !== ' ') {
      setWords((w) => w + e.key)
      setActive(0)
    }
  }

  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <span id={`${id}-label`} className={styles.label}>
          {q.label}
        </span>
        {required ? <span className={styles.required}>{t('site.customise.required')}</span> : <span className={styles.optional}>{t('site.cartEdit.optional')}</span>}
      </div>
      {available.length === 0 ? (
        <p className={styles.fieldEmpty}>{t('site.customise.empty')}</p>
      ) : (
        <div className={styles.combo} onKeyDown={keys}>
          <button
            ref={trigger}
            id={`${id}-button`}
            type="button"
            className={clsx(styles.trigger, problem && styles.triggerInvalid, open && styles.triggerOpen)}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-labelledby={`${id}-label ${id}-button`}
            aria-describedby={problem ? `${id}-error` : undefined}
            aria-invalid={problem ? true : undefined}
            onClick={() => (open ? hide(true) : show())}
          >
            <span className={chosen ? styles.value : styles.placeholder}>{chosen ? chosen.label : placeholder}</span>
            {chosen?.price ? <span className={styles.valuePrice}>{chosen.price}</span> : null}
            <svg className={clsx(styles.chevron, open && styles.chevronOpen)} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          {open ? (
            <>
              <button type="button" tabIndex={-1} aria-hidden="true" className={styles.dismiss} onClick={() => hide(false)} />
              <div className={styles.pop}>
                {searchable ? (
                  <TextField label={t('site.cartEdit.search', { name: q.label })} value={words} onChange={(w) => {
                      setWords(w)
                      setActive(0)
                    }} autoComplete="off" className={styles.search} />
                ) : null}
                <ul ref={list} role="listbox" tabIndex={0} aria-labelledby={`${id}-label`} className={styles.list} onKeyDown={typeAhead}>
                  {shown.map((o, i) => (
                    <li
                      key={o.value || 'none'}
                      ref={i === active ? activeItem : undefined}
                      role="option"
                      aria-selected={o.value === value}
                      className={clsx(styles.option, i === active && styles.optionActive, o.value === value && styles.optionChosen)}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => choose(o)}
                    >
                      <span className={styles.optionLabel}>{o.label}</span>
                      {o.price ? <span className={styles.optionPrice}>{o.price}</span> : null}
                      {o.value === value ? (
                        <svg className={styles.tick} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      ) : null}
                    </li>
                  ))}
                </ul>
                {shown.length === 0 ? <p className={styles.noMatch}>{t('site.cartEdit.noMatch', { words: words.trim() })}</p> : null}
              </div>
            </>
          ) : null}
        </div>
      )}
      {problem ? (
        <p id={`${id}-error`} className={styles.error}>
          {t('site.customise.needed')}
        </p>
      ) : q.help ? (
        <p className={styles.hint}>{q.help}</p>
      ) : null}
    </div>
  )
}
