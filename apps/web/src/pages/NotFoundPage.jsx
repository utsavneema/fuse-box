import { Link } from 'react-router'

export default function NotFoundPage () {
  return (
    <div className='page'>
      <section className='plate empty'>
        <h1>Open circuit</h1>
        <p className='muted'>Nothing is wired to this address.</p>
        <Link to='/' className='btn btn-primary'>Back to the reels</Link>
      </section>
    </div>
  )
}
