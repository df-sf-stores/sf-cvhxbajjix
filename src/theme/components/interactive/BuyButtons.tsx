'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { AddToCart, BuyNow, Link, TextField, useStorefront, type GiftRecipient, type ProductPage } from '@dripfunnel/storefront-core/theme'
import { shop } from '../styles/shop'
import { product as styles } from '../styles/product'
import { WishlistHeart } from './WishlistHeart'
import { isRacquet, useRacquetBuy, useRacquetForm } from './RacquetCustomise'
import { RacquetModal } from './RacquetModal'
import site from '../../styles/site.module.css'

const emailLike = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Add to cart and Buy now for the chosen version; both wait until every option is chosen and the version is in stock.
 * A gift card asks for its recipient first, as D1's gift card page does; a download or a service says what the shopper gets.
 */
export const BuyButtons = ({ page }: { page: ProductPage }) => {
  const { t } = useStorefront()
  const [addedId, setAddedId] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [toast, setToast] = useState(false)
  const [gift, setGift] = useState<GiftRecipient>({ recipientName: '', recipientEmail: '', sendOn: '', message: '' })
  const version = page.version
  const kind = page.product?.kind
  const isGift = kind?.kind === 'gift_card'
  const giftReady = gift.recipientName.trim() !== '' && emailLike.test(gift.recipientEmail.trim())
  const buyable = version !== null && version.stock.inStock && (!isGift || giftReady)
  // A badminton racquet (a product asking for its grip or stringing): Add to cart and Buy now open the customise modal,
  // which asks whether to customise it and adds it with its choices or alone.
  const racquet = !isGift && isRacquet(page.product, version?.id ?? null)
  const form = useRacquetForm(page.product, version?.id ?? null, page.price)
  const racquetBuy = useRacquetBuy(form, version?.id ?? null)
  const [modal, setModal] = useState<'add' | 'buy' | null>(null)
  const variant = page.options.flatMap((o) => o.values.filter((v) => v.selected).map((v) => v.name)).join(' / ')
  const openModal = (mode: 'add' | 'buy') => {
    racquetBuy.clear()
    setModal(mode)
  }
  const closeModal = (added: boolean) => {
    const was = modal
    setModal(null)
    if (added && was === 'add') onAdded()
  }
  const set = (patch: Partial<GiftRecipient>) => setGift({ ...gift, ...patch })
  const why = useId()
  const waitsForRecipient = isGift && !giftReady
  const added = version !== null && addedId === version.id
  // A gift card keeps Add to cart, so a second one can go to someone else.
  const inCart = added && !isGift
  // Go to cart replaces the button just pressed, so focus moves to it rather than dropping to the page (WCAG 2.4.3).
  const goToCart = useRef<HTMLAnchorElement>(null)
  const justAdded = useRef(false)
  useEffect(() => {
    if (inCart && justAdded.current) goToCart.current?.focus()
    justAdded.current = false
  }, [inCart])
  // The confirmation toast steps aside by itself after a few seconds.
  const onAdded = () => {
    setFailed(false)
    justAdded.current = true
    setAddedId(version?.id ?? null)
    setToast(true)
  }
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(false), 4500)
    return () => clearTimeout(timer)
  }, [toast])
  return (
    <>
    {racquet && modal && page.product ? <RacquetModal form={form} buy={racquetBuy} mode={modal} name={page.product.name} variant={variant} onClose={closeModal} /> : null}
    <div className={styles.buy}>
      {kind?.kind === 'digital' ? (
        <p className={styles.kindNote}>{kind.downloadLimit !== null && kind.downloadDays !== null ? t('shop.product.download', { times: kind.downloadLimit, days: kind.downloadDays }) : t('shop.product.downloadPlain')}</p>
      ) : null}
      {kind?.kind === 'service' ? <p className={styles.kindNote}>{[kind.duration, kind.location].filter(Boolean).join(' · ') || t('shop.product.service')}</p> : null}
      {kind?.kind === 'gift_card' ? (
        <div className={styles.gift}>
          <TextField label={t('shop.product.gift.name')} autoComplete="off" value={gift.recipientName} onChange={(recipientName) => set({ recipientName })} className={styles.field} />
          <TextField label={t('shop.product.gift.email')} type="email" autoComplete="off" value={gift.recipientEmail} onChange={(recipientEmail) => set({ recipientEmail })} className={styles.field} />
          <TextField label={t('shop.product.gift.message')} note={t('shop.product.gift.optional')} maxLength={200} value={gift.message ?? ''} onChange={(message) => set({ message })} className={styles.field} />
          <TextField
            label={t('shop.product.gift.sendOn')}
            type="date"
            value={gift.sendOn ?? ''}
            onChange={(sendOn) => set({ sendOn })}
            hint={kind.expiryMonths !== null ? t('shop.product.gift.sendHintExpiry', { months: kind.expiryMonths }) : t('shop.product.gift.sendHint')}
            className={styles.field}
          />
        </div>
      ) : null}
      {waitsForRecipient ? (
        <p id={why} className={styles.kindNote}>
          {t('shop.product.gift.needed')}
        </p>
      ) : null}
      {inCart ? (
        <Link href="/cart/" className={shop.cta} ref={goToCart}>
          {t('shop.product.goToCart')}
        </Link>
      ) : racquet ? (
        <button type="button" className={shop.cta} disabled={!buyable || racquetBuy.busy} aria-haspopup="dialog" onClick={() => openModal('add')}>
          {t('shop.product.add')}
        </button>
      ) : (
        <AddToCart
          versionId={version?.id ?? null}
          disabled={!buyable}
          gift={isGift ? gift : null}
          describedBy={waitsForRecipient ? why : undefined}
          className={shop.cta}
          onDone={(worked) => {
            setFailed(!worked)
            if (!worked) return
            justAdded.current = true
            setAddedId(version?.id ?? null)
            setToast(true)
          }}
        >
          {isGift ? t('shop.product.gift.add') : t('shop.product.add')}
        </AddToCart>
      )}
      {isGift ? null : racquet ? (
        <button type="button" className={shop.ctaOutline} disabled={!buyable || racquetBuy.busy} aria-haspopup="dialog" onClick={() => openModal('buy')}>
          {t('shop.product.buyNow')}
        </button>
      ) : (
        <BuyNow versionId={version?.id ?? null} disabled={!buyable} className={shop.ctaOutline} onDone={(bought) => setFailed(!bought)}>
          {t('shop.product.buyNow')}
        </BuyNow>
      )}
      {page.product ? <WishlistHeart productId={page.product.id} name={page.product.name} versionId={version?.id ?? null} /> : null}
      {failed ? (
        <p className={styles.added} role="status">
          {t('shop.product.addFailed')}
        </p>
      ) : null}
      <div role="status">
        {toast && !failed ? (
          <div className={site.toast}>
            <span className={site.toastIcon} aria-hidden="true">
              <svg className={site.toastSvg} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <span className={site.toastText}>{t('site.toast.added')}</span>
            <Link href="/cart/" className={site.toastLink}>
              {t('site.toast.view')}
            </Link>
            <button type="button" className={site.toastClose} onClick={() => setToast(false)}>
              <svg className={site.toastSvg} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
              <span className={site.hidden}>{t('site.toast.close')}</span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
    </>
  )
}
