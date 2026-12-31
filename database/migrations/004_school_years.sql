-- A school year is a record of its own. Classes and grades belong to a year, so moving
-- to the next year closes the old one instead of deleting it.

CREATE TABLE school_years (
  id         INT PRIMARY KEY AUTO_INCREMENT,
  start_year SMALLINT NOT NULL UNIQUE,
  status     ENUM('active','closed') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO school_years (start_year, status)
SELECT DISTINCT CAST(LEFT(academic_year, 4) AS UNSIGNED), 'closed' FROM classes;

UPDATE school_years SET status = 'active'
WHERE start_year = (SELECT MAX(CAST(LEFT(academic_year, 4) AS UNSIGNED)) FROM classes WHERE is_active = TRUE);

INSERT INTO school_years (start_year, status)
SELECT * FROM (SELECT YEAR(CURDATE()) - IF(MONTH(CURDATE()) >= 9, 0, 1) AS y, 'active' AS s) AS today
WHERE NOT EXISTS (SELECT 1 FROM school_years WHERE status = 'active')
ON DUPLICATE KEY UPDATE status = 'active';

CREATE TABLE rollover_plans (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  from_start_year SMALLINT NOT NULL,
  to_start_year   SMALLINT NOT NULL,
  cohort_name     VARCHAR(20) DEFAULT NULL,
  status          ENUM('draft','pending','executed','cancelled') NOT NULL DEFAULT 'draft',
  created_by      INT NULL,
  approved_by     INT NULL,
  executed_at     DATETIME DEFAULT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by)  REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
);

ALTER TABLE classes
  ADD COLUMN school_year_id    INT NULL AFTER grade_level_id,
  ADD COLUMN closed_by_plan_id INT NULL;

UPDATE classes c JOIN school_years y
  ON y.start_year = CAST(LEFT(c.academic_year, 4) AS UNSIGNED)
SET c.school_year_id = y.id WHERE c.is_active = FALSE;

UPDATE classes SET school_year_id = (SELECT id FROM school_years WHERE status = 'active')
WHERE is_active = TRUE;

ALTER TABLE classes DROP CHECK chk_academic_year;

ALTER TABLE classes
  MODIFY school_year_id INT NOT NULL,
  DROP COLUMN academic_year,
  DROP INDEX name,
  ADD UNIQUE KEY uq_class_name_per_year (school_year_id, name),
  ADD FOREIGN KEY (school_year_id)    REFERENCES school_years(id)   ON DELETE RESTRICT,
  ADD FOREIGN KEY (closed_by_plan_id) REFERENCES rollover_plans(id) ON DELETE SET NULL;

ALTER TABLE grades ADD COLUMN school_year_id INT NULL AFTER exam_type_id;

UPDATE grades SET school_year_id = (SELECT id FROM school_years WHERE status = 'active'), updated_at = updated_at;

ALTER TABLE grades
  MODIFY school_year_id INT NOT NULL,
  ADD FOREIGN KEY (school_year_id) REFERENCES school_years(id) ON DELETE RESTRICT;

-- The classes of the coming year. source_class_id is empty for a class with no predecessor.
CREATE TABLE rollover_plan_classes (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  plan_id         INT NOT NULL,
  source_class_id INT NULL,
  grade_level_id  INT NOT NULL,
  name            VARCHAR(50) NOT NULL DEFAULT '',
  UNIQUE KEY uq_plan_source (plan_id, source_class_id),
  FOREIGN KEY (plan_id)         REFERENCES rollover_plans(id) ON DELETE CASCADE,
  FOREIGN KEY (source_class_id) REFERENCES classes(id)        ON DELETE CASCADE,
  FOREIGN KEY (grade_level_id)  REFERENCES grade_levels(id)   ON DELETE RESTRICT
);

-- Only students who do not simply move up with their class.
CREATE TABLE rollover_plan_students (
  plan_id         INT NOT NULL,
  student_id      INT NOT NULL,
  action          ENUM('place','left') NOT NULL,
  target_class_id INT NULL,
  note            VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (plan_id, student_id),
  FOREIGN KEY (plan_id)         REFERENCES rollover_plans(id)        ON DELETE CASCADE,
  FOREIGN KEY (student_id)      REFERENCES students(id)              ON DELETE CASCADE,
  FOREIGN KEY (target_class_id) REFERENCES rollover_plan_classes(id) ON DELETE RESTRICT
);

-- Where each student was in every closed year, and how the year ended for them.
CREATE TABLE student_enrollments (
  student_id     INT NOT NULL,
  school_year_id INT NOT NULL,
  class_id       INT NOT NULL,
  outcome        ENUM('promoted','stayed','moved','left','graduated') NOT NULL,
  note           VARCHAR(255) DEFAULT NULL,
  plan_id        INT NULL,
  PRIMARY KEY (student_id, school_year_id),
  FOREIGN KEY (student_id)     REFERENCES students(id)       ON DELETE CASCADE,
  FOREIGN KEY (school_year_id) REFERENCES school_years(id)   ON DELETE RESTRICT,
  FOREIGN KEY (class_id)       REFERENCES classes(id)        ON DELETE RESTRICT,
  FOREIGN KEY (plan_id)        REFERENCES rollover_plans(id) ON DELETE SET NULL
);

CREATE TABLE cohorts (
  graduation_year SMALLINT PRIMARY KEY,
  name            VARCHAR(20) NOT NULL UNIQUE
);
