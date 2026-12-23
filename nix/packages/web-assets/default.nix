# The files the site takes from the font packages and maplibre-gl, laid out as its assets/
# expects them: fonts/*.woff2 and vendor/maplibre-gl/. hugo.yaml mounts this into assets/ through
# the .web-assets link that the dev shell and the website build make. Copies, not links: Hugo
# ignores links within a mount.
{
  perSystem =
    { config, pkgs, ... }:
    let
      fonts = [
        config.packages.archivo
        config.packages.source-sans
        config.packages.source-serif
      ];
    in
    {
      packages.web-assets = pkgs.runCommand "boykott-web-assets" { } ''
        mkdir -p $out/fonts $out/vendor
        for font in ${pkgs.lib.escapeShellArgs fonts}; do
          cp $font/share/fonts/woff2/*.woff2 $out/fonts/
        done
        cp -r ${config.packages.maplibre-gl}/share/maplibre-gl $out/vendor/maplibre-gl
      '';
    };
}
