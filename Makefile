.PHONY: ci

ci:
	npm ci
	node --test tests/ci-tools.test.mjs
	npm run check
