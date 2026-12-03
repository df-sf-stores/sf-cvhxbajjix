'use client'

import { useState } from 'react'
import { Link, Select, navigate, useCart, useStorefront, type Product } from '@dripfunnel/storefront-core/theme'
import { customise as styles } from '../styles/customise'

type ProductQuestion = Product['questions'][number]
type Amount = { amount: string; currency: string }
type Extra = { mode: 'FIXED' | 'PERCENT' | 'PER_CHARACTER'; per: 'ITEM' | 'LINE'; percentBps: number | null; amount: Amount | null }
/** A choice as these dropdowns need it; the product page's and the cart's (read by its slug) both fit. */
export type Choice = { id: string; label: string; available: boolean; price: Extra | null }
/** A question as these dropdowns need it. */
export type Question = Pick<ProductQuestion, 'id' | 'kind' | 'label' | 'help' | 'required' | 'versionIds' | 'shownIf'> & { price: Extra | null; choices: Choice[] }
export type Role = 'grip' | 'string' | 'tension' | 'knots'
type Answer = Parameters<ReturnType<typeof useCart>['addWithAnswers']>[2][number]

/** The order the four fields show in, as on the store's old racquet page. */
const order: readonly Role[] = ['grip', 'string', 'tension', 'knots']

/**
 * What a question is for, read from the name the merchant gave it in the admin's product questions:
 * "Badminton Grip", "Badminton Stringing", "Badminton Tension (LBS)", "Number of Knots".
 */
export const roleOfLabel = (label: string): Role | null => {
  const name = label.toLowerCase()
  if (/tension|\blbs?\b/.test(name)) return 'tension'
  if (/knot/.test(name)) return 'knots'
  if (/grip|grap/.test(name)) return 'grip'
  if (/string/.test(name)) return 'string'
  return null
}
const roleOf = (q: Question) => roleOfLabel(q.label)

/** The racquet's customisation questions for this version, one per role, in the page's order. */
const fieldsOf = (product: { questions: readonly Question[] } | null, versionId: string | null): { role: Role; q: Question }[] => {
  if (!product) return []
  const mine = product.questions.filter((q) => q.kind === 'CHOICE' && (q.versionIds === null || (versionId !== null && q.versionIds.includes(versionId))))
  return order.flatMap((role) => {
    const q = mine.find((x) => roleOf(x) === role)
    return q ? [{ role, q }] : []
  })
}

/**
 * A racquet: a product whose questions ask for its stringing or grip, and nothing these dropdowns can't ask.
 * Shoes, shuttles and the rest keep core's buttons.
 */
export const isRacquet = (product: { questions: readonly Question[] } | null, versionId: string | null): boolean => {
  if (!product) return false
  const asksOther = product.questions.some((q) => q.kind !== 'CHOICE' || roleOf(q) === null)
  return !asksOther && fieldsOf(product, versionId).some((f) => f.role === 'string' || f.role === 'grip')
}

// Currencies shown without minor units (ISO 4217); every other one the store might sell in has two.
const wholeCurrencies = new Set(['JPY', 'KRW', 'VND', 'CLP', 'ISK', 'UGX', 'XAF', 'XOF'])

/** Money from minor units in the shopper's locale (grouped by core's own number formatting), its currency always shown. */
export const useMoney = (currency: string) => {
  const { t } = useStorefront()
  const symbol = currency === 'INR' ? t('site.customise.rupee') : `${currency} `
  const whole = wholeCurrencies.has(currency)
  return (minor: number) => {
    const rounded = Math.round(minor)
    if (whole) return t('site.customise.moneyWhole', { symbol, major: rounded })
    return t('site.customise.money', { symbol, major: Math.trunc(rounded / 100), fraction: String(Math.abs(rounded) % 100).padStart(2, '0') })
  }
}

