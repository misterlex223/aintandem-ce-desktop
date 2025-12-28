# Testing Infrastructure Implementation Plan

## Overview
This document outlines the comprehensive testing infrastructure implementation for kai-desktop, an Electron-based desktop application.

## Goals
1. Establish a robust testing foundation using Vitest
2. Implement unit tests for critical business logic
3. Add component tests for React components
4. Set up VRT (Visual Regression Testing) using Playwright
5. Implement E2E tests for critical user flows
6. Ensure long-term code quality maintenance

## Testing Stack Selection

### Unit Testing
- **Framework**: Vitest (native TypeScript support, Vite integration)
- **Main Process**: Node.js environment
- **Renderer Process**: jsdom environment
- **Coverage**: @vitest/coverage-v8

### Component Testing
- **Library**: @testing-library/react
- **Utilities**: @testing-library/jest-dom, @testing-library/user-event

### VRT & E2E
- **Framework**: Playwright (Electron support, cross-platform)
- **Screenshots**: Built-in Playwright screenshot comparison

### Additional Tools
- **Mocking**: vitest built-in mocking + sinon
- **CI Integration**: GitHub Actions

## Implementation Phases

### Phase 1: Testing Foundation Setup
**Duration**: Week 1
**Status**: Pending

**Tasks**:
1. Install testing dependencies
2. Configure Vitest for main and renderer processes
3. Set up test utilities and fixtures
4. Create mock implementations for Docker/containerd runtimes
5. Configure coverage reporting
6. Add test scripts to package.json

**Deliverables**:
- `vitest.config.ts`
- `vitest.unit.config.ts`
- `vitest.integration.config.ts`
- `test/` directory structure
- Mock implementations for external dependencies

### Phase 2: Unit Tests - Main Process
**Duration**: Week 2
**Status**: Pending

**Tasks**:
1. Test service manager core logic
2. Test container manager operations
3. Test runtime adapters (Docker, containerd, Lima)
4. Test utility functions (circuit breaker, async lock)
5. Test configuration management
6. Test IPC handler validation

**Test Files**:
- `src/__tests__/main/services/service-manager.test.ts`
- `src/__tests__/main/services/container-manager.test.ts`
- `src/__tests__/main/services/runtime-adapters.test.ts`
- `src/__tests__/main/utils/circuit-breaker.test.ts`
- `src/__tests__/main/config/config-manager.test.ts`

### Phase 3: Unit Tests - Renderer Process
**Duration**: Week 3
**Status**: Pending

**Tasks**:
1. Test service store context
2. Test custom hooks (usePolling)
3. Test utility functions
4. Test type definitions

**Test Files**:
- `src/__tests__/renderer/store/service-store.test.tsx`
- `src/__tests__/renderer/hooks/use-polling.test.ts`
- `src/__tests__/renderer/utils/test-utils.tsx`

### Phase 4: Component Tests
**Duration**: Week 4
**Status**: Pending

**Tasks**:
1. Setup test utilities for React components
2. Test Setup Wizard components
3. Test Dashboard components
4. Test Service Card components
5. Test Health Dashboard components
6. Test Log Viewer components
7. Test Error Boundary

**Test Files**:
- `src/__tests__/renderer/components/setup-wizard.test.tsx`
- `src/__tests__/renderer/components/dashboard.test.tsx`
- `src/__tests__/renderer/components/service-card.test.tsx`
- `src/__tests__/renderer/components/health-dashboard.test.tsx`
- `src/__tests__/renderer/components/log-viewer.test.tsx`
- `src/__tests__/renderer/components/error-boundary.test.tsx`

### Phase 5: Visual Regression Tests (VRT)
**Duration**: Week 5
**Status**: Pending

**Tasks**:
1. Set up Playwright for Electron
2. Create test fixtures for VRT
3. Implement screenshot capture for key pages
4. Configure visual regression comparison
5. Set up baseline images management

**Test Files**:
- `e2e/vrt/setup-wizard.spec.ts`
- `e2e/vrt/dashboard.spec.ts`
- `e2e/vrt/health-dashboard.spec.ts`
- `e2e/vrt/log-viewer.spec.ts`

### Phase 6: Integration Tests
**Duration**: Week 6
**Status**: Pending

