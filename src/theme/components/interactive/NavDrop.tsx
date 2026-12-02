'use client'

import { useRef, useState, type ReactNode } from 'react'
import { Link, useStorefront } from '@dripfunnel/storefront-core/theme'
import styles from '../../styles/site.module.css'

/**
 * A header link with a dropdown panel on wide screens: opens on hover or with its arrow button, closes on Escape,
 * when focus leaves it, or when the pointer moves away. Phones keep the plain link in the menu drawer.
 */
export const NavDrop = ({ href, label, active, children }: { href: string; label: string; active: boolean; children: ReactNode }) => {
  const { t } = useStorefront()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined)
  const hovered = useRef(false)
  const show = (value: boolean) => {
    clearTimeout(leaving.current)
    setOpen(value)
  }
  return (
    <div
      className={styles.navDrop}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        show(false)
        toggle.current?.focus()
      }}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return
        hovered.current = true
        show(true)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return
        hovered.current = false
        leaving.current = setTimeout(() => setOpen(false), 120)
      }}
      onFocus={() => clearTimeout(leaving.current)}
      onBlur={() => {
        // Focus moving to another part of this item fires onFocus next, which cancels the close.
        if (!hovered.current) leaving.current = setTimeout(() => setOpen(false), 0)
      }}
    >
      <Link href={href} className={active ? `${styles.navLink} ${styles.navActive}` : styles.navLink}>
        {label}
      </Link>
      <button ref={toggle} type="button" className={styles.dropToggle} aria-expanded={open} aria-label={t('common.nav.submenu', { item: label })} onClick={() => show(!open)}>
        <svg className={open ? `${styles.dropCaret} ${styles.dropCaretOpen}` : styles.dropCaret} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <div className={styles.dropPanel} onClick={() => show(false)}>
          {children}
        </div>
      ) : null}
    </div>
  )
}
