# Amir’s Room Content Studio

The Studio is available at `#/studio`. The hash route works when GitHub Pages serves the build under `/amirs-room/`. The public room loads published frame assignments in the background. Each unassigned frame uses its bundled print. The Studio can hold more than six photos and stores the six frame assignments separately.

## Connect an owner account

1. Create a Supabase project with **Enable Data API** and **Enable RLS on new tables automatically** checked. Leave **Grant API access to new tables automatically** unchecked. The migrations grant access explicitly. In **Authentication → Sign In / Providers**, keep the email provider enabled, turn off **Allow new users to sign up**, and keep anonymous sign-ins disabled. In **Authentication → Users**, create or invite the owner account and copy its user UUID after confirming the account.
2. Apply the files in `supabase/migrations` in filename order to the project. You can use the SQL Editor for a new project or `supabase db push` against a linked project. The files create the tables, exactly six frame slots, a private media bucket and access policies. They do not designate an owner on their own.
3. Run this with the owner's actual UUID in the SQL Editor. The command intentionally refuses to overwrite an existing authorization.

   ```sql
   insert into app_private.studio_owner (user_id)
   values ('REPLACE_WITH_OWNER_USER_UUID');
   ```

4. Set the GitHub repository’s **Settings → Secrets and variables → Actions → Variables** `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the project URL and its publishable key. These two values are public configuration. Keep the database password and privileged keys out of both variables and source control. The build rejects credentials other than a publishable or legacy anon key before bundling the site. Run the existing Pages workflow once to incorporate the configuration.
5. Open `/amirs-room/#/studio`, sign in, and upload, publish and assign a photograph. Open the public room in a signed-out window. The gallery refreshes on focus and every 20 seconds while visible. Later edits need no rebuild.

[Supabase Auth configuration](https://supabase.com/docs/guides/auth/general-configuration) · [Storage permissions](https://supabase.com/docs/guides/storage/security/permissions)

## Local development

Use `supabase start` with Docker. The local configuration disables public sign-up while leaving password login enabled. Create a local owner through the local Auth dashboard, then insert that user's UUID as above. Put the local API URL and local publishable key in the ignored `.env.development.local` file and run `npm run dev`. Optional modules can share the same owner check, session and navigation.

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=LOCAL_PUBLISHABLE_KEY
```

A photo has three immutable variants. A replacement becomes current only after all three variants exist. The bucket remains private. Public downloads require a published record and the current revision, and anonymous clients cannot mint signed download links. If a browser closes mid-upload, any incomplete revision stays private. A foreign key prevents deletion while a photo is assigned to a frame. Unpublishing preserves its assignment in the Studio and restores the bundled print in the public room.

## Local access checks

Run `node scripts/verify-memories-access.mjs` with `MEMORIES_TEST_URL`, `MEMORIES_TEST_ANON_KEY`, `MEMORIES_TEST_OWNER_EMAIL`, `MEMORIES_TEST_OWNER_PASSWORD`, `MEMORIES_TEST_OTHER_EMAIL` and `MEMORIES_TEST_OTHER_PASSWORD` in the environment. The test only accepts a loopback URL and requires two pre-created users with exactly one designated owner. It creates a temporary memory, verifies access through each role, and removes its data.
