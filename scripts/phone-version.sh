#!/usr/bin/env bash
# Numbers a phone build 0.1.<run> (ADR 0143). The stores refuse an upload whose number isn't
# higher than the last; Tauri derives Android's versionCode and iOS's build number from it.
set -euo pipefail
run="${1:?usage: phone-version.sh <build number>}"
node -e "const f='native/tauri.conf.json',c=require('./'+f);c.version='0.1.$run';require('fs').writeFileSync(f,JSON.stringify(c,null,2)+'\n')"
echo "built as 0.1.$run"
