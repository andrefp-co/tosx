# TOSX

A terminal-style operating system that runs in the browser: a boot sequence, a login screen and a desktop with a working shell. Plain HTML, CSS and JavaScript, no framework and no build step.

[Run locally](#run-it) · [Command reference](#commands) · [Shell tests](#check-the-shell)

## First session

After boot, enter `andrfp.co`. The login is part of the simulation. Try these commands one at a time.

```text
help
projects
projects open 1
notes add Inspect the boot sequence
notes
```

The first project should be **TOSX Terminal SPA**. Press ↑ to recall the last command, or type `pro` and press Tab to complete `projects`. Refresh and log in again to see the saved note. Use `notes del <n>` with its displayed number to remove it.

## Features

- **Boot and login.** A scripted boot log, then a login prompt. The username is `andrfp.co`.
- **Shell.** Command history with the arrow keys, autocomplete, and help text for every command.
- **Projects.** `projects` lists entries from `projects.json`; `projects open <n>` shows one.
- **Notes.** `notes add`, `notes edit`, `notes del` and `notes clear`, saved in the browser's local storage.

## Commands

| Command | What it does |
|---|---|
| `help` | Lists the commands |
| `about` | About TOSX |
| `projects` | Lists projects; `projects open <n>` for details |
| `notes` | Lists notes; `add <text>`, `edit <n> <text>`, `del <n>`, `clear` |
| `clear` | Clears the visible terminal output |
| `docs` | Prints the link to this README |

## Run it

Serve the folder with any static server and open it in a browser:

```bash
git clone https://github.com/andrefp-co/tosx.git
cd tosx
python3 -m http.server 8000 --bind 127.0.0.1
# then open http://127.0.0.1:8000
```

Opening `index.html` straight from the file system works too, except for `projects`, which loads `projects.json` and needs a server.

## Check the shell

From the repository root with Node.js 24, run the following checks. No packages are required.

```bash
node --check main.js
node test-shell.cjs
```

The test uses simulated browser elements and the bundled project data. It checks login, commands, notes, command recall and completion. Check layout and focus in a browser separately.

## Files

| File | Purpose |
|---|---|
| `index.html` | Boot screen, login and desktop markup |
| `style.css` | Terminal and desktop styling |
| `main.js` | Boot sequence, login, shell, commands, history and autocomplete |
| `projects.json` | Data for the `projects` command |
| `notes.json` | Sample notes |

## Author

Andres Peña · [andres.swort.net](https://andres.swort.net)
