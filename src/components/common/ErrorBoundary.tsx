import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('BellaSkin UI Error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="container py-5">
          <div className="bella-card p-4 p-md-5 text-center mx-auto" style={{ maxWidth: 560 }}>
            <i className="bi bi-exclamation-triangle-fill fs-1 text-terracotta d-block mb-3" />
            <h2 className="h4 fw-bold mb-2">Ocurrió un error inesperado</h2>
            <p className="small text-cocoa mb-3">{this.state.error.message}</p>
            <button
              type="button"
              className="btn btn-terracotta"
              onClick={() => window.location.reload()}
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
