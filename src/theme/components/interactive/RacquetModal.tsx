'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useStorefront } from '@dripfunnel/storefront-core/theme'
import { CustomiseField } from './CartCustomise'
import { RacquetRefusal, useMoney, usePlaceholder, type RacquetForm, type useRacquetBuy } from './RacquetCustomise'
import { cartEdit as styles } from '../styles/cartEdit'

type Buy = ReturnType<typeof useRacquetBuy>

/**
 * What Add to cart and Buy now open on a badminton racquet: first "Would you like to customise your badminton racquet?";
 * No adds it alone at its own price, Yes shows stringing, tension, knots and grip with the price as it builds up, and
 * Continue adds it with them. The engine prices the choices itself; the figures here are the merchant's, for the shopper.
 */
export const RacquetModal = ({ form, buy, mode, name, variant, onClose }: { form: RacquetForm; buy: Buy; mode: 'add' | 'buy'; name: string; variant: string; onClose: (added: boolean) => void }) => {
  const { t } = useStorefront()
  const money = useMoney(form.currency)
  const placeholder = usePlaceholder()
  const [step, setStep] = useState<'ask' | 'form'>('ask')
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLButtonElement>(null)

  // Focus starts on the modal's first control, and moves there again when Yes opens the form.
  useEffect(() => {
    first.current?.focus()
  }, [step])

  const finish = async (customised: boolean) => {
    const done = await (mode === 'buy' ? buy.buy(customised) : buy.add(customised))
    if (done) onClose(true)
  }
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose(false)
    }
  }
  const wrapTo = (end: 'first' | 'last') => () => (end === 'first' ? first.current?.focus() : panel.current?.focus())
  const charges = form.lines.reduce((sum, l) => sum + l.amount, 0)

  return (
    <div className={styles.modalRoot} onKeyDown={keys}>
      <button type="button" tabIndex={-1} aria-hidden="true" className={styles.overlay} onClick={() => onClose(false)} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={styles.modal}>
        <span tabIndex={0} className={styles.trap} onFocus={wrapTo('last')} />
        <header className={styles.head}>
          <div className={styles.headText}>
            <h2 id={titleId} className={styles.title}>
              {step === 'ask' ? t('site.customise.askTitle') : t('site.customise.title')}
            </h2>
            <p className={styles.product}>
              {name}
              {variant ? <span className={styles.variant}> · {variant}</span> : null}
            </p>
          </div>
          <button ref={step === 'ask' ? undefined : first} type="button" className={styles.close} aria-label={t('site.cartEdit.close')} onClick={() => onClose(false)}>
            <svg className={styles.closeIcon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        {step === 'ask' ? (
          <div className={styles.askBody}>
            <p className={styles.askTitle}>{t('site.customise.ask')}</p>
            <p className={styles.askLead}>{t('site.customise.askLead')}</p>
            <div className={styles.askButtons}>
              <button ref={first} type="button" className={styles.primary} disabled={buy.busy} onClick={() => {
                buy.clear()
                setStep('form')
              }}>
                {t('site.customise.yes')}
              </button>
              <button type="button" className={styles.secondary} disabled={buy.busy} aria-busy={buy.busy} onClick={() => void finish(false)}>
                {t('site.customise.no')}
              </button>
            </div>
            <RacquetRefusal code={buy.refusal} invalid={false} />
          </div>
        ) : (
          <>
            <div className={styles.body}>
              <div className={styles.fields}>
                {form.fields.map(({ role, q }) => (
                  <CustomiseField key={q.id} form={form} role={role} q={q} placeholder={placeholder(role)} money={money} />
                ))}
              </div>
              <section className={styles.summary} aria-labelledby={`${titleId}-price`}>
                <h3 id={`${titleId}-price`} className={styles.summaryTitle}>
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
                </dl>
              </section>
            </div>
            <footer className={styles.foot}>
              <RacquetRefusal code={buy.refusal} invalid={form.invalid} />
              <div className={styles.footTotal}>
                <span>{t('site.customise.final')}</span>
                <strong>{money(form.total)}</strong>
              </div>
              <div className={styles.footButtons}>
                <button type="button" className={styles.secondary} disabled={buy.busy} onClick={() => {
                  buy.clear()
                  setStep('ask')
                }}>
                  {t('site.customise.back')}
                </button>
                <button type="button" className={styles.primary} disabled={buy.busy} aria-busy={buy.busy} onClick={() => void finish(true)}>
                  {mode === 'buy' ? t('shop.product.buyNow') : t('shop.product.add')}
                </button>
              </div>
            </footer>
          </>
        )}
        <span tabIndex={0} className={styles.trap} onFocus={wrapTo('first')} />
      </div>
    </div>
  )
}
