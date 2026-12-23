# The dev shell: Hugo, and the .web-assets link (fonts and MapLibre) that
# hugo.yaml mounts for `hugo server`.
{
  perSystem =
    {
      config,
      pkgs,
      ...
    }:
    {
      devShells.default = pkgs.mkShell {
        packages = [ pkgs.hugo ];
        shellHook = ''
          ln -sfn ${config.packages.web-assets} .web-assets
        '';
      };
    };
}
