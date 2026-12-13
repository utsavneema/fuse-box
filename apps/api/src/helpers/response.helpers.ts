import type { SchemaObject, ValidateFunction } from 'ajv'
import { ajvResponse, toErrorDetails } from '#src/libs/ajv.ts'
import { AppError } from '#src/errors/app.error.ts'

/** The part of an Express response that send() uses. */
export interface JsonResponse {
  status: (code: number) => { json: (body: unknown) => unknown }
}

const validators = new WeakMap<SchemaObject, ValidateFunction>()

const compile = (schema: SchemaObject): ValidateFunction => {
  if (!validators.has(schema)) validators.set(schema, ajvResponse.compile(schema))
  return validators.get(schema) as ValidateFunction
}

/**
 * Validates the payload against the route's response schema, stripping undeclared fields.
 * Fails closed: a response that does not match its contract is a 500, never a partial leak.
 */
export const send = (res: JsonResponse, status: number, data: unknown, schema: SchemaObject): unknown => {
  const payload = structuredClone(data)
  const check = compile(schema)
  if (!check(payload)) {
    throw new AppError(500, 'RESPONSE_VALIDATION_ERROR', 'Response did not match its schema', toErrorDetails(check.errors, 'response'))
  }
  return res.status(status).json(payload)
}
