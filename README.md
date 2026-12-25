<img src=".github/banner.jpg" alt="NeruWake, a VS Code extension that times your coding day, as 24 hours above a status bar" width="100%">

# NeruWake

A clock in the VS Code status bar that keeps your coding day: when you started, how long you have been active, and which languages you used. A day with it goes like this:

| When | What happens |
| --- | --- |
| You open VS Code | A session starts. Turn that off with `autoStart` |
| You open, edit or save a file | Its language starts counting, the previous one stops |
| Every 30 seconds | The clock in the status bar is updated |
| You run Show Daily Statistics | A panel with your time, files and languages |
| You close VS Code | The session ends. The numbers are only kept if you connect Supabase, see below |

## Trying it

```sh
npm install
npm run compile
```

Open the folder in VS Code and press F5. To install it for real, run `npm run package` and install the `.vsix` file.

In the Command Palette, everything starts with `NeruWake:`. Start Tracking Session, Stop Tracking Session, Show Daily Statistics, Sync to GitHub Profile, Open Settings.

| Setting (`neruwake.*`) | Default |
| --- | --- |
| `autoStart` | `true` |
| `theme` | `minimal` |
| `timezone` | `UTC` |
| `githubIntegration.enabled` | `false` |
| `githubIntegration.username` | empty |
| `githubIntegration.updateTime` | `23:59` |

## Keeping the numbers

That takes a Supabase project. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in the shell that starts VS Code, because the extension does not load `.env`. The tables are `sessions`, `language_usage` and `user_preferences`. There is no migration file, so you create them yourself.

One thing to fix first: the extension writes column names like `userId` and searches for `user_id`.

## In progress

- **GitHub sync.** "Sync to GitHub Profile" builds the README text and reports success, but the upload is simulated and nothing is sent. It asks for a `GITHUB_TOKEN`, and `updateTime` has no effect yet
- **Themes** for that README: `minimal`, `dark` and `professional` have their own design, `gradient` and `animated` still copy the first two
- **Idle time** is counted as active. The code for pausing is there and not connected yet
- **The statistics panel** shows the numbers from the last time you opened it, so open it twice
- **Tests:** `npm test` points to a file that is not in the repo

MIT, see [LICENSE](LICENSE).
