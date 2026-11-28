import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('[LearnNova] App Error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', minHeight: '100vh', fontFamily: 'Inter, sans-serif',
          background: 'linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)',
          padding: '2rem', textAlign: 'center'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📚</div>
          <h1 style={{ color: '#ffffff', fontSize: '2.5rem', fontWeight: '700', marginBottom: '0.5rem' }}>
            LearnNova
          </h1>
          <p style={{ color: '#93c5fd', fontSize: '1.1rem', marginBottom: '2rem' }}>
            Something went wrong. Please refresh to try again.
          </p>
          <button
            onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
            style={{
              background: '#ffffff', color: '#1e3a5f', border: 'none',
              padding: '0.875rem 2.5rem', borderRadius: '50px', fontSize: '1rem',
              fontWeight: '600', cursor: 'pointer', boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
            }}
          >
            🔄 Refresh Page
          </button>
          {this.state.error && (
            <details style={{ marginTop: '1.5rem', color: '#93c5fd', fontSize: '0.8rem', maxWidth: '500px' }}>
              <summary style={{ cursor: 'pointer' }}>Error details</summary>
              <pre style={{ marginTop: '0.5rem', textAlign: 'left', overflowX: 'auto' }}>
                {this.state.error.toString()}
              </pre>
            </details>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
