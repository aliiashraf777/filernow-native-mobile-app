# nativeApp\scripts\ai-mark.sh

#!/usr/bin/env bash
git rev-parse --short HEAD > .ai-sync/BASE
echo "Baseline set to $(cat .ai-sync/BASE)"