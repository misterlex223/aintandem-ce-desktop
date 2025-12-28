/**
 * Component tests for ErrorBoundary
 * Tests error catching, fallback UI, and recovery mechanisms
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorBoundary, withErrorBoundary, useErrorHandler } from '@renderer/components/ErrorBoundary'

// Component that throws an error
const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Test error')
  }
  return <div>No error</div>
}

// Component that throws on click
const ThrowOnClick = () => {
  const handleError = useErrorHandler()
  return (
    <button onClick={() => handleError(new Error('Button error'))}>
      Throw Error
    </button>
  )
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Suppress console.error for cleaner test output
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('error catching', () => {
    it('should render children when there is no error', () => {
      render(
        <ErrorBoundary>
          <div>Child Component</div>
        </ErrorBoundary>
      )

      expect(screen.getByText('Child Component')).toBeInTheDocument()
    })

    it('should catch errors and render fallback UI', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
      expect(screen.getByText(/An error occurred while rendering/)).toBeInTheDocument()
    })

    it('should render custom fallback when provided', () => {
      const customFallback = <div>Custom Error UI</div>

      render(
        <ErrorBoundary fallback={customFallback}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Custom Error UI')).toBeInTheDocument()
      expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument()
    })

    it('should call onError callback when error occurs', () => {
      const onError = vi.fn()

      render(
        <ErrorBoundary onError={onError}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(onError).toHaveBeenCalledTimes(1)
      expect(onError).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          componentStack: expect.stringContaining('ThrowError')
        })
      )
    })

    it('should log error to console', () => {
      const consoleSpy = vi.spyOn(console, 'error')

      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error Boundary caught an error:',
        expect.any(Error),
        expect.any(Object)
      )
    })
  })

  describe('error details', () => {
    it('should not show error details by default', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.queryByText('Error Details')).not.toBeInTheDocument()
    })

    it('should show error details when showDetails is true', () => {
      render(
        <ErrorBoundary showDetails={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Error Details')).toBeInTheDocument()
      expect(screen.getByText(/Test error/)).toBeInTheDocument()
    })

    it('should display component stack when showDetails is true', () => {
      render(
        <ErrorBoundary showDetails={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      const errorDetails = screen.getByText('Error Details').closest('details')
      expect(errorDetails).toBeInTheDocument()

      const stackText = errorDetails?.textContent || ''
      expect(stackText).toContain('componentStack')
    })
  })

  describe('recovery', () => {
    it('should reset error state when Try Again is clicked', async () => {
      const user = userEvent.setup()

      const { rerender } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()

      const tryAgainButton = screen.getByText('Try Again')
      await user.click(tryAgainButton)

      // Rerender with non-throwing component
      rerender(
        <ErrorBoundary>
          <ThrowError shouldThrow={false} />
        </ErrorBoundary>
      )

      expect(screen.getByText('No error')).toBeInTheDocument()
      expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument()
    })

    it('should reload page when Reload Page is clicked', async () => {
      const user = userEvent.setup()

      // Mock window.location.reload
      const reloadSpy = vi.fn()
      Object.defineProperty(window, 'location', {
        value: { reload: reloadSpy },
        writable: true
      })

      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      const reloadButton = screen.getByText('Reload Page')
      await user.click(reloadButton)

      expect(reloadSpy).toHaveBeenCalledTimes(1)
    })
  })

  describe('error handling integration', () => {
    it('should work with useErrorHandler hook', async () => {
      const user = userEvent.setup()

      render(
        <ErrorBoundary>
          <ThrowOnClick />
        </ErrorBoundary>
      )

      const button = screen.getByText('Throw Error')
      await user.click(button)

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    })

    it('should catch errors from deeply nested components', () => {
      const NestedComponent = ({ shouldThrow }: { shouldThrow: boolean }) => {
        if (shouldThrow) {
          throw new Error('Nested error')
        }
        return <div>Nested Component</div>
      }

      const ParentComponent = ({ shouldThrow }: { shouldThrow: boolean }) => {
        return (
          <div>
            <div>
              <NestedComponent shouldThrow={shouldThrow} />
            </div>
          </div>
        )
      }

      render(
        <ErrorBoundary>
          <ParentComponent shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
      expect(screen.getByText(/Nested error/)).toBeInTheDocument()
    })
  })

  describe('styling and layout', () => {
    it('should apply default styles to error UI', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      const errorContainer = screen.getByText('Something went wrong').parentElement
      expect(errorContainer).toHaveStyle({
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      })
    })

    it('should render both action buttons', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Try Again')).toBeInTheDocument()
      expect(screen.getByText('Reload Page')).toBeInTheDocument()
    })
  })
})

describe('withErrorBoundary HOC', () => {
  it('should wrap component with error boundary', () => {
    const TestComponent = () => <div>Test Component</div>
    const WrappedComponent = withErrorBoundary(TestComponent)

    render(<WrappedComponent />)

    expect(screen.getByText('Test Component')).toBeInTheDocument()
  })

  it('should pass error boundary props to wrapper', () => {
    const TestComponent = () => <div>Test Component</div>
    const customFallback = <div>Custom Fallback</div>
    const WrappedComponent = withErrorBoundary(TestComponent, {
      fallback: customFallback
    })

    const ThrowComponent = () => {
      throw new Error('Test')
    }

    // Replace with throwing component
    const WrappedThrowing = withErrorBoundary(ThrowComponent, {
      fallback: customFallback
    })

    render(<WrappedThrowing />)

    expect(screen.getByText('Custom Fallback')).toBeInTheDocument()
  })

  it('should set correct display name', () => {
    const TestComponent = () => <div>Test</div>
    const WrappedComponent = withErrorBoundary(TestComponent)

    expect(WrappedComponent.displayName).toBe('withErrorBoundary(TestComponent)')
  })
})

describe('useErrorHandler hook', () => {
  it('should return a function that throws errors', () => {
    const handleError = useErrorHandler()

    expect(() => handleError(new Error('Test error'))).toThrow('Test error')
  })

  it('should work with ErrorBoundary', async () => {
    const user = userEvent.setup()

    render(
      <ErrorBoundary>
        <ThrowOnClick />
      </ErrorBoundary>
    )

    const button = screen.getByText('Throw Error')
    await user.click(button)

    expect(screen.getByText('Something went wrong')).toBeInTheDocument()
  })
})

describe('ErrorBoundary edge cases', () => {
  it('should handle multiple errors correctly', () => {
    const onError = vi.fn()

    const { rerender } = render(
      <ErrorBoundary onError={onError}>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    )

    expect(onError).toHaveBeenCalledTimes(1)

    // Trigger another error
    rerender(
      <ErrorBoundary onError={onError}>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    )

    // Should still only have one error call (state doesn't change)
    expect(onError).toHaveBeenCalledTimes(1)
  })

  it('should recover from error after reset', async () => {
    const user = userEvent.setup()

    const { rerender } = render(
      <ErrorBoundary>
        <ThrowError shouldThrow={true} />
      </ErrorBoundary>
    )

    expect(screen.getByText('Something went wrong')).toBeInTheDocument()

    // Click reset
    await user.click(screen.getByText('Try Again'))

    // Rerender with working component
    rerender(
      <ErrorBoundary>
        <div>Working Component</div>
      </ErrorBoundary>
    )

    expect(screen.getByText('Working Component')).toBeInTheDocument()
  })

  it('should handle asynchronous errors in event handlers', async () => {
    const user = userEvent.setup()

    const AsyncErrorComponent = () => {
      const handleError = useErrorHandler()

      const handleClick = async () => {
        await Promise.resolve()
        handleError(new Error('Async error'))
      }

      return <button onClick={handleClick}>Throw Async Error</button>
    }

    render(
      <ErrorBoundary>
        <AsyncErrorComponent />
      </ErrorBoundary>
    )

    const button = screen.getByText('Throw Async Error')
    await user.click(button)

    await waitFor(() => {
      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    })
  })
})
