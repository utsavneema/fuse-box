// Runs before any test file imports src/, so config/env.js sees the isolated test database.
process.env.NODE_ENV = 'test'
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://fusebox:fusebox@localhost:5434/fusebox_test'
process.env.JWT_SECRET = 'test-secret-at-least-16-chars'
