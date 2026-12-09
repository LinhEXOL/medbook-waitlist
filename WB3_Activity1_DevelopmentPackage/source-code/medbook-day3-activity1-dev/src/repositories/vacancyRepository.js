async function findForUpdate(client, id) {
  const result = await client.query(
    "select id, slot_id, status from slot_vacancies where id = $1 for update",
    [id],
  );
  return result.rows[0] || null;
}

async function close(client, { id, status }) {
  const result = await client.query(
    `update slot_vacancies set status = $2, closed_at = now()
     where id = $1 and status = 'open'
     returning id`,
    [id, status],
  );
  return result.rows[0] || null;
}

module.exports = { findForUpdate, close };
