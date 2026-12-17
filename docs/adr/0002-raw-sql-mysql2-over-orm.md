# Raw SQL with mysql2 instead of an ORM

The Express + TypeScript backend uses `mysql2` with parameterized raw SQL queries and a standalone `schema.sql` file rather than an ORM like Prisma or Drizzle.

## Considered Options

- **Prisma / Drizzle ORM**: Provides generated types and migration tooling, but adds schema-compiler boilerplate and abstraction overhead for a small 2–3 table database.
- **Raw SQL with `mysql2` + `schema.sql` (chosen)**: Keeps queries transparent, keeps dependencies minimal, and makes the database easy to inspect directly in MySQL.

## Consequences

- TypeScript row types and query parameters are maintained manually alongside `schema.sql`.
- Schema changes require updating `schema.sql` and applying them directly to the local MySQL instance.
