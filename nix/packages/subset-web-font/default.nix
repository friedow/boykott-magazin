# subset-web-font: cuts a font down to one character subset and writes it as WOFF2; see
# subset-web-font.py.
{
  perSystem =
    { pkgs, ... }:
    {
      packages.subset-web-font = pkgs.writers.writePython3Bin "subset-web-font" {
        libraries = [
          pkgs.python3Packages.fonttools
          pkgs.python3Packages.brotli
        ];
        flakeIgnore = [ "E501" ]; # the unicode ranges are long
      } ./subset-web-font.py;
    };
}
