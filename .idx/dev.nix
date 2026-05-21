# Firebase Studio workspace configuration for ETI Multiempresa
# Docs: https://firebase.google.com/docs/studio/customize-workspace
{ pkgs, ... }: {
  channel = "stable-24.05";

  # Paquetes disponibles en el workspace
  packages = [
    pkgs.nodejs_20
    pkgs.nodePackages.firebase-tools
  ];

  # Variables de entorno
  env = {};

  idx = {
    # Extensiones VS Code útiles para Next.js + Firebase
    extensions = [
      "dbaeumer.vscode-eslint"
      "esbenp.prettier-vscode"
      "bradlc.vscode-tailwindcss"
      "toba.vsfire"
    ];

    # Workspace lifecycle hooks
    workspace = {
      # Se ejecuta UNA VEZ cuando se crea el workspace
      onCreate = {
        # Instala dependencias raíz
        npm-install = "npm install --no-audit --no-fund --prefer-offline";
        # Instala dependencias de Cloud Functions
        functions-install = "cd functions && npm install --no-audit --no-fund --prefer-offline && cd ..";
        # Abre archivos importantes al primer arranque
        default.openFiles = [
          "README.md"
          "docs/DEPLOY.md"
          "src/app/app/App.jsx"
        ];
      };
      # Se ejecuta cada vez que se arranca el workspace
      onStart = {
        # nada por ahora; activar `npm run dev` si lo quieres auto
      };
    };

    # Configuración de Previews (vista previa web embebida)
    previews = {
      enable = true;
      previews = {
        web = {
          # Levanta Next.js en el puerto que Studio le asigna
          command = [ "npm" "run" "dev" "--" "-p" "$PORT" "-H" "0.0.0.0" ];
          manager = "web";
        };
      };
    };
  };
}
