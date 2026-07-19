DROP TABLE IF EXISTS breeder_benefit CASCADE;
DROP TABLE IF EXISTS benefit CASCADE;
DROP TABLE IF EXISTS adoption CASCADE; -- TODO: Replace DROP TABLE with CREATE TABLE IF NOT EXISTS
DROP TABLE IF EXISTS recognitions CASCADE;
DROP TABLE IF EXISTS file CASCADE;
DROP TABLE IF EXISTS favorite CASCADE;
DROP TABLE IF EXISTS pet CASCADE;
DROP TABLE IF EXISTS litter CASCADE;
DROP TABLE IF EXISTS certification CASCADE;
DROP TABLE IF EXISTS breeder CASCADE;
DROP TABLE IF EXISTS coupon CASCADE;
DROP TABLE IF EXISTS user_coupon CASCADE;
DROP TABLE IF EXISTS "user" CASCADE;
DROP TABLE IF EXISTS address CASCADE;
DROP TABLE IF EXISTS species CASCADE;
DROP TABLE IF EXISTS race CASCADE;
DROP TABLE IF EXISTS breeder_review CASCADE;

DROP TYPE IF EXISTS adoption_status CASCADE;
DROP TYPE IF EXISTS certification_status CASCADE;
DROP TYPE IF EXISTS litter_status CASCADE;
DROP TYPE IF EXISTS pet_status CASCADE;

CREATE TYPE certification_status AS ENUM (
    'APPLICANT',
    'IN_REVIEW',
    'NEEDS_IMPROVEMENT',
    'APPROVED',
    'REJECTED'
);

CREATE TYPE adoption_status AS ENUM (
    'PENDING',
    'COMPLETED',
    'CANCELLED'
);

CREATE TYPE litter_status AS ENUM (
    'AVAILABLE',
    'ADOPTED'
);

CREATE TYPE pet_status AS ENUM (
    'AVAILABLE',
    'ADOPTED'
);

CREATE TABLE address (
    id          SERIAL PRIMARY KEY,
    street      TEXT NOT NULL,
    city        TEXT NOT NULL,
    postal_code TEXT NOT NULL,
    district    TEXT NOT NULL
);

CREATE TABLE "user" (
    id              SERIAL PRIMARY KEY,
    name            TEXT NOT NULL,
    email           TEXT UNIQUE,
    phone_number    TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    address_id      INT  UNIQUE,
    registered_date DATE,
    photo           TEXT,
    continente_id   TEXT,
    admin           BOOLEAN NOT NULL DEFAULT FALSE,  

    FOREIGN KEY (address_id) REFERENCES address(id) ON DELETE CASCADE
);

CREATE TABLE breeder (
    id          INT PRIMARY KEY,
    description TEXT,
    website     TEXT,
    instagram   TEXT,
    facebook    TEXT,
    whatsapp    TEXT,

    FOREIGN KEY (id) REFERENCES "user"(id) ON DELETE CASCADE
);

CREATE TABLE coupon (
    id          SERIAL PRIMARY KEY,
    type        TEXT NOT NULL
);

CREATE TABLE user_coupon (
    id           SERIAL PRIMARY KEY,
    user_id      INT NOT NULL,
    coupon_id    INT NOT NULL,
    granted_date DATE NOT NULL DEFAULT CURRENT_DATE,
    code         TEXT UNIQUE NOT NULL,
    used         BOOLEAN DEFAULT FALSE NOT NULL,
    FOREIGN KEY (user_id)   REFERENCES "user"(id) ON DELETE CASCADE,
    FOREIGN KEY (coupon_id) REFERENCES coupon(id) ON DELETE CASCADE
);

CREATE TABLE certification (
    id               SERIAL PRIMARY KEY,
    breeder_id       INT  NOT NULL UNIQUE,
    admin_id         INT  NOT NULL,
    application_date DATE,
    score            INT,
    status           certification_status,
    rejection_reason JSONB,
    decision_date    DATE,

    FOREIGN KEY (breeder_id) REFERENCES breeder(id)   ON DELETE CASCADE,
    FOREIGN KEY (admin_id)   REFERENCES "user"(id)
);

