import { Link } from 'react-router'
import { btn, empty, page } from '../ui/styles.ts'

export default function NotFoundPage () {
  return (
    <div className={page}>
      <section className={empty}>
        <h1>Open circuit</h1>
        <p className='text-muted'>Nothing is wired to this address.</p>
        <Link to='/' className={btn('primary')}>Back to the reels</Link>
      </section>
    </div>
  )
}
