.PHONY: ci lint test build

ci:
	npm ci
	$(MAKE) lint test build

lint:
	npm run lint
	npm run typecheck

test:
	node --test tests/ci-tools.test.mjs
	npm run test:run

build:
	npm run build
