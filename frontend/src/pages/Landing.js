import React from 'react';
import { Link } from 'react-router-dom';
import Marquee from 'react-fast-marquee';
import { BookOpen, Brain, ChartLine, ArrowRight } from '@phosphor-icons/react';

const SAMPLE_WORDS = [
  { word: 'Ephemeral', meaning: 'lasting for a very short time' },
  { word: 'Mellifluous', meaning: 'sweet or musical; pleasant to hear' },
  { word: 'Serendipity', meaning: 'the occurrence of fortunate discoveries by chance' },
  { word: 'Perspicacious', meaning: 'having a ready insight into things; shrewd' },
  { word: 'Tenacious', meaning: 'tending to keep a firm hold of something' },
  { word: 'Magnanimous', meaning: 'generous or forgiving, especially toward a rival' },
  { word: 'Sanguine', meaning: 'optimistic, especially in a difficult situation' },
  { word: 'Resilient', meaning: 'able to recover quickly from difficult conditions' },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      {/* Top Nav */}
      <nav className="border-b border-gray-100 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <BookOpen size={20} weight="duotone" className="text-[#002FA7]" />
          <span className="font-mono text-sm font-medium tracking-widest uppercase text-gray-900">Lexis</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to="/login"
            data-testid="nav-login-btn"
            className="font-mono text-xs uppercase tracking-widest text-gray-500 hover:text-gray-900 transition-all"
          >
            Login
          </Link>
          <Link
            to="/register"
            data-testid="nav-register-btn"
            className="bg-[#002FA7] text-white px-6 py-2.5 font-mono text-xs tracking-widest uppercase hover:bg-[#001F70] transition-all duration-300 hover:-translate-y-0.5"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section
        className="relative overflow-hidden"
        style={{
          backgroundImage: `url(https://images.unsplash.com/photo-1737276745810-ce753d468a34?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwxfHxtaW5pbWFsaXN0JTIwcGFwZXIlMjB0ZXh0dXJlJTIwbGlnaHR8ZW58MHx8fHwxNzc2NTY5NDY5fDA&ixlib=rb-4.1.0&q=85)`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-white/75 backdrop-blur-[2px]" />
        <div className="relative max-w-6xl mx-auto px-6 py-24 md:py-36">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#002FA7] mb-6 animate-fade-in">
            Word of the Day Vocabulary Builder
          </p>
          <h1 className="font-heading text-5xl sm:text-6xl lg:text-7xl text-gray-900 leading-none tracking-tight mb-8 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            Expand your<br />
            <em className="text-[#002FA7]">vocabulary,</em><br />
            one word at a time.
          </h1>
          <p className="text-base text-gray-500 max-w-lg mb-10 leading-relaxed animate-slide-up" style={{ animationDelay: '0.2s' }}>
            A new word every day with definitions, examples, and a quiz — designed to build lasting vocabulary through daily habit.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 animate-slide-up" style={{ animationDelay: '0.3s' }}>
            <Link
              to="/register"
              data-testid="hero-get-started-btn"
              className="inline-flex items-center gap-2 bg-[#002FA7] text-white px-8 py-4 font-mono text-sm tracking-widest uppercase hover:bg-[#001F70] transition-all duration-300 hover:-translate-y-0.5"
            >
              Start Learning <ArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              data-testid="hero-login-btn"
              className="inline-flex items-center gap-2 bg-white text-gray-900 border border-gray-300 px-8 py-4 font-mono text-sm tracking-widest uppercase hover:bg-gray-50 transition-all duration-300"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Marquee — editorial ribbon */}
      <div className="border-y border-gray-200 bg-gray-50 py-4 overflow-hidden">
        <Marquee speed={30} gradient={false} className="font-mono text-xs uppercase tracking-widest text-gray-400">
          {SAMPLE_WORDS.map((item, i) => (
            <span key={i} className="mx-8">
              <span className="text-[#002FA7]">{item.word}</span>
              <span className="mx-2 text-gray-300">/</span>
              {item.meaning}
            </span>
          ))}
        </Marquee>
      </div>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-gray-400 mb-3">How it works</p>
        <h2 className="font-heading text-3xl sm:text-4xl text-gray-900 mb-16 tracking-tight">Three simple steps</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: <BookOpen size={28} weight="duotone" className="text-[#002FA7]" />,
              title: 'Word of the Day',
              desc: 'Every day a new word — complete with pronunciation, definitions, and real-world examples.'
            },
            {
              icon: <Brain size={28} weight="duotone" className="text-[#002FA7]" />,
              title: 'Daily Quiz',
              desc: 'Test your knowledge with a multiple-choice quiz. Instant feedback reinforces learning.'
            },
            {
              icon: <ChartLine size={28} weight="duotone" className="text-[#002FA7]" />,
              title: 'Track Progress',
              desc: 'Watch your vocabulary grow. Track streaks, learned words, and quiz accuracy over time.'
            }
          ].map((feature, i) => (
            <div key={i} className="border border-gray-200 p-8 hover:border-[#002FA7] transition-all duration-300 group">
              <div className="mb-4">{feature.icon}</div>
              <h3 className="font-heading text-xl text-gray-900 mb-3 group-hover:text-[#002FA7] transition-colors">{feature.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Dictionary accent image */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#002FA7] mb-4">100+ curated words</p>
            <h2 className="font-heading text-3xl sm:text-4xl text-gray-900 mb-6 tracking-tight">
              Words sourced from the <em>Free Dictionary API</em>
            </h2>
            <p className="text-base text-gray-500 leading-relaxed mb-8">
              Our curated word list features 100 essential vocabulary words — from eloquent to perspicacious — each with authoritative definitions, phonetics, and usage examples.
            </p>
            <Link
              to="/register"
              data-testid="cta-start-btn"
              className="inline-flex items-center gap-2 bg-[#002FA7] text-white px-8 py-4 font-mono text-sm tracking-widest uppercase hover:bg-[#001F70] transition-all duration-300"
            >
              Begin Today <ArrowRight size={16} />
            </Link>
          </div>
          <div className="overflow-hidden">
            <img
              src="https://images.pexels.com/photos/159581/dictionary-reference-book-learning-meaning-159581.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
              alt="Dictionary"
              className="w-full h-64 object-cover grayscale hover:grayscale-0 transition-all duration-700"
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 px-6 py-8 text-center">
        <p className="font-mono text-xs text-gray-400 uppercase tracking-widest">
          Lexis — Word of the Day &copy; {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
}
