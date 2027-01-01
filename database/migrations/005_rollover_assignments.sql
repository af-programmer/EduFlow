-- Teachers are proposed for next year's classes by this year's assignments.
-- Only what was changed by hand is stored; the proposal itself is worked out from the current data.
CREATE TABLE rollover_plan_assignments (
  plan_class_id INT NOT NULL,
  teacher_id    INT NOT NULL,
  kind          ENUM('class','homeroom') NOT NULL,
  action        ENUM('add','remove') NOT NULL,
  PRIMARY KEY (plan_class_id, teacher_id, kind),
  FOREIGN KEY (plan_class_id) REFERENCES rollover_plan_classes(id) ON DELETE CASCADE,
  FOREIGN KEY (teacher_id)    REFERENCES users(id)                 ON DELETE CASCADE
);

-- Homeroom assignments decide between the teacher and Educator roles. Undo brings back the role from before.
CREATE TABLE rollover_plan_roles (
  plan_id INT NOT NULL,
  user_id INT NOT NULL,
  role_id INT NOT NULL,
  PRIMARY KEY (plan_id, user_id),
  FOREIGN KEY (plan_id) REFERENCES rollover_plans(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)          ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id)          ON DELETE RESTRICT
);
