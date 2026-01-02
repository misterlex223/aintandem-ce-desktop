/**
 * Runtime Validation Utilities
 *
 * Zod schemas for validating data from IPC and API calls at runtime.
 * This ensures type safety even when data comes from external sources.
 */

import { z } from 'zod'

/**
 * Primitive schemas
 */
const nonEmptyString = z.string().min(1, 'String cannot be empty')

/**
 * Service status validation
 */
export const ServiceStatusSchema = z.object({
  name: nonEmptyString,
  displayName: nonEmptyString,
  description: z.string(),
  status: z.enum(['running', 'stopped', 'starting', 'stopping', 'error', 'unknown']),
  health: z.enum(['healthy', 'unhealthy', 'starting', 'none']).optional(),
  containerId: z.string().optional(),
  error: z.string().optional(),
  essential: z.boolean(),
  port: z.number().optional()
})

export type ServiceStatusValidation = z.infer<typeof ServiceStatusSchema>

/**
 * Service event validation
 */
export const ServiceEventSchema = z.object({
  serviceName: nonEmptyString,
  eventType: nonEmptyString,
  data: z.record(z.any())
})

export type ServiceEventValidation = z.infer<typeof ServiceEventSchema>

/**
 * Container stats validation
 */
export const ContainerStatsSchema = z.object({
  cpu: z.number().min(0).max(100),
  memory: z.object({
    used: z.number().min(0),
    limit: z.number().positive(),
    percentage: z.number().min(0).max(100)
  }),
  network: z.object({
    rx: z.number().min(0),
    tx: z.number().min(0)
  }),
  blockIO: z.object({
    read: z.number().min(0),
    write: z.number().min(0)
  }),
  pids: z.number().optional()
})

export type ContainerStatsValidation = z.infer<typeof ContainerStatsSchema>

/**
 * Container info validation
 */
export const ContainerInfoSchema = z.object({
  id: nonEmptyString,
  name: nonEmptyString,
  image: z.string(),
  state: z.string(),
  status: z.string(),
  created: z.union([z.date(), z.string()]),
  ports: z.array(z.object({
    containerPort: z.number().positive(),
    hostPort: z.number().optional(),
    hostIp: z.string().optional(),
    protocol: z.enum(['tcp', 'udp'])
  })),
  networks: z.array(z.string()).optional(),
  labels: z.record(z.string()).optional()
})

export type ContainerInfoValidation = z.infer<typeof ContainerInfoSchema>

/**
 * Image pull progress validation
 */
export const ImagePullProgressSchema = z.object({
  allPhases: z.object({
    downloading: z.object({
      progress: z.number().min(0).max(100),
      status: z.string()
    }),
    extracting: z.object({
      progress: z.number().min(0).max(100),
      status: z.string()
    }),
    verifying: z.object({
      progress: z.number().min(0).max(100),
      status: z.string()
    }).optional()
  }).optional(),
  message: z.string().optional(),
  image: z.string().optional(),
  progress: z.number().min(0).max(100).optional(),
  status: z.string().optional()
})

export type ImagePullProgressValidation = z.infer<typeof ImagePullProgressSchema>

/**
 * Config validation
 */
