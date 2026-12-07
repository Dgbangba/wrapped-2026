#!/usr/bin/env bash
# Boots the stub AI gateway + netlify dev (local Postgres), applies
# migrations, then runs the e2e checks. Everything on fixed ports.
set -u
cd "$(dirname "$0")/.."
export XDG_CONFIG_HOME=/tmp/ncfg NETLIFY_HOME=/tmp/nhome CI=true
export OPENAI_BASE_URL=http://127.0.0.1:8791/v1 OPENAI_API_KEY=test-key

node test/stub-gateway.mjs > /tmp/stub-gateway.log 2>&1 &
STUB_PID=$!
npx netlify dev --offline --port 8898 > /tmp/netlify-dev-t2.log 2>&1 &
DEV_PID=$!
cleanup() { kill $STUB_PID $DEV_PID 2>/dev/null; }
trap cleanup EXIT

echo "waiting for netlify dev…"
for i in $(seq 1 60); do
  curl -s -o /dev/null http://127.0.0.1:8898/ && break
  sleep 2
done

echo "applying local database migrations…"
npx netlify database migrations apply 2>&1 | tail -5

echo "running e2e checks…"
node test/e2e.mjs
STATUS=$?
echo "--- dev log tail ---"
tail -12 /tmp/netlify-dev-t2.log
exit $STATUS
