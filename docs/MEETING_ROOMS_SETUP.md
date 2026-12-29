# Meeting Rooms — LiveKit setup

Meeting Rooms use LiveKit Cloud for realtime audio/video. The Django API signs short-lived participant tokens; the API secret must never be exposed to the browser or committed to Git.

## 1. Create a LiveKit Cloud project

1. Create or sign in to a LiveKit Cloud account at https://cloud.livekit.io/.
2. Create a project on the Build plan.
3. In the project's API keys settings, create an API key and copy the key and secret.
4. Copy the project's WebSocket URL (it normally starts with `wss://`).

The Build plan currently includes 5,000 WebRTC participant minutes, 50 GB downstream transfer and 100 concurrent connections. The free-plan allowances are capped; connections fail after a hard limit is reached. Check the LiveKit pricing page before inviting users at scale.

## 2. Configure the Django backend

In Railway, open the `workspace-platform` project, select the backend service in the production environment, and add these service variables:

- `LIVEKIT_URL` — the project's WebSocket URL, e.g. `wss://your-project.livekit.cloud`
- `LIVEKIT_API_KEY` — the API key
- `LIVEKIT_API_SECRET` — the API secret

Keep all three variables on the backend service only. Do not add them to the frontend, `NEXT_PUBLIC_*` variables, source files, GitHub Actions output, or chat messages.

After saving the variables, deploy the backend service. Its startup migration command will apply the MeetingRoom migration.

## 3. Invite and access model

- A signed-in Workspace user can create a room.
- The creator receives host moderation permission.
- A signed-in Workspace user with the room's UUID invite link can join as a participant.
- The room list is private to its creator.
- Invite links are bearer links: anyone who obtains one and can sign in to Workspace can enter. Share them only with intended participants.

## 4. First end-to-end test

1. Sign in to Workspace and create a Meeting Room.
2. Open it and allow browser camera and microphone permissions.
3. Copy the invite link and open it in a second browser or device signed in to a different Workspace account.
4. Confirm both participants can see and hear one another, mute/unmute, turn camera on/off, use the in-call chat and share a screen.

If the backend returns a configuration message, verify all three LiveKit variables are present on the backend service and that the backend deployment has restarted successfully.

## 5. Current scope and next hardening steps

The current implementation provides room creation, creator-owned room listing, signed participant tokens, a host grant, invite links for authenticated Workspace accounts, and LiveKit's standard video-conference UI (including basic chat and screen sharing).

Before broad public release, add expiring/revocable invitation records, room deletion and lifecycle cleanup, participant moderation controls in the Workspace data model, usage monitoring/limits, and a privacy notice for audio/video communications. The app does not currently record meetings.
