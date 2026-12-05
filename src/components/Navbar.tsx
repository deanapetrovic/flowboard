import { Link } from 'react-router-dom'
import { useAuth } from '../authContext'
import logo from '../assets/icons/logo.svg'

export default function Navbar() {
  const { user, signOut } = useAuth()
  const initial = (user?.email ?? 'U').charAt(0).toUpperCase()

  return (
    <header className="navbar">
      <nav className="nav-left" aria-label="Main">
        <Link to="/boards" className="brand">
          <span className="logo">
            <img src={logo} alt="" width={20} height={20} />
          </span>
          <span className="brand-name">FlowBoard</span>
        </Link>
        <Link to="/boards" className="nav-link">
          Boards
        </Link>
      </nav>
      <div className="nav-right">
        <span className="avatar" title={user?.email ?? ''}>
          {initial}
        </span>
        <button type="button" className="link-button" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </header>
  )
}
