---
trigger: manual
---

# Database Change Rules

## Required workflow

Whenever you make a database-related change, follow every step below. Do not skip a step unless the user explicitly approves the exception.

1. **Update the model/schema first.**
   - Make the change in the application's source-of-truth model or schema (for example, Prisma, ORM entities, migrations schema, or database model definitions).
   - Keep model validations, relations, indexes, defaults, and nullability aligned with the intended database design.

2. **Create and run a migration.**
   - Generate a named migration that describes the change.
   - Review the generated SQL or migration operations before applying it.
   - Run the migration against the appropriate local/development database.
   - Never alter production data or run production migrations without explicit user approval.

3. **Create or update the required queries.**
   - Add the query, repository method, ORM operation, API data access, or SQL needed to use the changed data.
   - Use parameterized queries or the ORM's parameter binding; never interpolate untrusted values into SQL.
   - Update affected reads and writes so they match the new model.

4. **Explain every change.**
   For each database-related change, report:
   - **What changed:** model/schema, migration, query, index, constraint, or data transformation.
   - **Why it changed:** the feature, bug, or requirement it supports.
   - **Impact:** affected tables/models, API behavior, existing data, performance, and compatibility risks.
   - **Migration details:** migration name, operations performed, and whether it was run successfully.
   - **Query details:** what the query does, its inputs/outputs, and why it is safe and efficient.
   - **Verification:** commands/tests run and their result.

## Safety requirements

- Prefer additive, backward-compatible migrations whenever possible.
- For destructive or data-changing migrations (drop, rename, type conversion, backfill, deletion), explain the rollback and data-preservation plan before running them.
- Add indexes deliberately and explain their expected query benefit and write-cost tradeoff.
- Do not use raw SQL when the existing ORM/model layer can safely express the operation, unless raw SQL is justified in the explanation.
- Do not mark database work complete until the model, migration, queries, and explanation are all present.

## Recommended Antigravity mode

Use **Plan mode** for database work. It makes the agent inspect the schema and existing migrations, propose the migration/query plan, and get agreement before applying potentially irreversible changes. Use an execution/implementation mode only after the plan is approved, especially for destructive migrations or production-adjacent work.
