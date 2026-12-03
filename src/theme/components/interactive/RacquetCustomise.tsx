'use client'

import { useState } from 'react'
import { Link, navigate, useCart, useStorefront, type Product } from '@dripfunnel/storefront-core/theme'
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

/** The order the four fields show in: the string, what the string needs, then the grip. */
const order: readonly Role[] = ['string', 'tension', 'knots', 'grip']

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

/**
 * The stringing dropdown's "Not Required" when the merchant gave the question no such choice of its own: picking it is a
 * real answer to the form (no string wanted), but nothing is sent for it, as the engine has no choice to record.
 */
export const NO_STRING = '__no-string'

/** The merchant's own "Not Required" (or "No stringing") choice on a stringing question, where it has one. */
export const noStringChoice = (q: Question) => q.choices.find((c) => c.available && /not\s*required|no\s*string/i.test(c.label))

/** A choice the merchant made to say "none" (Not Required, No stringing), by its name, whichever question it is in. */
export const isNoneLabel = (label: string) => /not\s*required|no\s*string/i.test(label)
const freeNone = (q: Question) => {
  const c = q.choices.find((x) => x.available && isNoneLabel(x.label))
  return c && extraOf(q, c, 0) === 0 ? c : undefined
}

/**
 * The answers a racquet bought without customising sends. The engine checks every required question on every line, so
 * "No, continue without" can't simply send nothing once the merchant marks one required: it answers each required
 * question with that question's own free "none" choice (Accurate 77's Stringing › Not Required), and nothing else, so the
 * racquet costs its own price. Null when a required question has no such choice: the engine won't sell it uncustomised.
 */
export const plainAnswersOf = (questions: readonly Question[], versionId: string | null): Answer[] | null => {
  const asked = questions.filter((q) => q.kind === 'CHOICE' && q.required && q.shownIf === null && (q.versionIds === null || (versionId !== null && q.versionIds.includes(versionId))))
  const answers: Answer[] = []
  for (const q of asked) {
    const c = freeNone(q)
    if (!c) return null
    answers.push({ questionId: q.id, choices: [{ choiceId: c.id, quantity: 1 }] })
  }
  return answers
}

/** The value standing for "no string" on this stringing question: the merchant's own choice, or the form's. */
export const noStringValue = (q: Question) => noStringChoice(q)?.id ?? NO_STRING

export type RacquetForm = ReturnType<typeof useRacquetForm>

/**
 * The customisation's state, its rules and its answers, shared by the product page's modal and the cart's drawer.
 *
 * - Stringing must be answered: a string, or "Not Required".
 * - Tension and Number of Knot show only with a string, and are then both needed; "Not Required" hides and clears them.
 * - Grip is never needed: no grip is a valid answer.
 * Prices are the merchant's, read from the questions; the engine charges them again itself when the racquet is added.
 */
