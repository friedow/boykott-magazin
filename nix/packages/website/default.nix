# The website, built by Hugo: the default package, and `nix flake check` builds it. A warning
# (unknown author, share image that is no image resource, raw HTML in content) fails the build.
{
  perSystem =
    { config, pkgs, ... }:
    let
      inherit (pkgs) lib;
      root = ../../..;
    in
    {
      packages.website = pkgs.stdenvNoCC.mkDerivation {
        name = "boykott-magazin-website";

        src = lib.fileset.toSource {
          inherit root;
          fileset = lib.fileset.unions [
            (root + "/hugo.yaml")
            (root + "/assets")
            (root + "/content")
            (root + "/data")
            (root + "/layouts")
            (root + "/static")
          ];
        };

        nativeBuildInputs = [ pkgs.hugo ];

        buildPhase = ''
          runHook preBuild
          ln -s ${config.packages.web-assets} .web-assets
          export HUGO_CACHEDIR="$TMPDIR/hugo-cache"
          hugo --minify --panicOnWarning --printPathWarnings
          runHook postBuild
        '';

        installPhase = ''
          runHook preInstall
          cp -r public $out
          runHook postInstall
        '';
      };

      packages.default = config.packages.website;
      checks.website = config.packages.website;
    };
}
