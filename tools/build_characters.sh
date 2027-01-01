#!/bin/sh
# usage: tools/build_characters.sh <dir that holds the unpacked npm packages>; builds the cast in parallel. The five leads come from tools/build_hero.py
B="python3 tools/build_characters.py $1/ara3d-data/package/assets $1/rigcheck/package/demo/moves.glb"; export PYTHONWARNINGS=ignore
$B m6 thug1 thug2 suit1 & $B suit2 m1 m2 m3 m4 m5 & $B thug3 f1 f2 f3 f4 f5 f6 & wait