// `showProblems`: mark what is missing from the start, as for a cart line the engine holds back for its choices.
export const useRacquetForm = (product: { questions: readonly Question[] } | null, versionId: string | null, base: Amount | null, initial?: ReadonlyMap<string, string>, showProblems = false) => {
  const [picks, setPicks] = useState<ReadonlyMap<string, string>>(() => {
    const start = new Map(initial ?? [])
    // A customised line saved with no stringing answer chose no string; it opens on "Not Required", not on an error.
    const stringQ = fieldsOf(product, versionId).find((f) => f.role === 'string')?.q
    if (stringQ && start.size > 0 && !start.has(stringQ.id)) start.set(stringQ.id, noStringValue(stringQ))
    return start
  })
  const [tried, setTried] = useState(showProblems)
  const fields = fieldsOf(product, versionId)
  // Another colour is another version, which may carry its own copy of the four questions (other ids, same names).
  // The shopper's choices go with them to it, matched by role and choice name, where the new version offers the same
  // choice; a question both versions share keeps its pick as it is.
  const [pickedFor, setPickedFor] = useState(versionId)
  if (versionId !== null && versionId !== pickedFor) {
    setPickedFor(versionId)
    if (pickedFor !== null) setPicks(carryPicks(picks, fieldsOf(product, pickedFor), fields))
  }
  const baseMinor = base ? Number(base.amount) : 0
  // Only a choice still on sale counts as picked.
  const choiceOf = (q: Question) => q.choices.find((c) => c.id === picks.get(q.id) && c.available)
  const stringField = fields.find((f) => f.role === 'string')
  // The stringing answer: none yet, "Not Required", or a string.
  const stringState: 'unset' | 'none' | 'string' = (() => {
    if (!stringField) return 'unset'
    const value = picks.get(stringField.q.id)
    if (value === NO_STRING || (value && value === noStringChoice(stringField.q)?.id)) return 'none'
    return choiceOf(stringField.q) ? 'string' : 'unset'
  })()
  const stringPicked = stringState === 'string'
  const isStringJob = (role: Role) => role === 'tension' || role === 'knots'
  // The merchant's "shown if" still holds; tension and knots wait for a string (on a racquet that asks for stringing).
  const shown = fields.filter(({ role, q }) => (q.shownIf === null || picks.get(q.shownIf.questionId) === q.shownIf.choiceId) && (!isStringJob(role) || !stringField || stringPicked))
  const required = (role: Role, q: Question) => (role === 'grip' ? false : role === 'string' ? true : stringField ? stringPicked : q.required)
  const problemOf = (role: Role, q: Question): 'needed' | null => {
    if (!required(role, q)) return null
    if (role === 'string') return stringState === 'unset' ? 'needed' : null
    return choiceOf(q) ? null : 'needed'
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
    lines,
    total: baseMinor + lines.reduce((sum, l) => sum + l.amount, 0),
    answers,
    required,
    problemOf: (role: Role, q: Question) => (tried ? problemOf(role, q) : null),
    pick: (q: Question, value: string) =>
      setPicks((all) => {
        const next = new Map(all).set(q.id, value)
        // A string's tension and knots go when the string does ("Not Required", or nothing): hidden, cleared, uncharged.
        // Another string keeps them, as the merchant's tensions and knots are the same for every string.
        const toString = roleOf(q) === 'string' && value !== '' && value !== NO_STRING && value !== noStringChoice(q)?.id
        if (roleOf(q) === 'string' && !toString) for (const f of fields) if (isStringJob(f.role)) next.delete(f.q.id)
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

/** What a dropdown says before anything is picked: "No additional grip" for the grip, otherwise a prompt to choose. */
export const usePlaceholder = () => {
  const { t } = useStorefront()
  return (role: Role) => (role === 'grip' ? t('site.customise.noGrip') : t('site.customise.pickOne'))
}

/** Adds the racquet with its choices (or plainly, with none), then goes on to checkout for Buy now. */
export const useRacquetBuy = (form: RacquetForm, versionId: string | null) => {
  const cart = useCart()
  const [busy, setBusy] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  // `customised`: Yes in the modal, so its choices are checked and sent; No adds the racquet alone, at its own price.
  const go = async (buy: boolean, customised: boolean): Promise<boolean> => {
    setRefusal(null)
    if (!versionId || (customised && !form.check())) return false
    setBusy(true)
    // Both paths ask the engine through addWithAnswers, as it reads the refusal from the cart store as it is now; reading
    // `cart.error` here would see this render's (stale) value and always report UNKNOWN. No skips the form's checks and
    // sends only the merchant's free "none" choices its required questions need (none at all when nothing is required).
    const plain = plainAnswersOf(form.fields.map((f) => f.q), versionId) ?? []
    const refused = await cart.addWithAnswers(versionId, 1, customised ? form.answers : plain)
    setBusy(false)
    if (refused) {
      // ANSWERS_INVALID on No: the merchant has made a question required, so the engine won't take the racquet alone.
      setRefusal(!customised && refused === 'ANSWERS_INVALID' ? 'NEEDS_CHOICES' : refused)
      return false
    }
    if (buy) navigate('/checkout/')
    return true
  }
  return { busy, refusal, clear: () => setRefusal(null), add: (customised: boolean) => go(false, customised), buy: (customised: boolean) => go(true, customised) }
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
      {code === 'ONE_LINE_PER_VERSION'
        ? t('site.customise.oneLine')
        : code === 'NEEDS_CHOICES'
          ? t('site.customise.needsChoices')
          : code === 'ANSWERS_INVALID'
            ? t('site.customise.invalid')
            : t('site.customise.failed')}{' '}
      {code === 'ONE_LINE_PER_VERSION' ? (
        <Link href="/cart/" className={styles.alertLink}>
          {t('site.customise.toCart')}
        </Link>
      ) : null}
    </p>
  )
}
