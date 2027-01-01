#!/bin/sh
# Compiles the wind to WebAssembly. Needs Blood 0.0.28 and `brew install lld`.
set -eu
cd "$(dirname "$0")"
blood="${BLOOD:-$HOME/.blood/toolchains/v0.0.28/blood}"
export BLOOD_CC="${BLOOD_CC:-/opt/homebrew/opt/llvm/bin/clang}" BLOOD_WASM_LD="${BLOOD_WASM_LD:-/opt/homebrew/bin/wasm-ld}"
"$blood" load .
"$blood" check
"$blood" build vortex --emit cdylib --target wasm32-unknown-unknown --opt 3 -o ../../public/vortex.wasm
chmod 644 ../../public/vortex.wasm
