import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import api from '../services/api';
import socket from '../socket';

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = await api.post('/auth/login', { email, password });
      sessionStorage.setItem('chatUserId', response.data.user.id);
      sessionStorage.setItem('chatToken', response.data.jwtToken);
      socket.auth = { token: response.data.jwtToken };
      navigate('/chat');
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg ||
        requestError.response?.data?.message ||
        'Login failed. Please check your email and password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <h1 className="auth-title">Log in</h1>
      <p className="auth-description">Log in to manage your tasks.</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="login-email">Email</label>
        <Input
          id="login-email"
          type="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          className="auth-input login-input"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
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
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error && <p role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>
      <p className="auth-switch">
        Don&apos;t have an account? <Link to="/register">Register</Link>
      </p>
    </main>
  );
}

export default Login;