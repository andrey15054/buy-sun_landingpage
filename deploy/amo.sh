#!/usr/bin/env bash
# amoCRM check on the server, run as the buysun user:
#   sudo -u buysun /opt/buysun/current/deploy/amo.sh
# Prints the account, pipelines, stages and users (server/scripts/amo.js).
set -euo pipefail
. "$(dirname "$0")/load-env.sh"
load_env /opt/buysun/shared/server.env
cd /opt/buysun/current/server
exec node scripts/amo.js "$@"
