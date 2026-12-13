import type { SchemaObject, ValidateFunction } from 'ajv'
import { ajv } from '#src/libs/ajv.ts'
import { withTransaction } from '#src/libs/db.ts'
import type { Context } from '#src/libs/context.ts'
import { ValidationError } from '#src/errors/app.error.ts'

const validators = new Map<unknown, ValidateFunction>()

/** What `static run` needs from the concrete service class it is called on. */
interface ServiceClass<Args extends object, Result> {
  new (args: Args, ctx: Context): ServiceBase<Args, Result>
  readonly name: string
  schema: SchemaObject | null
  transactional: boolean
  validator: () => ValidateFunction | null
}

/**
 * Base class for all business logic.
 *  - `static schema`: Ajv schema for the service input, validated (and defaulted) before run().
 *    The worker calls services directly, so it gets the same guarantees as an HTTP request.
 *  - `static transactional`: run inside a unit of work (joins the caller's transaction if any).
 * Services read `this.args` / `this.ctx` and never mutate them.
 */
export class ServiceBase<Args extends object = Record<string, never>, Result = unknown> {
  static schema: SchemaObject | null = null
  static transactional = false

  static validator (this: { schema: SchemaObject | null }): ValidateFunction | null {
    if (!this.schema) return null
    if (!validators.has(this)) validators.set(this, ajv.compile(this.schema))
    return validators.get(this) as ValidateFunction
  }

  readonly args: Readonly<Args>
  readonly ctx: Context

  constructor (args: Args, ctx: Context) {
    this.args = Object.freeze(args)
    this.ctx = ctx
  }

  static async run<A extends object, R> (this: ServiceClass<A, R>, args: A = {} as A, ctx: Context): Promise<R> {
    const input = structuredClone(args)
    const validate = this.validator()
    if (validate && !validate(input)) {
      throw ValidationError.fromAjv(validate.errors, 'service', `${this.name} received invalid input`)
    }
    if (this.transactional) return withTransaction(ctx, (txCtx) => new this(input, txCtx).run())
    return new this(input, ctx).run()
  }

  async run (): Promise<Result> {
    throw new Error(`${this.constructor.name} must implement run()`)
  }
}