/** What a picked choice adds, in minor units, exactly as the admin priced it; nothing where it set no charge. */
export const extraOf = (q: Question, c: Choice | undefined, base: number): number => {
  if (!c) return 0
  const price = c.price ?? q.price
  if (!price) return 0
  if (price.mode === 'PERCENT') return Math.round((base * (price.percentBps ?? 0)) / 10000)
  return price.amount ? Number(price.amount.amount) : 0
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** The picks moved from one version's fields to another's: each role's choice, found in the new question by its name. */
const carryPicks = (picks: ReadonlyMap<string, string>, from: { role: Role; q: Question }[], to: { role: Role; q: Question }[]): ReadonlyMap<string, string> => {
  const next = new Map(picks)
  for (const { role, q } of to) {
    const old = from.find((f) => f.role === role)
    if (!old || old.q.id === q.id) continue
    const was = old.q.choices.find((c) => c.id === picks.get(old.q.id))
    const match = was ? q.choices.find((c) => c.available && sameName(c.label, was.label)) : undefined
    if (match) next.set(q.id, match.id)
    else next.delete(q.id)
  }
  return next
}

export type RacquetForm = ReturnType<typeof useRacquetForm>

/** The four dropdowns' state, their rules and their answers, shared by the fields and the buttons below them. */
// `showProblems`: mark what is missing from the start, as for a cart line the engine holds back for its choices.
export const useRacquetForm = (product: { questions: readonly Question[] } | null, versionId: string | null, base: Amount | null, initial?: ReadonlyMap<string, string>, showProblems = false) => {
  const [picks, setPicks] = useState<ReadonlyMap<string, string>>(() => initial ?? new Map())
  const [tried, setTried] = useState(showProblems)
  const fields = fieldsOf(product, versionId)
  // Another colour is another version, which may carry its own copy of the four questions (other ids, same names).
  // The shopper's grip, stringing, tension and knots go with them to it, matched by role and choice name, where the
  // new version offers the same choice; a question both versions share keeps its pick as it is.
  const [pickedFor, setPickedFor] = useState(versionId)
  if (versionId !== null && versionId !== pickedFor) {
    setPickedFor(versionId)
    if (pickedFor !== null) setPicks(carryPicks(picks, fieldsOf(product, pickedFor), fields))
  }
  const baseMinor = base ? Number(base.amount) : 0
  // Only a choice still on sale counts as picked.
  const choiceOf = (q: Question) => q.choices.find((c) => c.id === picks.get(q.id) && c.available)
  const stringField = fields.find((f) => f.role === 'string')
  const stringPicked = stringField ? Boolean(choiceOf(stringField.q)) : false
  // The merchant's "shown if" still holds: a field it hides is left out.
  const shown = fields.filter(({ q }) => q.shownIf === null || picks.get(q.shownIf.questionId) === q.shownIf.choiceId)
  // Required as the admin marks it; tension and knots also once a string is picked, so a stringing job is never half-specified.
  const required = (role: Role, q: Question) => q.required || ((role === 'tension' || role === 'knots') && stringPicked)
  const problemOf = (role: Role, q: Question): 'needed' | 'needsString' | null => {
    const picked = Boolean(choiceOf(q))
    if (!picked && required(role, q)) return 'needed'
    if (picked && (role === 'tension' || role === 'knots') && stringField && !stringPicked) return 'needsString'
    return null
  }
  const problems = shown.filter(({ role, q }) => problemOf(role, q) !== null)
  const answers: Answer[] = shown.flatMap(({ q }) => {
    const c = choiceOf(q)
    return c ? [{ questionId: q.id, choices: [{ choiceId: c.id, quantity: 1 }] }] : []
  })
  const lines = shown.flatMap(({ q }) => {
    const c = choiceOf(q)
    return c ? [{ id: q.id, label: q.label, name: c.label, amount: extraOf(q, c, baseMinor), perLine: (c.price ?? q.price)?.per === 'LINE' }] : []
  })
  return {
    fields: shown,
    picks,
    baseMinor,
    currency: base?.currency ?? 'INR',
    stringPicked,
    hasString: Boolean(stringField),
    lines,
    total: baseMinor + lines.reduce((sum, l) => sum + l.amount, 0),
    answers,
    required,
    problemOf: (role: Role, q: Question) => (tried ? problemOf(role, q) : null),
    pick: (q: Question, choiceId: string) =>
      setPicks((all) => {
        const next = new Map(all).set(q.id, choiceId)
        // Taking the string away takes its tension and knots with it.
        if (roleOf(q) === 'string' && !choiceId) for (const f of fields) if (f.role === 'tension' || f.role === 'knots') next.delete(f.q.id)
        return next
      }),
    /** Marks the problems on the fields; true when there are none. */
    check: () => {
      setTried(true)
      return problems.length === 0
    },
    invalid: tried && problems.length > 0,
  }
}

/** What a dropdown says before anything is picked: no grip, no stringing, or that tension and knots wait for a string. */
export const usePlaceholder = (form: RacquetForm) => {
  const { t } = useStorefront()
  return (role: Role, q: Question) =>
    (role === 'tension' || role === 'knots') && form.hasString && !form.stringPicked
      ? t('site.customise.stringFirst')
      : role === 'grip' && !form.required(role, q)
        ? t('site.customise.noGrip')
        : role === 'string' && !form.required(role, q)
          ? t('site.customise.noString')
          : t('site.customise.pickOne')
}

/** Grip, stringing, tension and knots as dropdowns from the admin's product questions, with the running total. */
export const RacquetOptions = ({ form }: { form: RacquetForm }) => {
  const { t } = useStorefront()
  const money = useMoney(form.currency)
  const placeholder = usePlaceholder(form)
  if (form.fields.length === 0) return null
  const optionLabel = (q: Question, c: Choice) => {
    const add = extraOf(q, c, form.baseMinor)
    return add > 0 ? t('site.customise.withExtra', { name: c.label, price: money(add) }) : c.label
  }
  return (
    <section className={styles.panel} aria-labelledby="racquet-options">
      <h2 id="racquet-options" className={styles.title}>
        {t('site.customise.title')}
      </h2>
      <div className={styles.grid}>
        {form.fields.map(({ role, q }) => {
          const problem = form.problemOf(role, q)
          const options = q.choices.filter((c) => c.available)
          return (
            <div key={q.id} className={styles.field}>
              {options.length ? (
                <Select
                  label={q.label}
                  value={form.picks.get(q.id) ?? ''}
                  options={[{ value: '', label: placeholder(role, q) }, ...options.map((c) => ({ value: c.id, label: optionLabel(q, c) }))]}
                  onChange={(v) => form.pick(q, v)}
                  className={problem ? styles.selectInvalid : styles.select}
                />
              ) : (
                <p className={styles.empty}>
                  <strong>{q.label}</strong> {t('site.customise.empty')}
                </p>
              )}
              {form.required(role, q) ? <span className={styles.tag}>{t('site.customise.required')}</span> : null}
              {problem ? (
                <p className={styles.error} role="alert">
                  {problem === 'needsString' ? t('site.customise.needsString') : t('site.customise.needed')}
                </p>
              ) : q.help ? (
                <p className={styles.hint}>{q.help}</p>
              ) : null}
            </div>
          )
        })}
      </div>
      <dl className={styles.summary} aria-live="polite">
        <div className={styles.row}>
          <dt>{t('site.customise.racquet')}</dt>
          <dd>{money(form.baseMinor)}</dd>
        </div>
        {form.lines.map((l) => (
          <div key={l.id} className={styles.row}>
            <dt>
              {l.label}: <span className={styles.picked}>{l.name}</span>
            </dt>
            <dd>{l.amount > 0 ? t('site.customise.plus', { price: money(l.amount) }) : t('site.customise.included')}</dd>
          </div>
        ))}
        <div className={styles.totalRow}>
          <dt>{t('site.customise.total')}</dt>
          <dd>{money(form.total)}</dd>
        </div>
      </dl>
    </section>
  )
}

/** Adds the racquet with its choices (or plainly, with none), then goes on to checkout for Buy now. */
export const useRacquetBuy = (form: RacquetForm, versionId: string | null) => {
  const cart = useCart()
  const [busy, setBusy] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const go = async (buy: boolean): Promise<boolean> => {
    setRefusal(null)
    if (!versionId || !form.check()) return false
    setBusy(true)
    const refused = form.answers.length ? await cart.addWithAnswers(versionId, 1, form.answers) : (await cart.add(versionId, 1)) ? null : (cart.error ?? 'UNKNOWN')
    setBusy(false)
    if (refused) {
      setRefusal(refused)
      return false
    }
    if (buy) navigate('/checkout/')
    return true
  }
  return { busy, refusal, add: () => go(false), buy: () => go(true) }
}

/** Why the racquet couldn't be added, in the store's words, with the cart link where its choices can be changed. */
export const RacquetRefusal = ({ code, invalid }: { code: string | null; invalid: boolean }) => {
  const { t } = useStorefront()
  if (invalid)
    return (
      <p className={styles.alert} role="alert">
        {t('site.customise.fixAbove')}
      </p>
    )
  if (!code) return null
  return (
    <p className={styles.alert} role="alert">
      {code === 'ONE_LINE_PER_VERSION' ? t('site.customise.oneLine') : code === 'ANSWERS_INVALID' ? t('site.customise.invalid') : t('site.customise.failed')}{' '}
      {code === 'ONE_LINE_PER_VERSION' ? (
        <Link href="/cart/" className={styles.alertLink}>
          {t('site.customise.toCart')}
        </Link>
      ) : null}
    </p>
  )
}
