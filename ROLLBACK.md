# Rollback guide

Everything that existed before the merge on **2026-10-03 at 05:03 IST** can be restored. There are three levels of restore; use the smallest one that solves your problem.

## What was saved
| Where | What |
|---|---|
| `~/Downloads/issac_newton/` | The teammate's original folder. **The merge never modified it.** |
| `_backups/2026-10-03_pre-merge/` (git-ignored) | `pehchaan-app.tar.gz` (our app), `issac_newton.tar.gz` (teammate's code), `supabase_public.dump` and `.sql` (full DB schema and data), `auth_users.csv`, `row_counts.txt`, `pehchaan-app.nested-git/` (the old create-next-app repo), `SHA256SUMS`, `MANIFEST.md` |
| git tags in this repo | `pre-merge-ours` (our app before the merge), `teammate-import` (teammate's code added unchanged, except that the hard-coded DB password was redacted) |

Check that the backups are intact:
```bash
cd _backups/2026-10-03_pre-merge && shasum -a 256 -c SHA256SUMS
```

## Level 1: code only
```bash
git log --oneline                 # see every merge step
git checkout pre-merge-ours       # our original Next.js app (folder name: pehchaan-app)
git checkout main                 # back to the merged version
```
Or unpack the archives into a fresh folder:
```bash
mkdir /tmp/restore && tar -xzf _backups/2026-10-03_pre-merge/pehchaan-app.tar.gz -C /tmp/restore
tar -xzf _backups/2026-10-03_pre-merge/issac_newton.tar.gz -C /tmp/restore
```

## Level 2: database, surgical (recommended)
This undoes migration V12 and deletes every row and login created after the cut-off. The teammate's original data is kept. It has been tested: on the live database, a dry run returned **identical row counts** to `row_counts.txt`.

```bash
# 0. Stop all three apps first.
cd backend && set -a && source .env && set +a
export PGPASSWORD="$DB_PASSWORD"
CONN="postgresql://$DB_USER@$(echo "$DB_URL" | sed -E 's#^jdbc:postgresql://##; s#\?.*##')?sslmode=require"

# 1. Optional dry run (changes nothing):
(sed 's/^COMMIT;$/ROLLBACK;/' ../rollback/rollback_v12.sql) | psql "$CONN" -v ON_ERROR_STOP=1

# 2. Apply:
psql "$CONN" -v ON_ERROR_STOP=1 -f ../rollback/rollback_v12.sql

# 3. Remove the logins created by the merge, and the role tag added to the 4 original accounts:
cd .. && node --env-file=web/.env rollback/delete_demo_auth_users.mjs          # shows what it would do
node --env-file=web/.env rollback/delete_demo_auth_users.mjs --yes             # does it
```
Then run the teammate's original backend from `~/Downloads/issac_newton/Backend` (or `git checkout teammate-import`). Its Flyway history will be at V11 again.

## Level 3: database, full restore (last resort, destructive)
This replaces the whole `public` schema with the backup. Any data added since then is lost.
```bash
pg_restore --clean --if-exists --no-owner --schema=public -d "$CONN" _backups/2026-10-03_pre-merge/supabase_public.dump
psql "$CONN" -c "select count(*) from users"     # expect 4
```
Supabase Auth users are not part of `public`. Use Level 2, step 3, for those. `auth_users.csv` records the original 4 accounts.
