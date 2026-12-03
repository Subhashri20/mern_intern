import { Link } from 'react-router-dom';
import { Input } from '@/components/ui/input';

function Login() {
  return (
    <main className="auth-page">
      <h1 className="auth-title">Log in</h1>
      <p className="auth-description">Log in to manage your tasks.</p>
      <form className="auth-form">
        <label htmlFor="login-email">Email</label>
        <Input
          id="login-email"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          className="auth-input login-input"
          required
        />
        <label htmlFor="login-password">Password</label>
        <Input
          id="login-password"
          type="password"
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          className="auth-input login-input"
          required
        />
        <button className="auth-submit" type="submit">Log in</button>
      </form>
      <p className="auth-switch">
        Don&apos;t have an account? <Link to="/register">Register</Link>
      </p>
    </main>
  );
}

export default Login;