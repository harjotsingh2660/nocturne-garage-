import type { Build } from '../data/builds'

type Props = {
  build: Build
  className?: string
  position?: string
}

export function CarIllustration({ build, className = '', position }: Props) {
  return (
    <img
      className={className}
      src={build.image}
      alt={`${build.chassis} — ${build.name}`}
      loading="lazy"
      decoding="async"
      style={{ objectPosition: position || build.imagePosition || '50% 50%' }}
    />
  )
}
