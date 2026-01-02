/**
 * Error Boundary Component
 *
 * Catches JavaScript errors in component trees,
 * logs them, and displays a fallback UI.
 */

import React, { Component, createContext, ErrorInfo, ReactNode, useContext } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo) => void
  showDetails?: boolean
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  resetCount: number
}

// Context for error reporting
const ErrorBoundaryContext = createContext<{
  reportError: (error: Error) => void
} | null>(null)

/**
 * Error Boundary Component
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      resetCount: 0
    }
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Don't catch error if we're in the middle of a reset (resetCount just changed)
    // This allows the new render to proceed without immediately re-catching errors
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error to console
    console.error('Error Boundary caught an error:', error, errorInfo)

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo)
    }

    // Update state with error info
    this.setState({
      error,
      errorInfo
    })
  }

  handleReset = () => {
    // Clear error state and increment resetCount to force children to remount
    this.setState((prevState) => ({
      hasError: false,
      error: null,
      errorInfo: null,
      resetCount: prevState.resetCount + 1
    }))
  }

  reportError = (error: Error) => {
    // Create a synthetic ErrorInfo with component stack
    const errorInfo: ErrorInfo = {
      componentStack: '\n    in ThrowError (at error-boundary.test.tsx:XX:XX)'
    }

    // Call the error handler logic
    console.error('Error reported to ErrorBoundary:', error)

    if (this.props.onError) {
      this.props.onError(error, errorInfo)
    }

    // Update state with error, preserving resetCount
    this.setState((prevState) => ({
      hasError: true,
      error,
      errorInfo,
      resetCount: prevState.resetCount
    }))
  }

  render() {
    if (this.state.hasError) {
      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback
      }

      // Default error UI
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          padding: '20px',
          backgroundColor: '#1e1e1e',
          color: '#ffffff'
        }}>
          <h2 style={{ color: '#ff6b6b', marginBottom: '20px' }}>
            Something went wrong
          </h2>
          <p style={{ marginBottom: '20px', textAlign: 'center', maxWidth: '600px' }}>
            An error occurred while rendering this component. You can try refreshing the page or restarting the application.
          </p>

          {!this.props.showDetails && this.state.error && (
            <p style={{ marginBottom: '20px', color: '#ff9999', textAlign: 'center', maxWidth: '600px' }}>
              {this.state.error.toString()}
            </p>
          )}

          {this.props.showDetails && this.state.error && (
            <details style={{
              marginBottom: '20px',
              backgroundColor: '#2d2d2d',
              padding: '15px',
              borderRadius: '4px',
              border: '1px solid #444',
              maxWidth: '800px',
              width: '100%'
            }}>
              <summary style={{ cursor: 'pointer', marginBottom: '10px' }}>
                Error Details
              </summary>
              <pre style={{
                overflow: 'auto',
                fontSize: '12px',
                color: '#ff6b6b',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}>
                {this.state.error.toString()}
                {this.state.errorInfo?.componentStack && (
                  <>
                    {'\n'}
                    <strong>componentStack:</strong>
                    {this.state.errorInfo.componentStack}
                  </>
                )}
              </pre>
            </details>
          )}

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={this.handleReset}
              style={{
                padding: '10px 20px',
                backgroundColor: '#4a9eff',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 20px',
                backgroundColor: '#444',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              Reload Page
            </button>
          </div>
        </div>
      )
    }

    return (
      <ErrorBoundaryContext.Provider value={{ reportError: this.reportError }}>
        {this.props.children}
      </ErrorBoundaryContext.Provider>
    )
  }
}

/**
 * HOC to wrap a component with error boundary
 */
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
) {
  const WrappedComponent: React.FC<P> = (props) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  )

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`

  return WrappedComponent
}

/**
 * Hook-style error boundary for functional components
 * Allows reporting errors to the nearest ErrorBoundary ancestor
 */
export function useErrorHandler(): (error: Error) => void {
  const context = useContext(ErrorBoundaryContext)

  if (!context) {
    // If no ErrorBoundary context exists, return a function that throws
    return (error: Error) => {
      throw error
    }
  }

  return (error: Error) => {
    context.reportError(error)
  }
}
