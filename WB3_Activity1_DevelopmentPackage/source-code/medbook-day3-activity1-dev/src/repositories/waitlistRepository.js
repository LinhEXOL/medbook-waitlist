async function markFulfilled(client, { id, patientId }) {
  const result = await client.query(
    `update waitlist_entries set status = 'fulfilled'
     where id = $1 and patient_id = $2 and status = 'waiting'
     returning id`,
    [id, patientId],
  );
  return result.rows[0] || null;
}

module.exports = { markFulfilled };
