'use client'

import { useEffect, useRef, useState } from 'react'
import { clsx } from 'clsx'
import { CodeField, Image, LineAnswers, Link, OrderSummary, Price, navigate, useCart, useStorefront, type CartLine } from '@shopevy/storefront-core/theme'
import { Notice } from '../Notice'
import { Retry } from './Retry'
import { CartLineEdit, isPlainLine, useLineCheck } from './CartCustomise'
import { shop } from '../styles/shop'
import { cart as styles } from '../styles/cart'

const Minus = () => (
  <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M6 12h12" />
  </svg>
)
const Plus = () => (
  <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M6 12h12M12 6v12" />
  </svg>
)

// A customised line is one of several the engine may keep for its version, so it is changed by its own id: the engine
// refuses a quantity or a removal that names only the version (INVALID_INPUT), which is all core's setQuantity sends.
const lineQuantity = 'mutation($versionId:ID!,$lineId:ID,$quantity:Int!){setCartQuantity(versionId:$versionId,lineId:$lineId,quantity:$quantity){cartToken}}'

/**
 * Quantity and Remove for one line, by its line id. The line shows its new quantity, or goes, at once; the engine's
 * answer is then read back through core's cart, so the totals, the header's count and every other view of the cart
 * follow, with nothing priced here. A refused change puts the line back as it was and says so.
 */
