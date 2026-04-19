import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/Header';
import { CheckCircle, XCircle, ArrowRight, ArrowLeft } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function Quiz() {
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchQuiz();
  }, []);

  async function fetchQuiz() {
    try {
      const { data } = await axios.get(`${API}/api/quiz/today`, { withCredentials: true });
      setQuiz(data);
      if (data.completed) {
        setSelected(data.selected_definition);
        const correctDef = data.options?.find(o => o.is_correct)?.definition;
        setResult({ correct: data.correct, correct_definition: correctDef, selected_definition: data.selected_definition });
      }
    } catch (err) {
      setError('Could not load quiz. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!selected || submitting) return;
    setSubmitting(true);
    try {
      const { data } = await axios.post(`${API}/api/quiz/submit`, {
        word: quiz.word,
        selected_definition: selected
      }, { withCredentials: true });
      setResult(data);
      setQuiz(prev => ({ ...prev, completed: true }));
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  }

  function getOptionClass(opt) {
    const base = 'w-full text-left p-4 border transition-all duration-200 ';
    if (!result) {
      return base + (selected === opt.definition
        ? 'border-[#002FA7] bg-blue-50'
        : 'border-gray-200 hover:border-[#002FA7] hover:bg-gray-50 cursor-pointer');
    }
    if (opt.is_correct) return base + 'border-green-500 bg-green-50';
    if (selected === opt.definition && !opt.is_correct) return base + 'border-red-400 bg-red-50';
    return base + 'border-gray-100 opacity-50';
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="flex items-center justify-center h-96">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gray-400 animate-pulse">Preparing quiz...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <p className="font-mono text-sm text-red-500 mb-4">{error}</p>
            <button onClick={fetchQuiz} className="font-mono text-xs uppercase tracking-widest text-[#002FA7] hover:underline">
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" data-testid="quiz-page">
      <Header />
      <main className="max-w-3xl mx-auto px-6 py-10">

        {/* Back */}
        <button
          onClick={() => navigate('/dashboard')}
          data-testid="quiz-back-btn"
          className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-gray-400 hover:text-gray-700 mb-8 transition-all"
        >
          <ArrowLeft size={14} /> Dashboard
        </button>

        {/* Title */}
        <div className="mb-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gray-400 mb-1">Daily Quiz</p>
          <h1 className="font-heading text-3xl text-gray-900">
            {result
              ? result.correct ? 'Correct!' : 'Not quite right'
              : 'What does this word mean?'}
          </h1>
        </div>

        {/* Word Card */}
        <div className="bg-white border border-gray-200 p-8 mb-6 animate-slide-up">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gray-400 mb-3">Today's Word</p>
          <h2 className="font-heading text-6xl text-gray-900 leading-none" data-testid="quiz-word">{quiz?.word}</h2>
          {result && (
            <div className={`flex items-center gap-2 mt-4 font-mono text-sm ${result.correct ? 'text-green-600' : 'text-red-500'}`}>
              {result.correct
                ? <><CheckCircle size={16} weight="fill" /> Excellent — you got it right!</>
                : <><XCircle size={16} weight="fill" /> Better luck tomorrow!</>}
            </div>
          )}
        </div>

        {/* Options */}
        <div className="space-y-3 mb-8">
          {quiz?.options?.map((opt, i) => (
            <button
              key={i}
              onClick={() => !result && setSelected(opt.definition)}
              className={getOptionClass(opt)}
              disabled={!!result}
              data-testid={`quiz-option-${i}`}
            >
              <div className="flex items-start gap-3">
                <span className="font-mono text-xs uppercase text-gray-400 mt-0.5 w-5 flex-shrink-0">
                  {String.fromCharCode(65 + i)}.
                </span>
                <span className="text-gray-700 text-sm leading-relaxed flex-1">{opt.definition}</span>
                {result && opt.is_correct && (
                  <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" weight="fill" />
                )}
                {result && selected === opt.definition && !opt.is_correct && (
                  <XCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" weight="fill" />
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Submit / Result actions */}
        {!result ? (
          <button
            onClick={handleSubmit}
            disabled={!selected || submitting}
            data-testid="submit-quiz-btn"
            className="bg-[#002FA7] text-white px-8 py-3 font-mono text-sm tracking-widest uppercase hover:bg-[#001F70] transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? 'Checking...' : 'Submit Answer'}
          </button>
        ) : (
          <div className="space-y-4">
            <div className={`border p-5 ${result.correct ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
              <p className={`font-mono text-xs uppercase tracking-wider mb-2 ${result.correct ? 'text-green-700' : 'text-amber-700'}`}>
                {result.correct ? 'Correct Definition' : 'The Correct Definition Was'}
              </p>
              <p className={`text-sm leading-relaxed ${result.correct ? 'text-green-800' : 'text-amber-800'}`} data-testid="correct-definition">
                {result.correct_definition}
              </p>
            </div>
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={() => navigate('/dashboard')}
                data-testid="back-to-dashboard-btn"
                className="flex items-center gap-2 bg-[#002FA7] text-white px-6 py-2.5 font-mono text-xs tracking-widest uppercase hover:bg-[#001F70] transition-all"
              >
                Back to Dashboard <ArrowRight size={14} />
              </button>
              <button
                onClick={() => navigate('/progress')}
                data-testid="view-progress-btn"
                className="flex items-center gap-2 bg-white text-gray-700 border border-gray-300 px-6 py-2.5 font-mono text-xs tracking-widest uppercase hover:bg-gray-50 transition-all"
              >
                View Progress
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
