# MapLibre GL JS, the shop map's library: the built script, its stylesheet and the licence. Not
# in nixpkgs: taken from its npm package (flake input `maplibre-gl`).
{ inputs, ... }:
{
  perSystem =
    { pkgs, ... }:
    {
      packages.maplibre-gl = pkgs.stdenvNoCC.mkDerivation {
        pname = "maplibre-gl";
        inherit (pkgs.lib.importJSON "${inputs.maplibre-gl}/package.json") version;

        src = inputs.maplibre-gl;

        installPhase = ''
          runHook preInstall
          install -Dm644 -t $out/share/maplibre-gl dist/maplibre-gl.js dist/maplibre-gl.css LICENSE.txt
          runHook postInstall
        '';
      };
    };
}