CREATE TABLE species (
    id   SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE race (
    id         SERIAL PRIMARY KEY,
    name       TEXT NOT NULL,
    species_id INT  NOT NULL,
    color      TEXT,

    FOREIGN KEY (species_id) REFERENCES species(id) ON DELETE CASCADE
);

CREATE TABLE litter (
    id                SERIAL PRIMARY KEY,
    breeder_id        INT  NOT NULL,
    name              TEXT NOT NULL,
    species_id        INT  NOT NULL,
    race_id           INT  NOT NULL,
    birth_date        DATE NOT NULL,
    number_of_puppies INT  NOT NULL,
    number_adopted    INT  NOT NULL DEFAULT 0,
    description       TEXT NOT NULL,
    status            litter_status,
    address_id        INT  NOT NULL,

    FOREIGN KEY (breeder_id) REFERENCES breeder(id)  ON DELETE CASCADE,
    FOREIGN KEY (species_id) REFERENCES species(id),
    FOREIGN KEY (race_id)    REFERENCES race(id),
    FOREIGN KEY (address_id)  REFERENCES address(id)  ON DELETE RESTRICT
);

CREATE TABLE pet (
    id        SERIAL PRIMARY KEY,
    litter_id INT NOT NULL,
    name      TEXT NOT NULL,
    status    pet_status NOT NULL DEFAULT 'AVAILABLE',
    photo     TEXT,

    FOREIGN KEY (litter_id) REFERENCES litter(id) ON DELETE CASCADE
);


CREATE TABLE file (
    id         SERIAL PRIMARY KEY,
    path       TEXT NOT NULL,
    ext        TEXT NOT NULL,
    user_id    INT,
    litter_id  INT,
    breeder_id INT,

    CONSTRAINT chk_file_single_owner CHECK (
        (user_id    IS NOT NULL AND litter_id IS NULL     AND breeder_id IS NULL) OR
        (litter_id  IS NOT NULL AND user_id   IS NULL     AND breeder_id IS NULL) OR
        (breeder_id IS NOT NULL AND user_id   IS NULL     AND litter_id  IS NULL)
    ),

    FOREIGN KEY (user_id)    REFERENCES "user"(id)    ON DELETE CASCADE,
    FOREIGN KEY (litter_id)  REFERENCES litter(id)    ON DELETE CASCADE,
    FOREIGN KEY (breeder_id) REFERENCES breeder(id)   ON DELETE CASCADE
);

CREATE TABLE recognitions (
    id          SERIAL PRIMARY KEY,
    breeder_id  INT NOT NULL,
    title       TEXT NOT NULL,
    description TEXT,
    file_id     INT,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (breeder_id) REFERENCES breeder(id) ON DELETE CASCADE,
    FOREIGN KEY (file_id) REFERENCES file(id) ON DELETE SET NULL
);


CREATE TABLE adoption (
    id               SERIAL PRIMARY KEY,
    user_id          INT  NOT NULL,
    pet_id           INT  NOT NULL,
    status           adoption_status DEFAULT 'PENDING',
    requested_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completion       TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    FOREIGN KEY (pet_id)  REFERENCES pet(id)    ON DELETE CASCADE
);

CREATE TABLE favorite (
    user_id    INT NOT NULL,
    litter_id  INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, litter_id),
    FOREIGN KEY (user_id)   REFERENCES "user"(id)  ON DELETE CASCADE,
    FOREIGN KEY (litter_id) REFERENCES litter(id)   ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS email_history (
    id SERIAL PRIMARY KEY,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    recipients TEXT[] NOT NULL,
    is_html BOOLEAN DEFAULT TRUE,
    scheduled_at TIMESTAMP,
    period TEXT DEFAULT 'once',
    status TEXT DEFAULT 'SENT',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE breeder_review (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL,
    breeder_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, breeder_id),
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE,
    FOREIGN KEY (breeder_id) REFERENCES breeder(id) ON DELETE CASCADE
);
