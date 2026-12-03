import { useEffect } from 'react'
import { href, linkTo, useRoute } from './lib/router'
import { FreePlay } from './routes/FreePlay'
import { Chill } from './routes/Chill'
import { Vienna } from './routes/Vienna'

const TITLES = { '': 'Chess', chill: 'Chess chill', vienna: 'Vienna Game', notfound: 'Not found' } as const

export default function App() {
  const route = useRoute()
  useEffect(() => {
    document.title = `${TITLES[route]} · alexbacro.com`
  }, [route])
  if (route === 'chill') return <Chill />
  if (route === 'vienna') return <Vienna />
  if (route === 'notfound')
    return (
      <main className="notfound">
        <p>Nothing here.</p>
        <a href={href('')} onClick={linkTo('')}>
          Back to the board
        </a>
      </main>
    )
  return <FreePlay />
}
