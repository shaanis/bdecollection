import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('ECHONIX ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-xl text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-extrabold text-slate-900">Something went wrong</h1>
          <p className="mt-1.5 text-xs text-slate-500 break-words">
            {this.state.message}
          </p>
          <button
            onClick={this.handleReload}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b192c] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#132946] cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" /> Reload Application
          </button>
        </div>
      </div>
    );
  }
}
