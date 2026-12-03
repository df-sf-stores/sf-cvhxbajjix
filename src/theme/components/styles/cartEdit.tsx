import { clsx } from 'clsx'

// The cart's Edit customisation drawer: from the right on wide screens, the full screen on phones, header and footer held.
const button = clsx(
  'inline-flex min-h-12 items-center justify-center rounded-button px-5 [font-family:inherit] text-[15px] font-semibold cursor-pointer',
  '[transition:background-color_0.15s_ease,border-color_0.15s_ease,color_0.15s_ease] disabled:opacity-[0.55] disabled:cursor-default',
  'focus-visible:[outline:2px_solid_var(--color-focus)] focus-visible:outline-offset-[2px]',
)

export const cartEdit = {
  editButton: clsx('inline-flex items-center gap-1.5 self-start no-underline! font-semibold text-accent! hover:text-[#c9531a]!'),
  editIcon: clsx('w-4 h-4 [fill:none] [stroke:currentcolor] [stroke-width:2] [stroke-linecap:round] [stroke-linejoin:round]'),
  saved: clsx('text-[13px] font-semibold text-accent empty:hidden'),

  root: clsx('fixed inset-0 z-[95]'),
  overlay: clsx('absolute inset-0 m-0 p-0 border-0 bg-[rgba(3,40,27,0.45)] cursor-pointer animate-[fadeIn_0.25s_ease-out] motion-reduce:animate-none'),
  overlayLeaving: clsx('animate-[fadeOut_0.22s_ease-in_forwards]'),
  drawer: clsx(
    'absolute inset-y-0 right-0 flex w-full flex-col bg-surface outline-none min-[600px]:w-[min(520px,92vw)]',
    '[box-shadow:-16px_0_48px_rgba(3,40,27,0.22)] animate-[slideInRight_0.3s_cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none',
  ),
  drawerLeaving: clsx('animate-[slideOutRight_0.22s_ease-in_forwards]'),
  trap: clsx('sr-only'),
  hidden: clsx('sr-only'),

  head: clsx('flex shrink-0 items-center gap-3 border-b border-line px-5 py-4 min-[600px]:px-6'),
  thumb: clsx('h-12 w-12 shrink-0 rounded-[10px] border border-line bg-surface object-contain p-1'),
  thumbEmpty: clsx('h-12 w-12 shrink-0 rounded-[10px] border border-line bg-soft'),
  headText: clsx('grid min-w-0 flex-1 gap-0.5'),
  title: clsx('m-0 font-heading text-[19px] leading-tight font-[var(--heading-weight)] text-[#06452f]'),
  product: clsx('m-0 truncate text-[14px] text-ink-soft'),
  variant: clsx('text-muted'),
  close: clsx(
    'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink cursor-pointer',
    '[transition:background-color_0.15s_ease,border-color_0.15s_ease] hover:border-accent hover:bg-soft focus-visible:[outline:2px_solid_var(--color-focus)] focus-visible:outline-offset-[2px]',
  ),
  closeIcon: clsx('h-5 w-5 [fill:none] [stroke:currentcolor] [stroke-width:2] [stroke-linecap:round]'),

  body: clsx('grid flex-1 content-start gap-5 overflow-y-auto overscroll-contain px-5 py-5 min-[600px]:px-6'),
  fields: clsx('grid gap-4'),
  field: clsx('grid gap-1.5'),
  labelRow: clsx('flex items-baseline justify-between gap-3'),
  label: clsx('text-[14px] font-semibold text-ink'),
  required: clsx('text-[11px] font-bold uppercase tracking-[0.05em] text-[#c9531a]'),
  optional: clsx('text-[12px] text-muted'),
  combo: clsx('relative'),
  trigger: clsx(
    'flex min-h-12 w-full items-center gap-2 rounded-[10px] border border-line bg-surface py-2 pl-3.5 pr-3 text-left [font-family:inherit] text-[15px] text-ink cursor-pointer',
    '[transition:border-color_0.15s_ease,box-shadow_0.15s_ease] hover:border-accent focus-visible:border-accent focus-visible:[outline:2px_solid_var(--color-focus)] focus-visible:outline-offset-[1px]',
    'disabled:cursor-not-allowed disabled:bg-bg disabled:hover:border-line',
  ),
  triggerOpen: clsx('border-accent [box-shadow:0_0_0_3px_rgba(7,91,59,0.12)]'),
  triggerInvalid: clsx('border-danger [box-shadow:0_0_0_3px_rgba(180,35,24,0.1)]'),
  value: clsx('min-w-0 flex-1 truncate font-medium'),
  placeholder: clsx('min-w-0 flex-1 truncate text-muted'),
  valuePrice: clsx('shrink-0 text-[14px] font-semibold tabular-nums text-[#c9531a]'),
  chevron: clsx('h-4 w-4 shrink-0 text-accent [fill:none] [stroke:currentcolor] [stroke-width:2.2] [stroke-linecap:round] [stroke-linejoin:round] [transition:transform_0.15s_ease]'),
  chevronOpen: clsx('rotate-180'),
  dismiss: clsx('fixed inset-0 z-[1] m-0 cursor-default border-0 bg-transparent p-0'),
  pop: clsx(
    'absolute inset-x-0 top-[calc(100%_+_6px)] z-[2] grid gap-2 overflow-hidden rounded-[12px] border border-line bg-surface p-2',
    '[box-shadow:0_16px_40px_rgba(3,40,27,0.16)] animate-[dropIn_0.16s_ease-out] motion-reduce:animate-none',
  ),
  search: clsx(
    'grid [&_label]:sr-only [&_input]:min-h-11 [&_input]:w-full [&_input]:box-border [&_input]:rounded-[8px] [&_input]:border [&_input]:border-line [&_input]:bg-bg [&_input]:px-3 [&_input]:[font-family:inherit] [&_input]:text-[15px] [&_input]:text-ink',
    '[&_input:focus-visible]:border-accent [&_input:focus-visible]:[outline:2px_solid_var(--color-focus)] [&_input:focus-visible]:outline-offset-[1px]',
  ),
  list: clsx('m-0 max-h-64 list-none overflow-y-auto overscroll-contain p-0 outline-none focus-visible:[box-shadow:inset_0_0_0_2px_var(--color-focus)] rounded-[8px]'),
  option: clsx('flex min-h-11 cursor-pointer items-center gap-2 rounded-[8px] px-3 py-2 text-[15px] text-ink'),
  optionActive: clsx('bg-soft'),
  optionChosen: clsx('font-semibold text-accent'),
  optionLabel: clsx('min-w-0 flex-1'),
  optionPrice: clsx('shrink-0 text-[14px] font-semibold tabular-nums text-[#c9531a]'),
  tick: clsx('h-4 w-4 shrink-0 text-accent [fill:none] [stroke:currentcolor] [stroke-width:2.5] [stroke-linecap:round] [stroke-linejoin:round]'),
  noMatch: clsx('m-0 px-3 py-3 text-[14px] text-muted'),
  fieldEmpty: clsx('m-0 rounded-[10px] border border-dashed border-line px-3.5 py-3 text-[14px] text-muted'),
  error: clsx('m-0 text-[13px] font-semibold text-danger'),
  hint: clsx('m-0 text-[13px] text-muted'),

  summary: clsx('grid gap-2.5 rounded-[14px] border border-line bg-bg p-4'),
  summaryTitle: clsx('m-0 text-[13px] font-bold uppercase tracking-[0.06em] text-muted'),
  rows: clsx('m-0 grid gap-2 text-[14px]'),
  row: clsx('flex items-baseline justify-between gap-4 text-ink-soft [&_dt]:grid [&_dt]:min-w-0 [&_dd]:m-0 [&_dd]:shrink-0 [&_dd]:tabular-nums'),
  rowPick: clsx('font-semibold text-ink'),
  rowStrong: clsx('flex items-baseline justify-between gap-4 border-t border-line pt-2 font-semibold text-ink [&_dd]:m-0 [&_dd]:tabular-nums [&_dd]:text-[#c9531a]'),
  rowTotal: clsx('flex items-baseline justify-between gap-4 font-bold text-ink [&_dd]:m-0 [&_dd]:text-[17px] [&_dd]:tabular-nums'),

  state: clsx('grid justify-items-start gap-3 rounded-[14px] border border-line bg-bg p-5'),
  stateTitle: clsx('m-0 text-[15px] font-semibold text-ink'),
  skeletonField: clsx('grid gap-2'),
  skeletonLabel: clsx('h-3.5 w-32 rounded bg-tint animate-pulse motion-reduce:animate-none'),
  skeletonBox: clsx('h-12 w-full rounded-[10px] bg-soft animate-pulse motion-reduce:animate-none'),

  foot: clsx('grid shrink-0 gap-3 border-t border-line bg-surface px-5 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] min-[600px]:px-6 [box-shadow:0_-8px_24px_rgba(3,40,27,0.06)]'),
  alert: clsx('m-0 text-[14px] font-semibold text-danger'),
  footTotal: clsx('flex items-baseline justify-between gap-4 text-[15px] text-ink-soft [&_strong]:text-[20px] [&_strong]:tabular-nums [&_strong]:text-[#c9531a]'),
  footButtons: clsx('grid grid-cols-2 gap-3'),
  secondary: clsx(button, 'border border-line bg-surface text-ink hover:border-accent hover:bg-soft'),
  primary: clsx(button, 'border border-[#e76524] bg-[#e76524] text-white hover:border-[#c9531a] hover:bg-[#c9531a]'),

  // The product page's customise modal: centred on wide screens, a sheet from the bottom on phones; same parts as the drawer.
  modalRoot: clsx('fixed inset-0 z-[95] flex items-end justify-center min-[600px]:items-center min-[600px]:p-4'),
  modal: clsx(
    'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[18px] bg-surface outline-none min-[600px]:w-[min(560px,100%)] min-[600px]:rounded-[18px]',
    '[box-shadow:0_24px_64px_rgba(3,40,27,0.28)] animate-[dropIn_0.22s_ease-out] motion-reduce:animate-none',
  ),
  askBody: clsx('grid gap-4 px-5 py-6 min-[600px]:px-6'),
  askTitle: clsx('m-0 font-heading text-[20px] leading-snug font-[var(--heading-weight)] text-[#06452f]'),
  askLead: clsx('m-0 text-[14px] text-ink-soft'),
  askButtons: clsx('grid gap-3 min-[420px]:grid-cols-2'),
}
