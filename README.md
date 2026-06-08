Agentic SQL Data Analyst – Quick Summary

Purpose: Turn natural‑language questions into SQL queries and data insights via an LLM‑powered backend.
Stack: FastAPI (Python) backend, PostgreSQL (multi‑tenant schemas), React + Vite (TypeScript) frontend.
Key Features
JWT authentication with admin/user roles.
Dynamic schema creation per organization.
Excel → SQL import (auto‑detect column types, generate DDL/DML).
Chat endpoint (/api/chat) that runs a Groq‑based pipeline to generate and execute SQL.
Soft‑delete / restore databases, admin UI for DB management.
Running Locally: run_full_project.ps1 (or start PostgreSQL, uvicorn backend/main.py, and npm run dev in frontend).
Extensible: Add new agents, routes, or UI components; linting & tests already configured.
