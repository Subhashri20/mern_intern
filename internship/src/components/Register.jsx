import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import api from '../services/api';

function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      await api.post('/auth/register', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      setSuccess('Account created successfully. You can now log in.');
      setName('');
      setEmail('');
      setPassword('');
    } catch (requestError) {
      setError(
        requestError.response?.data?.msg ||
        requestError.response?.data?.message ||
        'Registration failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <h1 className="auth-title">Create an account</h1>
      <p className="auth-description">Register to manage your tasks.</p>
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="register-name">Name</label>
        <Input
          id="register-name"
          type="text"
          name="name"
          placeholder="Your name"
          autoComplete="name"
          className="auth-input"
          value={name}
          onChange={(event) => setName(event.target.value)}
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
          value={email}
          onChange={(event) => setEmail(event.target.value)}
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
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error && <p role="alert">{error}</p>}
        {success && <p role="status">{success}</p>}
        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Registering...' : 'Register'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </main>
  );
}

export default Register;