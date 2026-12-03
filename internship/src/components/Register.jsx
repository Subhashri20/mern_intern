import { Link } from 'react-router-dom';
import { Input } from '@/components/ui/input';

function Register() {
  return (
    <main className="auth-page">
      <h1 className="auth-title">Create an account</h1>
      <p className="auth-description">Register to manage your tasks.</p>
      <form className="auth-form">
        <label htmlFor="register-name">Name</label>
        <Input
          id="register-name"
          type="text"
          name="name"
          placeholder="Your name"
          autoComplete="name"
          className="auth-input"
          required
        />
        <label htmlFor="register-email">Email</label>
        <Input
          id="register-email"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          className="auth-input"
          required
        />
        <label htmlFor="register-password">Password</label>
        <Input
          id="register-password"
          type="password"
          name="password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
          className="auth-input"
          required
        />
        <button className="auth-submit" type="submit">Register</button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </main>
  );
}

export default Register;