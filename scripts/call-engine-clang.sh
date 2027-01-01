#!/usr/bin/env bash
# The call engine (ADR 0212) needs clang 21, and the Linux app is built on Ubuntu 24.04 (ADR 0213), which has 18:
# LLVM's own packages for it. For GitHub's machines; build with CC=clang-21 CXX=clang++-21 afterwards.
set -euo pipefail
version=21
. /etc/os-release
sudo install -d -m 0755 /etc/apt/keyrings
curl -fsSL --retry 8 --retry-all-errors https://apt.llvm.org/llvm-snapshot.gpg.key |
  sudo tee /etc/apt/keyrings/llvm.asc >/dev/null
echo "deb [signed-by=/etc/apt/keyrings/llvm.asc] https://apt.llvm.org/$VERSION_CODENAME/ llvm-toolchain-$VERSION_CODENAME-$version main" |
  sudo tee /etc/apt/sources.list.d/llvm.list >/dev/null
sudo apt-get -o Acquire::Retries=5 update
sudo apt-get -o Acquire::Retries=5 install -y "clang-$version" "lld-$version"
"clang++-$version" --version
