#!/usr/bin/env bash
# Build ffmpeg, ffprobe and whisper-cli for the macOS (Apple Silicon) app bundle.
#
# Built from source because no prebuilt download fits: the usual static macOS ffmpeg
# builds are GPL, and whisper.cpp does not publish a macOS CLI. This ffmpeg is LGPL
# (no --enable-gpl, no --enable-nonfree); H.264 is encoded by macOS VideoToolbox.
#
# Needs: Xcode command line tools and cmake.
# Output: apps/desktop/bin/darwin-arm64/
set -euo pipefail

FFMPEG_VERSION=8.1.4
LIBVPX_VERSION=1.15.2
OPUS_VERSION=1.5.2
WHISPER_VERSION=1.9.6

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="${WORK_DIR:-$ROOT/.mac-tools}"
OUT="$ROOT/apps/desktop/bin/darwin-arm64"
JOBS="${JOBS:-4}"
export MACOSX_DEPLOYMENT_TARGET=12.0

[ "$(uname -sm)" = "Darwin arm64" ] || { echo "Run this on an Apple Silicon Mac." >&2; exit 1; }
command -v cmake >/dev/null || { echo "cmake is required (brew install cmake)." >&2; exit 1; }
mkdir -p "$WORK" "$OUT/licenses"
cd "$WORK"

fetch() { # url file
  [ -f "$2" ] || { curl -fL --retry 3 -o "$2.part" "$1" && mv "$2.part" "$2"; }
}

build_ffmpeg() {
  fetch "https://github.com/webmproject/libvpx/archive/refs/tags/v$LIBVPX_VERSION.tar.gz" libvpx.tar.gz
  fetch "https://ffmpeg.org/releases/ffmpeg-$FFMPEG_VERSION.tar.xz" "ffmpeg-$FFMPEG_VERSION.tar.xz"
  fetch "https://downloads.xiph.org/releases/opus/opus-$OPUS_VERSION.tar.gz" opus.tar.gz
  rm -rf libvpx opus ffmpeg && mkdir libvpx opus ffmpeg
  tar -xzf opus.tar.gz -C opus --strip-components=1
  tar -xzf libvpx.tar.gz -C libvpx --strip-components=1
  tar -xJf "ffmpeg-$FFMPEG_VERSION.tar.xz" -C ffmpeg --strip-components=1

  (cd libvpx && ./configure --prefix="$WORK/prefix" --target=arm64-darwin21-gcc \
      --enable-vp9-highbitdepth --disable-examples --disable-tools --disable-docs \
      --disable-unit-tests --enable-pic && make -j"$JOBS" && make install)

  (cd opus && ./configure --prefix="$WORK/prefix" --disable-shared --enable-static \
      --disable-doc --disable-extra-programs && make -j"$JOBS" && make install)

  # --disable-autodetect keeps Homebrew libraries out of the binary.
  (cd ffmpeg && PKG_CONFIG_LIBDIR="$WORK/prefix/lib/pkgconfig" ./configure \
      --prefix="$WORK/prefix" --cc=clang --pkg-config-flags=--static \
      --disable-autodetect --disable-doc --disable-ffplay --disable-debug \
      --enable-videotoolbox --enable-audiotoolbox --enable-zlib --enable-libvpx --enable-libopus \
      && make -j"$JOBS" ffmpeg ffprobe)
  cp ffmpeg/ffmpeg ffmpeg/ffprobe "$OUT/"
  cp ffmpeg/COPYING.LGPLv2.1 "$OUT/licenses/ffmpeg-LGPLv2.1.txt"
  cp libvpx/LICENSE "$OUT/licenses/libvpx.txt"
  cp opus/COPYING "$OUT/licenses/opus.txt"
}

build_whisper() {
  fetch "https://github.com/ggml-org/whisper.cpp/archive/refs/tags/v$WHISPER_VERSION.tar.gz" whisper.tar.gz
  rm -rf whisper && mkdir whisper && tar -xzf whisper.tar.gz -C whisper --strip-components=1
  # GGML_NATIVE=OFF: a build made on a newer chip must still run on an M1.
  cmake -S whisper -B whisper/build -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF \
    -DGGML_NATIVE=OFF -DGGML_METAL_EMBED_LIBRARY=ON -DGGML_OPENMP=OFF -DWHISPER_BUILD_TESTS=OFF
  cmake --build whisper/build --target whisper-cli -j "$JOBS"
  cp whisper/build/bin/whisper-cli "$OUT/"
  cp whisper/LICENSE "$OUT/licenses/whisper.cpp.txt"
}

case "${1:-all}" in
  ffmpeg) build_ffmpeg ;;
  whisper) build_whisper ;;
  all) build_ffmpeg; build_whisper ;;
  *) echo "usage: $0 [ffmpeg|whisper|all]" >&2; exit 1 ;;
esac
echo "Done: $OUT"
