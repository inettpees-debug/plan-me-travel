import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'accent' | 'wine' | 'primary' | 'white' | 'soft'
type Size = 'md' | 'lg'

interface CommonProps {
  variant: Variant
  size?: Size
  children: ReactNode
}

type AnchorProps = CommonProps & AnchorHTMLAttributes<HTMLAnchorElement> & { as?: 'a' }
type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & { as?: 'button' }

/**
 * Pill-Button (44px, lg 54px). Varianten aus theme.components:
 * accent (Hauptaktion: Anmeldung/Termin), wine, primary, white.
 */
export default function Button(props: AnchorProps | ButtonProps) {
  const { variant, size = 'md', children, className = '', as = 'button', ...rest } = props
  const classes = ['btn', `btn-${variant}`, size === 'lg' ? 'btn-lg' : '', className]
    .filter(Boolean)
    .join(' ')
  if (as === 'a') {
    const anchorProps = rest as AnchorHTMLAttributes<HTMLAnchorElement>
    return (
      <a className={classes} {...anchorProps}>
        {children}
      </a>
    )
  }
  const buttonProps = rest as ButtonHTMLAttributes<HTMLButtonElement>
  return (
    <button className={classes} {...buttonProps}>
      {children}
    </button>
  )
}
