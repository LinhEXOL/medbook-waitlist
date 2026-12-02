const { pool } = require("./pool");

async function migrate() {
  await pool.query(`
    create table if not exists patients (
      id serial primary key,
      name varchar(150) not null,
      phone varchar(30) not null
    );

    create table if not exists users (
      id serial primary key,
      name varchar(150) not null,
      email varchar(150) unique not null,
      demo_password varchar(80) not null default 'demo123',
      role varchar(20) not null check (role in ('patient', 'staff')),
      patient_id integer references patients(id)
    );

    alter table users add column if not exists demo_password varchar(80) not null default 'demo123';

    create table if not exists specializations (
      id serial primary key,
      name varchar(120) unique not null
    );

    create table if not exists doctors (
      id serial primary key,
      name varchar(150) not null,
      title varchar(150) not null,
      room varchar(50) not null,
      specialization_id integer not null references specializations(id)
    );

    create table if not exists slots (
      id serial primary key,
      doctor_id integer not null references doctors(id),
      date date not null,
      start_time time not null,
      end_time time not null,
      status varchar(20) not null default 'available' check (status in ('available', 'booked'))
    );

    create table if not exists appointments (
      id serial primary key,
      patient_id integer not null references patients(id),
      slot_id integer not null references slots(id),
      status varchar(20) not null default 'booked' check (status in ('booked', 'confirmed', 'cancelled')),
      type varchar(20) not null default 'in_person' check (type in ('in_person', 'online')),
      created_at timestamptz not null default now()
    );

    create unique index if not exists one_active_appointment_per_slot
      on appointments(slot_id)
      where status in ('booked', 'confirmed');

    -- Waiting list (WB-3 Activity 1, CT-01 / CT-02). Nguồn DDL: ArchitectureBlueprint.md mục 5.1.
    -- Chỉ create if not exists, không alter bảng cũ (ADR-005, nguyên tắc I).
    create table if not exists waitlist_entries (
      id serial primary key,
      patient_id integer not null references patients(id),
      specialization_id integer not null references specializations(id),
      doctor_id integer references doctors(id),
      from_date date not null,
      to_date date not null,
      preferred_type varchar(20) not null default 'in_person'
        check (preferred_type in ('in_person', 'online')),
      priority smallint not null default 3 check (priority between 1 and 3),
      affected boolean not null default false,
      affected_appointment_id integer references appointments(id),
      note varchar(200),
      status varchar(20) not null default 'waiting'
        check (status in ('waiting', 'offered', 'scheduled', 'cancelled', 'expired')),
      cancel_reason varchar(20) check (cancel_reason in ('no_response', 'manual')),
      no_response_streak smallint not null default 0 check (no_response_streak >= 0),
      created_by integer not null references users(id),
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      check (to_date >= from_date),
      check ((status = 'cancelled') = (cancel_reason is not null)),
      check (not affected or affected_appointment_id is not null)
    );

    create unique index if not exists one_active_waitlist_per_patient_specialization
      on waitlist_entries(patient_id, specialization_id)
      where status in ('waiting', 'offered');

    create index if not exists waitlist_entries_candidate_idx
      on waitlist_entries(specialization_id, priority, created_at)
      where status = 'waiting';

    create table if not exists waitlist_priority_history (
      id serial primary key,
      waitlist_entry_id integer not null references waitlist_entries(id),
      old_priority smallint check (old_priority between 1 and 3),
      new_priority smallint not null check (new_priority between 1 and 3),
      reason varchar(200) not null check (length(btrim(reason)) > 0),
      changed_by integer not null references users(id),
      changed_at timestamptz not null default now()
    );

    create index if not exists waitlist_priority_history_entry_idx
      on waitlist_priority_history(waitlist_entry_id);

    create table if not exists slot_vacancies (
      id serial primary key,
      slot_id integer not null references slots(id),
      cause varchar(30) not null
        check (cause in ('appointment_cancelled', 'slot_reopened', 'slot_created')),
      status varchar(10) not null default 'open' check (status in ('open', 'closed')),
      outcome varchar(30) check (outcome in (
        'filled', 'unfilled_no_candidate', 'unfilled_max_offers', 'unfilled_near_start',
        'revoked', 'slot_changed', 'slot_unavailable', 'invalid_slot', 'processing_error')),
      attempts smallint not null default 0 check (attempts >= 0),
      last_error varchar(500),
      created_at timestamptz not null default now(),
      closed_at timestamptz,
      check (
        (status = 'open' and outcome is null and closed_at is null)
        or (status = 'closed' and outcome is not null and closed_at is not null)
      )
    );

    create unique index if not exists one_open_vacancy_per_slot
      on slot_vacancies(slot_id) where status = 'open';

    create index if not exists slot_vacancies_open_idx
      on slot_vacancies(created_at) where status = 'open';

    create index if not exists slot_vacancies_slot_idx on slot_vacancies(slot_id);

    create table if not exists slot_offers (
      id serial primary key,
      vacancy_id integer not null references slot_vacancies(id),
      slot_id integer not null references slots(id),
      waitlist_entry_id integer not null references waitlist_entries(id),
      patient_id integer not null references patients(id),
      status varchar(20) not null default 'pending'
        check (status in ('pending', 'accepted', 'declined', 'expired', 'revoked')),
      reason varchar(30),
      slot_date date not null,
      slot_start_time time not null,
      slot_end_time time not null,
      expires_at timestamptz not null,
      appointment_id integer references appointments(id),
      created_at timestamptz not null default now(),
      responded_at timestamptz,
      resolved_at timestamptz,
      check (
        (status = 'declined' and reason in ('patient', 'conflict', 'waitlist_cancelled'))
        or (status = 'revoked' and reason in ('staff', 'slot_changed'))
        or (status in ('pending', 'accepted', 'expired') and reason is null)
      ),
      check ((status = 'accepted') = (appointment_id is not null)),
      check ((status = 'pending') = (resolved_at is null))
    );

    create unique index if not exists one_pending_offer_per_slot
      on slot_offers(slot_id) where status = 'pending';

    create unique index if not exists one_pending_offer_per_patient
      on slot_offers(patient_id) where status = 'pending';

    create index if not exists slot_offers_due_idx
      on slot_offers(expires_at) where status = 'pending';

    create index if not exists slot_offers_vacancy_idx on slot_offers(vacancy_id);
    create index if not exists slot_offers_patient_slot_idx on slot_offers(patient_id, slot_id);
    create index if not exists slot_offers_entry_idx on slot_offers(waitlist_entry_id);

    -- Chỉ mục hiệu năng trên bảng cũ (HT-GAP-15, BR-41): không đổi cột, không đổi CHECK.
    create index if not exists appointments_patient_idx on appointments(patient_id);
    create index if not exists slots_doctor_date_idx on slots(doctor_id, date);
    create index if not exists slots_date_idx on slots(date);
  `);
}

if (require.main === module) {
  migrate()
    .then(() => pool.end())
    .catch((error) => {
      console.error(error);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { migrate };
