import { MARQUE } from '../lib/marque'

/** Le logo de Mohamed : son initiale sur le doré (public/logo-96.png, en
 *  attendant un vrai logo), puis le nom en Space Grotesk.
 *  `compact` : la version de l'en-tête du téléphone, un peu plus petite. */
export default function Logo({ compact = false, className = '' }) {
  const cote = compact ? 28 : 34
  return (
    <span
      role="img"
      aria-label={MARQUE}
      className={`inline-flex flex-none select-none items-center gap-2.5 ${className}`}
    >
      <img
        src="/logo-96.png"
        alt=""
        aria-hidden="true"
        width={cote}
        height={cote}
        className="flex-none"
        style={{ width: cote, height: cote, borderRadius: cote * 0.28 }}
      />
      <span
        className="font-display font-semibold leading-none text-navy"
        style={{ fontSize: compact ? 16 : 17.5, letterSpacing: '-0.025em' }}
      >
        {MARQUE}
      </span>
    </span>
  )
}
