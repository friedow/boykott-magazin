# The flake's outputs as flake-parts modules.
{
  imports = [
    ./devshell.nix
    ./formatter.nix
    ./packages
  ];
}
