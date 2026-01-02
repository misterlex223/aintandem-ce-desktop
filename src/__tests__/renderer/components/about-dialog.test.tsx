/**
 * Component tests for AboutDialog
 * Tests dialog rendering, user interactions, and info display
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AboutDialog from '@renderer/components/AboutDialog'

// Mock window.kai.app
const mockGetInfo = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()

  // Setup window.kai mock with default resolved promise
  mockGetInfo.mockResolvedValue({
    name: 'AInTandem Desktop',
    version: '0.5.0',
    description: 'Your local AI sandbox for safe, collaborative building',
    author: 'AInTandem Team',
    license: 'AGPLv3',
    homepage: 'https://github.com/aintandem/kai-desktop',
    repository: 'https://github.com/aintandem/kai-desktop'
  })

  global.window.kai = {
    app: {
      getInfo: mockGetInfo
    }
  } as any
})

describe('AboutDialog', () => {
  describe('rendering', () => {
    it('should not render when isOpen is false', () => {
      render(<AboutDialog isOpen={false} onClose={vi.fn()} />)

      expect(screen.queryByText('AInTandem Desktop')).not.toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('should render dialog when isOpen is true', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
      })
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })

    it('should display fallback info when window.kai is not available', async () => {
      // @ts-ignore - remove window.kai
      delete global.window.kai

      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
        expect(screen.getByText('0.5.0')).toBeInTheDocument()
        expect(screen.getByText('AInTandem Team')).toBeInTheDocument()
      })
    })

    it('should fetch and display app info from main process', async () => {
      const mockInfo = {
        name: 'Test App',
        version: '1.0.0',
        description: 'Test Description',
        author: 'Test Author',
        license: 'MIT',
        homepage: 'https://test.com',
        repository: 'https://github.com/test/repo'
      }

      mockGetInfo.mockResolvedValue(mockInfo)

      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        expect(screen.getByText('Test App')).toBeInTheDocument()
        expect(screen.getByText('1.0.0')).toBeInTheDocument()
        expect(screen.getByText('Test Author')).toBeInTheDocument()
        expect(screen.getByText('MIT')).toBeInTheDocument()
      })
    })

    it('should handle error when fetching app info', async () => {
      mockGetInfo.mockRejectedValue(new Error('Failed to fetch'))

      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        // Should display fallback values
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
        expect(screen.getByText('0.5.0')).toBeInTheDocument()
      })
    })
  })

  describe('app info display', () => {
    it('should display version information', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const versionLabel = screen.getByText('Version:')
        const versionValue = screen.getByText('0.5.0')

        expect(versionLabel).toBeInTheDocument()
        expect(versionValue).toBeInTheDocument()
        expect(versionLabel.nextElementSibling).toBe(versionValue)
      })
    })

    it('should display author information', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        expect(screen.getByText('Author:')).toBeInTheDocument()
        expect(screen.getByText('AInTandem Team')).toBeInTheDocument()
      })
    })

    it('should display license information', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        expect(screen.getByText('License:')).toBeInTheDocument()
        expect(screen.getByText('AGPLv3')).toBeInTheDocument()
      })
    })

    it('should display description', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        expect(screen.getByText(/Your local AI sandbox/)).toBeInTheDocument()
      })
    })

    it('should display homepage link', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const homepageLink = screen.getByText('Homepage')
        expect(homepageLink).toBeInTheDocument()
        expect(homepageLink).toHaveAttribute('href', 'https://github.com/aintandem/kai-desktop')
        expect(homepageLink).toHaveAttribute('target', '_blank')
        expect(homepageLink).toHaveAttribute('rel', 'noopener noreferrer')
      })
    })

    it('should display repository link', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const repositoryLink = screen.getByText('Repository')
        expect(repositoryLink).toBeInTheDocument()
        expect(repositoryLink).toHaveAttribute('href', 'https://github.com/aintandem/kai-desktop')
        expect(repositoryLink).toHaveAttribute('target', '_blank')
      })
    })
  })

  describe('user interactions', () => {
    it('should call onClose when close button (×) is clicked', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()

      render(<AboutDialog isOpen={true} onClose={onClose} />)

      await waitFor(() => {
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
      })

      const closeButton = screen.getByText('×')
      await user.click(closeButton)

      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('should call onClose when OK button is clicked', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()

      render(<AboutDialog isOpen={true} onClose={onClose} />)

      await waitFor(() => {
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
      })

      const okButton = screen.getByText('OK')
      await user.click(okButton)

      expect(onClose).toHaveBeenCalledTimes(1)
    })

    it('should call onClose when overlay is clicked', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()

      render(<AboutDialog isOpen={true} onClose={onClose} />)

      await waitFor(() => {
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
      })

      // Click on the overlay (not the dialog)
      const overlay = screen.getByRole('dialog').parentElement
      if (overlay) {
        await user.click(overlay)
        expect(onClose).toHaveBeenCalledTimes(1)
      }
    })

    it('should not call onClose when dialog content is clicked', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()

      render(<AboutDialog isOpen={true} onClose={onClose} />)

      await waitFor(() => {
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
      })

      // Click on the dialog itself
      const dialog = screen.getByRole('dialog')
      await user.click(dialog)

      expect(onClose).not.toHaveBeenCalled()
    })

    it('should stop propagation on dialog click', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()

      render(<AboutDialog isOpen={true} onClose={onClose} />)

      await waitFor(() => {
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
      })

      // Click on the dialog header
      const header = screen.getByText('AInTandem Desktop').closest('div')
      if (header) {
        await user.click(header)
      }

      expect(onClose).not.toHaveBeenCalled()
    })
  })

  describe('styling and layout', () => {
    it('should apply overlay styles', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const overlay = screen.getByRole('dialog').parentElement
        expect(overlay).toHaveStyle({
          position: 'fixed',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: '1000'
        })
      })
    })

    it('should apply dialog styles', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const dialog = screen.getByRole('dialog')
        expect(dialog).toHaveStyle({
          backgroundColor: 'rgb(255, 255, 255)',
          borderRadius: '8px',
          width: '450px',
          boxShadow: expect.stringContaining('0 4px 6px')
        })
      })
    })

    it('should have correct link styles', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const homepageLink = screen.getByText('Homepage')
        expect(homepageLink).toHaveStyle({
          color: '#667eea',
          textDecoration: 'none'
        })
      })
    })
  })

  describe('accessibility', () => {
    it('should have correct heading hierarchy', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const heading = screen.getByText('AInTandem Desktop')
        expect(heading.tagName).toBe('H2')
      })
    })

    it('should have clickable close button with proper cursor', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const closeButton = screen.getByText('×')
        expect(closeButton.tagName).toBe('BUTTON')
        expect(closeButton).toHaveStyle({ cursor: 'pointer' })
      })
    })

    it('should have clickable OK button', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const okButton = screen.getByText('OK')
        expect(okButton.tagName).toBe('BUTTON')
        expect(okButton).toHaveStyle({ cursor: 'pointer' })
      })
    })

    it('should have external link indicators', async () => {
      render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      await waitFor(() => {
        const links = screen.getAllByRole('link')
        links.forEach(link => {
          expect(link).toHaveAttribute('target', '_blank')
          expect(link).toHaveAttribute('rel', 'noopener noreferrer')
        })
      })
    })
  })

  describe('edge cases', () => {
    it('should handle rapid open/close cycles', async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()

      const { rerender } = render(<AboutDialog isOpen={true} onClose={onClose} />)

      await waitFor(() => {
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
      })

      // Close
      rerender(<AboutDialog isOpen={false} onClose={onClose} />)
      expect(screen.queryByText('AInTandem Desktop')).not.toBeInTheDocument()

      // Open again
      rerender(<AboutDialog isOpen={true} onClose={onClose} />)

      await waitFor(() => {
        expect(screen.getByText('AInTandem Desktop')).toBeInTheDocument()
      })
    })

    it('should only fetch info once on mount', async () => {
      mockGetInfo.mockResolvedValue({
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
        author: 'Test',
        license: 'MIT',
        homepage: 'https://test.com',
        repository: 'https://github.com/test'
      })

      const { rerender } = render(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      // Wait for initial fetch
      await waitFor(() => {
        expect(mockGetInfo).toHaveBeenCalledTimes(1)
      })

      // Re-render should not trigger another fetch
      rerender(<AboutDialog isOpen={true} onClose={vi.fn()} />)

      // Still only called once
      expect(mockGetInfo).toHaveBeenCalledTimes(1)
    })
  })
})
