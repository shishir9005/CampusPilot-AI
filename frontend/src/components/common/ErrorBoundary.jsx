import { Component } from 'react';
import { GlassButton, GlassCard } from '../glass';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <GlassCard className="max-w-md w-full text-center">
            <h2 className="text-page-title" style={{ color: 'var(--text-primary)' }}>
              Something went wrong
            </h2>
            <p className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
              {this.state.message}
            </p>
            <div className="mt-5">
              <GlassButton onClick={() => window.location.reload()}>Reload page</GlassButton>
            </div>
          </GlassCard>
        </div>
      );
    }
    return this.props.children;
  }
}
