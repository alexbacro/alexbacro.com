import type React from 'react'

// <home-name> is the shared "Alex Bacro" home link from site/home-name.js (imported in main.tsx).
declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'home-name': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>
    }
  }
}
