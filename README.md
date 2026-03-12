# CAP Recipes — AI-Driven Development Demo

> **Demo application for "The SAP AI Intelligence Event for You"**
> Booking.com Campus, Amsterdam — March 9–11, 2026

## What Is This?

A full-stack **SAP CAP / SAPUI5 TypeScript** application that manages recipes and their ingredients. The core feature — **scaling recipe ingredients to logical, usable amounts based on servings size** — is built live during the demo using AI-assisted development workflows.

## The Demo

This session demonstrates how AI coding agents collaborate across the entire software development lifecycle:

1. **Product Owner agent** — Takes the high-level feature request ("scale recipe ingredients smartly") and produces a detailed **Product Requirements Document (PRD)**.
2. **Architect agent** — Transforms the PRD into a **Technical Design specification**, defining data models, scaling algorithms, unit conversion logic, and smart rounding rules.
3. **Developer agent** — Implements the feature using **Specification-Driven Development (SDD)** and **Test-Driven Development (TDD)**, writing tests first and then building the implementation to pass them.

### The Scaling Challenge

Scaling recipe ingredients is deceptively complex. Doubling a recipe isn't just "multiply everything by 2":

- **Linear ingredients** (flour, sugar) scale proportionally
- **Whole ingredients** (eggs, bananas) must round to whole numbers
- **Non-linear ingredients** (herbs, yeast) scale at a diminishing rate
- **Fixed ingredients** (a bay leaf, a pinch of salt) stay constant
- **Smart rounding** turns `0.333 cups` into `0.33 cup` and `0.38 kg` into `380 g`
- **Unit conversion** kicks in when amounts get awkward (`0.1 cups` → `tablespoons`, `2000 ml` → `2 liters`)

## Project Structure

| File or Folder | Purpose                                                                  |
| -------------- | ------------------------------------------------------------------------ |
| `app/`         | SAPUI5 frontend application (TypeScript) with Fiori elements annotations |
| `db/`          | Domain models — `Recipe`, `Ingredient`, `Conversion` entities + CSV data |
| `srv/`         | CAP service definitions (CDS) and implementation (TypeScript)            |
| `test/`        | Jest test suites for backend logic                                       |
| `package.json` | Project metadata and configuration                                       |

### Key Files

- **`db/schema.cds`** — Recipe, Ingredient (with `scalingType`), and Conversion entities
- **`srv/recipes.cds`** — `RecipesService` exposing recipes and the `scaleRecipe` action
- **`srv/recipes.ts`** — Service handler that orchestrates scaling
- **`srv/utils/scaleRecipe.ts`** — The scaling logic (built live during the demo)
- **`app/ui5/`** — SAPUI5 TypeScript frontend

## Running the App

```bash
npm install
cds watch
```

Or in VS Code: **Terminal → Run Task → cds watch**

To include the UI5 frontend:

```bash
npm run watch-ui5
```

## Demo Branch

The [`feature/taiefy-demo`](../../tree/feature/taiefy-demo) branch contains the verbatim changes as carried out by the AI during the live talk and demo at the **TAIEFY** (The SAP AI Intelligence Event for You) event on **March 10th, 2026**. You can watch the [replay on YouTube](https://www.youtube.com/live/lKVTvVKY0fw?t=18025s).

## Based On

This project is derived from [cap-ts-template](https://github.com/qualiture/cap-ts-template) — a ready-to-use starter template for building full-stack SAP CAP applications with TypeScript. The template provides a pre-configured project structure with a CAP backend, SAPUI5 TypeScript frontend, Jest testing setup, ESLint and Prettier configuration, and Husky / lintstaged pre-commit hook, so you can skip the boilerplate and start building right away.

## Tech Stack

- **SAP Cloud Application Programming Model (CAP)** with CDS
- **SAPUI5** with TypeScript
- **SQLite** (in-memory for development)
- **Jest** for unit testing
- **TypeScript** end-to-end (backend + frontend)
