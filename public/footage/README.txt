DROP REAL FOOTAGE HERE.

Expected filenames (all referenced from content/content.json):

  showreel.mp4            1920x1080 H.264, ~15s loop. Feeds the hero shader.
  showreel-poster.jpg     The LCP image. ~1600px wide, compressed hard.
  showreel.vtt            WebVTT captions.

  paragraph-01.mp4 / .jpg   1080x1920 vertical + poster
  paragraph-02.mp4 / .jpg
  forge-01.mp4 / .jpg
  holdstill-01.mp4 / .jpg
  apex-01.mp4 / .jpg
  noon-01.mp4 / .jpg
  thirdcut-01.mp4 / .jpg

  team-01.jpg .. team-04.jpg   4:5 portraits, full colour (duotone is CSS).

  scrub/frame-0001.jpg .. frame-0048.jpg
      Optional. The "ONE SHOOT, ONE MONTH" section draws itself on canvas
      until these exist, then switches to the real sequence automatically.

Prefer Mux? Set muxPlaybackId on any source in content.json and the
component swaps to Mux Player with no code change. See README.md.
