import { Link } from 'react-router-dom'

const Navbar = () => {
  return (
    <nav className="site-nav">
      <div className="site-nav-links">
        <Link to="/">Home</Link>
        <Link to="/task">Task</Link>
        <Link to="/about">About</Link>
        <Link to="/ai">AI Chat</Link>
        <Link to="/pdf-chat">PDF Chat</Link>
        <Link to="/chat">Chat</Link>
        <Link to="/service">Service</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/products">Products</Link>
        <Link to="/productDetails/1">Product Details</Link>
        <Link to="/login">Log in</Link>
        <Link to="/register">Register</Link>
      </div>
    </nav>
  )
}

export default Navbar