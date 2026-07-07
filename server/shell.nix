{ pkgs ? import <nixpkgs> {} }:

# Mongo itself is run via Docker (`docker run -d -p 27017:27017 mongo:7`) —
# nixpkgs' mongodb package is unfree (SSPL) and slow/unreliable to build from
# source on darwin. This shell just gives you a pinned Node.js for the API.
pkgs.mkShell {
  buildInputs = [ pkgs.nodejs_22 ];

  shellHook = ''
    echo "Clean Bharat server dev shell"
    echo "  1) docker run -d --name cb-mongo -p 27017:27017 mongo:7"
    echo "  2) cp .env.example .env   (first time only)"
    echo "  3) npm install && npm run dev"
  '';
}
