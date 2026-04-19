import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { BookOpen, Eye, EyeSlash } from '@phosphor-icons/react';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    const result = await register(name, email, password);
    setLoading(false);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.error);
    }
  }

  return (
    <div className="min-h-screen bg-white grid md:grid-cols-2">
      {/* Left — Form */}
      <div className="flex flex-col justify-center px-8 md:px-16 py-12">
        <Link to="/" className="flex items-center gap-2 mb-12" data-testid="logo-link">
          <BookOpen size={20} weight="duotone" className="text-[#002FA7]" />
          <span className="font-mono text-sm font-medium tracking-widest uppercase text-gray-900">Lexis</span>
        </Link>

        <div className="max-w-sm">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gray-400 mb-2">Join today</p>
          <h1 className="font-heading text-4xl text-gray-900 mb-8">Create your account</h1>

          <form onSubmit={handleSubmit} className="space-y-5" data-testid="register-form">
            <div>
              <label className="block font-mono text-xs uppercase tracking-[0.2em] text-gray-500 mb-2">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                data-testid="register-name-input"
                className="w-full bg-gray-50 border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] transition-all"
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-[0.2em] text-gray-500 mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                data-testid="register-email-input"
                className="w-full bg-gray-50 border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] transition-all"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block font-mono text-xs uppercase tracking-[0.2em] text-gray-500 mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  data-testid="register-password-input"
                  className="w-full bg-gray-50 border border-gray-200 px-4 py-3 text-sm focus:outline-none focus:border-[#002FA7] focus:ring-1 focus:ring-[#002FA7] transition-all pr-10"
                  placeholder="Min. 6 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-500 font-mono" data-testid="register-error">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              data-testid="register-submit-btn"
              className="w-full bg-[#002FA7] text-white py-3 font-mono text-sm tracking-widest uppercase hover:bg-[#001F70] transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-sm text-gray-500 font-mono">
            Already have an account?{' '}
            <Link to="/login" className="text-[#002FA7] hover:underline" data-testid="go-to-login-link">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Right — Image */}
      <div
        className="hidden md:block bg-cover bg-center"
        style={{
          backgroundImage: `url(https://images.pexels.com/photos/3494806/pexels-photo-3494806.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940)`
        }}
      >
        <div className="h-full bg-[#002FA7]/10 flex items-end p-12">
          <blockquote className="font-heading text-2xl text-white italic">
            "A different language is a different vision of life."
            <footer className="font-mono text-xs uppercase tracking-widest text-white/60 mt-3 not-italic">
              Federico Fellini
            </footer>
          </blockquote>
        </div>
      </div>
    </div>
  );
}
