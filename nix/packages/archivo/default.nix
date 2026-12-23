# Archivo as the site's web fonts: upright and italic, each in a Latin and a Latin Extended
# file (the faces assets/css/fonts.css declares), at normal width. Not in nixpkgs:
# the variable fonts come from the upstream repository (flake input `archivo`).
{ inputs, ... }:
{
  perSystem =
    { config, pkgs, ... }:
    let
      fonts = "${inputs.archivo}/fonts/variable";
    in
    {
      packages.archivo = pkgs.stdenvNoCC.mkDerivation {
        pname = "archivo-web";
        version = "0-unstable-${pkgs.lib.substring 0 8 inputs.archivo.lastModifiedDate}";

        dontUnpack = true;
        nativeBuildInputs = [ config.packages.subset-web-font ];

        buildPhase = ''
          runHook preBuild
          for subset in latin latin-ext; do
            subset-web-font "${fonts}/Archivo[wdth,wght].ttf" Archivo-$subset.woff2 \
              --subset $subset --pin wdth=100
            subset-web-font "${fonts}/Archivo-Italic[wdth,wght].ttf" Archivo-Italic-$subset.woff2 \
              --subset $subset --pin wdth=100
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
