#!/bin/bash
# usage: tools/build_audio.sh <dir holding the unpacked npm packages "gse" and "com.mavrodiev.asset-library">  -> public/assets/audio/*.mp3 (all CC0, see CREDITS.md)
G="$1/gse/package/public/sounds"; M="$1/com.mavrodiev.asset-library/package/Sounds"; O=public/assets/audio; mkdir -p $O
f(){ ffmpeg -nostdin -v error -y -i "$2" -ac 1 -ar 44100 ${3:+-af "$3"} -b:a ${4:-80k} "$O/$1.mp3" || echo "FAIL $1"; }
T="silenceremove=start_periods=1:start_threshold=-45dB"; N="loudnorm=I=-20:TP=-2"
L="atrim=0:28,$N" # ambience loops are cross-faded at run time
f amb_traffic $G/freesound/traffic-2.mp3 "$L" 64k & f amb_rain "$M/Soundscape/Mid/Mid-Rain-Steady-Close.ogg" "$L" 72k & f amb_canopy "$M/Soundscape/Mid/Mid-Rain-On-Canopy.ogg" "$L" 72k & f amb_room "$M/Soundscape/Bed/Bed-Room-Tone.ogg" "$L" 48k & wait
f amb_vent "$M/Soundscape/Mid/Mid-Ventilation-Hum.ogg" "$L" 56k & f amb_neon "$M/Soundscape/Details/Detail-Neon-Hum.ogg" "atrim=0:12,$N" 56k & f amb_tube "$M/Soundscape/Details/Detail-Tube-Buzz.ogg" "atrim=0:12,$N" 56k & f amb_drone "$M/Soundscape/Bed/Bed-Drone-Deep-Loop.ogg" "$L" 56k & wait
f amb_crowd $G/opengameart/crowd-1.mp3 "$L" 72k & f amb_fry $G/freesound/frying_sizzle-1.mp3 "$L" 72k & f amb_cook $G/opengameart/cooking-1.mp3 "$L" 72k & f amb_drip "$M/Soundscape/Details/Detail-Drip.ogg" "atrim=0:20,$N" 56k & wait
for i in 1 2 3 4; do f gun$i $G/opengameart/gunshot-$i.mp3 "$T,atrim=0:2" 112k & f reload$i $G/opengameart/reload-$i.mp3 "$T" & f dishes$i $G/opengameart/dishes-$i.mp3 "$T,atrim=0:2" 64k & f paper$i $G/opengameart/paper-$i.mp3 "$T,atrim=0:1.5" 64k & done; wait
for i in 1 2 3; do f casing$i $G/freesound/casing-$i.mp3 "$T" 64k & f chop$i $G/opengameart/chop_food-$i.mp3 "$T,atrim=0:2" 64k & f breath$i $G/opengameart/breath-$i.mp3 "$T" 64k & f gasp$i $G/freesound/gasp-$i.mp3 "$T" 64k & done; wait
for i in 0 1 2 3 4; do for p in footstep_concrete:step_c footstep_wood:step_w footstep_carpet:step_s impactPunch_heavy:punchh impactPunch_medium:punchm impactSoft_heavy:soft impactMetal_medium:metal impactGlass_medium:glass impactPlank_medium:plank impactMining:stone impactPlate_light:plate; do f ${p#*:}$((i+1)) $G/impact-sounds/${p%%:*}_00$i.mp3 "$T" 64k & done; wait; done
for i in 1 2 3 4; do f tile$i $G/casino-audio/chips-collide-$i.mp3 "$T" 64k & f tilelay$i $G/casino-audio/chip-lay-$(( (i-1)%3+1 )).mp3 "$T" 64k & done; wait
for i in 1 2 3; do f splash$i $G/opengameart/splash-$i.mp3 "$T,atrim=0:1.2" 64k & f skid$i $G/freesound/tire_skid-$i.mp3 "$T,atrim=0:2.5" 64k & f clang$i $G/opengameart/clang-$i.mp3 "$T" 64k & done; wait
while read n p x; do f $n "$p" "$T${x:+,$x}" 72k & done <<L
horn $G/opengameart/car_horn-1.mp3 atrim=0:1.5
crash1 $G/opengameart/car_crash-1.mp3 atrim=0:3
crash2 $G/opengameart/car_crash-2.mp3 atrim=0:3
carstart $G/opengameart/car_start-1.mp3
siren $G/opengameart/siren-1.mp3 atrim=0:12
scream $G/opengameart/scream-1.mp3
cash $G/opengameart/cash-1.mp3
phone $G/opengameart/phone_ring-1.mp3 atrim=0:3
lighter $G/freesound/lighter-1.mp3
gate $G/freesound/gate-1.mp3 atrim=0:3
L
wait
while read n p x; do f $n "$M/Effects/$p" "$T${x:+,$x}" 72k & done <<L
door Doors/Door-Wood-Open-Close.ogg atrim=0:3
doormetal Doors/Door-Metal-Slam.ogg atrim=0:3
whoosh Moments/Whoosh-Stick.ogg
boom Moments/Boom-Low-Distant.ogg atrim=0:6
bowl Moments/Bell-Tibetan-Bowl.ogg atrim=0:9
riser Moments/Riser-Cymbal-Swell.ogg atrim=0:8
thunder1 Weather/Thunder-Distant-Rumble.ogg atrim=0:12
thunder2 Weather/Thunder-Mid-Crack-Rumble.ogg atrim=0:12
bottle Impacts/Glass-Break-Bottle.ogg atrim=0:2
woodcrack Impacts/Wood-Crack.ogg atrim=0:2
zap Interior/Spark-Zap-Short.ogg atrim=0:1.5
L
wait; ls $O | sed 's/.mp3//' | python3 -c "import sys,json;json.dump(sorted(sys.stdin.read().split()),open('$O/index.json','w'))"
