import { Ajv } from 'ajv'
import type { ErrorObject, Options } from 'ajv'
import ajvFormats from 'ajv-formats'

export interface ErrorDetail {
  location: string
  path: string
  message: string | undefined
}

// ajv-formats is CommonJS: under Node ESM its default import is module.exports, and the plugin is its `.default`.
const addFormats = ajvFormats.default

// multipleOfPrecision avoids float false-negatives such as 2.33 % 0.01 !== 0.
const base: Options = { allErrors: true, strict: true, allowUnionTypes: true, multipleOfPrecision: 8 }

// Request bodies and service inputs: types must already be right; defaults are filled in.
export const ajv = addFormats(new Ajv({ ...base, useDefaults: true }))

// Query strings, route params and env vars arrive as strings, so they are coerced.
export const ajvCoerce = addFormats(new Ajv({ ...base, useDefaults: true, coerceTypes: true }))

// Responses: the schema is a whitelist. Anything not declared is stripped before it leaves the
// process, so a password hash or an unrevealed seed cannot leak through a careless spread.
export const ajvResponse = addFormats(new Ajv({ ...base, removeAdditional: 'all' }))

export const toErrorDetails = (errors: ErrorObject[] | null | undefined = [], location: string): ErrorDetail[] => (errors as ErrorObject[]).map((error) => ({
  location,
  path: error.instancePath || (error.params?.missingProperty ? `/${error.params.missingProperty}` : '/'),
  message: error.params?.additionalProperty
    ? `unknown field "${error.params.additionalProperty}"`
    : error.message
}))