**Tasks**:
1. Test IPC communication security
2. Test preload bridge API validation
3. Test event-driven communication
4. Test cross-process state synchronization
5. Test error handling across processes
6. Test service manager + runtime adapters integration
7. Test config store cross-process access

**Test Files**:
- `src/__tests__/integration/ipc-security.test.ts`
- `src/__tests__/integration/preload-api.test.ts`
- `src/__tests__/integration/event-system.test.ts`
- `src/__tests__/integration/service-integration.test.ts`
- `src/__tests__/integration/config-integration.test.ts`

### Phase 7: E2E Tests
**Duration**: Week 7
**Status**: Pending

**Tasks**:
1. Set up Playwright E2E test environment for Electron
2. Create test helpers for Electron windows
3. Test Setup Wizard flow
4. Test service management flow
5. Test container management operations
6. Test system tray functionality
7. Test window management behavior

**Test Files**:
- `e2e/setup/setup-wizard-flow.spec.ts`
- `e2e/service/service-management.spec.ts`
- `e2e/container/container-operations.spec.ts`
- `e2e/system-tray/tray-functions.spec.ts`
- `e2e/window/window-management.spec.ts`

### Phase 8: CI/CD Integration
**Duration**: Week 7
**Status**: Pending

**Tasks**:
1. Test IPC communication security
2. Test preload bridge API validation
3. Test event-driven communication
4. Test cross-process state synchronization
5. Test error handling across processes

**Test Files**:
- `src/__tests__/integration/ipc-security.test.ts`
- `src/__tests__/integration/preload-api.test.ts`
- `src/__tests__/integration/event-system.test.ts`

### Phase 8: CI/CD Integration
**Duration**: Week 8
**Status**: Pending

**Tasks**:
1. Create GitHub Actions workflow for testing
2. Set up test coverage reporting
3. Configure VRT baseline management
4. Set up automated testing on PR
5. Configure test result reporting

**Files**:
- `.github/workflows/test.yml`
- `.github/workflows/vrt.yml`

## Additional Testing Recommendations

### Contract Testing
Test IPC API interfaces to ensure consistency between Main and Renderer processes.

### Security Testing
- Context isolation validation
- IPC parameter validation testing
- File path security testing

### Performance Testing
- Service health check polling performance
- Large log streaming handling
- Window launch time benchmarks

### Accessibility Testing
- Keyboard navigation
- ARIA attribute validation
- Screen reader compatibility

### Cross-Platform Testing
- macOS/Windows/Linux behavior differences
- Platform-specific features (e.g., macOS file permissions)

## Directory Structure

```
src/
├── __tests__/
│   ├── main/                    # Main process unit tests
│   │   ├── services/
│   │   ├── utils/
│   │   └── config/
│   ├── renderer/                # Renderer process unit tests
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── store/
│   │   └── utils/
│   ├── integration/             # Integration tests
│   │   ├── ipc/
│   │   └── events/
│   └── fixtures/                # Test fixtures and mocks
e2e/                             # E2E and VRT tests
├── unit/                        # Unit E2E tests
├── integration/                 # Integration E2E tests
├── vrt/                         # Visual regression tests
├── fixtures/                    # E2E test fixtures
└── utils/                       # E2E test helpers
test/                            # Shared test utilities
├── mocks/                       # Mock implementations
├── utils/                       # Test utilities
└── setup/                       # Test setup files
```

## Success Metrics

- **Unit Test Coverage**: >80% for critical business logic
- **Component Coverage**: >70% for React components
- **E2E Coverage**: All critical user flows
- **VRT Coverage**: All major UI pages
- **CI Integration**: All tests run on every PR
- **Test Execution Time**: <5 minutes for full unit test suite

## Maintenance Strategy

1. **Test Review**: Review and update tests with each feature
2. **Mock Updates**: Keep mocks synchronized with actual implementations
3. **VRT Baselines**: Update baselines for intentional UI changes
4. **Performance Monitoring**: Track test execution time over time
5. **Documentation**: Keep testing documentation up to date

## Notes

- Prioritize tests for critical business logic over UI components
- Use mocking liberally to avoid external dependencies (Docker, containerd)
- Focus on user behavior testing for components
- Ensure tests are deterministic and repeatable
- Keep tests fast and maintainable
