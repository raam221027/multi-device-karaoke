/** The one back arrow, drawn (not a text character) so it is the same weight and color wherever it appears. */
export default function BackArrow({ size = 26 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M20 12H4M10 5l-7 7 7 7" />
    </svg>
  )
}