const useLineChanges = (page: ReturnType<typeof useCart>) => {
  const { client } = useStorefront()
  const [wanted, setWanted] = useState<ReadonlyMap<string, number>>(new Map())
  const [failed, setFailed] = useState(false)
  const queue = useRef<Promise<boolean>>(Promise.resolve(true))
  const keyOf = (line: CartLine) => line.lineId ?? line.versionId
  // Once the engine's cart shows a change (the quantity asked for, or the line gone), the cart speaks for it again.
  const engineLines = page.cart?.lines
  useEffect(() => {
    if (!engineLines) return
    setWanted((all) => {
      const left = [...all].filter(([key, quantity]) => {
        const line = engineLines.find((l) => keyOf(l) === key)
        return line ? line.quantity !== quantity : quantity > 0
      })
      return left.length === all.size ? all : new Map(left)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineLines])
  const set = async (line: CartLine, quantity: number) => {
    if (!line.lineId) return quantity > 0 ? page.setQuantity(line.versionId, quantity) : page.remove(line.versionId, line.lineId)
    const key = keyOf(line)
    setFailed(false)
    setWanted((all) => new Map(all).set(key, quantity))
    // One change at a time, in the order clicked, so a later click is never overtaken by an earlier answer.
    const done = queue.current.then(() => client.request(lineQuantity, { versionId: line.versionId, lineId: line.lineId, quantity }))
    queue.current = done.then(() => true, () => false)
    try {
      await done
      page.retry()
      return true
    } catch {
      setWanted((all) => {
        const next = new Map(all)
        next.delete(key)
        return next
      })
      setFailed(true)
      page.retry()
      return false
    }
  }
  /** The cart's lines with the changes still on their way laid over them; a removed line is left out. */
  const linesOf = (lines: readonly CartLine[]) =>
    lines.flatMap((line) => {
      const want = wanted.get(keyOf(line))
      if (want === undefined || want === line.quantity) return [line]
      return want <= 0 ? [] : [{ ...line, quantity: want, pending: true }]
    })
  return { set, linesOf, failed, keyOf }
}

/** The cart page's body: its lines, the engine's summary, codes and the way to checkout, with each state it can be in. */
export const CartView = () => {
  const { store, locale, t } = useStorefront()
  const page = useCart()
  const changes = useLineChanges(page)
  const [codeNote, setCodeNote] = useState<{ words: string; refused: boolean } | null>(null)
  const codeWord = (state: string) =>
    state === 'APPLIED'
      ? t('shop.cart.codes.applied')
      : state === 'NOT_ELIGIBLE'
        ? t('shop.cart.codes.notEligible')
        : state === 'DOESNT_COMBINE'
          ? t('shop.cart.codes.doesntCombine')
          : state === 'SIGN_IN_REQUIRED'
            ? t('shop.cart.codes.signIn')
            : state === 'EXPIRED'
              ? t('shop.cart.codes.expired')
              : state === 'USED_UP'
                ? t('shop.cart.codes.usedUp')
                : state === 'ALREADY_USED'
                  ? t('shop.cart.codes.alreadyUsed')
                  : t('shop.cart.codes.invalid')
  const problemWords = (line: CartLine) =>
    line.problem === 'short' && line.available !== null ? t('shop.cart.problems.short', { count: line.available }) : line.problem === 'not_sold_here' ? t('shop.cart.problems.notSoldHere') : line.problem === 'check_answers' ? t('shop.cart.problems.checkAnswers') : line.problem ? t('shop.cart.problems.unavailable') : null

  if (page.status === 'loading') {
    return (
      <section className={shop.page} aria-busy="true">
        <h1 className={shop.title}>{t('shop.cart.title')}</h1>
        <p className={shop.srOnly}>{t('shop.cart.loading')}</p>
        <div className={styles.cart}>
          <ul className={styles.lines}>
            {[0, 1].map((i) => (
              <li key={i} className={styles.line}>
                <span className={shop.skeletonPhoto} />
                <div className={styles.info}>
                  <span className={shop.skeletonText} />
                  <span className={shop.skeletonShort} />
                </div>
              </li>
            ))}
          </ul>
          <aside className={styles.side}>
            <h2 className={styles.sideTitle}>{t('shop.cart.summary')}</h2>
            <span className={shop.skeletonText} />
            <span className={shop.skeletonText} />
            <span className={shop.skeletonShort} />
            <span className={shop.skeletonButton} />
          </aside>
        </div>
      </section>
    )
  }
  if (page.status === 'error') {
    return (
      <section className={shop.page}>
        <Notice main title={t('shop.cart.failed')} lead={t('shop.listing.failedLead')}>
          <Retry label={t('shop.listing.retry')} onRetry={page.retry} />
        </Notice>
      </section>
    )
  }
  const cart = page.cart
  const lines = cart ? changes.linesOf(cart.lines) : []
  if (!cart || lines.length === 0) {
    return (
      <section className={shop.page}>
        <Notice main title={t('shop.cart.empty')} lead={t('shop.cart.emptyLead')}>
          <Link href="/collections/all/" className={shop.primary}>
            {t('shop.cart.keepShopping')}
          </Link>
        </Notice>
      </section>
    )
  }
  const held = lines.filter((l) => l.problem !== null)
  return (
    <section className={shop.page}>
      <h1 className={shop.title}>{t('shop.cart.title')}</h1>
      {page.error || changes.failed ? (
        <p className={styles.alert} role="alert">
          {t('shop.cart.changeFailed')}
        </p>
      ) : null}
      <div className={styles.cart}>
        <ul className={styles.lines}>
          {lines.map((line) => (
            <li key={changes.keyOf(line)} className={clsx(styles.line, line.pending && styles.pending)}>
              {line.photo ? <Image image={line.photo} alt={line.name} ratio={1} sizes="88px" className={styles.photo} /> : <span className={styles.noPhoto} />}
              <div className={styles.info}>
                <div className={styles.top}>
                  {line.href ? (
                    <Link href={line.href} className={styles.name}>
                      {line.name}
                    </Link>
                  ) : (
                    <p className={styles.name}>{line.name}</p>
                  )}
                  {line.lineTotal ? <Price money={line.lineTotal} includesTax={store.pricesIncludeTax} locale={locale} t={t} className={styles.price} /> : null}
                </div>
                {line.versionName ? <p className={styles.version}>{line.versionName}</p> : null}
                {isPlainLine(line) ? null : <LineAnswers line={line} className={styles.version} />}
                <CartLineEdit line={line} className={styles.remove} />
                {line.gift ? <p className={styles.version}>{t('shop.cart.giftFor', { name: line.gift.recipientName, email: line.gift.recipientEmail })}</p> : null}
                {problemWords(line) ? <LineProblem line={line} words={problemWords(line) ?? ''} /> : null}
                <div className={styles.actions}>
                  <div className={styles.stepper} role="group" aria-label={t('shop.cart.quantity', { name: line.name })}>
                    <button type="button" className={styles.step} aria-label={t('shop.cart.less')} disabled={line.quantity <= 1} onClick={() => void changes.set(line, line.quantity - 1)}>
                      <Minus />
                    </button>
                    <span className={styles.quantity} aria-live="polite">
                      {line.quantity}
                    </span>
                    <button type="button" className={styles.step} aria-label={t('shop.cart.more')} onClick={() => void changes.set(line, line.quantity + 1)}>
                      <Plus />
                    </button>
                  </div>
                  <button type="button" className={styles.remove} aria-label={t('site.cartCheck.removeNamed', { name: line.name })} onClick={() => void changes.set(line, 0)}>
                    {t('shop.cart.remove')}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className={styles.side}>
          <h2 className={styles.sideTitle}>
            {t('shop.cart.summary')}
          </h2>
          <OrderSummary cart={cart} at="cart" locale={locale} t={t} className={styles.summary} />
          <CodeField
            label={t('shop.cart.code')}
            button={t('shop.cart.apply')}
            message={codeNote?.words ?? null}
            refused={codeNote?.refused ?? false}
            className={styles.code}
            onApply={async (code) => {
              const state = await page.applyCode(code)
              setCodeNote({ words: state ? codeWord(state) : t('shop.cart.changeFailed'), refused: state !== 'APPLIED' })
              return state === 'APPLIED'
            }}
          />
          {cart.codes.length ? (
            <ul className={styles.codes}>
              {cart.codes.map((c) => (
                <li key={c.code} className={styles.chip}>
                  <span>{c.code}</span>
                  <button type="button" className={styles.remove} aria-label={t('shop.cart.removeCode', { code: c.code })} onClick={() => void page.removeCode(c.code)}>
                    {t('shop.cart.remove')}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <CheckoutButton lines={lines} engineLines={cart.lines} onRemove={(line) => changes.set(line, 0)} />
        </aside>
      </div>
    </section>
  )
}

/**
 * The way to checkout. The engine checks out the whole cart, and its checkout refuses a line it holds back (a line whose
 * choices need checking, one out of stock or not sold here), so only a cart of lines it will sell goes to checkout:
 * - every line can be bought: Checkout;
 * - none can: Checkout stays off, naming what to fix or remove;
 * - some can: Checkout names the held lines and, once the shopper agrees, takes them out of the cart first, so nothing
 *   is charged with half-made choices and nothing leaves the cart without the shopper saying so.
 */
const CheckoutButton = ({ lines, engineLines, onRemove }: { lines: readonly CartLine[]; engineLines: readonly CartLine[]; onRemove: (line: CartLine) => Promise<boolean> }) => {
  const { t } = useStorefront()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [going, setGoing] = useState(false)
  // Checkout opens once the engine's own cart has no held line, so it never opens on the cart as it was.
  const engineHeld = engineLines.some((l) => l.problem !== null)
  useEffect(() => {
    if (going && !engineHeld) navigate('/checkout/')
  }, [going, engineHeld])
  const held = lines.filter((l) => l.problem !== null)
  if (going) {
    return (
      <button type="button" className={clsx(shop.primaryBase, styles.checkout)} disabled aria-busy="true">
        {t('shop.cart.checkout')}
      </button>
    )
  }
  const names = held.map((l) => l.name).join(', ')
  if (held.length === 0) {
    return (
      <Link href="/checkout/" className={clsx(shop.primaryBase, styles.checkout)}>
        {t('shop.cart.checkout')}
      </Link>
    )
  }
  if (held.length === lines.length) {
    return (
      <>
        <p className={styles.problem} role="status">
          {t('site.cartCheck.allHeld', { names })}
        </p>
        <button type="button" className={clsx(shop.primaryBase, styles.checkout)} disabled>
          {t('shop.cart.checkout')}
        </button>
      </>
    )
  }
  const goWithout = async () => {
    setBusy(true)
    // One line after another, in turn; checkout opens only once every held line is out of the cart.
    let removed = true
    for (const line of held) removed = removed && (await onRemove(line))
    setBusy(false)
    if (removed) setGoing(true)
    else setAsking(false)
  }
  return (
    <>
      <p className={styles.problem} role="status">
        {t('site.cartCheck.someHeld', { names })}
      </p>
      {asking ? (
        <div role="group" aria-label={t('site.cartCheck.confirmTitle')} className={styles.confirm}>
          <p className={styles.version}>{t('site.cartCheck.confirmLead', { names, count: lines.length - held.length })}</p>
          <button type="button" className={clsx(shop.primaryBase, styles.checkout)} disabled={busy} aria-busy={busy} onClick={() => void goWithout()}>
            {t('site.cartCheck.confirm')}
          </button>
          <button type="button" className={shop.secondary} disabled={busy} onClick={() => setAsking(false)}>
            {t('site.cartCheck.keep')}
          </button>
        </div>
      ) : (
        <button type="button" className={clsx(shop.primaryBase, styles.checkout)} onClick={() => setAsking(true)}>
          {t('site.cartCheck.without', { names })}
        </button>
      )}
    </>
  )
}

/**
 * A line's problem in the cart's words; a line whose choices need checking also names what to change. One bought without
 * customising that the merchant's settings now hold back offers to stay uncustomised: it saves the merchant's free
 * "none" choices on the same line (the engine reprices it, at the racquet's own price), and nothing is chosen for the shopper.
 */
const LineProblem = ({ line, words }: { line: CartLine; words: string }) => {
  const { t } = useStorefront()
  const cart = useCart()
  const check = useLineCheck(line)
  const [busy, setBusy] = useState(false)
  const [refused, setRefused] = useState(false)
  const plain = check?.plain
  const keepPlain = async () => {
    if (!line.lineId || !plain) return
    setBusy(true)
    setRefused(false)
    const code = await cart.editAnswers(line.lineId, plain)
    setBusy(false)
    setRefused(code !== null)
  }
  return (
    <div className={styles.problem} role="alert">
      <p>{words}</p>
      {check?.reasons.length ? (
        <ul>
          {check.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      ) : null}
      {plain && line.lineId ? (
        <button type="button" className={styles.remove} disabled={busy || line.pending} aria-busy={busy} onClick={() => void keepPlain()}>
          {t('site.cartCheck.keepPlain')}
        </button>
      ) : null}
      {refused ? <p>{t('shop.cart.changeFailed')}</p> : null}
    </div>
  )
}
