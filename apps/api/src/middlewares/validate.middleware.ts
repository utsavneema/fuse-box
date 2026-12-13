import type { NextFunction, Request, RequestHandler, Response } from 'express'
import type { Ajv, SchemaObject } from 'ajv'
import { ajv, ajvCoerce, toErrorDetails } from '#src/libs/ajv.ts'
import type { ErrorDetail } from '#src/libs/ajv.ts'
import { ValidationError } from '#src/errors/app.error.ts'

type Location = 'body' | 'query' | 'params'

const LOCATIONS: Record<Location, Ajv> = {
  body: ajv, // JSON already has types: no coercion, unknown fields rejected by the schema
  query: ajvCoerce,
  params: ajvCoerce
}

/**
 * validate({ body, query, params }) compiles each schema once at route definition time.
 * Validated, defaulted copies are exposed on `req.valid`; `req` itself is never mutated.
 */
export const validate = (schemas: Partial<Record<Location, SchemaObject>>): RequestHandler => {
  const compiled = Object.entries(schemas).map(([location, schema]) => {
    if (!LOCATIONS[location as Location]) throw new Error(`validate(): unknown location "${location}"`)
    return [location as Location, LOCATIONS[location as Location].compile(schema)] as const
  })

  return function validateMiddleware (req: Request, res: Response, next: NextFunction) {
    const valid: Request['valid'] = {}
    const details: ErrorDetail[] = []
    for (const [location, check] of compiled) {
      const data = structuredClone({ ...(req[location] ?? {}) })
      if (!check(data)) details.push(...toErrorDetails(check.errors, location))
      valid[location] = data
    }
    if (details.length) return next(new ValidationError(details))
    req.valid = valid
    next()
  }
}
