.DEFAULT_GOAL := help

.PHONY: help ci lint test build

help: ## Show available targets.
	@awk 'BEGIN {FS = ":.*##[[:space:]]*"} /^[a-zA-Z0-9_-]+:.*##/ {printf "  %-16s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

ci: ## Install dependencies, lint, test, and build.
	npm ci
	$(MAKE) lint test build

lint: ## Run linter and type checks.
	npm run lint
	npm run typecheck

test: ## Run Node and Vitest test suites.
	node --test tests/ci-tools.test.mjs
	npm run test:run

build: ## Build application bundle.
	npm run build
