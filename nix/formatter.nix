# `nix fmt` and its check in `nix flake check`: nixfmt for the Nix files, Prettier for the
# stylesheets and scripts.
{ inputs, ... }:
{
  imports = [ inputs.treefmt-nix.flakeModule ];

  perSystem.treefmt = {
    projectRootFile = "flake.nix";
    programs = {
      nixfmt.enable = true;
      prettier = {
        enable = true;
        # Not the Go templates: prettier-plugin-go-template glues attributes written inside
        # {{ with }} blocks together and so changes the HTML.
        includes = [
          "assets/css/*.css"
          "assets/js/*.js"
        ];
        settings.printWidth = 120;
      };
    };
  };
}
