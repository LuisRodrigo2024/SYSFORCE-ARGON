import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="page">
          <section className="op-panel" role="alert">
            <div className="panel-heading">
              <div>
                <h1>ARGON tuvo un problema al mostrar esta pantalla</h1>
                <p>
                  Se produjo un error inesperado al mostrar la pantalla. Recarga ARGON para iniciar
                  la aplicación de nuevo y volver a consultar los servicios.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="button button-primary"
              onClick={() => window.location.reload()}
            >
              Recargar ARGON
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
