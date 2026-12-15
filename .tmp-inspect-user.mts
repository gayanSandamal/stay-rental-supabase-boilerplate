/* READ-ONLY. Enumerates what a hard delete of a user would destroy. */

import postgres from 'postgres';

const url = process.env.DATABASE_URL!;
const sql = postgres(url, { max: 1 });

async function main(){


  const id = Number(process.argv[2] ?? 40);

  const rows = await sql`
    select id, name, email, role, phone, wa_phone, wa_phone_verified_at,
           deleted_at, banned_at, created_at, auth_user_id is not null as has_auth
    from users where id = ${id}`;
  console.log('--- users row ---');
  console.log(JSON.stringify(rows, null, 2));

  if (rows.length) {
    const [u] = rows;
    console.log('\n--- admins/ops on this instance (who else can reach back-office) ---');
    console.log(JSON.stringify(
      await sql`select id, name, email, role from users
                where role in ('admin','ops') and deleted_at is null order by id`, null, 2));

    console.log('\n--- landlord row ---');
    console.log(JSON.stringify(
      await sql`select id, user_id, landlord_plan_tier, kyc_verified from landlords where user_id = ${id}`, null, 2));

    console.log('\n--- listings by status (ALL, incl. archived/expired) ---');
    console.log(JSON.stringify(
      await sql`select l.status, count(*)::int as n
                from listings l join landlords ld on ld.id = l.landlord_id
                where ld.user_id = ${id} group by l.status order by l.status`, null, 2));

    console.log('\n--- listing ids + photo counts ---');
    console.log(JSON.stringify(
      await sql`select l.id, l.title, l.status, l.created_at,
                       coalesce(json_array_length(nullif(l.photos,'')::json),0) as photos
                from listings l join landlords ld on ld.id = l.landlord_id
                where ld.user_id = ${id} order by l.id`, null, 2));

    console.log('\n--- related row counts ---');
    const counts = await sql`
      select 'saved_searches' t, count(*)::int n from saved_searches where user_id = ${id}
      union all select 'notifications', count(*)::int from notifications where user_id = ${id}
      union all select 'user_contact_numbers', count(*)::int from user_contact_numbers where user_id = ${id}
      union all select 'landlord_access_tokens', count(*)::int from landlord_access_tokens where user_id = ${id}
      union all select 'audit_logs(actor)', count(*)::int from audit_logs where user_id = ${id}
      union all select 'business_account_members', count(*)::int from business_account_members where user_id = ${id}
      order by 1`;
    console.log(JSON.stringify(counts, null, 2));

    console.log('\n--- live social posts that must be pulled down first ---');
    console.log(JSON.stringify(
      await sql`select sp.platform, sp.status, count(*)::int n
                from listing_social_posts sp
                join listings l on l.id = sp.listing_id
                join landlords ld on ld.id = l.landlord_id
                where ld.user_id = ${id} group by 1,2`, null, 2));
  }
  await sql.end();
}
main().catch(e=>{console.error(e);process.exit(1)});
