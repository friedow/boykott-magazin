# The flake's packages, one flake-parts module each. Each font package takes the upstream font
# (from nixpkgs where it has one) and puts out only the optimized WOFF2 files.
{
  imports = [
    ./archivo
    ./maplibre-gl
    ./source-sans
    ./source-serif
    ./subset-web-font
    ./web-assets
    ./website
  ];
}
