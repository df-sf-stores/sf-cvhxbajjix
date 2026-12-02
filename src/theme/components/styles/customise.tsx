import { clsx } from 'clsx'

// The racquet's customisation dropdowns on the product page: two columns from 480px, one on phones.
const selectBase = clsx(
  'grid gap-y-1.5 [&_label]:text-[14px] [&_label]:font-semibold [&_label]:text-ink',
  '[&_select]:w-full [&_select]:min-h-11 [&_select]:py-0 [&_select]:pl-3 [&_select]:pr-9 [&_select]:border [&_select]:rounded-[10px] [&_select]:bg-surface [&_select]:text-ink [&_select]:cursor-pointer [&_select]:appearance-none',
  '[&_select]:[background-image:linear-gradient(45deg,transparent_50%,#075b3b_50%),linear-gradient(135deg,#075b3b_50%,transparent_50%)] [&_select]:[background-position:calc(100%_-_19px)_50%,calc(100%_-_14px)_50%] [&_select]:[background-size:5px_5px,5px_5px] [&_select]:bg-no-repeat',
  '[&_select]:[font-family:inherit] [&_select]:text-[14px] [&_select]:transition-[border-color,box-shadow]',
  '[&_select:hover]:border-accent [&_select:focus-visible]:border-accent [&_select:focus-visible]:[outline:2px_solid_var(--color-focus)] [&_select:focus-visible]:outline-offset-[1px]',
)

export const customise = {
  panel: clsx('grid w-full gap-3.5 border-t border-line pt-4'),
  title: clsx('m-0 text-[15px] font-bold text-ink'),
  grid: clsx('grid gap-x-4 gap-y-3.5 min-[480px]:grid-cols-2'),
  field: clsx('relative grid min-w-0 content-start gap-1'),
  select: clsx(selectBase, '[&_select]:border-line'),
  selectInvalid: clsx(selectBase, '[&_select]:border-danger [&_select]:[box-shadow:0_0_0_3px_rgba(180,35,24,0.1)]'),
  tag: clsx('absolute top-0.5 right-0 text-[11px] font-bold uppercase tracking-[0.04em] text-[#c9531a]'),
  hint: clsx('m-0 text-[12px] text-muted'),
  empty: clsx('m-0 grid gap-1.5 text-[13px] text-muted [&_strong]:text-[14px] [&_strong]:text-ink'),
  error: clsx('m-0 text-[12px] font-semibold text-danger'),
  summary: clsx('m-0 grid gap-1.5 rounded-[12px] bg-soft px-4 py-3 text-[14px]'),
  row: clsx('flex items-baseline justify-between gap-4 text-ink-soft [&_dt]:min-w-0 [&_dd]:m-0 [&_dd]:shrink-0 [&_dd]:tabular-nums'),
  picked: clsx('font-semibold text-ink'),
  totalRow: clsx('mt-1 flex items-baseline justify-between gap-4 border-t border-tint pt-2 font-bold text-ink [&_dd]:m-0 [&_dd]:text-[18px] [&_dd]:tabular-nums [&_dd]:text-[#c9531a]'),
  alert: clsx('m-0 basis-[100%] text-[14px] font-semibold text-danger'),
  alertLink: clsx('text-danger underline'),
}
