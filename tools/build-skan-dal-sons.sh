#!/usr/bin/env bash
# Bruitages de SKÅN-DAL (jeux/son/skan-dal/*.ogg) : coupe les silences, met tout au même niveau, mono, Opus léger. Il faut ffmpeg et python3.
# Usage : tools/build-skan-dal-sons.sh <dossier des archives dépliées>
# Tout vient d'OpenGameArt, licence CC0. Un sous-dossier par archive, du nom du fichier téléchargé :
#   MoreSounds/     https://opengameart.org/content/202-more-sound-effects (OwlishMedia)
#   100-CC0-SFX_0/  https://opengameart.org/content/100-cc0-sfx (rubberduck)
#   sfx_100_v2/     https://opengameart.org/content/100-cc0-sfx-2 (rubberduck)
#   doors/          https://opengameart.org/content/door-open-door-close-set (qubodup)
#   snd_purchase_0.wav   https://opengameart.org/content/purchasing-sound-effect (Spring Spring)
set -euo pipefail
S="$1"; OUT="$(cd "$(dirname "$0")/.." && pwd)/jeux/son/skan-dal"; mkdir -p "$OUT"
# nom, source, durée maximale (s), niveau de crête (dB), renfort avant limiteur (dB, pour les bruits faits d'un seul petit pic)
fait() {
  local f="$S/$2" net="highpass=f=70,silenceremove=start_periods=1:start_threshold=-38dB,asetpts=N/SR/TB,atrim=0:$3,afade=t=out:st=$(python3 -c "print(round($3-.08,2))"):d=0.08"
  local pic; pic="$(ffmpeg -hide_banner -i "$f" -af "aresample=48000,$net,volumedetect" -ac 1 -f null - 2>&1 | grep -oE 'max_volume: -?[0-9.]+' | grep -oE '\-?[0-9.]+$')"
  ffmpeg -v error -y -i "$f" -map 0:a -map_metadata -1 -af "aresample=48000,$net,volume=$(python3 -c "print($4-($pic)+${5:-0})")dB,alimiter=limit=$(python3 -c "print(10**($4/20))"):level=0" -ac 1 -c:a libopus -b:a 48k "$OUT/$1.ogg"
}
D=doors/qubodup-DoorSet/ogg/qubodup-DoorOpen; C=100-CC0-SFX_0; M=MoreSounds
fait salle1 ${D}02.ogg 0.5 -6;  fait salle2 ${D}03.ogg 0.6 -6;  fait salle3 ${D}06.ogg 0.5 -6
fait escalator sfx_100_v2/sfx100v2_air_02.ogg 1 -8            # un souffle de porte automatique : entrée du magasin et escalator
fait sac $M/Plastic/Plastic_12.wav 0.7 -8 12
fait bois $C/wooden_02.ogg 0.4 -5;  fait metal sfx_100_v2/sfx100v2_metal_05.ogg 0.45 -8 6;  fait tissu $M/Cloth/Cloth_06.wav 0.6 -5
fait plastique $M/Plastic/Plastic_07.wav 0.4 -6 10;  fait vaisselle $C/dishes_02.ogg 0.5 -8;  fait papier $C/paper_02.ogg 0.55 -6
fait jette $C/slam_03.ogg 0.5 -6;  fait tourne $C/switch_01.ogg 0.2 -12;  fait manger $C/plop_02.ogg 0.25 -6
fait piege $C/spring_01.ogg 1.1 -5;  fait cafe $C/dishes_04.ogg 0.6 -7;  fait neon $C/switch_02.ogg 0.3 -6
fait achat $M/Money/Money_24.wav 0.5 -6 6;  fait cloche $C/bell_02.ogg 0.5 -9;  fait vente snd_purchase_0.wav 2 -6 9
ls -l "$OUT"
