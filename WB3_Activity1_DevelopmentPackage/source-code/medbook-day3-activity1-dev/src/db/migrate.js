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

    -- Danh sách chờ (ENT-01 → ENT-04, Blueprint §3.1)
    create table if not exists waitlist_entries (
      id serial primary key,
      patient_id integer not null references patients(id),
      specialization_id integer not null references specializations(id),
      doctor_id integer references doctors(id),
      priority varchar(10) not null check (priority in ('urgent', 'high', 'normal')),
      status varchar(20) not null default 'waiting' check (status in ('waiting', 'fulfilled', 'removed')),
      created_by integer references users(id),
      created_at timestamptz not null default now()
    );

    create table if not exists slot_vacancies (
      id serial primary key,
      slot_id integer not null references slots(id),
      reason varchar(20) not null check (reason in ('cancelled', 'reopened')),
      source_appointment_id integer references appointments(id),
      status varchar(20) not null default 'open'
        check (status in ('open', 'filled', 'exhausted', 'too_late', 'slot_taken')),
      created_at timestamptz not null default now(),
      closed_at timestamptz
    );

    create table if not exists slot_offers (
      id serial primary key,
      vacancy_id integer not null references slot_vacancies(id),
      slot_id integer not null references slots(id),
      waitlist_entry_id integer not null references waitlist_entries(id),
      patient_id integer not null references patients(id),
      status varchar(20) not null default 'pending'
        check (status in ('pending', 'accepted', 'declined', 'expired', 'invalidated')),
      slot_date date not null,
      slot_start time not null,
      slot_end time not null,
      created_at timestamptz not null default now(),
      expires_at timestamptz not null,
      responded_at timestamptz,
      appointment_id integer references appointments(id)
    );

    create table if not exists notifications (
      id serial primary key,
      recipient_patient_id integer references patients(id),
      recipient_role varchar(20) check (recipient_role in ('staff')),
      kind varchar(40) not null,
      offer_id integer references slot_offers(id),
      vacancy_id integer references slot_vacancies(id),
      message text not null,
      created_at timestamptz not null default now(),
      check ((recipient_patient_id is null) <> (recipient_role is null))
    );

    -- CX-02: ảnh chụp giờ kết thúc (DB tạo trước bản sửa này chưa có cột)
    alter table slot_offers add column if not exists slot_end time;

    -- DC-1, DC-2: mỗi slot và mỗi bệnh nhân tối đa một đề xuất pending
    create unique index if not exists one_pending_offer_per_slot
      on slot_offers(slot_id) where status = 'pending';
    create unique index if not exists one_pending_offer_per_patient
      on slot_offers(patient_id) where status = 'pending';
    -- DC-3: mỗi slot tối đa một vacancy open
    create unique index if not exists one_open_vacancy_per_slot
      on slot_vacancies(slot_id) where status = 'open';
    -- DC-4 (C-1): một lượt chờ waiting cho mỗi bệnh nhân, mỗi chuyên khoa
    create unique index if not exists one_waiting_entry_per_patient_specialization
      on waitlist_entries(patient_id, specialization_id) where status = 'waiting';
    -- DC-10
    create index if not exists waitlist_entries_status_specialization
      on waitlist_entries(status, specialization_id);
    create index if not exists slot_offers_vacancy_patient on slot_offers(vacancy_id, patient_id);
    create index if not exists appointments_patient on appointments(patient_id);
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
