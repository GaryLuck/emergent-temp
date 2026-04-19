import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Header from '../components/Header';
import { CheckCircle, XCircle, Trophy, Fire, Target, Books } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function Progress() {
  const [stats, setStats] = useState(null);
  const [words, setWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [statsRes, wordsRes] = await Promise.all([
        axios.get(`${API}/api/progress/stats`, { withCredentials: true }),
        axios.get(`${API}/api/progress/learned`, { withCredentials: true })
      ]);
      setStats(statsRes.data);
      setWords(wordsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const filteredWords = words.filter(w => {
    if (filter === 'learned') return w.learned;
    if (filter === 'attempted') return w.quiz_attempts > 0;
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="flex items-center justify-center h-96">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gray-400 animate-pulse">Loading progress...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" data-testid="progress-page">
      <Header />
      <main className="max-w-5xl mx-auto px-6 py-10">

        <div className="mb-10">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gray-400 mb-1">My Progress</p>
          <h1 className="font-heading text-4xl text-gray-900 animate-fade-in">Vocabulary Journey</h1>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          {[
            { label: 'Words Learned', value: stats?.learned_count ?? 0, icon: <Books size={18} weight="duotone" className="text-[#002FA7]" /> },
            { label: 'Quizzes Taken', value: stats?.total_quizzes ?? 0, icon: <Target size={18} weight="duotone" className="text-[#002FA7]" /> },
            { label: 'Accuracy', value: `${stats?.accuracy ?? 0}%`, icon: <Trophy size={18} weight="duotone" className="text-[#002FA7]" /> },
            { label: 'Best Streak', value: stats?.longest_streak ?? 0, icon: <Fire size={18} weight="duotone" className="text-[#002FA7]" /> },
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-white border border-gray-200 p-5 animate-slide-up"
              style={{ animationDelay: `${i * 0.05}s` }}
              data-testid={`progress-stat-${stat.label.toLowerCase().replace(/ /g, '-')}`}
            >
              <div className="flex items-center gap-1.5 mb-2">
                {stat.icon}
                <p className="font-mono text-xs uppercase tracking-[0.15em] text-gray-400">{stat.label}</p>
              </div>
              <p className="font-heading text-4xl text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Word History */}
        <div className="bg-white border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-gray-600">Word History</h2>
            <div className="flex gap-1">
              {['all', 'learned', 'attempted'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  data-testid={`filter-${f}-btn`}
                  className={`font-mono text-xs uppercase tracking-widest px-3 py-1.5 transition-all ${
                    filter === f
                      ? 'bg-[#002FA7] text-white'
                      : 'text-gray-400 hover:text-gray-700 border border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredWords.length === 0 ? (
            <div className="p-16 text-center">
              <Books size={36} weight="duotone" className="text-gray-200 mx-auto mb-4" />
              <p className="font-mono text-xs uppercase tracking-widest text-gray-400 mb-1">No words yet</p>
              <p className="text-sm text-gray-400">Start by taking today's quiz or marking a word as learned!</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredWords.map((word, i) => (
                <div
                  key={i}
                  className="px-6 py-5 flex items-start gap-4"
                  data-testid={`word-item-${i}`}
                >
                  <div className="flex-shrink-0 mt-1">
                    {word.learned
                      ? <CheckCircle size={18} weight="fill" className="text-green-500" />
                      : <XCircle size={18} weight="regular" className="text-gray-300" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-heading text-xl text-gray-900">{word.word}</h3>
                      {word.learned && (
                        <span className="text-xs font-mono text-green-600 bg-green-50 border border-green-200 px-2 py-0.5">
                          Learned
                        </span>
                      )}
                    </div>
                    {word.definition && (
                      <p className="text-sm text-gray-500 leading-relaxed line-clamp-2">{word.definition}</p>
                    )}
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <p className="font-mono text-xs text-gray-400">{word.quiz_correct}/{word.quiz_attempts}</p>
                    <p className="font-mono text-xs text-gray-300 mt-0.5">correct</p>
                    {word.learned_date && (
                      <p className="font-mono text-xs text-gray-200 mt-1">{word.learned_date}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
