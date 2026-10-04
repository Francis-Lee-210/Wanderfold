# Swaybound

Swaybound is a paper-style mobile platform game that uses your phone's sensors as part of the puzzles, paired with a web-based level editor where players can build, playtest and share their own stages. The desktop side is deployed and reachable at **https://wanderfold.app**.

## Features

- Story campaign pre-loaded and playable offline
- Touch controls and sensor-driven puzzles (tilt, motion and other phone sensors)
- Local progress and settings saved on the device
- Web level editor (Paper Workshop) for creating, editing and exporting stages
- Accounts with saved stage revisions
- Phone playtest: send a stage from the web editor to the app by QR code or PIN, with results reported back to the web
- Community sharing of reviewed stages, with basic moderation tools

## How to Run 
The simplest way to run is to use the deployed services:
- **Web:** https://wanderfold.app

- **Mobile:** download the APK [here] and install it on an Android phone. *(TODO: Build and link apk or remove this)*

Basic instructions for running the project yourself are below. For more detail and troubleshooting see the [docs guide here](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/blob/main/docs/SWAYBOUND_TEAM_PLAYTEST_GUIDE.md)

## Mobile - Clone and Run  
To run the mobile side from your computer, you will need to have Flutter (3.47.2) and either Android SDK or Xcode installed. 

### Clone the entire repository:
Then navigate to the /apps/mobile. 
To do both in the command line interface run:

```bash
git clone https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy.git
cd project-implementation-journalocracy/apps/mobile
```

### Install the flutter dependencies:

```bash
flutter pub get
```

### Run the app using flutter: 
You will need to connect/emulate your device using Android SDK or Xcode

If your device is the default (e.g. linked using an IDE)

```bash
flutter run
```

If you need to find your device use:
```bash
flutter devices
```

Then paste the device number after this:
```bash
flutter run -d 
```

### Troubleshooting 

**Expected to find project root in current working directory.**
Your working directory is incorrect - flutter needs to run from the apps/mobile directory inside the project.

## Run the Web editor Locally
Note: You don't need to do this to access the web editor - https://wanderfold.app is simplest.

You will need npm (11.19.0) and Node.js (24.20.0). 

**WINDOWS USERS** you will need to use WSL to run the scripts, and you must use the *linux filesystem* for the project **and** for all installed tools

From the repository root run the setup scripts:
```bash
bash scripts/setup-node.sh
bash scripts/node-tool.sh npm ci
```

Then find your flutter installation and export it as $SWAYBOUND_FLUTTER_SDK - for example:
```bash
export SWAYBOUND_FLUTTER_SDK="$HOME/flutter"
```

Then run the scripts to set up flutter and run the web client:
```bash
bash scripts/flutter-tool.sh pub get
bash scripts/node-tool.sh npm run dev --workspace @journalocracy/web -- --host 127.0.0.1 --port 5173 --strictPort
```

The locally hosted website should be reachable at http://127.0.0.1:5173/ 

### Troubleshooting

Anything mentioning pipefail using WSL - likely a line endings issue (it's reading pipefail\r) - try removing the \r line endings:
```bash
sed -i 's/\r$//' scripts/*.sh
```

## Run the Workshop including Backend
This requires the web editor to be setup first. You will also need PostgreSQL 16.

If PostgreSQL is not on the path, use this to tell the script where it is (It will add the required tools onto the path) - for example: 
```bash
export SWAYBOUND_PG_BIN="/usr/lib/postgresql/16/bin"
```

From the repository root - run setup scripts:
```bash
python3 scripts/local-db.py start
bash scripts/node-tool.sh npm run db:migrate --workspace @journalocracy/api
bash scripts/node-tool.sh npm run build --workspace @journalocracy/api
```

Then start the API and Web together:
```bash
bash scripts/node-tool.sh npm run local:start
bash scripts/node-tool.sh npm run local:status
```

The web client should now be reachable at http://127.0.0.1:5173/ and will connect to your local database. 


## Testing

**TODO**

