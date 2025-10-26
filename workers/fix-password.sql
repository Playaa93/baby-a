-- Update password for h.zukic@hotmail.fr
UPDATE accounts
SET password = '$2b$10$bRATnwTiqusPf15rOZPaqOIcn5ZOfqb7Y8aCedO.GfSqNObBVXUtS',
    updated_at = unixepoch()
WHERE provider_id = 'email'
  AND account_id = 'h.zukic@hotmail.fr';

-- Verify the update
SELECT account_id, substr(password, 1, 10) as password_start, length(password) as password_length
FROM accounts
WHERE provider_id = 'email'
  AND account_id = 'h.zukic@hotmail.fr';
