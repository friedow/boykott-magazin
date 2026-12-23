# Source Serif 4 from nixpkgs as the site's web fonts: upright and italic, each in a Latin and a
# Latin Extended file (the faces assets/css/fonts.css declares). The optical size
# axis stays, so text and headings each get their cut.
{
  perSystem =
    { config, pkgs, ... }:
    let
      inherit (pkgs) source-serif;
    in
    {
      packages.source-serif = pkgs.stdenvNoCC.mkDerivation {
        pname = "source-serif-web";
        inherit (source-serif) version;

        dontUnpack = true;
        nativeBuildInputs = [ config.packages.subset-web-font ];

        # tabular figures for the article tables (font-variant-numeric: tabular-nums)
        buildPhase = ''
          runHook preBuild
          for subset in latin latin-ext; do
            subset-web-font ${source-serif}/share/fonts/variable/SourceSerif4Variable-Roman.otf \
              SourceSerif4-$subset.woff2 --subset $subset --feature tnum
            subset-web-font ${source-serif}/share/fonts/variable/SourceSerif4Variable-Italic.otf \
              SourceSerif4-Italic-$subset.woff2 --subset $subset --feature tnum
          done
          runHook postBuild
        '';

        installPhase = ''
          runHook preInstall
          install -Dm644 -t $out/share/fonts/woff2 *.woff2
          runHook postInstall
        '';
      };
    };
}
