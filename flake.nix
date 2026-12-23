{
  description = "BOYKOTT MAGAZIN website";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

    flake-parts = {
      url = "github:hercules-ci/flake-parts";
    };

    treefmt-nix = {
      url = "github:numtide/treefmt-nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };

    # not in nixpkgs, built into the web assets by nix/packages/archivo and nix/packages/maplibre-gl
    archivo = {
      url = "github:Omnibus-Type/Archivo";
      flake = false;
    };
    maplibre-gl = {
      # the npm package carries the built library; to update, change the version here
      url = "https://registry.npmjs.org/maplibre-gl/-/maplibre-gl-5.23.0.tgz";
      flake = false;
    };
  };

  outputs =
    inputs:
    inputs.flake-parts.lib.mkFlake { inherit inputs; } {
      systems = [ "x86_64-linux" ];
      imports = [ ./nix ];
    };
}
