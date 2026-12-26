CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE employees (employee_id text PRIMARY KEY, leave_days integer NOT NULL, department text NOT NULL);
INSERT INTO employees VALUES ('E101', 12, 'Finance'), ('E102', 8, 'Engineering'), ('E103', 15, 'People');
CREATE TABLE policy_chunks (id text PRIMARY KEY, title text NOT NULL, body text NOT NULL, embedding vector(1024) NOT NULL);
CREATE TABLE tickets (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, employee_id text, summary text NOT NULL, created_at timestamptz DEFAULT now());
