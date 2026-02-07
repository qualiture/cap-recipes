# CAP TypeScript Template

This is a CAP / SAPUI5 project written in TypeScript, which can be used as a starting point for quick app development.

To get started, simply rename the namespace `nl.qualiture` (and `nl/qualiture`) and the project name `recipes` to your own namespace and project name, and off you go!

It also contains a basic unit test setup for both CAP and UI layer.

## Project Structure

This template contains these folders and files, following the recommended project layout:

| File or Folder | Purpose                                                                  |
| -------------- | ------------------------------------------------------------------------ |
| `app/`         | SAPUI5 frontend application (TypeScript) with Fiori elements annotations |
| `db/`          | Domain models (CDS schema) and sample data                               |
| `srv/`         | Service definitions (CDS) and implementation (TypeScript)                |
| `package.json` | Project metadata and configuration                                       |
| `readme.md`    | This getting started guide                                               |

### What's Included

- **Database Layer** (`db/`): Sample entity `SomeEntity` with managed aspects (created/modified fields)
- **Service Layer** (`srv/`): CAP service with CRUD operations and a custom `sayHello` function
- **UI Layer** (`app/ui5/`): SAPUI5 application written in TypeScript with:
    - Component-based architecture
    - Controllers and views
    - Fiori annotations for UI generation
    - Unit and (WIP) E2E test setup
- **Logging**: Custom logger implementation with formatters
- **Testing**: Jest configuration for backend tests, UI5 test setup for frontend

## Next Steps

- Open a new terminal and run `cds watch-ui5`
- (in VS Code simply choose _**Terminal** > Run Task > cds watch-ui5_)
- Start adding content, for example, a [db/schema.cds](db/schema.cds).
