-- user_id has no foreign key on purpose: the trail must outlive a deleted user.
CREATE TABLE IF NOT EXISTS audit_logs (
  id         BIGINT PRIMARY KEY AUTO_INCREMENT,
  user_id    INT DEFAULT NULL,
  action     VARCHAR(50) NOT NULL,
  entity     VARCHAR(50) NOT NULL,
  entity_id  VARCHAR(100) DEFAULT NULL,
  old_values JSON DEFAULT NULL,
  new_values JSON DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  user_agent VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_user (user_id, created_at),
  INDEX idx_audit_entity (entity, entity_id, created_at),
  INDEX idx_audit_created (created_at)
);
