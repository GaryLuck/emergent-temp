import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { BookOpen, SignOut, List, X } from '@phosphor-icons/react';

export default function Header() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const navLinks = [
    { to: '/dashboard', label: 'Today' },
    { to: '/quiz', label: 'Quiz' },
    { to: '/progress', label: 'Progress' },
  ];

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50" data-testid="header">
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link to="/dashboard" className="flex items-center gap-2" data-testid="logo-link">
          <BookOpen size={20} weight="duotone" className="text-[#002FA7]" />
          <span className="font-mono text-sm font-medium tracking-widest uppercase text-gray-900">Lexis</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              data-testid={`nav-${link.label.toLowerCase()}`}
              className={`font-mono text-xs uppercase tracking-widest px-4 py-2 transition-all ${
                location.pathname === link.to
                  ? 'text-[#002FA7] bg-blue-50'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="hidden md:flex items-center gap-4">
          <span className="font-mono text-xs text-gray-400 uppercase tracking-wider">{user?.name}</span>
          <button
            onClick={handleLogout}
            data-testid="logout-btn"
            className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-gray-500 hover:text-gray-900 transition-all"
          >
            <SignOut size={14} /> Logout
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden text-gray-700"
          onClick={() => setMenuOpen(!menuOpen)}
          data-testid="mobile-menu-btn"
        >
          {menuOpen ? <X size={20} /> : <List size={20} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-6 py-4 space-y-2">
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className={`block font-mono text-xs uppercase tracking-widest py-2 ${
                location.pathname === link.to ? 'text-[#002FA7]' : 'text-gray-500'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <button
            onClick={handleLogout}
            className="block font-mono text-xs uppercase tracking-widest text-gray-500 py-2 w-full text-left"
          >
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
