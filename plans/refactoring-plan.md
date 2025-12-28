# AInTandem Desktop Refactoring Plan

## Overview

This document outlines the comprehensive refactoring plan for the AInTandem Desktop application to improve security, stability, and maintainability.

## Issues Found

### Critical Security Vulnerabilities
1. **Hardcoded Default Credentials** (`src/main/config/config.types.ts:87-88`)
   - Default password: `aintandem`
   - Should generate random passwords or require user setup

2. **Insecure Password Injection** (`src/main/index.ts:258-302`)
   - Direct DOM manipulation for auto-login
   - Should use token-based authentication

3. **Overly Permissive CORS** (`src/main/index.ts:764-768`)
   - Allows any `localhost:*` origin
   - Should implement exact origin validation

### Race Conditions
1. **Duplicate Service Start Logic** (`src/main/services/service-manager.ts:657-705`)
   - Identical code blocks run twice

2. **Concurrent Service Startup** (`src/main/services/service-manager.ts:240-275`)
   - No mutex/locking for service start calls

3. **Dashboard Window Race** (`src/main/index.ts:147-178`)
   - Singleton pattern has race conditions

### Memory Leaks
1. **Event Listeners Not Cleaned Up** (`src/main/index.ts:776-805`)
2. **Health Check Interval** (`src/main/services/service-manager.ts:646-649`)
3. **SetTimeout without cleanup** in renderer components

### Interface Inconsistencies
1. **Property Name Mismatches** across adapters:
   - `containerd-adapter.ts:163` - `config.cmd` vs `config.command`
   - `lima-adapter.ts:176` - `config.portMappings` vs `config.ports`
   - `lima-adapter.ts:216` - `config.network` vs `config.networks`

### TypeScript Issues
1. **Overuse of `any` type** in renderer components
2. **Missing Null Checks** with non-null assertions
3. **Inconsistent Return Types**

## Refactoring Phases

### Phase 1: Critical Security Fixes (P0)

#### 1.1 Remove Hardcoded Credentials
- Generate random default passwords
- Add password validation
- Require user setup on first launch

#### 1.2 Implement Secure Authentication
- Replace password injection with token-based auth
- Add OAuth 2.0 preparation for web services

#### 1.3 Tighten CORS Configuration
- Implement exact origin validation
- Add rate limiting

**Files to modify:**
- `src/main/config/config.types.ts`
- `src/main/config/config-store.ts`
- `src/main/index.ts`

### Phase 2: Architecture Improvements (P1)

#### 2.1 Split IPC Handlers
- Create `src/main/ipc/` directory
- Separate handlers by domain:
  - `runtime-handlers.ts`
  - `container-handlers.ts`
  - `service-handlers.ts`
  - `config-handlers.ts`
  - `index.ts` (aggregator)

#### 2.2 Implement Dependency Injection
- Create service container
- Remove direct instantiation
- Improve testability

#### 2.3 Add Service Startup Locking
- Implement startup locks map
- Prevent duplicate container creation

#### 2.4 Separate Window Management
- Create `src/main/windows/` directory
- Extract window logic:
  - `window-manager.ts`
  - `dashboard-window.ts`
  - `aintandem-window.ts`
  - `code-server-window.ts`

**Files to create:**
- `src/main/ipc/*.ts`
- `src/main/di/service-container.ts`
- `src/main/windows/*.ts`

**Files to modify:**
- `src/main/index.ts`
- `src/main/services/service-manager.ts`

### Phase 3: Service Layer Improvements (P1)

#### 3.1 Define Strict Interface
- Create `src/main/services/types/runtime.interface.ts`
- Ensure all adapters implement exactly
- Add type guards

#### 3.2 Add Command Timeout Wrapper
- Create `src/main/utils/timeout.ts`
- Wrap all command executions
- Add configurable timeouts

#### 3.3 Implement Health Check Circuit Breaker
- Create circuit breaker utility
- Add to health monitoring
- Prevent cascade failures

#### 3.4 Fix Interface Inconsistencies
- Standardize property names
- Update all adapters

**Files to create:**
- `src/main/services/types/runtime.interface.ts`
- `src/main/utils/timeout.ts`
- `src/main/utils/circuit-breaker.ts`

**Files to modify:**
- `src/main/services/docker-adapter.ts`
- `src/main/services/containerd-adapter.ts`
- `src/main/services/lima-adapter.ts`
- `src/main/services/service-manager.ts`

### Phase 4: Renderer State Management (P2)

#### 4.1 Implement State Management
- Add Zustand or Context API
- Create single source of truth
- Replace scattered useState

#### 4.2 Split Large Components
- Break down `ServicesTab.tsx`:
  - `ServiceCard.tsx`
  - `ImagePullProgress.tsx`
  - `ServiceActions.tsx`
- Create proper component structure

#### 4.3 Add Error Boundaries
- Create error boundary components
- Wrap major sections
- Add fallback UI

#### 4.4 Fix Memory Leaks
- Add cleanup to useEffect
- Track all timeouts
- Implement proper unmount

**Files to create:**
- `src/renderer/store/use-service-store.ts`
- `src/renderer/components/ServicesTab/*.tsx`
- `src/renderer/components/ErrorBoundary.tsx`

**Files to modify:**
- `src/renderer/components/ServicesTab.tsx`
- `src/renderer/pages/Dashboard.tsx`

### Phase 5: Code Quality (P3)

#### 5.1 Remove All `any` Types
- Define proper interfaces
- Use `unknown` with type guards
- Add strict type checking

#### 5.2 Add Runtime Validation
- Introduce Zod for schemas
- Validate all config
- Validate API responses

#### 5.3 Implement Proper Cleanup
- Track all intervals/timeouts
- Add destroy methods
- Implement resource cleanup

#### 5.4 Add Proper Error Handling
- Standardize error types
- Add error logging
- Implement retry logic

**Files to create:**
- `src/main/validation/schemas.ts`
- `src/main/errors/types.ts`
- `src/main/utils/cleanup.ts`

**Files to modify:**
- All TypeScript files

## Implementation Order

| Phase | Priority | Estimated Time | Files |
|-------|----------|----------------|-------|
| 1 | P0 | 4 hours | 3 files |
| 2 | P1 | 8 hours | 15+ files |
| 3 | P1 | 6 hours | 10 files |
| 4 | P2 | 6 hours | 12 files |
| 5 | P3 | 4 hours | 20+ files |

**Total Estimated Time: ~28 hours**

## Success Criteria

- All security vulnerabilities addressed
- No race conditions in service management
- No memory leaks
- All `any` types removed
- All interfaces consistent
- Build passes without errors
- All tests pass

## Notes

- Each phase will be tested before moving to the next
- Work logs will be saved in `worklogs/` directory
- Build will be verified after each phase