export const KaiConfigSchema = z.object({
  setupCompleted: z.boolean(),
  setupVersion: z.string().optional(),
  preferredRuntime: z.enum(['auto', 'docker', 'containerd', 'lima']),
  baseDirectory: z.string(),
  services: z.object({
    orchestrator: z.object({
      port: z.number().positive().max(65535),
      nodeEnv: z.enum(['development', 'production']),
      username: z.string().optional(),
      password: z.string().optional()
    }),
    codeServer: z.object({
      password: z.string().optional(),
      port: z.number().positive().max(65535)
    })
  }),
  frontendUrl: z.string().optional().refine(
    (val) => !val || val === '' || /^https?:\/\/.+/.test(val),
    { message: 'frontendUrl must be a valid URL' }
  ),
  env: z.object({
    dockerNetwork: z.string(),
    imageName: z.string(),
    enablePersistentAiSessions: z.boolean(),
    aiSessionMode: z.enum(['interactive', 'batch']),
    taskCompletionTimeout: z.number().positive(),
    contextEnabled: z.boolean(),
    embeddingProvider: z.enum(['openai', 'local']),
    embeddingModel: z.string(),
    embeddingDimensions: z.number().positive(),
    autoCaptureEnabled: z.boolean(),
    extractFactsEnabled: z.boolean(),
    userId: z.number(),
    groupId: z.number()
  }),
  ui: z.object({
    theme: z.enum(['light', 'dark', 'system']),
    startMinimized: z.boolean(),
    minimizeToTray: z.boolean()
  }),
  updates: z.object({
    autoCheck: z.boolean(),
    autoDownload: z.boolean(),
    autoInstall: z.boolean(),
    channel: z.enum(['stable', 'beta', 'alpha'])
  })
})

export type KaiConfigValidation = z.infer<typeof KaiConfigSchema>

/**
 * Validation error
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly field: string | null = null,
    public readonly originalError: z.ZodError | null = null
  ) {
    super(message)
    this.name = 'ValidationError'
  }
}

/**
 * Validation helper functions
 */
export function validateServiceStatus(data: unknown): ServiceStatusValidation {
  try {
    return ServiceStatusSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError(
        `Invalid service status: ${error.errors.map(e => e.message).join(', ')}`,
        error.errors[0]?.path.join('.') || null,
        error
      )
    }
    throw error
  }
}

export function validateServiceStatusArray(data: unknown): ServiceStatusValidation[] {
  try {
    return z.array(ServiceStatusSchema).parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError(
        `Invalid service status array: ${error.errors.map(e => e.message).join(', ')}`,
        error.errors[0]?.path.join('.') || null,
        error
      )
    }
    throw error
  }
}

export function validateContainerInfo(data: unknown): ContainerInfoValidation {
  try {
    return ContainerInfoSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError(
        `Invalid container info: ${error.errors.map(e => e.message).join(', ')}`,
        error.errors[0]?.path.join('.') || null,
        error
      )
    }
    throw error
  }
}

export function validateContainerInfoArray(data: unknown): ContainerInfoValidation[] {
  try {
    return z.array(ContainerInfoSchema).parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError(
        `Invalid container info array: ${error.errors.map(e => e.message).join(', ')}`,
        error.errors[0]?.path.join('.') || null,
        error
      )
    }
    throw error
  }
}

export function validateServiceEvent(data: unknown): ServiceEventValidation {
  try {
    return ServiceEventSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError(
        `Invalid service event: ${error.errors.map(e => e.message).join(', ')}`,
        error.errors[0]?.path.join('.') || null,
        error
      )
    }
    throw error
  }
}

export function validateKaiConfig(data: unknown): KaiConfigValidation {
  try {
    return KaiConfigSchema.parse(data)
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError(
        `Invalid config: ${error.errors.map(e => e.message).join(', ')}`,
        error.errors[0]?.path.join('.') || null,
        error
      )
    }
    throw error
  }
}

/**
 * Safe parsing functions that return null on error instead of throwing
 */
export function safeParseServiceStatus(data: unknown): ServiceStatusValidation | null {
  const result = ServiceStatusSchema.safeParse(data)
  return result.success ? result.data : null
}

export function safeParseContainerInfo(data: unknown): ContainerInfoValidation | null {
  const result = ContainerInfoSchema.safeParse(data)
  return result.success ? result.data : null
}

export function safeParseServiceEvent(data: unknown): ServiceEventValidation | null {
  const result = ServiceEventSchema.safeParse(data)
  return result.success ? result.data : null
}

export function safeParseKaiConfig(data: unknown): KaiConfigValidation | null {
  const result = KaiConfigSchema.safeParse(data)
  return result.success ? result.data : null
}
