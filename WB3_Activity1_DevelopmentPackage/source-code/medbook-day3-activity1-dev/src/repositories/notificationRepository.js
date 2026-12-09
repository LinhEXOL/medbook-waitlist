async function create(client, { recipientPatientId = null, recipientRole = null, kind, offerId = null, vacancyId = null, message }) {
  await client.query(
    `insert into notifications (recipient_patient_id, recipient_role, kind, offer_id, vacancy_id, message)
     values ($1, $2, $3, $4, $5, $6)`,
    [recipientPatientId, recipientRole, kind, offerId, vacancyId, message],
  );
}

module.exports = { create };
