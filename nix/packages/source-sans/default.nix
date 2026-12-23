# Source Sans 3 from nixpkgs as the site's web fonts: upright and italic, each in a Latin and a
# Latin Extended file (the faces assets/css/fonts.css declares).
{
  perSystem =
    { config, pkgs, ... }:
    let
      inherit (pkgs) source-sans;
    in
    {
      packages.source-sans = pkgs.stdenvNoCC.mkDerivation {
        pname = "source-sans-web";
        inherit (source-sans) version;

        dontUnpack = true;
        nativeBuildInputs = [ config.packages.subset-web-font ];

        # tabular figures for the article tables (font-variant-numeric: tabular-nums)
        buildPhase = ''
          runHook preBuild
          for subset in latin latin-ext; do
            subset-web-font ${source-sans}/share/fonts/variable/SourceSans3VF-Upright.otf \
              SourceSans3-$subset.woff2 --subset $subset --feature tnum
            subset-web-font ${source-sans}/share/fonts/variable/SourceSans3VF-Italic.otf \
              SourceSans3-Italic-$subset.woff2 --subset $subset --feature tnum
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
