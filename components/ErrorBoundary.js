'use client';

import { Component } from 'react';
import { ArrowClockwise } from './ui/icons';
import { MaxAvatar } from './Max';

// Without this, any uncaught error unmounts the whole React tree and leaves
// a blank screen with no explanation.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('App crashed:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center px-4">
          <div className="w-full max-w-sm card p-6 text-center space-y-4">
            <div className="flex justify-center"><MaxAvatar size={96} /></div>
            <h1 className="h-display text-[22px]">Что-то сломалось</h1>
            <p className="text-[15px] text-sub">Перезагрузи страницу — прогресс сохранён.</p>
            {this.state.error?.message && (
              <p className="text-[11px] text-sub font-mono break-all bg-mist rounded-xl px-3 py-2">{this.state.error.message}</p>
            )}
            <button onClick={() => window.location.reload()} className="btn btn-primary w-full"><ArrowClockwise size={18} weight="bold" /> Перезагрузить</button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
