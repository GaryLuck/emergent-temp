import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import Header from '../components/Header';
import { CheckCircle, ArrowRight, Lightning, Books, SealCheck } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [wordData, setWordData] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [activeTab, setActiveTab] = useState('definitions');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [wordRes, statsRes] = await Promise.all([
        axios.get(`${API}/api/words/today`, { withCredentials: true }),
        axios.get(`${API}/api/progress/stats`, { withCredentials: true })
      ]);
      setWordData(wordRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkLearned() {
    if (!wordData || wordData.is_learned || marking) return;
    setMarking(true);
    try {
      await axios.post(`${API}/api/progress/learn`, { word: wordData.word }, { withCredentials: true });
      setWordData(prev => ({ ...prev, is_learned: true }));
      setStats(prev => ({ ...prev, learned_count: (prev?.learned_count || 0) + 1 }));
    } catch (err) {
      console.error(err);
    } finally {
      setMarking(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="flex items-center justify-center h-96">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gray-400 animate-pulse">Loading today's word...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" data-testid="dashboard">
      <Header />
      <main className="max-w-5xl mx-auto px-6 py-10">

        {/* Welcome + date */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gray-400 mb-1">Good day,</p>
            <h1 className="font-heading text-4xl text-gray-900 animate-fade-in">{user?.name}</h1>
          </div>
          <p className="font-mono text-xs text-gray-400 uppercase tracking-wider mt-2 sm:mt-0">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { label: 'Day Streak', value: stats?.current_streak ?? 0, icon: <Lightning size={16} weight="duotone" className="text-[#002FA7]" /> },
            { label: 'Words Learned', value: stats?.learned_count ?? 0, icon: <Books size={16} weight="duotone" className="text-[#002FA7]" /> },
            { label: 'Accuracy', value: `${stats?.accuracy ?? 0}%`, icon: <SealCheck size={16} weight="duotone" className="text-[#002FA7]" /> },
          ].map((stat, i) => (
            <div key={i} className="bg-white border border-gray-200 p-5 animate-slide-up" style={{ animationDelay: `${i * 0.05}s` }} data-testid={`stat-${stat.label.toLowerCase().replace(/ /g, '-')}`}>
              <div className="flex items-center gap-1.5 mb-2">
                {stat.icon}
                <p className="font-mono text-xs uppercase tracking-[0.15em] text-gray-400">{stat.label}</p>
              </div>
              <p className="font-heading text-4xl text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Word of the Day Card */}
        <div className="bg-white border border-gray-200 animate-slide-up" style={{ animationDelay: '0.15s' }}>
          {/* Card Header */}
          <div className="border-b border-gray-100 px-8 py-4 flex items-center justify-between">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gray-400">Word of the Day</p>
            <p className="font-mono text-xs text-gray-300">{wordData?.date}</p>
          </div>

          {/* Word + Phonetic */}
          <div className="px-8 pt-8 pb-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-heading text-6xl md:text-7xl text-gray-900 leading-none mb-2" data-testid="word-of-day">
                  {wordData?.word}
                </h2>
                {wordData?.phonetic && (
                  <p className="font-mono text-sm text-gray-400">{wordData.phonetic}</p>
                )}
              </div>
              {wordData?.is_learned && (
                <span className="flex items-center gap-1.5 text-xs font-mono text-green-600 bg-green-50 border border-green-200 px-3 py-1.5" data-testid="learned-badge">
                  <CheckCircle size={12} weight="fill" /> Learned
                </span>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-100 px-8 flex gap-1">
            {['definitions', 'synonyms'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                data-testid={`tab-${tab}`}
                className={`font-mono text-xs uppercase tracking-widest px-4 py-3 border-b-2 transition-all ${
                  activeTab === tab
                    ? 'border-[#002FA7] text-[#002FA7]'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="px-8 py-6">
            {activeTab === 'definitions' && (
              <div className="space-y-5">
                {wordData?.definitions?.map((def, i) => (
                  <div key={i} className="border-l-2 border-[#002FA7] pl-4">
                    {def.partOfSpeech && (
                      <span className="inline-block font-mono text-xs uppercase tracking-wider text-[#002FA7] bg-blue-50 px-2 py-0.5 mb-2">
                        {def.partOfSpeech}
                      </span>
                    )}
                    <p className="text-gray-700 leading-relaxed">{def.definition}</p>
                    {def.example && (
                      <p className="text-sm text-gray-400 italic mt-2">"{def.example}"</p>
                    )}
                  </div>
                ))}
                {(!wordData?.definitions || wordData.definitions.length === 0) && wordData?.definition && (
                  <div className="border-l-2 border-[#002FA7] pl-4">
                    <p className="text-gray-700 leading-relaxed">{wordData.definition}</p>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'synonyms' && (
              <div>
                {wordData?.synonyms?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {wordData.synonyms.map((syn, i) => (
                      <span key={i} className="px-3 py-1.5 bg-gray-50 border border-gray-200 text-xs font-mono uppercase tracking-wider text-gray-600 hover:border-[#002FA7] hover:text-[#002FA7] transition-all cursor-default">
                        {syn}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 font-mono">No synonyms available for this word.</p>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="px-8 py-5 border-t border-gray-100 flex flex-wrap gap-3">
            {!wordData?.is_learned && (
              <button
                onClick={handleMarkLearned}
                disabled={marking}
                data-testid="mark-learned-btn"
                className="flex items-center gap-2 bg-[#002FA7] text-white px-6 py-2.5 font-mono text-xs tracking-widest uppercase hover:bg-[#001F70] transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-50"
              >
                {marking ? 'Marking...' : <><CheckCircle size={14} /> Mark as Learned</>}
              </button>
            )}
            {!wordData?.quiz_completed ? (
              <button
                onClick={() => navigate('/quiz')}
                data-testid="take-quiz-btn"
                className="flex items-center gap-2 bg-white text-gray-900 border border-gray-300 px-6 py-2.5 font-mono text-xs tracking-widest uppercase hover:bg-gray-50 hover:border-gray-900 transition-all duration-300"
              >
                Take Quiz <ArrowRight size={14} />
              </button>
            ) : (
              <span className="flex items-center gap-2 text-green-600 font-mono text-xs bg-green-50 border border-green-200 px-4 py-2.5" data-testid="quiz-done-badge">
                <CheckCircle size={14} weight="fill" /> Quiz Done Today
              </span>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}
