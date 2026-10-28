import { Text as RNText, type TextProps as RNTextProps } from 'react-native'
import { tv, type VariantProps } from 'tailwind-variants'

import { cn } from '@/lib/utils'

export const textVariants = tv({
  base: 'text-foreground',
  variants: {
    variant: {
      h1: 'font-nunito-black text-3xl',
      h2: 'font-nunito-black text-2xl',
      h3: 'font-nunito-bold text-lg',
      body: 'font-nunito text-base',
      label: 'font-nunito-bold text-sm',
      caption: 'font-nunito-semibold text-xs',
    },
    tone: {
      default: '',
      muted: 'text-muted-foreground',
      primary: 'text-primary',
      destructive: 'text-destructive',
      inverse: 'text-primary-foreground',
    },
  },
  defaultVariants: { variant: 'body', tone: 'default' },
})

export type TextProps = RNTextProps & VariantProps<typeof textVariants> & { className?: string }

export function Text({ variant, tone, className, ...props }: TextProps) {
  return (
    <RNText
      maxFontSizeMultiplier={1.2}
      className={cn(textVariants({ variant, tone }), className)}
      {...props}
    />
  )
}
