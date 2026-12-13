import { ajvCoerce, toErrorDetails } from '#src/libs/ajv.ts'

export interface Config {
  NODE_ENV: 'development' | 'test' | 'production'
  PORT: number
  DATABASE_URL: string
  JWT_SECRET: string
  JWT_EXPIRES_IN: string
  CORS_ORIGIN: string
  LOG_LEVEL: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent'
  ADMIN_PASSWORD: string
}

const schema = {
  type: 'object',
  properties: {
    NODE_ENV: { type: 'string', enum: ['development', 'test', 'production'], default: 'development' },
    PORT: { type: 'integer', minimum: 1, maximum: 65535, default: 4100 },
    DATABASE_URL: { type: 'string', pattern: '^postgres(ql)?://' },
    JWT_SECRET: { type: 'string', minLength: 16 },
    JWT_EXPIRES_IN: { type: 'string', default: '12h' },
    CORS_ORIGIN: { type: 'string', default: 'http://localhost:5273' },
    LOG_LEVEL: { type: 'string', enum: ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'], default: 'info' },
    ADMIN_PASSWORD: { type: 'string', minLength: 8, default: 'admin12345' }
  },
  required: ['DATABASE_URL', 'JWT_SECRET'],
  additionalProperties: false
}

const validate = ajvCoerce.compile<Config>(schema)

// Fail fast at boot and list every problem at once instead of crashing on first use.
export const loadConfig = (env: Record<string, string | undefined>): Readonly<Config> => {
  const picked = Object.fromEntries(Object.keys(schema.properties).filter((key) => env[key] !== undefined).map((key) => [key, env[key]]))
  if (!validate(picked)) {
    const lines = toErrorDetails(validate.errors, 'env').map((d) => `  ${d.path} ${d.message}`).join('\n')
    throw new Error(`Invalid environment configuration:\n${lines}`)
  }
  return Object.freeze(picked) as unknown as Readonly<Config>
}

export const config = loadConfig(process.env)
