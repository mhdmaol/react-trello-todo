# Local-only deployment with no authentication

This app is strictly a local-only personal tool (`localhost` React frontend, Express API, and local MySQL instance), so we intentionally omit login, user accounts, and authentication middleware.

## Considered Options

- **Add local auth (email/password or PIN)**: Adds login flows, user tables, and session handling with no benefit for a single-user local machine.
- **No authentication (chosen)**: Zero friction on first look; keeps the schema and API minimal.

## Consequences

- The Express API must not be exposed to untrusted networks without adding authentication first.
- All **Sections** and **Tasks** belong implicitly to the single local **Board** with no `user_id` foreign keys.
