export const DEFAULT_DIRECTIONS = [
  'DIRECTION DES AFFAIRES ADMINISTRATIVES ET DES RESSOURCES',
  'DIRECTION DES AFFAIRES JURIDIQUES ET DU CONTENTIEUX',
  'DIRECTION DES AFFAIRES SOCIALES, CULTURELLES, SPORTIVES',
  'DIRECTION DES RESSOURCES HUMAINES',
  'DIRECTION DES FINANCIERES ET COMPTABLES',
  'DIRECTION DES SERVICES SOCIO-CULTURELS ET DE LA PROMOTION',
  'POLICE MUNICIPALE',
  'REGIE MUNICIPALE',
  'SECRETARIAT GENERAL',
  'SERVICES ADMINISTRATIFS',
  'SERVICES SOCIOCULTURELS ET DE LA PROMOTION HUMAINE',
  'SERVICES TECHNIQUES ET MOYENS GENERAUX'
];

export const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS app_users (
    id text PRIMARY KEY,
    username text NOT NULL UNIQUE,
    full_name text NOT NULL,
    role text NOT NULL CHECK (role IN ('admin', 'agent')),
    active boolean NOT NULL DEFAULT true,
    password_hash text NOT NULL,
    salt text NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS app_sessions (
    token_hash text PRIMARY KEY,
    user_id text NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS app_sessions_user_idx ON app_sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS app_records (
    kind text NOT NULL,
    id text NOT NULL,
    data jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (kind, id)
  )`,
  `CREATE INDEX IF NOT EXISTS app_records_kind_idx ON app_records(kind)`,
  `CREATE INDEX IF NOT EXISTS app_records_mail_type_idx ON app_records ((data->>'type')) WHERE kind = 'mails'`,
  `CREATE INDEX IF NOT EXISTS app_records_mail_status_idx ON app_records ((data->>'status')) WHERE kind = 'mails'`,
  `CREATE UNIQUE INDEX IF NOT EXISTS app_records_mail_reference_idx ON app_records ((data->>'reference')) WHERE kind = 'mails' AND data->>'reference' IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS mail_counters (
    year integer NOT NULL,
    type text NOT NULL CHECK (type IN ('incoming', 'outgoing', 'internal')),
    value integer NOT NULL,
    PRIMARY KEY (year, type)
  )`,
  `CREATE TABLE IF NOT EXISTS attachments (
    id text PRIMARY KEY,
    mail_id text NOT NULL,
    name text NOT NULL,
    mime_type text NOT NULL,
    size integer NOT NULL CHECK (size >= 0),
    blob_url text NOT NULL,
    added_at timestamptz NOT NULL,
    added_by text NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS attachments_mail_idx ON attachments(mail_id)`
];

export function defaultRecords() {
  const createdAt = new Date().toISOString();
  return [
    ...DEFAULT_DIRECTIONS.map((name, index) => ({
      kind: 'directions',
      id: `dir-default-${index + 1}`,
      data: { id: `dir-default-${index + 1}`, name, createdAt }
    })),
    {
      kind: 'meta',
      id: 'settings',
      data: {
        key: 'settings',
        value: { organization: 'MAIRIE', city: '', country: 'Côte d’Ivoire', updatedAt: createdAt }
      }
    }
  ];
}
